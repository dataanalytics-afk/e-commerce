import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { validHmac } from "../src/modules/orders/payments.crypto.ts";
import { splitInclusiveTax } from "../src/modules/orders/invoices.tax.ts";

test("Razorpay checkout signature uses order and payment IDs in provider order", () => {
  const secret = "test-secret";
  const message = "order_123|pay_456";
  const signature = createHmac("sha256", secret).update(message).digest("hex");
  assert.equal(validHmac(message, signature, secret), true);
  assert.equal(validHmac("pay_456|order_123", signature, secret), false);
  assert.equal(validHmac(message, signature.slice(0, 63), secret), false);
  assert.equal(validHmac(message, signature, ""), false);
});

test("inclusive GST split preserves every paise for intrastate and interstate sales", () => {
  for (const gross of [1, 99, 10000, 11800, 1234567]) {
    for (const sameState of [true, false]) {
      const split = splitInclusiveTax(gross, 18, sameState);
      assert.equal(split.taxable + split.cgst + split.sgst + split.igst, gross);
      assert.equal(sameState ? split.igst : split.cgst + split.sgst, 0);
    }
  }
  assert.deepEqual(splitInclusiveTax(11800, 18, false), { taxable: 10000, cgst: 0, sgst: 0, igst: 1800 });
});
