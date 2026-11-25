"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { fetchAdminShipments, type AdminShipment } from "@/lib/admin";
import { errorMessage } from "@/lib/api";

export default function ShipmentsManager() {
  const [rows, setRows] = useState<AdminShipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => { setLoading(true); setError(""); try { setRows(await fetchAdminShipments()); } catch (cause) { setError(errorMessage(cause, "Could not load shipments")); } finally { setLoading(false); } }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  return <div className="mx-auto max-w-6xl space-y-5"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-xl font-bold">Shipments</h2><p className="mt-1 text-sm text-gray-600">Create shipments and record AWBs from each order page. Review ambiguous provider responses in Shiprocket before retrying.</p></div><button type="button" onClick={() => void load()} className="min-h-11 rounded-lg border px-4 text-sm font-semibold">Refresh</button></div>{error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{loading ? <p className="rounded-xl border bg-white p-6 text-sm">Loading shipments…</p> : <div className="space-y-3">{rows.map(row => <article key={row.orderId} className={`rounded-2xl border bg-white p-5 ${row.shipmentStatus === "review" ? "border-red-300" : "border-gray-200"}`}><div className="flex flex-wrap items-start justify-between gap-2"><div><Link href={`/orders/${row.orderId}`} className="font-semibold text-amber-700 underline">Order {row.orderId.slice(0, 8)}</Link><p className="mt-1 text-sm text-gray-600">{row.customer} · {new Date(row.createdAt).toLocaleString("en-IN")}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${row.shipmentStatus === "review" ? "bg-red-50 text-red-700" : "bg-gray-100 text-gray-700"}`}>{row.shipmentStatus}</span></div><div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm"><span>Shiprocket shipment: {row.shiprocketShipmentId ?? "Pending"}</span><span>AWB: {row.awbCode || "Not assigned"}</span><span>Order: {row.orderStatus}</span></div>{row.providerMessage && <p className="mt-2 text-xs text-red-700">{row.providerMessage}</p>}</article>)}{!rows.length && <p className="rounded-xl border bg-white p-6 text-sm text-gray-500">No shipments yet.</p>}</div>}</div>;
}
