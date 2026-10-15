"use client";

import { useCallback, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Stats from "@/components/Stats";
import CategorySelector from "@/components/CategorySelector";
import ProductGrid from "@/components/ProductGrid";
import AboutSection from "@/components/AboutSection";
import WhyUs from "@/components/WhyUs";
import Certifications from "@/components/Certifications";
import Services from "@/components/Services";
import CTA from "@/components/CTA";
import MobileCartBar from "@/components/MobileCartBar";

export default function HomePage() {
  const [selected, setSelected] = useState<string | null>(null);

  const handleSelectCategory = useCallback((slug: string) => {
    setSelected(slug);
    requestAnimationFrame(() => {
      document.getElementById("product-range")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)] text-gray-900">
      <Header />
      <main className="flex-1 pb-20 lg:pb-0">
        <Hero onSelectCategory={handleSelectCategory} />
        <Stats />
        <CategorySelector selected={selected} onSelect={handleSelectCategory} />
        <div id="product-range">
          <ProductGrid selectedSlug={selected} />
        </div>
        <AboutSection />
        <WhyUs />
        <Certifications />
        <Services />
        <CTA />
      </main>
      <Footer />
      <MobileCartBar />
    </div>
  );
}