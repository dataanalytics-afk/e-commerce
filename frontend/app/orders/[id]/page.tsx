"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/lib/auth";
import {
  cancelMyOrder,
  fetchOrderById,
  statusColor,
  updateOrderStatus,
  type Order,
  type OrderStatus,
} from "@/lib/orders";
import { toRupees } from "@/lib/products";
import { useToast } from "@/lib/toast";

const STATUSES: OrderStatus[] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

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

  const load = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setErr("");

    try {
      const data = await fetchOrderById(id);
      setOrder(data);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Order not found");
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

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
      <Header />

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-10">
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
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {user?.role !== "admin" && order.status === "pending" && (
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