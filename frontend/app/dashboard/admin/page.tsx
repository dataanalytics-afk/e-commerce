"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import ProductsManager from "@/components/admin/ProductsManager";
import OrdersManager from "@/components/admin/OrdersManager";
import CategoriesManager from "@/components/admin/CategoriesManager";
import AdminOverview from "@/components/admin/AdminOverview";
import InventoryManager from "@/components/admin/InventoryManager";
import CustomersManager from "@/components/admin/CustomersManager";
import ShipmentsManager from "@/components/admin/ShipmentsManager";
import CouponsManager from "@/components/admin/CouponsManager";
import EnquiriesManager from "@/components/admin/EnquiriesManager";
import AuditManager from "@/components/admin/AuditManager";

type Tab = "overview" | "orders" | "products" | "categories" | "inventory" | "customers" | "shipments" | "coupons" | "enquiries" | "activity";

const NAV: { key: Tab; label: string; icon: string }[] = [
  { key: "inventory", label: "Inventory", icon: "▤" },
  { key: "customers", label: "Customers", icon: "♙" },
  { key: "shipments", label: "Shipments", icon: "⇥" },
  { key: "coupons", label: "Coupons", icon: "%" },
  { key: "enquiries", label: "Enquiries", icon: "✉" },
  { key: "activity", label: "Activity", icon: "◷" },
  { key: "overview", label: "Overview", icon: "📊" },
  { key: "products", label: "Products", icon: "📦" },
  { key: "categories", label: "Categories", icon: "🏷️" },
  { key: "orders", label: "Orders", icon: "🛒" },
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
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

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

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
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

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3">
          <button
            type="button"
            className="lg:hidden p-2 text-gray-600"
            onClick={() => setSidebarOpen(true)}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900 capitalize">{tab}</h1>
            <p className="text-xs text-gray-500">{user.email}</p>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">
          {tab === "overview" && <AdminOverview />}
          {tab === "products" && <ProductsManager />}
          {tab === "categories" && <CategoriesManager />}
          {tab === "orders" && <OrdersManager />}
          {tab === "inventory" && <InventoryManager />}
          {tab === "customers" && <CustomersManager />}
          {tab === "shipments" && <ShipmentsManager />}
          {tab === "coupons" && <CouponsManager />}
          {tab === "enquiries" && <EnquiriesManager />}
          {tab === "activity" && <AuditManager />}
        </main>
      </div>
    </div>
  );
}
