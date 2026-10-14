"use client";

import { useEffect, useMemo, useState } from "react";
import {
  fetchCategories,
  fetchProducts,
  toRupees,
  type Category,
  type Product,
} from "@/lib/products";
import { useCart } from "@/lib/cart";

type Props = {
  selectedSlug?: string | null;
};

export default function ProductGrid({ selectedSlug = null }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<string | null>(null);
  const { addItem } = useCart();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [prods, cats] = await Promise.all([fetchProducts(), fetchCategories()]);
        if (!cancelled) {
          const active = prods.filter((p) => p.isActive !== false);
          setProducts(active);
          setCategories(cats);
          const defaults: Record<string, string> = {};
          active.forEach((p) => {
            if (p.variants?.[0]?.id) defaults[p.id] = p.variants[0].id!;
          });
          setSelectedVariant(defaults);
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

  const handleAdd = (p: Product) => {
    const variantId = selectedVariant[p.id];
    const variant = p.variants?.find((v) => v.id === variantId);
    if (!variant?.id) return;
    const image =
      p.media?.find((m) => m.resourceType === "image")?.url ??
      variant.media?.find((m) => m.resourceType === "image")?.url;
    addItem({
      productId: p.id,
      productName: p.name,
      variantId: variant.id,
      variantName: variant.name,
      unitPrice: variant.price,
      image,
    });
    setAdded(p.id);
    setTimeout(() => setAdded(null), 1500);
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
              ? `Showing products in "${selectedSlug}"`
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
              const variant = product.variants?.find(
                (v) => v.id === selectedVariant[product.id],
              );
              const image = thumb(product);
              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl overflow-hidden border border-gray-200 hover:shadow-xl transition group flex flex-col"
                >
                  <div className="relative h-48 overflow-hidden bg-gray-50">
                    {image ? (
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
                  <div className="p-5 flex flex-col flex-1">
                    <h3 className="font-bold text-lg text-gray-900 mb-1">
                      {product.name}
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed mb-3 line-clamp-2 flex-1">
                      {product.description}
                    </p>
                    {(product.variants?.length ?? 0) > 1 && (
                      <select
                        value={selectedVariant[product.id] ?? ""}
                        onChange={(e) =>
                          setSelectedVariant((s) => ({
                            ...s,
                            [product.id]: e.target.value,
                          }))
                        }
                        className="mb-2 w-full text-sm rounded-lg border border-gray-300 px-2 py-1.5 bg-white"
                      >
                        {product.variants!.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} — ₹{toRupees(v.price).toLocaleString()}
                          </option>
                        ))}
                      </select>
                    )}
                    <p className="text-amber-600 font-semibold mb-3">
                      {variant
                        ? `₹${toRupees(variant.price).toLocaleString()}`
                        : "—"}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleAdd(product)}
                      className="w-full py-2.5 rounded-xl bg-gray-900 hover:bg-amber-500 text-white text-sm font-semibold transition"
                    >
                      {added === product.id ? "Added ✓" : "Add to cart"}
                    </button>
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