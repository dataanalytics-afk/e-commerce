import assert from "node:assert/strict";
import test from "node:test";
import { createCallSchema } from "./customers.calls.validator.js";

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
