"use client";

import { useCallback, useEffect, useState } from "react";
import { createCoupon, fetchCoupons, updateCoupon, type Coupon, type CouponInput } from "@/lib/admin";
import { errorMessage } from "@/lib/api";

const empty: CouponInput = { code: "", kind: "percent", value: 10, minSubtotal: 0, maxDiscount: null, startsAt: null, expiresAt: null, usageLimit: null, isActive: true };

export default function CouponsManager() {
  const [rows, setRows] = useState<Coupon[]>([]);
  const [form, setForm] = useState<CouponInput>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => { setLoading(true); setError(""); try { setRows(await fetchCoupons()); } catch (cause) { setError(errorMessage(cause, "Could not load coupons")); } finally { setLoading(false); } }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  const submit = async (event: React.FormEvent) => { event.preventDefault(); setSaving(true); setError(""); setMessage(""); try { await createCoupon({ ...form, code: form.code.trim().toUpperCase() }); setForm(empty); setMessage("Coupon created."); await load(); } catch (cause) { setError(errorMessage(cause, "Could not create coupon")); } finally { setSaving(false); } };
  const toggle = async (row: Coupon) => { setSaving(true); setError(""); try { await updateCoupon(row.code, { isActive: !row.isActive }); await load(); } catch (cause) { setError(errorMessage(cause, "Could not update coupon")); } finally { setSaving(false); } };
  return <div className="mx-auto max-w-6xl space-y-5"><div><h2 className="text-xl font-bold">Coupons</h2><p className="mt-1 text-sm text-gray-600">Discounts are checked again when an order is placed. Amounts are in rupees.</p></div>
    <form onSubmit={event => void submit(event)} className="rounded-2xl border bg-white p-5"><h3 className="font-semibold">Create coupon</h3><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="text-sm">Code<input required maxLength={32} value={form.code} onChange={event => setForm({ ...form, code: event.target.value })} className="mt-1 block min-h-11 w-full rounded-lg border px-3 uppercase" /></label>
      <label className="text-sm">Type<select value={form.kind} onChange={event => setForm({ ...form, kind: event.target.value as CouponInput["kind"] })} className="mt-1 block min-h-11 w-full rounded-lg border px-3"><option value="percent">Percent</option><option value="fixed">Fixed amount</option></select></label>
      <label className="text-sm">Value {form.kind === "percent" ? "(%)" : "(₹)"}<input required type="number" min="1" step={form.kind === "percent" ? "1" : "0.01"} value={form.kind === "percent" ? form.value : form.value / 100} onChange={event => setForm({ ...form, value: form.kind === "percent" ? Number(event.target.value) : Math.round(Number(event.target.value) * 100) })} className="mt-1 block min-h-11 w-full rounded-lg border px-3" /></label>
      <label className="text-sm">Minimum subtotal (₹)<input type="number" min="0" step="0.01" value={form.minSubtotal / 100} onChange={event => setForm({ ...form, minSubtotal: Math.round(Number(event.target.value) * 100) })} className="mt-1 block min-h-11 w-full rounded-lg border px-3" /></label>
      <label className="text-sm">Maximum discount (₹)<input type="number" min="0" step="0.01" value={form.maxDiscount === null ? "" : form.maxDiscount / 100} onChange={event => setForm({ ...form, maxDiscount: event.target.value ? Math.round(Number(event.target.value) * 100) : null })} className="mt-1 block min-h-11 w-full rounded-lg border px-3" /></label>
      <label className="text-sm">Usage limit<input type="number" min="1" step="1" value={form.usageLimit ?? ""} onChange={event => setForm({ ...form, usageLimit: event.target.value ? Number(event.target.value) : null })} className="mt-1 block min-h-11 w-full rounded-lg border px-3" /></label>
      <label className="text-sm">Starts at<input type="datetime-local" value={form.startsAt ? form.startsAt.slice(0, 16) : ""} onChange={event => setForm({ ...form, startsAt: event.target.value ? new Date(event.target.value).toISOString() : null })} className="mt-1 block min-h-11 w-full rounded-lg border px-3" /></label>
      <label className="text-sm">Expires at<input type="datetime-local" value={form.expiresAt ? form.expiresAt.slice(0, 16) : ""} onChange={event => setForm({ ...form, expiresAt: event.target.value ? new Date(event.target.value).toISOString() : null })} className="mt-1 block min-h-11 w-full rounded-lg border px-3" /></label>
    </div><button disabled={saving} type="submit" className="mt-4 min-h-11 rounded-full bg-amber-500 px-5 font-semibold text-white disabled:opacity-50">Create coupon</button></form>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
    {loading ? <p>Loading coupons…</p> : <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-gray-50"><tr><th className="p-3">Code</th><th className="p-3">Discount</th><th className="p-3">Minimum</th><th className="p-3">Uses</th><th className="p-3">Expires</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead><tbody className="divide-y">{rows.map(row => <tr key={row.code}><td className="p-3 font-mono font-semibold">{row.code}</td><td className="p-3">{row.kind === "percent" ? `${row.value}%` : `₹${(row.value / 100).toFixed(2)}`}</td><td className="p-3">₹{(row.minSubtotal / 100).toFixed(2)}</td><td className="p-3">{row.usedCount}{row.usageLimit === null ? "" : ` / ${row.usageLimit}`}</td><td className="p-3">{row.expiresAt ? new Date(row.expiresAt).toLocaleString("en-IN") : "Never"}</td><td className="p-3">{row.isActive ? "Active" : "Inactive"}</td><td className="p-3"><button disabled={saving} type="button" onClick={() => void toggle(row)} className="min-h-11 rounded-lg border px-3 font-semibold">{row.isActive ? "Deactivate" : "Activate"}</button></td></tr>)}</tbody></table>{!rows.length && <p className="p-5 text-sm text-gray-500">No coupons yet.</p>}</div>}</div>;
}
