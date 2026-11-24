import test from "node:test";
import assert from "node:assert/strict";
import { isStockReserved } from "../src/modules/orders/orders.stock.ts";

test("guest pending order does not hold stock", () => {
  assert.equal(isStockReserved({ userId: null, status: "pending" }), false);
  assert.equal(isStockReserved({ userId: null, status: "processing" }), true);
  assert.equal(isStockReserved({ userId: null, status: "cancelled" }), false);
});

test("account pending order holds stock until cancelled", () => {
  assert.equal(isStockReserved({ userId: "account", status: "pending" }), true);
  assert.equal(isStockReserved({ userId: "account", status: "cancelled" }), false);
});
