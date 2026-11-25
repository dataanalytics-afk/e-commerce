"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { fetchMyOrders, statusColor, type Order } from "@/lib/orders";
import { toRupees } from "@/lib/products";
import { useCart } from "@/lib/cart";

export default function CustomerDashboard() {
  const { user, isLoading, logout } = useAuth();
  const { count } = useCart();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "customer")) {
      router.replace("/login");
    }
  }, [user, isLoading, router]);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const data = await fetchMyOrders();
      setOrders(data);
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "customer") void Promise.resolve().then(loadOrders);
  }, [user, loadOrders]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-gray-400">Loading…</div>
      </div>
    );
  }

  const displayName = user.firstName
    ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}`
    : user.email;

  const totalSpent = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((s, o) => s + o.total, 0);

  const pending = orders.filter(
    (o) => o.status === "pending" || o.status === "processing",
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                Welcome, {displayName}
              </h1>
              <p className="text-gray-500 mt-1">{user.email}</p>
            </div>
            <div className="flex gap-2">
              <Link
                href="/checkout"
                className="px-4 py-2 rounded-xl bg-amber-500 text-white text-sm font-medium hover:bg-amber-600"
              >
                Cart ({count})
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push("/");
                }}
                className="px-4 py-2 rounded-xl border border-gray-300 text-sm text-gray-600 hover:bg-gray-100"
              >
                Logout
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <div className="text-sm text-gray-500 mb-1">Total Orders</div>
              <div className="text-3xl font-bold text-gray-900">{orders.length}</div>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <div className="text-sm text-gray-500 mb-1">Pending</div>
              <div className="text-3xl font-bold text-amber-600">{pending}</div>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <div className="text-sm text-gray-500 mb-1">Total Spent</div>
              <div className="text-3xl font-bold text-gray-900">
                ₹{toRupees(totalSpent).toLocaleString()}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h2 className="font-semibold text-gray-900">Your orders</h2>
              <button
                type="button"
                onClick={loadOrders}
                className="text-xs text-amber-600 font-medium hover:underline"
              >
                Refresh
              </button>
            </div>

            {loadingOrders ? (
              <div className="p-10 text-center text-gray-400 animate-pulse">
                Loading orders…
              </div>
            ) : orders.length === 0 ? (
              <div className="p-10 text-center text-gray-400">
                No orders yet.{" "}
                <Link href="/shop" className="text-amber-600 font-medium">
                  Shop now
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {orders.map((o) => (
                  <Link
                    key={o.id}
                    href={`/orders/${o.id}`}
                    className="block px-6 py-4 hover:bg-gray-50 transition"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div>
                        <span className="font-mono text-xs text-gray-400">
                          {o.id.slice(0, 8)}…
                        </span>
                        <span className="mx-2 text-gray-300">·</span>
                        <span className="text-sm text-gray-600">
                          {new Date(o.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${statusColor(o.status)}`}
                      >
                        {o.status}
                      </span>
                    </div>
                    <ul className="text-sm text-gray-700 space-y-1 mb-2">
                      {o.items.map((item) => (
                        <li key={item.id}>
                          {item.productName} ({item.variantName}) × {item.quantity}
                        </li>
                      ))}
                    </ul>
                    <div className="text-sm font-semibold text-gray-900">
                      ₹{toRupees(o.total).toLocaleString()}
                    </div>
                    <p className="text-xs text-amber-600 mt-2 font-medium">
                      View details →
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="mt-8">
            <Link
              href="/shop"
              className="inline-flex px-5 py-2.5 rounded-xl bg-gray-900 text-white text-sm font-medium hover:bg-gray-800"
            >
              Continue shopping
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
