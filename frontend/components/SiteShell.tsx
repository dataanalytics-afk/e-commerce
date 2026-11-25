"use client";

import type { ReactNode } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileCartBar from "@/components/MobileCartBar";
import MotionLayer from "@/components/MotionLayer";

/** Header, footer, mobile cart bar and page motion — shared by every public page */
export default function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--foreground)]">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 pb-20 lg:pb-0">{children}</main>
      <Footer />
      <MobileCartBar />
      <MotionLayer />
    </div>
  );
}

/** Dark page banner with a tread strip, used at the top of inner pages */
export function PageBanner({ eyebrow, title, intro }: { eyebrow: string; title: string; intro: string }) {
  return (
    <section className="relative overflow-hidden bg-gray-950 text-white">
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(115deg, #fff 0 10px, transparent 10px 26px)",
        }}
      />
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
        <p className="section-label !text-amber-400">{eyebrow}</p>
        <h1 className="max-w-3xl text-3xl font-bold tracking-tight md:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-base text-gray-400 md:text-lg">{intro}</p>
      </div>
      <div aria-hidden className="h-1 w-full bg-gradient-to-r from-amber-300 via-amber-500 to-amber-700" />
    </section>
  );
}
