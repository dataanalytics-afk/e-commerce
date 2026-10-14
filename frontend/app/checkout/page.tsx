"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { placeOrder } from "@/lib/orders";
import { toRupees } from "@/lib/products";

export default function CheckoutPage() {
  const { user, isLoading } = useAuth();
  const { items, totalPaise, clear, setQuantity, removeItem } = useCart();
  const router = useRouter();

  const [shippingName, setShippingName] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (items.length === 0) {
      setError("Cart is empty");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await placeOrder({
        shippingName: shippingName.trim(),
        shippingPhone: shippingPhone.trim(),
        shippingAddress: shippingAddress.trim(),
        notes: notes.trim() || undefined,
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      });
      clear();
      router.push("/dashboard/customer");
    } catch (err: any) {
      setError(err.message || "Failed to place order");
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Checkout</h1>

        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border p-10 text-center text-gray-500">
            Your cart is empty.{" "}
            <Link href="/#products" className="text-amber-600 font-medium">
              Browse products
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-5 gap-8">
            <div className="lg:col-span-3 space-y-4">
              <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
                <h2 className="font-semibold text-gray-900">Cart</h2>
                {items.map((item) => (
                  <div
                    key={item.variantId}
                    className="flex gap-3 items-center border-b border-gray-100 pb-3 last:border-0"
                  >
                    <div className="w-14 h-14 rounded-lg bg-gray-100 overflow-hidden shrink-0">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-gray-900 truncate">
                        {item.productName}
                      </div>
                      <div className="text-xs text-gray-500">{item.variantName}</div>
                      <div className="text-sm text-amber-600 font-semibold">
                        ₹{toRupees(item.unitPrice).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          setQuantity(
                            item.variantId,
                            parseInt(e.target.value, 10) || 1,
                          )
                        }
                        className="w-14 px-2 py-1 rounded-lg border text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        className="text-xs text-red-500"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
                <div className="text-right font-bold text-gray-900 pt-2">
                  Total: ₹{toRupees(totalPaise).toLocaleString()}
                </div>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-5 space-y-4 h-fit"
            >
              <h2 className="font-semibold text-gray-900">Shipping</h2>
              {!user && (
                <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  Please{" "}
                  <Link href="/login" className="font-semibold underline">
                    log in
                  </Link>{" "}
                  to place an order.
                </p>
              )}
              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}
              <div>
                <label className="text-xs text-gray-500">Full name</label>
                <input
                  required
                  value={shippingName}
                  onChange={(e) => setShippingName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-300 outline-none focus:ring-2 focus:ring-amber-500"
                  defaultValue={user?.firstName}
                />
              </div>
              <div>
                <label className="text-xs text-gray-500">Phone</label>
                <input
                  required
                  value={shippingPhone}
                  onChange={(e) => setShippingPhone(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-300 outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500">Address</label>
                <textarea
                  required
                  rows={3}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-300 outline-none focus:ring-2 focus:ring-amber-500 resize-none"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500">Notes (optional)</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-300 outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <button
                type="submit"
                disabled={submitting || !user}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-semibold"
              >
                {submitting ? "Placing order…" : "Place order"}
              </button>
            </form>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}