"use client";

import { errorMessage } from "@/lib/api";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { fetchAllOrders, statusColor, type Order } from "@/lib/orders";
import { fetchCategories, fetchProducts, toRupees } from "@/lib/products";
import { Skeleton } from "@/components/Skeleton";

export default function AdminOverview() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [productCount, setProductCount] = useState(0);
  const [categoryCount, setCategoryCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [ords, prods, cats] = await Promise.all([
        fetchAllOrders(),
        fetchProducts(),
        fetchCategories(),
      ]);
      setOrders(ords);
      setProductCount(prods.length);
      setCategoryCount(cats.length);
    } catch (e) {
      setError(errorMessage(e, "Failed to load overview"));
    } finally {
      setLoading(false);
    }
  }, []);

  // first load runs after mount (state is only set from the async callback)
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const revenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((s, o) => s + o.total, 0);
  const pending = orders.filter(
    (o) => o.status === "pending" || o.status === "processing",
  ).length;
  const recent = orders.slice(0, 8);

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {error && (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Orders", value: String(orders.length) },
          {
            label: "Revenue",
            value: `₹${toRupees(revenue).toLocaleString()}`,
            accent: true,
          },
          { label: "Pending", value: String(pending) },
          { label: "Products", value: String(productCount) },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm"
          >
            <div className="text-sm text-gray-500 mb-1">{card.label}</div>
            <div
              className={`text-2xl font-bold ${
                card.accent ? "text-amber-600" : "text-gray-900"
              }`}
            >
              {card.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <div className="text-sm text-gray-500">Categories</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">
            {categoryCount}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-sm text-gray-500">Quick actions</div>
            <div className="text-sm text-gray-700 mt-1">Manage catalog</div>
          </div>
          <button
            type="button"
            onClick={load}
            className="text-xs text-amber-600 font-medium hover:underline"
          >
            Refresh data
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 font-semibold text-gray-900 flex justify-between">
          <span>Recent orders</span>
        </div>
        {recent.length === 0 ? (
          <div className="px-5 py-10 text-center text-gray-400 text-sm">
            No orders yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recent.map((o) => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <Link
                        href={`/orders/${o.id}`}
                        className="font-mono text-xs text-amber-600 hover:underline"
                      >
                        {o.id.slice(0, 8)}…
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{o.shippingName}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${statusColor(o.status)}`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold">
                      ₹{toRupees(o.total).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}