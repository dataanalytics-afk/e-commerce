"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import ThemeToggle from "@/components/ThemeToggle";

const shopLinks = [
  { href: "/lubricants", label: "Lubricants" },
  { href: "/batteries", label: "Batteries" },
  { href: "/tyres", label: "Tyres" },
  { href: "/shop", label: "All products" },
  { href: "/finder", label: "Vehicle finder" },
  { href: "/learn/viscosity", label: "Oil grades guide" },
] as const;
const companyLinks = [
  { href: "/about", label: "Our story" },
  { href: "/services", label: "Services" },
  { href: "/contact", label: "Contact" },
] as const;

const Icon = ({ d, size = 22 }: { d: React.ReactNode; size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);
const icons = {
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  cart: <><path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.76L21 8H6.2" /><circle cx="9" cy="20" r="1.2" /><circle cx="18" cy="20" r="1.2" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
};

function SearchBox({ id, onDone }: { id: string; onDone?: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/shop?q=${encodeURIComponent(term)}#products` : "/shop#products");
    onDone?.();
  };
  return (
    <form role="search" onSubmit={submit} className="o-search">
      <span className="o-search-icon"><Icon d={icons.search} size={18} /></span>
      <label htmlFor={id} className="sr-only">Search products</label>
      <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search engine oil, grease, coolant…" autoComplete="off" enterKeyHint="search" />
      <button type="submit" aria-label="Search"><Icon d={icons.arrow} size={16} /></button>
    </form>
  );
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const active = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  const accountHref = user ? (user.role === "admin" ? "/dashboard/admin" : "/dashboard/customer") : "/login";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close drawer on route change, lock scroll while open, Esc to close
  const [openedAt, setOpenedAt] = useState(pathname);
  if (openedAt !== pathname) { setOpenedAt(pathname); if (open) setOpen(false); }
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open]);

  const signOut = async () => { await logout(); setOpen(false); router.push("/"); };

  return <>
    <div className="o-announce">
      <div className="brand-container flex min-h-9 items-center justify-between gap-4">
        <p className="truncate"><span className="text-[#ffb36e]">★</span> Genuine Oltimo lubricants · PAN India supply · Made in Gurugram</p>
        <a href="https://wa.me/919717139396" className="hidden shrink-0 sm:inline">WhatsApp +91 97171 39396</a>
      </div>
    </div>

    <header className={`o-header ${scrolled ? "is-scrolled" : ""}`}>
      <div className="brand-container flex h-16 items-center gap-3 lg:h-[72px] lg:gap-8">
        <Link href="/" className="o-logo" aria-label="Oltimo home">
          <Image src="/brand/oltimo-logo-original.jpg" alt="" width={887} height={207} priority sizes="(max-width: 640px) 120px, 160px" className="h-auto w-[116px] sm:w-[150px]" />
        </Link>

        <div className="hidden flex-1 md:block lg:max-w-xl"><SearchBox id="header-search" /></div>

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <ThemeToggle />
          <Link href={accountHref} className="o-icon-btn hidden sm:inline-grid" aria-label={user ? "Your account" : "Sign in"} title={user ? "Account" : "Sign in"}><Icon d={icons.user} /></Link>
          <Link href="/checkout" className="o-icon-btn" aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`} title="Cart">
            <Icon d={icons.cart} />{count > 0 && <span key={count} className="o-badge">{count}</span>}
          </Link>
          <Link href="/contact" className="o-btn o-btn-primary o-btn-sm ml-2 hidden lg:inline-flex">Get a quote</Link>
          <button type="button" className="o-icon-btn lg:hidden" aria-label="Open menu" aria-controls="o-drawer" aria-expanded={open} onClick={() => setOpen(true)}><Icon d={icons.menu} /></button>
        </div>
      </div>

      <div className="brand-container pb-3 md:hidden"><SearchBox id="mobile-search" /></div>

      <nav aria-label="Main navigation" className="o-nav hidden lg:block">
        <div className="brand-container flex items-center gap-7">
          {shopLinks.map((l) => <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined} className="o-nav-link">{l.label}</Link>)}
          <span className="mx-1 h-5 w-px bg-[var(--border)]" aria-hidden />
          {companyLinks.map((l) => <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined} className="o-nav-link text-[var(--muted)]">{l.label}</Link>)}
        </div>
      </nav>
    </header>

    <div className={`o-drawer-backdrop lg:hidden ${open ? "is-open" : ""}`} onClick={() => setOpen(false)} aria-hidden />
    <aside id="o-drawer" className={`o-drawer lg:hidden ${open ? "is-open" : ""}`} aria-label="Menu" aria-hidden={!open} inert={!open}>
      <div className="flex h-16 items-center justify-between border-b border-[var(--border)] px-4">
        <span className="text-sm font-extrabold uppercase tracking-[.16em]">Menu</span>
        <button type="button" className="o-icon-btn" aria-label="Close menu" onClick={() => setOpen(false)}><Icon d={icons.close} /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-4 pb-2 text-[11px] font-extrabold uppercase tracking-[.16em] text-[var(--muted)]">Shop</p>
        {shopLinks.map((l) => <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined} className="o-drawer-link">{l.label}<Icon d={icons.chevron} size={18} /></Link>)}
        <p className="mt-5 px-4 pb-2 text-[11px] font-extrabold uppercase tracking-[.16em] text-[var(--muted)]">Company</p>
        {companyLinks.map((l) => <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined} className="o-drawer-link">{l.label}<Icon d={icons.chevron} size={18} /></Link>)}
        <p className="mt-5 px-4 pb-2 text-[11px] font-extrabold uppercase tracking-[.16em] text-[var(--muted)]">Account</p>
        {user ? <>
          <Link href={accountHref} className="o-drawer-link">Dashboard<Icon d={icons.chevron} size={18} /></Link>
          <button type="button" onClick={() => void signOut()} className="o-drawer-link w-full text-left">Sign out</button>
        </> : <>
          <Link href="/login" className="o-drawer-link">Sign in<Icon d={icons.chevron} size={18} /></Link>
          <Link href="/signup" className="o-drawer-link">Create account<Icon d={icons.chevron} size={18} /></Link>
        </>}
      </div>
      <div className="grid gap-2 border-t border-[var(--border)] p-4">
        <Link href="/contact" className="o-btn o-btn-primary w-full">Get a quote</Link>
        <a href="https://wa.me/919717139396" className="o-btn o-btn-ghost w-full">WhatsApp us</a>
      </div>
    </aside>
  </>;
}
