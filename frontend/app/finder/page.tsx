import type { Metadata } from "next";
import Link from "next/link";
import SiteShell, { PageBanner } from "@/components/SiteShell";
import ProductFinder from "@/components/ProductFinder";

export const metadata: Metadata = {
  title: "Product finder — the right oil or battery for your vehicle | Oltimo",
  description: "Pick your vehicle or machine and see the oil grades and battery sizes that usually fit, from Oltimo's catalogue.",
};

export default function FinderPage() {
  return (
    <SiteShell>
      <PageBanner
        eyebrow="Product finder"
        title="The right oil or battery in two clicks"
        intro="Choose what you're running and we'll show the grades and sizes that usually fit — from our catalogue."
      />
      <ProductFinder />
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <p className="rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-600">
          Recommendations are general guidance. Your vehicle or machine manual has the final word.{" "}
          <Link href="/learn/viscosity" className="font-semibold text-amber-700 hover:underline">
            What do grades like 5W-30 mean?
          </Link>
        </p>
      </section>
    </SiteShell>
  );
}
