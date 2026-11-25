import { oldSiteProducts } from "@/lib/old-site-catalog";

function missing(product: (typeof oldSiteProducts)[number]) {
  const fields: string[] = [];
  if (!product.sku) fields.push("SKU");
  if (!product.hsnCode) fields.push("HSN");
  if (product.gstRate == null) fields.push("GST");
  if (product.pricePaise == null || product.pricePaise <= 0) fields.push("INR price");
  if (product.stock == null) fields.push("stock");
  if (!product.imageLocal) fields.push("image");
  return fields;
}

export default function OldSiteImportReview() {
  const ready = oldSiteProducts.filter(product => missing(product).length === 0).length;
  return <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:bg-[#242322] dark:border-[var(--border)]">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">Old-site import review</p><h3 className="mt-2 text-lg font-bold">Fields to confirm before import</h3></div><span className="rounded-full bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-900">{ready} / {oldSiteProducts.length} ready</span></div>
    <p className="mt-3 text-sm leading-6 opacity-80">This is a saved snapshot of products from Oltimo’s published site. Missing prices, stock and tax details have not been guessed. Review the report, complete approved values in the CSV template, then use Bulk product upload below.</p>
    <div className="mt-4 max-h-72 overflow-auto rounded-xl border border-[var(--border)]"><table className="w-full min-w-[500px] text-left text-xs"><thead className="sticky top-0 bg-[var(--surface-raised)]"><tr><th scope="col" className="p-3">Product</th><th scope="col" className="p-3">Missing fields</th></tr></thead><tbody>{oldSiteProducts.map(product => <tr key={product.slug} className="border-t border-[var(--border)]"><td className="p-3 font-medium">{product.name}</td><td className="p-3">{missing(product).join(", ") || "Ready"}</td></tr>)}</tbody></table></div>
    <p className="mt-3 text-xs opacity-70">The backend report is at backend/data/old-site/missing-fields.md. Run npm run catalog:report in backend after editing the review JSON to refresh it.</p>
  </section>;
}
