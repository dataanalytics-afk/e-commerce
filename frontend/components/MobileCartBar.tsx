"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";

const svg = (d: React.ReactNode) => <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;

/** Thumb-reachable app-style navigation for phones and small tablets. */
export default function MobileCartBar() {
  const pathname = usePathname();
  const { count } = useCart();
  const { user } = useAuth();
  const accountHref = user ? (user.role === "admin" ? "/dashboard/admin" : "/dashboard/customer") : "/login";
  const items = [
    { href: "/", label: "Home", match: (p: string) => p === "/", icon: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /> },
    { href: "/shop", label: "Shop", match: (p: string) => ["/shop", "/lubricants", "/batteries", "/tyres", "/products"].some((s) => p.startsWith(s)), icon: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></> },
    { href: "/checkout", label: "Cart", match: (p: string) => p.startsWith("/checkout"), icon: <><path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.76L21 8H6.2" /><circle cx="9" cy="20" r="1.2" /><circle cx="18" cy="20" r="1.2" /></> },
    { href: accountHref, label: user ? "Account" : "Sign in", match: (p: string) => p.startsWith("/dashboard") || p === "/login", icon: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></> },
  ];
  return <nav aria-label="Quick navigation" className="brand-bottom-nav lg:hidden">
    <div className="mx-auto grid max-w-xl grid-cols-4">
      {items.map((item) => <Link key={item.label} href={item.href} aria-current={item.match(pathname) ? "page" : undefined} className="brand-bottom-link">
        <span className="relative">{svg(item.icon)}{item.label === "Cart" && count > 0 && <span key={count} className="brand-bottom-count">{count}</span>}</span>
        <span>{item.label}</span>
      </Link>)}
    </div>
  </nav>;
}
