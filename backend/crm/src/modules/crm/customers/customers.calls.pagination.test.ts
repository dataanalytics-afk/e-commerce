import assert from "node:assert/strict";
import test from "node:test";
import { callPageResponse, parseCallCursor } from "./customers.calls.pagination.js";

const id = "11111111-1111-4111-8111-111111111111";
const otherId = "22222222-2222-4222-8222-222222222222";
const createdAt = new Date("2026-01-02T00:00:00.000Z");

test("payment review pages use the last returned call as the descending-order cursor", () => {
  const rows = [{ call: { id, createdAt } }, { call: { id: otherId, createdAt } }];
  const page = callPageResponse(rows, 1, (row) => ({ createdAt: row.call.createdAt.toISOString(), id: row.call.id }));
  assert.deepEqual(page.data.rows, [rows[0]]);
  assert.deepEqual(parseCallCursor(page.data.nextCursor!, "createdAt"), { createdAt, id });
  assert.equal(callPageResponse(rows.slice(1), 1, (row) => ({ createdAt: row.call.createdAt.toISOString(), id: row.call.id })).data.nextCursor, null);
});

test("call cursor rejects malformed, tampered and wrong-key input", () => {
  const valid = Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id })).toString("base64url");
  assert.equal(parseCallCursor(undefined, "createdAt"), undefined);
  assert.equal(parseCallCursor("bad", "createdAt"), null);
  assert.equal(parseCallCursor(valid, "followUpAt"), null);
  assert.equal(parseCallCursor(Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id, extra: true })).toString("base64url"), "createdAt"), null);
});
