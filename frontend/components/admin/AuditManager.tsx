"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchAdminAudit, type AuditRow } from "@/lib/admin";
import { errorMessage } from "@/lib/api";

export default function AuditManager() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => { setLoading(true); setError(""); try { setRows(await fetchAdminAudit()); } catch (cause) { setError(errorMessage(cause, "Could not load audit history")); } finally { setLoading(false); } }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  return <div className="mx-auto max-w-6xl space-y-5"><div className="flex justify-between gap-3"><div><h2 className="text-xl font-bold">Admin activity</h2><p className="mt-1 text-sm text-gray-600">Recent successful changes. Request bodies and passwords are never stored here.</p></div><button type="button" onClick={() => void load()} className="min-h-11 rounded-lg border px-4 text-sm font-semibold">Refresh</button></div>{error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{loading ? <p className="rounded-xl border bg-white p-6 text-sm">Loading activity…</p> : <ul className="divide-y divide-[var(--border)] rounded-2xl border bg-white">{rows.map(row => <li key={row.id} className="p-4 text-sm"><p className="font-semibold">{row.action}</p><p className="mt-1 break-all text-xs text-gray-600">{row.target}</p><p className="mt-1 text-xs text-gray-500">{row.actorEmail || "Deleted account"} · {new Date(row.createdAt).toLocaleString("en-IN")}</p>{Object.keys(row.details).length > 0 && <p className="mt-1 text-xs text-gray-600">{Object.entries(row.details).map(([key, value]) => `${key}: ${value}`).join(" · ")}</p>}</li>)}{!rows.length && <li className="p-6 text-sm text-gray-500">No activity recorded yet.</li>}</ul>}</div>;
}
