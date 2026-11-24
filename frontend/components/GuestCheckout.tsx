"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useCart } from "@/lib/cart";
import { placeGuestOrder } from "@/lib/orders";
import { toRupees } from "@/lib/products";
import { errorMessage } from "@/lib/api";

export default function GuestCheckout() {
  const { items, totalPaise, clear, setQuantity, removeItem } = useCart();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pinValid = /^[1-9]\d{5}$/.test(pincode);
  const input = "mt-1 block min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-gray-900";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!pinValid) { setError("Enter a valid 6-digit Indian PIN code."); return; }
    setBusy(true); setError("");
    try {
      const order = await placeGuestOrder({ email: email.trim(), shippingName: name.trim(), shippingPhone: phone.trim(), shippingAddress: `${line1.trim()}, ${city.trim()}, ${state.trim()} - ${pincode}`, notes: notes.trim() || undefined, items: items.map(item => ({ variantId: item.variantId, quantity: item.quantity })) });
      clear();
      router.push(`/orders/guest/${order.id}`);
    } catch (cause) { setError(errorMessage(cause, "Could not place your order")); }
    finally { setBusy(false); }
  }

  return <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--foreground)]"><Header /><main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 md:px-8"><div className="mb-8 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-amber-700 dark:text-amber-300">Guest checkout</p><h1 className="mt-2 text-3xl font-bold">Place your order</h1></div><Link href="/login?next=/checkout" className="text-sm font-semibold text-amber-700 underline dark:text-amber-300">Have an account? Log in</Link></div>
    <form onSubmit={submit} className="grid gap-7 lg:grid-cols-[1.1fr_.9fr]"><section className="rounded-2xl border border-gray-200 bg-white p-6 dark:bg-[#142238]"><h2 className="text-xl font-bold">Delivery details</h2><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">Full name<input required minLength={2} maxLength={200} autoComplete="name" value={name} onChange={e => setName(e.target.value)} className={input} /></label><label className="text-sm font-medium">Email<input required type="email" maxLength={200} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className={input} /></label><label className="text-sm font-medium">Phone<input required type="tel" minLength={8} maxLength={20} autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} className={input} /></label><label className="text-sm font-medium sm:col-span-2">Street address<input required minLength={5} autoComplete="street-address" value={line1} onChange={e => setLine1(e.target.value)} className={input} /></label><label className="text-sm font-medium">City<input required autoComplete="address-level2" value={city} onChange={e => setCity(e.target.value)} className={input} /></label><label className="text-sm font-medium">State<input required autoComplete="address-level1" value={state} onChange={e => setState(e.target.value)} className={input} /></label><label className="text-sm font-medium">PIN code<input required inputMode="numeric" maxLength={6} autoComplete="postal-code" value={pincode} onChange={e => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))} className={input} /></label></div><p className="mt-3 text-xs text-gray-600 dark:text-slate-300">PIN format is checked here. Delivery availability and charges will be confirmed before dispatch.</p><label className="mt-5 block text-sm font-medium">Order notes (optional)<textarea maxLength={1000} rows={3} value={notes} onChange={e => setNotes(e.target.value)} className={`${input} py-3`} /></label></section>
    <section className="h-fit rounded-2xl border border-gray-200 bg-white p-6 dark:bg-[#142238]"><h2 className="text-xl font-bold">Order summary</h2><div className="mt-5 divide-y divide-gray-100">{items.map(item => <div key={item.variantId} className="flex items-center gap-3 py-4"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.productName}</p><p className="text-xs text-gray-600 dark:text-slate-300">{item.variantName} · ₹{toRupees(item.unitPrice).toLocaleString("en-IN")}</p></div><div className="flex items-center rounded-lg border border-gray-200"><button type="button" aria-label={`Decrease ${item.productName}`} onClick={() => setQuantity(item.variantId, item.quantity - 1)} className="min-h-11 min-w-11">−</button><span className="text-sm font-semibold">{item.quantity}</span><button type="button" aria-label={`Increase ${item.productName}`} onClick={() => setQuantity(item.variantId, item.quantity + 1)} className="min-h-11 min-w-11">+</button></div><button type="button" onClick={() => removeItem(item.variantId)} className="text-xs text-red-700">Remove</button></div>)}</div><div className="mt-4 flex justify-between border-t border-gray-200 pt-4 font-bold"><span>Items subtotal</span><span>₹{toRupees(totalPaise).toLocaleString("en-IN")}</span></div><p className="mt-3 text-xs text-gray-600 dark:text-slate-300">Shipping and payment options are confirmed separately. Your order is not paid yet.</p>{error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}<button type="submit" disabled={busy || items.length === 0} className="btn-primary mt-6 min-h-12 w-full px-5 disabled:opacity-50">{busy ? "Placing order…" : "Place order as guest"}</button></section></form></main><Footer /></div>;
}
