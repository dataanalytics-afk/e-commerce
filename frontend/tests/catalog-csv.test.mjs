import assert from "node:assert/strict";
import test from "node:test";
import { parseCsv } from "../lib/catalog-csv.ts";

test("CSV parser preserves quoted commas, quotes and line breaks", () => {
  const rows = parseCsv('name,description,price_inr\n"Oil, 5L","First line\nSecond ""quoted"" line",250.50\n');
  assert.deepEqual(rows, [{ name: "Oil, 5L", description: 'First line\nSecond "quoted" line', price_inr: "250.50" }]);
});

test("CSV parser rejects mismatched columns", () => {
  assert.throws(() => parseCsv("name,price_inr\nOil\n"), /columns/);
});
