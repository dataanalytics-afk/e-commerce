import assert from "node:assert/strict";
import test from "node:test";
import { accountOrderDetailsSchema, createCallSchema, laterPaymentSchema } from "./customers.calls.validator.js";
import { assertFinancialPatchAllowed, calculateNewOutstanding, currentOutstanding, outstandingForPatch } from "./customers.calls.outstanding.js";

test("account order details accept partial drafts and explicit completion, with safe money and dates", () => {
  assert.equal(accountOrderDetailsSchema.safeParse({}).success, true);
  assert.equal(accountOrderDetailsSchema.safeParse({ reviewStatus: "completed", orderValue: "123.45", dispatchDate: "2026-12-30", status: null }).success, true);
  for (const orderValue of [123.45, "1.234", "-1", "99999999999999999.00"]) {
    assert.equal(accountOrderDetailsSchema.safeParse({ orderValue }).success, false);
  }
  assert.equal(accountOrderDetailsSchema.safeParse({ paymentDate: "2026-02-30" }).success, false);
  assert.equal(accountOrderDetailsSchema.safeParse({ status: "x".repeat(121) }).success, false);
  assert.equal(accountOrderDetailsSchema.safeParse({ reviewStatus: "pending" }).success, false);
  assert.equal(accountOrderDetailsSchema.safeParse({ updatedBy: "forged" }).success, false);
  assert.equal(accountOrderDetailsSchema.safeParse({ newOutstanding: "1.00" }).success, false);
});

test("outstanding uses exact cents, null defaults and permits credits", () => {
  assert.equal(calculateNewOutstanding({}), null);
  assert.equal(calculateNewOutstanding({ orderValue: null, paymentReceived: "1.00" }), null);
  assert.equal(calculateNewOutstanding({ orderValue: "0.10", previousPendingPayment: "0.20", paymentReceived: "0.30" }), "0.00");
  assert.equal(calculateNewOutstanding({ orderValue: "12.34", previousPendingPayment: "2.01", paymentReceivedAtDelivery: "1.02", paymentReceived: "3.12" }), "10.21");
  assert.equal(calculateNewOutstanding({ orderValue: "1.00", paymentReceived: "2.01" }), "-1.01");
  assert.equal(calculateNewOutstanding({ orderValue: "9999999999999999.99", previousPendingPayment: "0.01" }), "10000000000000000.00");
});

test("new outstanding must fit signed numeric(18,2) before persistence", () => {
  assert.equal(outstandingForPatch(undefined, { orderValue: "9999999999999999.99" }), "9999999999999999.99");
  assert.equal(outstandingForPatch(undefined, { orderValue: "0.00", paymentReceived: "9999999999999999.99" }), "-9999999999999999.99");
  assert.throws(() => outstandingForPatch(undefined, { orderValue: "9999999999999999.99", previousPendingPayment: "0.01" }), { statusCode: 400 });
  assert.throws(() => outstandingForPatch(undefined, { orderValue: "0.00", paymentReceived: "9999999999999999.99", paymentReceivedAtDelivery: "0.01" }), { statusCode: 400 });
});

test("later payments freeze changed financial fields but allow no-ops and non-financial edits", () => {
  const current = { orderValue: "100.00", previousPendingPayment: "20.00", paymentReceivedAtDelivery: "5.00", paymentReceived: "10.00" };
  for (const field of ["orderValue", "previousPendingPayment", "paymentReceivedAtDelivery", "paymentReceived"] as const) {
    assert.throws(() => assertFinancialPatchAllowed(current, { [field]: null }, true), { statusCode: 400 });
    assert.throws(() => assertFinancialPatchAllowed(current, { [field]: "0.00" }, true), { statusCode: 400 });
    assert.doesNotThrow(() => assertFinancialPatchAllowed(current, { [field]: current[field].replace(".00", "") }, true));
    assert.doesNotThrow(() => assertFinancialPatchAllowed(current, { [field]: null }, false));
  }
  assert.doesNotThrow(() => assertFinancialPatchAllowed(current, {}, true));
  assert.doesNotThrow(() => assertFinancialPatchAllowed(current, { orderValue: "100.00" }, true));
  assert.throws(() => assertFinancialPatchAllowed({ orderValue: null }, { orderValue: "0.00" }, true), { statusCode: 400 });
});

