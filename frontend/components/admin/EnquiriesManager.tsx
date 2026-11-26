"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchEnquiries, updateEnquiry, type Enquiry, type EnquiryInbox } from "@/lib/admin";
import { errorMessage } from "@/lib/api";

export default function EnquiriesManager() {
  const [inbox, setInbox] = useState<EnquiryInbox | null>(null);
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<Enquiry | null>(null);
  const [notes, setNotes] = useState("");
  const [nextStatus, setNextStatus] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const load = useCallback(async () => { setError(""); try { setInbox(await fetchEnquiries(status)); } catch (cause) { setError(errorMessage(cause, "Could not load enquiries")); } }, [status]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  const save = async () => { if (!editing) return; setSaving(true); setError(""); try { await updateEnquiry(editing.id, { status: nextStatus, notes }); setEditing(null); await load(); } catch (cause) { setError(errorMessage(cause, "Could not update enquiry")); } finally { setSaving(false); } };
  return <div className="mx-auto max-w-6xl space-y-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-bold">Enquiries</h2><p className="mt-1 text-sm text-gray-600">Bulk orders, dealership requests and contact messages.</p></div><button type="button" onClick={() => void load()} className="min-h-11 rounded-lg border px-4 text-sm">Refresh</button></div>
    <label className="block max-w-xs text-sm">Status<select value={status} onChange={event => setStatus(event.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border px-3"><option value="">All statuses</option>{inbox?.statuses.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {!inbox ? <p>Loading enquiries…</p> : <div className="space-y-3">{inbox.rows.map(row => <article key={row.id} className="rounded-2xl border bg-white p-5"><div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-semibold">{row.name} <span className="text-sm font-normal text-gray-500">{row.company || ""}</span></h3><p className="mt-1 text-sm text-gray-600">{row.type} · {row.city || "City unknown"} · {new Date(row.createdAt).toLocaleString("en-IN")}</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{row.status}</span></div><p className="mt-2 text-sm">{row.product || "General enquiry"}{row.quantity ? ` · ${row.quantity}` : ""}</p>{row.message && <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">{row.message}</p>}<p className="mt-2 text-sm"><a href={`tel:${row.phone}`} className="text-amber-700 underline">{row.phone}</a>{row.email && <> · <a href={`mailto:${row.email}`} className="text-amber-700 underline">{row.email}</a></>}</p>{row.notes && <p className="mt-2 rounded-lg bg-gray-50 p-3 text-sm">Notes: {row.notes}</p>}<button type="button" onClick={() => { setEditing(row); setNotes(row.notes || ""); setNextStatus(row.status); }} className="mt-3 min-h-11 rounded-lg border px-4 text-sm font-semibold">Update</button></article>)}{!inbox.rows.length && <p className="rounded-xl border bg-white p-6 text-sm text-gray-500">No enquiries found.</p>}</div>}
    {editing && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><h3 className="font-semibold">Update {editing.name}</h3><label className="mt-3 block text-sm">Status<select value={nextStatus} onChange={event => setNextStatus(event.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border px-3">{inbox?.statuses.map(value => <option key={value} value={value}>{value}</option>)}</select></label><label className="mt-3 block text-sm">Internal notes<textarea value={notes} onChange={event => setNotes(event.target.value)} maxLength={4000} rows={4} className="mt-1 block w-full rounded-lg border p-3" /></label><div className="mt-3 flex gap-3"><button disabled={saving} type="button" onClick={() => void save()} className="min-h-11 rounded-full bg-amber-500 px-4 font-semibold text-white">Save</button><button type="button" onClick={() => setEditing(null)} className="min-h-11 rounded-lg border px-4">Cancel</button></div></div>}</div>;
}
