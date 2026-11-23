import type { Metadata } from "next";
import SiteShell, { PageBanner } from "@/components/SiteShell";
import ShopView from "@/components/ShopView";

export const metadata: Metadata = {
  title: "Shop — Oltimo Lubricants, Tyres & Batteries",
  description: "Buy Oltimo engine oils, industrial lubricants, greases, tyres and batteries online with PAN India delivery.",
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
