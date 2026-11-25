"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useParams, useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/lib/auth";
import {
  cancelMyOrder,
  fetchOrderById,
  statusColor,
  updateOrderStatus,
  startPayment,
  confirmPayment,
  issueInvoice,
  downloadInvoice,
  fetchShipment,
  createShipment,
  recordAwb,
  fetchOrderNotifications,
  type OrderNotification,
  type Shipment,
  type Order,
  type OrderStatus,
} from "@/lib/orders";
import { toRupees } from "@/lib/products";
import { useToast } from "@/lib/toast";

const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["processing", "cancelled"],
  processing: ["cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: ["pending"],
};

export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-gray-400 animate-pulse">
          Loading order…
        </div>
      }
    >
      <OrderDetailContent />
    </Suspense>
  );
}

function OrderDetailContent() {
  const { id } = useParams<{ id: string }>();
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const { success, error: toastError } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [updating, setUpdating] = useState(false);
  const [checkoutReady, setCheckoutReady] = useState(false);
  const [paying, setPaying] = useState(false);
  const [buyerStateCode, setBuyerStateCode] = useState("");
  const [buyerStateName, setBuyerStateName] = useState("");
  const [buyerGstin, setBuyerGstin] = useState("");
  const [invoiceBusy, setInvoiceBusy] = useState(false);
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [notifications, setNotifications] = useState<OrderNotification[]>([]);
  const [shipmentBusy, setShipmentBusy] = useState(false);
  const [shipmentCity, setShipmentCity] = useState("");
  const [shipmentState, setShipmentState] = useState("");
  const [shipmentPin, setShipmentPin] = useState("");
  const [weightKg, setWeightKg] = useState("1");
  const [lengthCm, setLengthCm] = useState("10");
  const [breadthCm, setBreadthCm] = useState("10");
  const [heightCm, setHeightCm] = useState("10");
  const [awb, setAwb] = useState("");

  const onCreateShipment = async () => {
    if (!order) return;
    setShipmentBusy(true);
    try {
      const created = await createShipment(order.id, { city: shipmentCity.trim(), state: shipmentState.trim(), pincode: shipmentPin.trim(), weightKg: Number(weightKg), lengthCm: Number(lengthCm), breadthCm: Number(breadthCm), heightCm: Number(heightCm) });
      setShipment(created);
      success("Shipment created in Shiprocket. Assign the courier and AWB there.");
    } catch (cause) {
      toastError(cause instanceof Error ? cause.message : "Could not create shipment");
      setShipment(await fetchShipment(order.id).catch(() => null));
    } finally { setShipmentBusy(false); }
  };

  const onRecordAwb = async () => {
    if (!order) return;
    setShipmentBusy(true);
    try {
      setShipment(await recordAwb(order.id, awb.trim()));
      setOrder(await fetchOrderById(order.id));
      success("AWB saved; order marked shipped");
    } catch (cause) { toastError(cause instanceof Error ? cause.message : "Could not save AWB"); }
    finally { setShipmentBusy(false); }
  };

  const onIssueInvoice = async () => {
    if (!order) return;
    setInvoiceBusy(true);
    try {
      const result = await issueInvoice(order.id, buyerStateCode, buyerStateName.trim(), buyerGstin.trim().toUpperCase() || undefined);
      success(`Invoice ${result.data.number} issued`);
    } catch (cause) { toastError(cause instanceof Error ? cause.message : "Could not issue invoice"); }
    finally { setInvoiceBusy(false); }
  };

  const onDownloadInvoice = async () => {
    if (!order) return;
    try { await downloadInvoice(order.id); }
    catch (cause) { toastError(cause instanceof Error ? cause.message : "Invoice unavailable"); }
  };

  const onPay = async () => {
    if (!order || !checkoutReady) return;
    setPaying(true);
    try {
      const payment = await startPayment(order.id);
      const Razorpay = (window as Window & { Razorpay?: new (options: Record<string, unknown>) => { open: () => void } }).Razorpay;
      if (!Razorpay) throw new Error("Payment checkout did not load. Please retry.");
      new Razorpay({
        key: payment.keyId,
        amount: payment.amount,
        currency: payment.currency,
        order_id: payment.gatewayOrderId,
        name: "Oltimo",
        description: `Order ${order.id.slice(0, 8)}`,
        handler: async (result: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            const confirmed = await confirmPayment(order.id, result);
            setOrder(confirmed);
            if (confirmed.paymentStatus === "refund_required") toastError("This order was cancelled while payment completed. Contact support for a refund review.");
            else success("Payment confirmed");
          } catch (cause) { toastError(cause instanceof Error ? cause.message : "Payment confirmation pending. Please contact support before retrying."); }
          finally { setPaying(false); }
        },
        modal: { ondismiss: () => setPaying(false) },
      }).open();
    } catch (cause) {
      setPaying(false);
      toastError(cause instanceof Error ? cause.message : "Could not start payment");
    }
  };

  const load = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setErr("");

    try {
      const data = await fetchOrderById(id);
      setOrder(data);
      setShipment(await fetchShipment(id).catch(() => null));
      if (user?.role === "admin") setNotifications(await fetchOrderNotifications(id).catch(() => []));
      setShipmentPin(data.shippingAddress.match(/([1-9]\d{5})\s*$/)?.[1] ?? "");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Order not found");
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace(`/login?next=/orders/${id}`);
      return;
    }

    if (user) {
      void Promise.resolve().then(load);
    }
  }, [user, isLoading, load, router, id]);

  const onStatus = async (status: OrderStatus) => {
    if (!order) return;

    if (status === "cancelled" && !confirm("Cancel this order?")) {
      return;
    }

    setUpdating(true);

    try {
      const updated = await updateOrderStatus(order.id, status);
      setOrder(updated);
      if (user?.role === "admin") setNotifications(await fetchOrderNotifications(order.id).catch(() => []));
      success(`Status updated to ${status}`);
    } catch (e: unknown) {
      toastError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setUpdating(false);
    }
  };

  const onCancel = async () => {
    if (!order) return;
    if (!confirm("Cancel this order? This can't be undone.")) return;
    setUpdating(true);
    try {
      setOrder(await cancelMyOrder(order.id));
      success("Order cancelled");
    } catch (e: unknown) {
      toastError(e instanceof Error ? e.message : "Could not cancel the order");
    } finally {
      setUpdating(false);
    }
  };

  const backHref =
    user?.role === "admin" ? "/dashboard/admin" : "/dashboard/customer";

  if (isLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400 animate-pulse">
        Loading order…
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" onReady={() => setCheckoutReady(true)} />
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-3xl mx-auto w-full px-4 py-10">
        <Link
          href={backHref}
          className="text-sm text-amber-600 font-medium hover:underline mb-6 inline-block"
        >
          ← Back to dashboard
        </Link>

        {err || !order ? (
          <div className="bg-white rounded-2xl border p-10 text-center text-gray-500">
            {err || "Order not found"}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <div className="flex flex-wrap justify-between gap-3 mb-4">
                <div>
                  <h1 className="text-xl font-bold text-gray-900">Order</h1>

                  <p className="font-mono text-xs text-gray-400 mt-1 break-all">
                    {order.id}
                  </p>

                  <p className="text-sm text-gray-500 mt-1">
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>

                <span
                  className={`h-fit px-3 py-1 rounded-full text-xs font-medium capitalize ${statusColor(order.status)}`}
                >
                  {order.status}
                </span>
              </div>

              {user?.role === "admin" && (
                <div className="mb-4">
                  <label className="text-xs text-gray-500">
                    Update status
                  </label>

                  <select
                    disabled={updating}
                    value={order.status}
                    onChange={(e) =>
                      onStatus(e.target.value as OrderStatus)
                    }
                    className="mt-1 block w-full sm:w-48 text-sm rounded-xl border border-gray-300 px-3 py-2 bg-white"
                  >
                    {[order.status, ...NEXT_STATUS[order.status]].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mb-4 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm">
                <p className="font-semibold">Payment: {order.paymentMethod === "cod" ? "Cash on delivery" : order.paymentMethod === "online" ? "Online" : "Manual confirmation"}</p>
                <p className="mt-1">{order.paymentStatus === "paid" ? `Paid${order.paidAt ? ` on ${new Date(order.paidAt).toLocaleString("en-IN")}` : ""}` : order.paymentStatus === "refund_required" ? "Refund review required — contact support" : "Payment pending"}</p>
                {order.paymentMethod === "online" && order.paymentStatus !== "paid" && order.status !== "cancelled" && <button type="button" onClick={onPay} disabled={!checkoutReady || paying} className="btn-primary mt-3 rounded-lg px-4 py-2 disabled:opacity-50">{paying ? "Opening payment…" : checkoutReady ? "Pay securely" : "Loading payment…"}</button>}
              </div>
              <div className="mb-4 rounded-xl border border-gray-200 p-4 text-sm">
                <p className="font-semibold">GST invoice</p>
                <button type="button" onClick={onDownloadInvoice} className="mt-2 font-semibold text-amber-700 underline">Download invoice</button>
                {user?.role === "admin" && <div className="mt-3 flex flex-wrap items-end gap-2">
                  <label>Destination state code<input value={buyerStateCode} onChange={e => setBuyerStateCode(e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="e.g. 07" className="mt-1 block w-24 rounded-lg border p-2" /></label>
                  <label>Destination state<input value={buyerStateName} onChange={e => setBuyerStateName(e.target.value)} placeholder="State name" className="mt-1 block w-40 rounded-lg border p-2" /></label>
                  <label>Buyer GSTIN (optional)<input value={buyerGstin} onChange={e => setBuyerGstin(e.target.value.toUpperCase())} maxLength={15} className="mt-1 block w-52 rounded-lg border p-2" /></label>
                  <button type="button" onClick={onIssueInvoice} disabled={invoiceBusy || buyerStateCode.length !== 2 || !buyerStateName.trim()} className="rounded-lg bg-amber-500 px-3 py-2 font-semibold text-white disabled:opacity-50">{invoiceBusy ? "Issuing…" : "Issue invoice"}</button>
                </div>}
              </div>
              {user?.role === "admin" && <div className="mb-4 rounded-xl border border-gray-200 p-4 text-sm">
                <p className="font-semibold">Order notifications</p>
                {notifications.length ? <ul className="mt-2 space-y-1">{notifications.map((item, index) => <li key={`${item.channel}-${item.eventKey}-${index}`}>{item.channel}: {item.eventKey} — {item.status}{item.sentAt ? ` at ${new Date(item.sentAt).toLocaleString("en-IN")}` : ""}{item.lastError ? ` (${item.lastError})` : ""}</li>)}</ul> : <p className="mt-1">No notification events recorded.</p>}
              </div>}
              <div className="mb-4 rounded-xl border border-gray-200 p-4 text-sm">
                <p className="font-semibold">Shipping</p>
                {shipment ? <p className="mt-1">Shiprocket: {shipment.status}{shipment.shiprocketShipmentId ? ` · shipment ${shipment.shiprocketShipmentId}` : ""}{shipment.awbCode ? ` · AWB ${shipment.awbCode}` : ""}{shipment.providerMessage ? ` · ${shipment.providerMessage}` : ""}</p> : <p className="mt-1">Shipment not created yet.</p>}
                {user?.role === "admin" && order.status === "processing" && !shipment && <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <input aria-label="Destination city" value={shipmentCity} onChange={e => setShipmentCity(e.target.value)} placeholder="City" className="rounded-lg border p-2" />
                  <input aria-label="Destination state" value={shipmentState} onChange={e => setShipmentState(e.target.value)} placeholder="State" className="rounded-lg border p-2" />
                  <input aria-label="Destination PIN" value={shipmentPin} onChange={e => setShipmentPin(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="PIN" className="rounded-lg border p-2" />
                  <input aria-label="Parcel weight kilograms" type="number" min="0.01" step="0.01" value={weightKg} onChange={e => setWeightKg(e.target.value)} placeholder="Weight kg" className="rounded-lg border p-2" />
                  <input aria-label="Parcel length centimeters" type="number" min="1" value={lengthCm} onChange={e => setLengthCm(e.target.value)} placeholder="Length cm" className="rounded-lg border p-2" />
                  <input aria-label="Parcel breadth centimeters" type="number" min="1" value={breadthCm} onChange={e => setBreadthCm(e.target.value)} placeholder="Breadth cm" className="rounded-lg border p-2" />
                  <input aria-label="Parcel height centimeters" type="number" min="1" value={heightCm} onChange={e => setHeightCm(e.target.value)} placeholder="Height cm" className="rounded-lg border p-2" />
                  <button type="button" onClick={onCreateShipment} disabled={shipmentBusy} className="rounded-lg bg-amber-500 px-3 py-2 font-semibold text-white disabled:opacity-50">{shipmentBusy ? "Creating…" : "Create in Shiprocket"}</button>
                </div>}
                {user?.role === "admin" && shipment?.status === "created" && <div className="mt-3 flex gap-2"><input value={awb} onChange={e => setAwb(e.target.value)} placeholder="AWB from Shiprocket" className="rounded-lg border p-2" /><button type="button" onClick={onRecordAwb} disabled={shipmentBusy} className="rounded-lg bg-amber-500 px-3 py-2 font-semibold text-white disabled:opacity-50">Save AWB and mark shipped</button></div>}
              </div>

              {user?.role !== "admin" && order.status === "pending" && order.paymentStatus !== "paid" && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                  <p className="text-sm text-amber-900">
                    Changed your mind? You can cancel until we start processing the order.
                  </p>
                  <button
                    type="button"
                    onClick={onCancel}
                    disabled={updating}
                    className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {updating ? "Cancelling…" : "Cancel order"}
                  </button>
                </div>
              )}

              <h2 className="text-sm font-semibold text-gray-700 mb-2">
                Shipping
              </h2>

              <p className="text-sm text-gray-800">{order.shippingName}</p>
              <p className="text-sm text-gray-600">{order.shippingPhone}</p>

              <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">
                {order.shippingAddress}
              </p>

              {order.notes && (
                <p className="text-sm text-gray-500 mt-2 italic">
                  Note: {order.notes}
                </p>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-gray-700 mb-3">
                Items
              </h2>

              <ul className="divide-y divide-gray-100">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="py-3 flex justify-between gap-4 text-sm"
                  >
                    <div>
                      <div className="font-medium text-gray-900">
                        {item.productName}
                      </div>

                      <div className="text-gray-500">
                        {item.variantName} × {item.quantity}
                      </div>
                    </div>

                    <div className="font-semibold text-gray-900 shrink-0">
                      ₹{toRupees(item.lineTotal).toLocaleString()}
                    </div>
                  </li>
                ))}
              </ul>

              <div className="border-t border-gray-100 pt-3 mt-2 flex justify-between font-bold text-gray-900">
                <span>Total</span>
                <span>₹{toRupees(order.total).toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
