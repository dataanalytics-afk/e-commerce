"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { usePathname, useRouter } from "next/navigation";
import { useCart } from "@/lib/cart";
import ThemeToggle from "@/components/ThemeToggle";

function CartIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l3-8H6.4M7 13L5.4 5M7 13l-2 7h14M10 20a1 1 0 100-2 1 1 0 000 2zm8 0a1 1 0 100-2 1 1 0 000 2z" />
    </svg>
  );
}

const NAV = [
  { href: "/", label: "Home" },
  { href: "/lubricants", label: "Lubricants" },
  { href: "/batteries", label: "Batteries" },
  { href: "/tyres", label: "Tyres" },
  { href: "/finder", label: "Finder" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function Header() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const { user, logout } = useAuth();
  const { count } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/");
  };

  const navLink =
    "relative text-sm font-medium text-gray-600 hover:text-gray-900 transition after:absolute after:left-0 after:-bottom-1 after:h-0.5 after:w-0 after:bg-amber-500 after:transition-all hover:after:w-full";

  return (
    <>
      <div className="bg-gray-950 text-gray-300 text-[11px] sm:text-xs py-2 tracking-wide">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-3">
            <span className="text-amber-400/90">●</span>
            <span>PAN India delivery</span>
            <span className="hidden sm:inline text-gray-600">|</span>
            <span className="hidden sm:inline">Oils · Tyres · Batteries</span>
          </div>
          <a href="tel:+919717139396" className="hover:text-amber-400 transition font-medium">
            +91 97171 39396
          </a>
        </div>
      </div>

      <header className="site-header sticky top-0 z-50 backdrop-blur-xl border-b shadow-[0_1px_0_rgba(0,0,0,0.04)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-[4.25rem]">
            <Link href="/" className="relative w-28 h-10 shrink-0">
              <Image
                src="https://oltimo.co.in/wp-content/uploads/2026/02/Oltimo-Logo_page-0001.jpg"
                alt="Oltimo"
                fill
                className="object-contain object-left"
                priority
              />
            </Link>

            <nav className="hidden lg:flex items-center gap-8">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={`${navLink} ${isActive(item.href) ? "!text-gray-900 after:!w-full" : ""}`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="hidden lg:flex items-center gap-2">
              <ThemeToggle />
              <Link
                href="/checkout"
                className="relative flex items-center gap-2 px-3 py-2 rounded-full text-gray-700 hover:bg-gray-100 transition"
              >
                <CartIcon />
                <span className="text-sm font-medium">Cart</span>
                {count > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                    {count}
                  </span>
                )}
              </Link>

              {user ? (
                <>
                  <Link
                    href={user.role === "admin" ? "/dashboard/admin" : "/dashboard/customer"}
                    className="ml-1 px-4 py-2 rounded-full bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium transition"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-3 py-2 text-sm text-gray-500 hover:text-gray-800"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
                  >
                    Login
                  </Link>
                  <Link
                    href="/signup"
                    className="px-5 py-2.5 rounded-full btn-primary text-sm shadow-md shadow-amber-500/25"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>

            <div className="lg:hidden flex items-center gap-1">
              <ThemeToggle />
              <Link href="/checkout" className="relative p-2.5 text-gray-800" aria-label="Cart">
                <CartIcon className="w-6 h-6" />
                {count > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {count}
                  </span>
                )}
              </Link>
              <button
                type="button"
                className="p-2.5 text-gray-700"
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label="Menu"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  {mobileOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
            </div>
          </div>
        </div>

        {mobileOpen && (
          <div className="mobile-menu lg:hidden border-t px-4 py-5 space-y-1 shadow-lg">
            {[
              ...NAV.map((n) => [n.href, n.label]),
              ["/checkout", `Cart${count > 0 ? ` (${count})` : ""}`],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className="block px-3 py-2.5 rounded-xl text-gray-700 hover:bg-gray-50 font-medium"
                onClick={() => setMobileOpen(false)}
              >
                {label}
              </Link>
            ))}
            <div className="pt-3 border-t border-gray-100 space-y-1">
              {user ? (
                <>
                  <Link
                    href={user.role === "admin" ? "/dashboard/admin" : "/dashboard/customer"}
                    className="block px-3 py-2.5 rounded-xl bg-gray-900 text-white text-center font-medium"
                    onClick={() => setMobileOpen(false)}
                  >
                    Dashboard
                  </Link>
                  <button type="button" onClick={handleLogout} className="block w-full px-3 py-2.5 text-gray-500 text-left">
                    Logout
                  </button>
                </>
              ) : (
                <div className="flex gap-2 px-1">
                  <Link href="/login" className="flex-1 text-center py-2.5 rounded-xl border font-medium" onClick={() => setMobileOpen(false)}>
                    Login
                  </Link>
                  <Link href="/signup" className="flex-1 text-center py-2.5 rounded-xl btn-primary" onClick={() => setMobileOpen(false)}>
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