test("later payments require positive precise amounts and valid dates with bounded metadata", () => {
  assert.equal(laterPaymentSchema.safeParse({ amount: "0.01", paidOn: "2026-12-31", reference: "transfer", note: "received" }).success, true);
  for (const amount of ["0", "0.00", "0.001", "-1", "10000000000000000", 1]) {
    assert.equal(laterPaymentSchema.safeParse({ amount, paidOn: "2026-12-31" }).success, false);
  }
  assert.equal(laterPaymentSchema.safeParse({ amount: "1", paidOn: "2026-02-30" }).success, false);
  assert.equal(laterPaymentSchema.safeParse({ amount: "1", paidOn: "2026-12-31", note: "x".repeat(501) }).success, false);
  assert.equal(laterPaymentSchema.safeParse({ amount: "1", paidOn: "2026-12-31", createdBy: "forged" }).success, false);
});

test("current balance subtracts only later payments from the original outstanding", () => {
  assert.equal(currentOutstanding(null, "1.00"), null);
  assert.equal(currentOutstanding("10.21", "0.20"), "10.01");
  assert.equal(currentOutstanding("0.10", "0.20"), "-0.10");
  assert.equal(currentOutstanding("-1.01", "0.20"), "-1.21");
  assert.equal(currentOutstanding("-0.01", "0.01"), "-0.02");
  assert.equal(currentOutstanding("10000000000000000.00", "0.01"), "9999999999999999.99");
});

test("partial draft updates recompute using persisted amounts, including explicit null", () => {
  const current = { orderValue: "100.00", previousPendingPayment: "20.00", paymentReceivedAtDelivery: "5.00", paymentReceived: "10.00" };
  assert.equal(outstandingForPatch(current, { paymentReceived: "12.50" }), "102.50");
  assert.equal(outstandingForPatch(current, { previousPendingPayment: null }), "85.00");
  assert.equal(outstandingForPatch(current, { orderValue: null }), null);
  assert.equal(outstandingForPatch(undefined, { paymentReceived: "12.50" }), null);
});

const valid = {
  outcome: "callback_requested", purpose: "payment", response: "Asked for a call tomorrow", interest: null,
  nextAction: "call", followUpAt: new Date(Date.now() + 86400000).toISOString(),
};

test("call validation requires an explicit outcome and future follow-up for actions", () => {
  assert.equal(createCallSchema.safeParse(valid).success, true);
  assert.equal(createCallSchema.safeParse({ ...valid, followUpAt: null }).success, false);
  assert.equal(createCallSchema.safeParse({ ...valid, followUpAt: new Date(Date.now() - 1000).toISOString() }).success, false);
  assert.equal(createCallSchema.safeParse({ ...valid, outcome: "unknown" }).success, false);
  assert.equal(createCallSchema.safeParse({ ...valid, recordedAt: new Date().toISOString() }).success, false);
});

test("new calls require a supported purpose independently of outcome and next action", () => {
  assert.equal(createCallSchema.parse(valid).purpose, "payment");
  assert.equal(createCallSchema.parse({ ...valid, purpose: "product_requirement" }).purpose, "product_requirement");
  const { purpose: _purpose, ...withoutPurpose } = valid;
  assert.equal(createCallSchema.safeParse(withoutPurpose).success, false);
  assert.equal(createCallSchema.safeParse({ ...valid, purpose: null }).success, false);
  assert.equal(createCallSchema.safeParse({ ...valid, purpose: "other" }).success, false);
  assert.equal(createCallSchema.safeParse({ ...valid, purpose: "payment", nextAction: "none", followUpAt: null }).success, true);
});

test("product and variant identifiers are optional but a variant requires a product", () => {
  const productId = "11111111-1111-4111-8111-111111111111";
  const variantId = "22222222-2222-4222-8222-222222222222";
  assert.equal(createCallSchema.safeParse({ ...valid, productId, variantId }).success, true);
  assert.equal(createCallSchema.safeParse({ ...valid, productId }).success, true);
  assert.equal(createCallSchema.safeParse({ ...valid, variantId }).success, false);
  assert.equal(createCallSchema.safeParse({ ...valid, productId: "invalid" }).success, false);
});

test("connected and callback calls require a meaningful response", () => {
  assert.equal(createCallSchema.safeParse({ ...valid, response: "  " }).success, false);
  assert.equal(createCallSchema.safeParse({ ...valid, outcome: "connected", response: null }).success, false);
  assert.equal(createCallSchema.safeParse({ ...valid, outcome: "no_answer", response: null }).success, true);
});

test("none cannot schedule a follow-up; assignee defaults when omitted", () => {
  assert.equal(createCallSchema.safeParse({ ...valid, nextAction: "none", followUpAt: null }).success, true);
  assert.equal(createCallSchema.safeParse({ ...valid, nextAction: "none" }).success, false);
  assert.equal(createCallSchema.safeParse({ ...valid, assignedTo: "not-a-uuid" }).success, false);
});
