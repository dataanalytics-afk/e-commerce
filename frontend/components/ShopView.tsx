"use client";

import { useRouter } from "next/navigation";
import CategorySelector from "@/components/CategorySelector";
import ProductGrid from "@/components/ProductGrid";

/** Category picker + full product grid (the /shop page body) */
export default function ShopView() {
  const router = useRouter();

  return (
    <>
      <CategorySelector selected={null} onSelect={(slug) => router.push(`/${slug}`)} />
      <ProductGrid />
    </>
  );
}
