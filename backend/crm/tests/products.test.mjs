import assert from "node:assert/strict";
import test from "node:test";
import { createProductSchema, createVariantSchema, updateProductSchema, updateVariantSchema } from "../src/modules/crm/products/products.validator.ts";

for (const [label, schema] of Object.entries({ createProductSchema, createVariantSchema, updateProductSchema, updateVariantSchema })) {
  test(`${label} accepts trimmed names and rejects invalid payloads`, () => {
    assert.deepEqual(schema.parse({ name: "  Blue large  " }), { name: "Blue large" });
    for (const payload of [{}, { name: " " }, { name: "x".repeat(161) }, { name: null }, { name: "Valid", id: "unexpected" }]) {
      assert.equal(schema.safeParse(payload).success, false);
    }
  });
}
