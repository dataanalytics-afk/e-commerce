"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { fetchGuestOrder, downloadInvoice, type Order } from "@/lib/orders";
import { toRupees } from "@/lib/products";
import { errorMessage } from "@/lib/api";

export default function GuestOrderPage() {
  return <Suspense fallback={<div className="min-h-screen p-8">Loading order…</div>}><GuestOrderContent /></Suspense>;
}

function GuestOrderContent() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [invoiceError, setInvoiceError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    fetchGuestOrder(id).then(data => { if (!cancelled) setOrder(data); })
      .catch(cause => { if (!cancelled) setError(errorMessage(cause, "Order not found")); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

  return <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--foreground)]">
    <Header />
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
      <Link href="/" className="text-sm font-semibold text-amber-700 underline">← Back to home</Link>
      {loading ? <p className="mt-8">Loading order…</p> : error || !order ? <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-7"><h1 className="text-2xl font-bold">Order unavailable</h1><p className="mt-3 text-sm">{error || "Order not found"}</p></div> : <div className="mt-8 space-y-6">
        <section className="rounded-2xl border border-gray-200 bg-white p-7 dark:bg-[#142238]">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-700">Guest order</p>
          <h1 className="mt-3 text-2xl font-bold">Order received</h1>
          <p className="mt-2 break-all font-mono text-sm">{order.id}</p>
          <p className="mt-4 text-sm">Status: <strong>{order.status}</strong>. Payment: cash on delivery. Shipping and final charges are confirmed before dispatch.</p>
          <p className="mt-2 text-xs">Keep this browser to view the order again.</p>
          <button type="button" onClick={() => { setInvoiceError(""); void downloadInvoice(order.id, true).catch(cause => setInvoiceError(errorMessage(cause, "Invoice unavailable"))); }} className="mt-4 text-sm font-semibold text-amber-700 underline">Download invoice when issued</button>
          {invoiceError && <p role="alert" className="mt-2 text-sm text-red-700">{invoiceError}</p>}
        </section>
        <section className="rounded-2xl border border-gray-200 bg-white p-7 dark:bg-[#142238]">
          <h2 className="text-xl font-bold">Items</h2>
          <ul className="mt-4 divide-y divide-gray-100">{order.items.map(item => <li key={item.id} className="flex justify-between gap-4 py-3 text-sm"><span>{item.productName} · {item.variantName} × {item.quantity}</span><span>₹{toRupees(item.lineTotal).toLocaleString("en-IN")}</span></li>)}</ul>
          <p className="mt-4 flex justify-between border-t border-gray-200 pt-4 font-bold"><span>Items total</span><span>₹{toRupees(order.total).toLocaleString("en-IN")}</span></p>
        </section>
        <section className="rounded-2xl border border-gray-200 bg-white p-7 dark:bg-[#142238]"><h2 className="text-xl font-bold">Delivery address</h2><p className="mt-3 text-sm">{order.shippingName} · {order.shippingPhone}</p><p className="mt-1 text-sm">{order.shippingAddress}</p></section>
      </div>}
    </main>
    <Footer />
  </div>;
}
