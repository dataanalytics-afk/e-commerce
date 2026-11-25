/** Small RFC 4180-style parser for the admin's product CSV. */
export function parseCsv(input: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const text = input.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (char === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some(value => value.trim())) rows.push(row);
      row = [];
    } else cell += char;
  }
  if (quoted) throw new Error("CSV has an unclosed quoted value");
  row.push(cell);
  if (row.some(value => value.trim())) rows.push(row);
  if (rows.length < 2) throw new Error("CSV needs a header and at least one product");
  const headers = rows.shift()!.map(header => header.trim().toLowerCase());
  if (new Set(headers).size !== headers.length) throw new Error("CSV has duplicate column names");
  return rows.map((values, index) => {
    if (values.length !== headers.length) throw new Error(`Row ${index + 2} has ${values.length} columns; expected ${headers.length}`);
    return Object.fromEntries(headers.map((header, i) => [header, values[i].trim()]));
  });
}

export const PRODUCT_CSV_TEMPLATE = "name,slug,category,description,sku,brand,grade,capacity,size,hsn_code,gst_rate,price_inr,stock,variant_name,specs_json\n";
