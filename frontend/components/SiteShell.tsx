"use client";

import type { ReactNode } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileCartBar from "@/components/MobileCartBar";

/** Header, footer, mobile cart bar and page motion — shared by every public page */
export default function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--foreground)]">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 pb-20 lg:pb-0">{children}</main>
      <Footer />
      <MobileCartBar />
    </div>
  );
}

/** Branded banner used at the top of inner pages */
export function PageBanner({ eyebrow, title, intro }: { eyebrow: string; title: string; intro: string }) {
  return (
    <section className="o-hero-glow relative overflow-hidden text-white">
      <div aria-hidden className="o-grid-lines absolute inset-0" />
      <div className="brand-container relative py-12 md:py-20">
        <p className="section-label !text-[#ffb36e]">{eyebrow}</p>
        <h1 className="max-w-3xl text-[clamp(2rem,5vw,3.75rem)] font-extrabold leading-[1.05] tracking-[-0.03em]">{title}</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-[#c9c1b7] md:text-lg">{intro}</p>
      </div>
    </section>
  );
}
