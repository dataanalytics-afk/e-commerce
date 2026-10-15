"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import { toRupees } from "@/lib/products";

export default function MobileCartBar() {
  const { count, totalPaise } = useCart();
  if (count < 1) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none">
      <Link
        href="/checkout"
        className="pointer-events-auto flex items-center justify-between gap-3 rounded-2xl bg-gray-900 text-white px-5 py-3.5 shadow-2xl shadow-black/30"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-sm font-bold">
            {count}
          </span>
          <span className="text-sm font-medium">View cart</span>
        </div>
        <span className="text-sm font-bold text-amber-400">
          ₹{toRupees(totalPaise).toLocaleString()}
        </span>
      </Link>
    </div>
  );
}