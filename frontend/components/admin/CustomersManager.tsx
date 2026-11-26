"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchCustomers, type CustomerRow } from "@/lib/admin";
import { errorMessage } from "@/lib/api";
import { toRupees } from "@/lib/products";

export default function CustomersManager() {
  const [rows, setRows] = useState<CustomerRow[]>([]);
  const [search, setSearch] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setRows(await fetchCustomers(submitted)); }
    catch (cause) { setError(errorMessage(cause, "Could not load customers")); }
    finally { setLoading(false); }
  }, [submitted]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  return <div className="mx-auto max-w-6xl space-y-5"><div><h2 className="text-xl font-bold">Customers</h2><p className="mt-1 text-sm text-gray-600">Registered customer accounts and their non-cancelled order value. Guest buyers appear in Orders.</p></div><form onSubmit={event => { event.preventDefault(); setSubmitted(search.trim()); }} className="flex flex-wrap gap-2"><label className="min-w-56 flex-1 text-sm font-medium">Search by name, email or phone<input value={search} onChange={event => setSearch(event.target.value)} maxLength={80} className="mt-1 block min-h-11 w-full rounded-lg border px-3" /></label><button type="submit" className="self-end min-h-11 rounded-full bg-amber-500 px-5 font-semibold text-white">Search</button><button type="button" onClick={() => void load()} className="self-end min-h-11 rounded-lg border px-4">Refresh</button></form>{error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{loading ? <p className="rounded-xl border bg-white p-6 text-sm">Loading customers…</p> : <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-600"><tr><th className="p-3">Customer</th><th className="p-3">Phone</th><th className="p-3">Orders</th><th className="p-3">Order value</th><th className="p-3">Joined</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{rows.map(row => <tr key={row.id}><td className="p-3"><p className="font-semibold">{row.firstName} {row.lastName}</p><p className="text-xs text-gray-600">{row.email}</p></td><td className="p-3">{row.phone}</td><td className="p-3">{row.orderCount}</td><td className="p-3">₹{toRupees(row.nonCancelledOrderValuePaise).toLocaleString("en-IN")}</td><td className="p-3">{new Date(row.createdAt).toLocaleDateString("en-IN")}</td></tr>)}</tbody></table>{!rows.length && <p className="p-6 text-sm text-gray-500">No customers found.</p>}</div>}</div>;
}
