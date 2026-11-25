"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { fetchAllOrders, type Order } from "@/lib/orders";
import { fetchAdminOverview, type AdminOverviewData } from "@/lib/admin";
import { toRupees } from "@/lib/products";
import { errorMessage } from "@/lib/api";

const money = (paise: number) => `₹${toRupees(paise).toLocaleString("en-IN")}`;

export default function AdminOverview() {
  const [summary, setSummary] = useState<AdminOverviewData | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [data, recent] = await Promise.all([fetchAdminOverview(), fetchAllOrders()]);
      setSummary(data); setOrders(recent.slice(0, 8));
    } catch (cause) { setError(errorMessage(cause, "Could not load the overview")); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  if (loading) return <p className="rounded-2xl border bg-white p-8 text-sm" role="status">Loading sales overview…</p>;
  if (!summary) return <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">{error || "Overview unavailable"}</p>;
  const cards = [
    { label: "Captured online payments", value: money(summary.capturedOnlinePaise), note: "Verified Razorpay captures" },
    { label: "Delivered COD order value", value: money(summary.deliveredCodValuePaise), note: "Cash collection is not verified here" },
    { label: "Orders awaiting action", value: String(summary.pending), note: `${summary.orders} orders overall` },
    { label: "New dealer enquiries", value: String(summary.newEnquiries), note: "Website enquiry inbox" },
  ];
  const max = Math.max(1, ...summary.dailyOnlinePaid.map(day => day.valuePaise));
  return <div className="mx-auto max-w-6xl space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-bold text-gray-900">Store overview</h2><p className="mt-1 text-sm text-gray-600">Payment totals distinguish captured online sales from COD order value.</p></div><button type="button" onClick={() => void load()} className="min-h-11 rounded-lg border border-gray-300 px-4 text-sm font-semibold">Refresh</button></div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(card => <div key={card.label} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{card.label}</p><p className="mt-3 text-2xl font-bold text-gray-900">{card.value}</p><p className="mt-2 text-xs text-gray-500">{card.note}</p></div>)}</div>
    <div className="grid gap-3 sm:grid-cols-4">{[{ label: "Products", value: summary.products }, { label: "Customers", value: summary.customers }, { label: "Low stock variants", value: summary.lowStockVariants }, { label: "Shipments needing review", value: summary.shipmentReviews }].map(card => <div key={card.label} className="rounded-xl border border-gray-200 bg-white p-4"><p className="text-xs text-gray-500">{card.label}</p><p className="mt-1 text-xl font-bold">{card.value}</p></div>)}</div>
    <section className="rounded-2xl border border-gray-200 bg-white p-5"><h3 className="font-semibold">Captured online payments · last 14 days</h3>{summary.dailyOnlinePaid.length ? <div className="mt-5 flex h-44 items-end gap-2 overflow-x-auto" role="img" aria-label="Daily captured online payments">{summary.dailyOnlinePaid.map(day => <div key={day.day} className="flex min-w-12 flex-1 flex-col items-center gap-2"><span className="text-[10px] font-semibold text-gray-600">{money(day.valuePaise)}</span><div className="w-full rounded-t bg-amber-500" style={{ height: `${Math.max(5, day.valuePaise / max * 110)}px` }} /><span className="text-[10px] text-gray-500">{day.day.slice(5)}</span></div>)}</div> : <p className="mt-4 text-sm text-gray-500">No captured online payments in this period.</p>}</section>
    <section className="rounded-2xl border border-gray-200 bg-white p-5"><h3 className="font-semibold">Recent orders</h3>{orders.length ? <ul className="mt-4 divide-y divide-gray-100">{orders.map(order => <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><div><Link href={`/orders/${order.id}`} className="font-semibold text-amber-700 underline">{order.id.slice(0, 8)}</Link><span className="ml-2 text-gray-600">{order.shippingName}</span><p className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleString("en-IN")} · {order.status} · {order.paymentStatus}</p></div><span className="font-semibold">{money(order.total)}</span></li>)}</ul> : <p className="mt-4 text-sm text-gray-500">No orders yet.</p>}</section>
  </div>;
}
