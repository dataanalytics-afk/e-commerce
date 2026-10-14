"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart";

export default function Header() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const router = useRouter();

  const handleLogout = async () => {
  await logout();
  setMobileOpen(false);
  router.push("/");
};

  return (
    <>
      {/* Top Bar */}
      <div className="bg-gray-900 text-white text-xs py-2">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-4">
            <span>PAN India Delivery</span>
            <span className="hidden sm:inline">|</span>
            <span className="hidden sm:inline">Automotive & Industrial Lubricants</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="tel:+919717139396" className="hover:text-amber-400 transition">
              Call Now: +91 97171 39396
            </a>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-18">
            <Link href="/" className="relative w-28 h-10 shrink-0">
              <Image
                src="https://oltimo.co.in/wp-content/uploads/2026/02/Oltimo-Logo_page-0001.jpg"
                alt="Oltimo Logo"
                fill
                className="object-contain object-left"
                priority
              />
            </Link>

            <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-gray-600">
              <Link href="/" className="hover:text-amber-600 transition">
                Home
              </Link>
              <Link href="/#products" className="hover:text-amber-600 transition">
                Products
              </Link>
              <Link href="/#about" className="hover:text-amber-600 transition">
                About Us
              </Link>
              <Link href="/#services" className="hover:text-amber-600 transition">
                Services
              </Link>
              <Link href="/#why-us" className="hover:text-amber-600 transition">
                Why Us
              </Link>
              <Link href="/#contact" className="hover:text-amber-600 transition">
                Contact
              </Link>

              {user ? (
                <div className="flex items-center gap-3 ml-2">
                  <Link
                    href={
                      user.role === "admin"
                        ? "/dashboard/admin"
                        : "/dashboard/customer"
                    }
                    className="px-4 py-2 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium text-sm transition"
                  >
                    Dashboard
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="px-4 py-2 rounded-full text-sm text-gray-600 hover:text-amber-600 transition"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 ml-2">
                  <Link
                    href="/login"
                    className="px-4 py-2 rounded-full text-sm font-medium text-gray-700 hover:text-amber-600 transition"
                  >
                    Login
                  </Link>
                  <Link
                    href="/signup"
                    className="px-5 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm transition shadow-md"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </nav>

            {/* Mobile menu button */}
            <button
              className="lg:hidden p-2 text-gray-600"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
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

        {/* Mobile nav */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-3">
            <Link href="/" className="block py-2 text-gray-700" onClick={() => setMobileOpen(false)}>
              Home
            </Link>
            <Link href="/#products" className="block py-2 text-gray-700" onClick={() => setMobileOpen(false)}>
              Products
            </Link>
            <Link href="/#about" className="block py-2 text-gray-700" onClick={() => setMobileOpen(false)}>
              About Us
            </Link>
            <Link href="/#services" className="block py-2 text-gray-700" onClick={() => setMobileOpen(false)}>
              Services
            </Link>
            {user ? (
              <>
                <Link
                  href={user.role === "admin" ? "/dashboard/admin" : "/dashboard/customer"}
                  className="block py-2 font-medium text-amber-600"
                  onClick={() => setMobileOpen(false)}
                >
                  Dashboard
                </Link>
                <button onClick={handleLogout} className="block py-2 text-gray-600">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="block py-2 text-gray-700" onClick={() => setMobileOpen(false)}>
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="block py-2 font-medium text-amber-600"
                  onClick={() => setMobileOpen(false)}
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        )}
      </header>
    </>
  );
}
