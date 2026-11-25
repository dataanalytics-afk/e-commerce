"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart";

const items = [
  { href: "/", label: "Home", path: <path d="M3 10l9-7 9 7v10H3zM9 20v-7h6v7" /> },
  { href: "/shop#categories", label: "Categories", path: <><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></> },
  { href: "/shop#products", label: "Search", path: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></> },
  { href: "/checkout", label: "Cart", path: <><path d="M3 4h2l2 11h11l3-8H6" /><circle cx="9" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></> },
] as const;

export default function MobileCartBar() {
  const pathname = usePathname();
  const { count } = useCart();
  return <nav aria-label="Mobile quick navigation" className="brand-bottom-nav lg:hidden"><div className="grid grid-cols-4">{items.map(item => <Link key={item.label} href={item.href} aria-current={pathname === item.href.split("#")[0] && (item.label === "Home" || item.label === "Cart") ? "page" : undefined} className="brand-bottom-link"><span className="relative"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{item.path}</svg>{item.label === "Cart" && count > 0 && <span className="brand-bottom-count">{count}</span>}</span><span>{item.label}</span></Link>)}</div></nav>;
}
