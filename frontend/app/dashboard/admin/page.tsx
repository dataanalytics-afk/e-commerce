"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import ProductsManager from "@/components/admin/ProductsManager";
import OrdersManager from "@/components/admin/OrdersManager";

const mockOrders = [
  { id: "ORD-1001", customer: "Rahul Sharma", date: "2026-09-15", status: "Delivered", total: 2499 },
  { id: "ORD-1002", customer: "Priya Patel", date: "2026-10-01", status: "Shipped", total: 3899 },
  { id: "ORD-1003", customer: "Amit Kumar", date: "2026-10-10", status: "Processing", total: 1299 },
  { id: "ORD-1004", customer: "Sneha Reddy", date: "2026-10-12", status: "Processing", total: 4599 },
];

const mockCustomers = [
  { id: "1", name: "Rahul Sharma", email: "rahul@example.com", orders: 3 },
  { id: "2", name: "Priya Patel", email: "priya@example.com", orders: 1 },
  { id: "3", name: "Amit Kumar", email: "amit@example.com", orders: 2 },
  { id: "4", name: "Sneha Reddy", email: "sneha@example.com", orders: 1 },
];

type Tab = "overview" | "orders" | "products" | "customers";

const NAV: { key: Tab; label: string; icon: string }[] = [
  { key: "overview", label: "Overview", icon: "📊" },
  { key: "products", label: "Products", icon: "📦" },
  { key: "orders", label: "Orders", icon: "🛒" },
  { key: "customers", label: "Customers", icon: "👥" },
];

export default function AdminDashboard() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      router.replace("/login");
    }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="animate-pulse text-gray-400">Loading…</div>
      </div>
    );
  }

  const displayName = user.firstName
    ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}`
    : user.email;

  return (
    <div className="min-h-screen flex bg-gray-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-gray-900 text-white flex flex-col transition-transform lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-5 py-5 border-b border-gray-800">
          <Link href="/" className="font-bold text-lg text-amber-400">
            Oltimo Admin
          </Link>
          <p className="text-xs text-gray-400 mt-1 truncate">{displayName}</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setTab(item.key);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                tab === item.key
                  ? "bg-amber-500 text-white"
                  : "text-gray-300 hover:bg-gray-800 hover:text-white"
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-gray-800 space-y-1">
          <Link
            href="/"
            className="block w-full px-3 py-2.5 rounded-xl text-sm text-gray-300 hover:bg-gray-800"
          >
            ← Back to store
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="w-full text-left px-3 py-2.5 rounded-xl text-sm text-red-400 hover:bg-gray-800"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 sm:px-6 py-3 flex items-center gap-3">
          <button
            type="button"
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
            onClick={() => setSidebarOpen(true)}
          >
            <svg className="w-6 h-6 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900 capitalize">{tab}</h1>
            <p className="text-xs text-gray-500">{user.email}</p>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">
          {tab === "overview" && (
            <div className="space-y-6 max-w-5xl">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Orders", value: mockOrders.length },
                  {
                    label: "Revenue",
                    value: `₹${mockOrders.reduce((s, o) => s + o.total, 0).toLocaleString()}`,
                    accent: true,
                  },
                  { label: "Customers", value: mockCustomers.length },
                  { label: "Categories", value: "3+" },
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

              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 font-semibold text-gray-900">
                  Recent orders
                </div>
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
                      {mockOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-gray-50">
                          <td className="px-5 py-3 font-medium text-gray-900">{o.id}</td>
                          <td className="px-5 py-3 text-gray-600">{o.customer}</td>
                          <td className="px-5 py-3">
                            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
                              {o.status}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right font-semibold">
                            ₹{o.total.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === "products" && <ProductsManager />}

       {tab === "orders" && <OrdersManager />}

          {tab === "customers" && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden max-w-3xl">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-gray-500">
                  <tr>
                    <th className="px-6 py-3 font-medium">Name</th>
                    <th className="px-6 py-3 font-medium">Email</th>
                    <th className="px-6 py-3 font-medium text-right">Orders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {mockCustomers.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-6 py-3 font-medium">{c.name}</td>
                      <td className="px-6 py-3 text-gray-600">{c.email}</td>
                      <td className="px-6 py-3 text-right">{c.orders}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}