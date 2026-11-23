"use client";

import { errorMessage } from "@/lib/api";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  fetchAllOrders,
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

export default function OrdersManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState<string | null>(null);
  const { success, error: toastError } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setOrders(await fetchAllOrders());
    } catch (err) {
      setError(errorMessage(err, "Failed to load orders"));
    } finally {
      setLoading(false);
    }
  }, []);

  // first load runs after mount (state is only set from the async callback)
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const onStatus = async (id: string, status: OrderStatus) => {
    if (status === "cancelled" && !confirm("Cancel this order?")) return;

    setUpdating(id);
    try {
      await updateOrderStatus(id, status);
      success(`Order status → ${status}`);
      await load();
    } catch (err) {
      toastError(errorMessage(err, "Update failed"));
    } finally {
      setUpdating(null);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-gray-400 animate-pulse">
        Loading orders…
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-lg text-gray-900">
          Orders{" "}
          <span className="text-sm font-normal text-gray-500">
            ({orders.length})
          </span>
        </h2>
        <button
          type="button"
          onClick={load}
          className="text-sm text-amber-600 font-medium hover:underline"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border px-6 py-12 text-center text-gray-400">
          No orders yet.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <div
              key={o.id}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm"
            >
              <div className="flex flex-wrap justify-between gap-3 mb-3">
                <div>
                  <Link
                    href={`/orders/${o.id}`}
                    className="font-mono text-xs text-amber-600 hover:underline break-all"
                  >
                    {o.id}
                  </Link>
                  <div className="text-sm text-gray-600 mt-0.5">
                    {new Date(o.createdAt).toLocaleString()} · {o.shippingName} ·{" "}
                    {o.shippingPhone}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5 line-clamp-1">
                    {o.shippingAddress}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${statusColor(o.status)}`}
                  >
                    {o.status}
                  </span>
                  <select
                    disabled={updating === o.id}
                    value={o.status}
                    onChange={(e) =>
                      onStatus(o.id, e.target.value as OrderStatus)
                    }
                    className="text-sm rounded-lg border border-gray-300 px-2 py-1.5 bg-white"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <ul className="text-sm text-gray-700 space-y-1 mb-2">
                {o.items.map((item) => (
                  <li key={item.id}>
                    {item.productName} ({item.variantName}) × {item.quantity} — ₹
                    {toRupees(item.lineTotal).toLocaleString()}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-gray-900">
                  Total ₹{toRupees(o.total).toLocaleString()}
                </div>
                <Link
                  href={`/orders/${o.id}`}
                  className="text-xs text-amber-600 font-medium hover:underline"
                >
                  View details →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}