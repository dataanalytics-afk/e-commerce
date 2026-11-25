"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { adjustInventory, fetchInventory, type InventoryRow } from "@/lib/admin";
import { errorMessage } from "@/lib/api";
import { toRupees } from "@/lib/products";

export default function InventoryManager() {
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [nextStock, setNextStock] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setRows(await fetchInventory()); }
    catch (cause) { setError(errorMessage(cause, "Could not load inventory")); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  const visible = useMemo(() => rows.filter(row => (!lowOnly || row.stock <= 5) && `${row.productName} ${row.variantName} ${row.sku ?? ""}`.toLowerCase().includes(search.toLowerCase())), [rows, lowOnly, search]);
  const save = async (row: InventoryRow) => {
    const amount = Number(nextStock);
    if (!Number.isInteger(amount) || amount < 0 || reason.trim().length < 3) { setError("Enter a whole stock count and a reason of at least 3 characters."); return; }
    setSaving(true); setError(""); setMessage("");
    try {
      const updated = await adjustInventory(row.variantId, amount, row.stock, reason.trim());
      setRows(current => current.map(item => item.variantId === row.variantId ? { ...item, stock: updated.stock } : item));
      setEditing(null); setNextStock(""); setReason("");
      setMessage(`Stock updated for ${row.productName} / ${row.variantName}.`);
    } catch (cause) { setError(errorMessage(cause, "Stock update failed")); }
    finally { setSaving(false); }
  };
  return <div className="mx-auto max-w-6xl space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-bold">Inventory</h2><p className="mt-1 text-sm text-gray-600">Adjust stock with a reason. Orders reserve stock separately.</p></div><button type="button" onClick={() => void load()} className="min-h-11 rounded-lg border px-4 text-sm font-semibold">Refresh</button></div>
    <div className="flex flex-wrap gap-3"><label className="flex-1 text-sm font-medium">Search<input value={search} onChange={event => setSearch(event.target.value)} placeholder="Product, variant or SKU" className="mt-1 block min-h-11 w-full rounded-lg border px-3" /></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={lowOnly} onChange={event => setLowOnly(event.target.checked)} /> Low stock only (5 or fewer)</label></div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
    {loading ? <p className="rounded-xl border bg-white p-6 text-sm">Loading inventory…</p> : <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-600"><tr><th className="p-3">Product</th><th className="p-3">Variant</th><th className="p-3">SKU</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3">Action</th></tr></thead><tbody className="divide-y divide-gray-100">{visible.map(row => <tr key={row.variantId}><td className="p-3 font-medium">{row.productName}{!row.isActive && <span className="ml-2 text-xs text-gray-500">Inactive</span>}</td><td className="p-3">{row.variantName}</td><td className="p-3 font-mono text-xs">{row.sku || "—"}</td><td className="p-3">₹{toRupees(row.price).toLocaleString("en-IN")}</td><td className={`p-3 font-bold ${row.stock <= 5 ? "text-red-700" : "text-gray-900"}`}>{row.stock}</td><td className="p-3"><button type="button" onClick={() => { setEditing(row.variantId); setNextStock(String(row.stock)); setReason(""); }} className="min-h-11 rounded-lg border px-3 font-semibold text-amber-700">Adjust</button></td></tr>)}</tbody></table>{!visible.length && <p className="p-6 text-sm text-gray-500">No matching variants.</p>}</div>}
    {editing && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><h3 className="font-semibold">Adjust stock</h3><div className="mt-3 flex flex-wrap items-end gap-3"><label className="text-sm">New count<input type="number" min="0" step="1" value={nextStock} onChange={event => setNextStock(event.target.value)} className="mt-1 block min-h-11 w-28 rounded-lg border px-3" /></label><label className="min-w-48 flex-1 text-sm">Reason<input value={reason} onChange={event => setReason(event.target.value)} maxLength={200} placeholder="Counted stock, damaged item…" className="mt-1 block min-h-11 w-full rounded-lg border px-3" /></label><button type="button" disabled={saving} onClick={() => { const row = rows.find(item => item.variantId === editing); if (row) void save(row); }} className="min-h-11 rounded-lg bg-amber-500 px-4 font-semibold text-white disabled:opacity-50">{saving ? "Saving…" : "Save adjustment"}</button><button type="button" onClick={() => setEditing(null)} className="min-h-11 rounded-lg border px-4">Cancel</button></div></div>}
  </div>;
}
