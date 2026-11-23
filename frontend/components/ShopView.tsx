"use client";

import { useCallback, useState } from "react";
import CategorySelector from "@/components/CategorySelector";
import ProductGrid from "@/components/ProductGrid";

/** Category picker + full product grid (the /shop page body) */
export default function ShopView() {
  const [selected, setSelected] = useState<string | null>(null);

  const select = useCallback((slug: string) => {
    setSelected((cur) => (cur === slug ? null : slug));
    requestAnimationFrame(() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, []);

  return (
    <>
      <CategorySelector selected={selected} onSelect={select} />
      <ProductGrid selectedSlug={selected} />
    </>
  );
}
