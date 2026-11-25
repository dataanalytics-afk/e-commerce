"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import ThemeToggle from "@/components/ThemeToggle";

const categories = [
  { href: "/lubricants", label: "Lubricants" },
  { href: "/batteries", label: "Batteries" },
  { href: "/tyres", label: "Tyres" },
] as const;
const more = [
  { href: "/shop", label: "All products" },
  { href: "/about", label: "Our story" },
  { href: "/services", label: "Services" },
  { href: "/contact", label: "Contact" },
] as const;

function CartIcon() {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M3 4h2l2 11h11l3-8H6M9 20h.01M18 20h.01" /></svg>;
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { count } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const active = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  const signOut = async () => { await logout(); setMobileOpen(false); router.push("/"); };

  return <>
    <div className="brand-utility"><div className="brand-container flex items-center justify-between gap-4 py-2 text-xs"><span>Oltimo Lubes &amp; Chemicals · Gurugram, Haryana</span><a href="https://wa.me/919717139396" className="font-semibold hover:underline">WhatsApp +91 97171 39396</a></div></div>
    <header className="brand-header sticky top-0 z-50 border-b">
      <div className="brand-container flex min-h-[70px] items-center justify-between gap-4 py-2">
        <Link href="/" className="brand-logo" aria-label="Oltimo home"><Image src="/brand/oltimo-logo-original.jpg" alt="" width={887} height={207} priority sizes="(max-width: 640px) 145px, 180px" className="h-auto w-[145px] sm:w-[180px]" /></Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex">{more.map(item => <Link key={item.href} href={item.href} aria-current={active(item.href) ? "page" : undefined} className="brand-nav-link">{item.label}</Link>)}</nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <Link href="/checkout" aria-label={`Cart, ${count} items`} className="brand-icon-link relative"><CartIcon />{count > 0 && <span className="brand-cart-count">{count}</span>}</Link>
          {user ? <Link href={user.role === "admin" ? "/dashboard/admin" : "/dashboard/customer"} className="brand-nav-link hidden lg:inline">Dashboard</Link> : <Link href="/login" className="brand-nav-link hidden lg:inline">Sign in</Link>}
          <Link href="/contact" className="brand-quote hidden sm:inline-flex">Request a quote</Link>
          <button type="button" aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-controls="brand-mobile-menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(value => !value)} className="brand-icon-link lg:hidden"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">{mobileOpen ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 6h18M3 12h18M3 18h18" />}</svg></button>
        </div>
      </div>
      <nav aria-label="Product categories" className="brand-category-rail"><div className="brand-container flex items-center gap-2 overflow-x-auto py-2">{categories.map(item => <Link key={item.href} href={item.href} aria-current={active(item.href) ? "page" : undefined} className="brand-category-link">{item.label}</Link>)}</div></nav>
      {mobileOpen && <div id="brand-mobile-menu" className="brand-mobile-menu border-t lg:hidden"><nav aria-label="Mobile menu" className="brand-container grid gap-1 py-3">{more.map(item => <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className="brand-menu-link">{item.label}</Link>)}{user ? <><Link href={user.role === "admin" ? "/dashboard/admin" : "/dashboard/customer"} onClick={() => setMobileOpen(false)} className="brand-menu-link">Dashboard</Link><button type="button" onClick={() => void signOut()} className="brand-menu-link text-left">Sign out</button></> : <><Link href="/login" onClick={() => setMobileOpen(false)} className="brand-menu-link">Sign in</Link><Link href="/signup" onClick={() => setMobileOpen(false)} className="brand-menu-link">Create account</Link></>}</nav></div>}
    </header>
  </>;
}
