import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileCartBar from "@/components/MobileCartBar";
import HomeHeroSlider from "@/components/HomeHeroSlider";
import HomePageSections from "@/components/HomePageSections";
import type { Metadata } from "next";
import { absoluteUrl, safeJsonLd } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--foreground)]">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 pb-20 lg:pb-0">
        <HomeHeroSlider />
        <HomePageSections />
      </main>
      <Footer />
      <MobileCartBar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd({
        "@context": "https://schema.org", "@type": "Organization", name: "Oltimo Lubes & Chemicals Pvt. Ltd.",
        url: absoluteUrl("/"), contactPoint: { "@type": "ContactPoint", telephone: "+91-97171-39396", contactType: "sales", areaServed: "IN" },
      }) }} />
    </div>
  );
}
