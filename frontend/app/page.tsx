"use client";

import { useState } from "react";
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

export default function HomePage() {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900">
      <Header />
      <main className="flex-1">
        <Hero onSelectCategory={setSelected} />
        <Stats />
        <CategorySelector selected={selected} onSelect={setSelected} />
        <ProductGrid selectedSlug={selected} />
        <AboutSection />
        <WhyUs />
        <Certifications />
        <Services />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}