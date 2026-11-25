import type { Metadata } from "next";
import SiteShell, { PageBanner } from "@/components/SiteShell";
import ShopView from "@/components/ShopView";

export const metadata: Metadata = {
  title: "Shop — Oltimo Lubricants, Tyres & Batteries",
  description: "Browse Oltimo lubricants online. Ask the team about available batteries, tyres and delivery options.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage() {
  return (
    <SiteShell>
      <PageBanner
        eyebrow="Shop"
        title="Everything your machines run on"
        intro="Pick a category, choose a pack size and order online. Stock shown is live; delivery across India."
      />
      <ShopView />
    </SiteShell>
  );
}
