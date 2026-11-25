import assert from "node:assert/strict";
import { test } from "node:test";
import { canChangeOrderStatus } from "../src/modules/orders/orders.lifecycle.ts";

test("orders follow the payment and dispatch sequence", () => {
  assert.equal(canChangeOrderStatus("pending", "processing"), true);
  assert.equal(canChangeOrderStatus("pending", "shipped"), false);
  assert.equal(canChangeOrderStatus("processing", "delivered"), false);
  assert.equal(canChangeOrderStatus("processing", "shipped"), false);
  assert.equal(canChangeOrderStatus("processing", "shipped", true), true);
  assert.equal(canChangeOrderStatus("shipped", "delivered"), true);
  assert.equal(canChangeOrderStatus("delivered", "pending"), false);
});

test("cancellation can be reopened while dispatched orders cannot be cancelled directly", () => {
  assert.equal(canChangeOrderStatus("pending", "cancelled"), true);
  assert.equal(canChangeOrderStatus("cancelled", "pending"), true);
  assert.equal(canChangeOrderStatus("shipped", "cancelled"), false);
});
