"use client";

import { useMemo, useState } from "react";
import { createProduct, slugify, toPaise, type Category, type Product, type ProductFormInput } from "@/lib/products";
import { errorMessage } from "@/lib/api";
import { parseCsv, PRODUCT_CSV_TEMPLATE } from "@/lib/catalog-csv";

type Props = { categories: Category[]; products: Product[]; onImported: () => Promise<void> };

export default function BulkCsvImport({ categories, products, onImported }: Props) {
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [fileError, setFileError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [failures, setFailures] = useState<string[]>([]);
  const existingSlugs = useMemo(() => new Set(products.map(product => product.slug)), [products]);
  const existingSkus = useMemo(() => new Set(products.map(product => product.sku).filter(Boolean)), [products]);
  const categoryMap = useMemo(() => new Map(categories.map(category => [category.slug, category.id])), [categories]);
  const preview = useMemo(() => {
    const seenSlugs = new Set<string>();
    const seenSkus = new Set<string>();
    return rows.map((row, index) => {
      const errors: string[] = [];
      const slug = slugify(row.slug || row.name || "");
      const sku = row.sku?.trim() || "";
      const price = Number(row.price_inr);
      const stock = Number(row.stock);
      if (!row.name?.trim()) errors.push("name");
      if (!slug) errors.push("slug");
      if (!categoryMap.has(row.category?.toLowerCase() || "")) errors.push("category");
      if (!row.description || row.description.length < 10) errors.push("description");
      if (!sku) errors.push("SKU");
      if (!/^\d{4,12}$/.test(row.hsn_code || "")) errors.push("HSN code");
      if (row.gst_rate === undefined || row.gst_rate === "" || !Number.isInteger(Number(row.gst_rate)) || Number(row.gst_rate) < 0 || Number(row.gst_rate) > 100) errors.push("GST rate");
      if (!Number.isFinite(price) || price <= 0) errors.push("INR price");
      if (row.stock === undefined || row.stock === "" || !Number.isInteger(stock) || stock < 0) errors.push("stock");
      if (existingSlugs.has(slug) || seenSlugs.has(slug)) errors.push("duplicate slug");
      if (sku && (existingSkus.has(sku) || seenSkus.has(sku))) errors.push("duplicate SKU");
      if (row.specs_json) {
        try { const specs = JSON.parse(row.specs_json); if (!specs || Array.isArray(specs) || typeof specs !== "object" || Object.values(specs).some(value => typeof value !== "string")) errors.push("specs_json"); }
        catch { errors.push("specs_json"); }
      }
      seenSlugs.add(slug); if (sku) seenSkus.add(sku);
      return { row, line: index + 2, slug, sku, price, stock, errors };
    });
  }, [rows, categoryMap, existingSlugs, existingSkus]);
  const invalid = preview.some(item => item.errors.length);

  async function chooseFile(file?: File) {
    setRows([]); setFileError(""); setResult(""); setFailures([]);
    if (!file) return;
    if (file.size > 2_000_000) { setFileError("CSV must be 2 MB or smaller"); return; }
    try { const parsed = parseCsv(await file.text()); if (parsed.length > 500) throw new Error("Import at most 500 products at a time"); setRows(parsed); }
    catch (error) { setFileError(errorMessage(error, "Could not read CSV")); }
  }

  async function importRows() {
    if (busy || invalid || !preview.length) return;
    setBusy(true); setResult(""); setFailures([]);
    let imported = 0;
    const failed: string[] = [];
    for (const item of preview) {
      const row = item.row;
      const payload: ProductFormInput = {
        name: row.name, slug: item.slug, categoryId: categoryMap.get(row.category.toLowerCase())!,
        description: row.description, sku: item.sku, brand: row.brand || null,
        hsnCode: row.hsn_code, gstRate: Number(row.gst_rate),
        grade: row.grade || null, capacity: row.capacity || null, size: row.size || null,
        specs: row.specs_json ? JSON.parse(row.specs_json) : {}, isActive: true,
        variants: [{ name: row.variant_name || row.capacity || "Standard", price: toPaise(item.price), stock: item.stock }],
      };
      try { await createProduct(payload); imported++; }
      catch (error) { failed.push(`Row ${item.line}: ${errorMessage(error, "Import failed")}`); }
    }
    setResult(`${imported} of ${preview.length} products imported.`);
    setFailures(failed);
    setBusy(false);
    await onImported();
  }

  return <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:bg-[#142238]">
    <h3 className="font-semibold">Bulk product upload</h3>
    <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">Upload a CSV with approved SKU, INR price and stock. Rows are checked before import. Existing products are never overwritten.</p>
    <a className="mt-3 inline-block text-sm font-semibold text-amber-700 underline dark:text-amber-300" download="oltimo-products-template.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(PRODUCT_CSV_TEMPLATE)}`}>Download CSV template</a>
    <label className="mt-4 block text-sm font-medium" htmlFor="product-csv">Choose CSV file</label>
    <input id="product-csv" type="file" accept=".csv,text/csv" onChange={event => void chooseFile(event.target.files?.[0])} className="mt-2 block w-full text-sm" />
    {fileError && <p role="alert" className="mt-3 text-sm text-red-700">{fileError}</p>}
    {preview.length > 0 && <><p className="mt-4 text-sm">{preview.length} rows · {preview.filter(item => !item.errors.length).length} valid</p><div className="mt-3 max-h-56 overflow-auto rounded-xl border border-gray-200"><table className="w-full text-left text-xs"><thead className="bg-gray-100"><tr><th className="p-2">Row</th><th className="p-2">Product</th><th className="p-2">Status</th></tr></thead><tbody>{preview.map(item => <tr key={item.line} className="border-t border-gray-200"><td className="p-2">{item.line}</td><td className="p-2">{item.row.name}</td><td className={`p-2 ${item.errors.length ? "text-red-700" : "text-emerald-700"}`}>{item.errors.length ? item.errors.join(", ") : "Ready"}</td></tr>)}</tbody></table></div><button type="button" disabled={invalid || busy} onClick={() => void importRows()} className="btn-primary mt-4 min-h-11 px-5 disabled:opacity-50">{busy ? "Importing…" : `Import ${preview.length} products`}</button></>}
    {result && <p role="status" className="mt-3 text-sm">{result}</p>}{failures.length > 0 && <ul className="mt-2 list-inside list-disc text-sm text-red-700">{failures.map(failure => <li key={failure}>{failure}</li>)}</ul>}
  </section>;
}
