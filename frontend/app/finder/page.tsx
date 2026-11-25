import type { Metadata } from "next";
import Link from "next/link";
import SiteShell, { PageBanner } from "@/components/SiteShell";
import ProductFinder from "@/components/ProductFinder";

export const metadata: Metadata = {
  title: "Vehicle product finder | Oltimo",
  description: "Check verified oil, battery and tyre fitment by vehicle make, model and year, or ask Oltimo for help.",
  alternates: { canonical: "/finder" },
};

export default function FinderPage() {
  return <SiteShell>
    <PageBanner eyebrow="Product finder" title="Find the right fit for your vehicle" intro="Enter your make, model and year. We only show verified specifications." />
    <ProductFinder />
    <section className="mx-auto max-w-6xl px-5 pb-16 md:px-8"><p className="rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-600 dark:bg-[#142238]">Your vehicle manual has the final word on specifications. <Link href="/learn/viscosity" className="font-semibold text-amber-700 underline dark:text-amber-300">Learn about oil grades.</Link></p></section>
  </SiteShell>;
}
