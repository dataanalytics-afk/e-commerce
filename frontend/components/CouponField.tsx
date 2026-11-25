"use client";

import { useState } from "react";
import { quoteOrder } from "@/lib/orders";
import { errorMessage } from "@/lib/api";

type Item = { variantId: string; quantity: number };
export type AppliedCoupon = { code: string; subtotal: number; discount: number; cartKey: string };
export const couponCartKey = (items: Item[]) => items.map(item => `${item.variantId}:${item.quantity}`).sort().join("|");

export default function CouponField({ items, onApplied, guest = false }: { items: Item[]; onApplied: (coupon: AppliedCoupon | null) => void; guest?: boolean }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const apply = async () => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) { onApplied(null); setMessage("Enter a coupon code."); return; }
    const cartKey = couponCartKey(items);
    setBusy(true); setMessage("");
    try {
      const quote = await quoteOrder(items, normalized, guest);
      onApplied({ code: normalized, subtotal: quote.subtotal, discount: quote.discount, cartKey });
      setMessage("Coupon applied. The final amount is checked again when you place the order.");
    } catch (error) { onApplied(null); setMessage(errorMessage(error, "Coupon unavailable")); }
    finally { setBusy(false); }
  };
  return <div className="space-y-2 text-sm"><label htmlFor="checkout-coupon" className="font-semibold">Coupon code</label><div className="flex gap-2"><input id="checkout-coupon" value={code} onChange={event => { setCode(event.target.value.toUpperCase()); onApplied(null); setMessage(""); }} maxLength={32} placeholder="Enter code" className="min-h-11 min-w-0 flex-1 rounded-lg border border-gray-300 px-3 uppercase" /><button type="button" onClick={apply} disabled={busy || !items.length} className="min-h-11 rounded-lg border border-amber-500 px-4 font-semibold text-amber-700 disabled:opacity-50">{busy ? "Checking…" : "Apply"}</button></div>{message && <p role="status" className="text-xs text-gray-600">{message}</p>}</div>;
}
