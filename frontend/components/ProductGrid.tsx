"use client";

import { useEffect, useMemo, useState } from "react";
import {
  fetchCategories,
  fetchProducts,
  toRupees,
  type Category,
  type Product,
} from "@/lib/products";

type Props = {
  selectedSlug?: string | null;
};

export default function ProductGrid({ selectedSlug = null }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [prods, cats] = await Promise.all([
          fetchProducts(),
          fetchCategories(),
        ]);
        if (!cancelled) {
          setProducts(prods.filter((p) => p.isActive !== false));
          setCategories(cats);
        }
      } catch {
        if (!cancelled) setProducts([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const slugToId = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.slug, c.id));
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    if (!selectedSlug) return products;
    const catId = slugToId.get(selectedSlug);
    if (!catId) return products;
    return products.filter((p) => p.categoryId === catId);
  }, [products, selectedSlug, slugToId]);

  const minPrice = (p: Product) => {
    if (!p.variants?.length) return null;
    return Math.min(...p.variants.map((v) => v.price));
  };

  const thumb = (p: Product) =>
    p.media?.find((m) => m.resourceType === "image")?.url ??
    p.variants?.[0]?.media?.find((m) => m.resourceType === "image")?.url;

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
            Our Premium Product Range
          </h2>
          <p className="text-lg text-gray-600">
            {selectedSlug
              ? `Showing products in “${selectedSlug}”`
              : "Real products from Oltimo Lubes & Chemicals"}
          </p>
        </div>

        {loading ? (
          <div className="text-center text-gray-400 py-12 animate-pulse">
            Loading products…
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center text-gray-400 py-12">
            No products in this category yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filtered.map((product) => {
              const price = minPrice(product);
              const image = thumb(product);
              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl overflow-hidden border border-gray-200 hover:shadow-xl transition group"
                >
                  <div className="relative h-56 overflow-hidden bg-gray-50">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={image}
                        alt={product.name}
                        className="w-full h-full object-contain p-4 transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300 text-sm">
                        No image
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-bold text-lg text-gray-900 mb-2">
                      {product.name}
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed mb-3 line-clamp-2">
                      {product.description}
                    </p>
                    {price != null && (
                      <p className="text-amber-600 font-semibold">
                        from ₹{toRupees(price).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}