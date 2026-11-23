"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  fetchCategories,
  fetchProducts,
  fetchSubcategories,
  toRupees,
  type Category,
  type Product,
  type Subcategory,
} from "@/lib/products";
import { useCart } from "@/lib/cart";
import { useToast } from "@/lib/toast";
import { ProductGridSkeleton } from "@/components/Skeleton";

type Props = {
  selectedSlug?: string | null;
};

const pillClass = (on: boolean) =>
  `px-4 py-2 rounded-full text-sm font-medium border transition ${
    on
      ? "bg-amber-500 border-amber-500 text-white"
      : "bg-white border-gray-200 text-gray-700 hover:border-amber-300"
  }`;

export default function ProductGrid({ selectedSlug = null }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedVariant, setSelectedVariant] = useState<
    Record<string, string>
  >({});
  const [added, setAdded] = useState<string | null>(null);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  // Stored with the category slug it belongs to, so switching category resets it
  const [subFilter, setSubFilter] = useState<{ slug: string; id: string } | null>(
    null,
  );
  const { addItem, items, setQuantity } = useCart();
  const { success, error: toastError } = useToast();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [prods, cats, subs] = await Promise.all([
          fetchProducts(),
          fetchCategories(),
          fetchSubcategories().catch(() => [] as Subcategory[]),
        ]);
        if (!cancelled) {
          const active = prods.filter((p) => p.isActive !== false);
          setProducts(active);
          setCategories(cats);
          setSubcategories(subs);
          const defaults: Record<string, string> = {};
          active.forEach((p) => {
            const withStock = p.variants?.find((v) => v.stock > 0);
            const pick = withStock ?? p.variants?.[0];
            if (pick?.id) defaults[p.id] = pick.id!;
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

  const activeSub =
    subFilter && subFilter.slug === selectedSlug ? subFilter.id : null;

  const visibleSubs = useMemo(() => {
    const catId = selectedSlug ? slugToId.get(selectedSlug) : undefined;
    return catId ? subcategories.filter((s) => s.categoryId === catId) : [];
  }, [subcategories, selectedSlug, slugToId]);

  const filtered = useMemo(() => {
    let list = products;
    if (selectedSlug) {
      const catId = slugToId.get(selectedSlug);
      if (catId) list = list.filter((p) => p.categoryId === catId);
    }
    if (activeSub) {
      list = list.filter((p) => p.subcategoryId === activeSub);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.variants?.some((v) => v.name.toLowerCase().includes(q)),
      );
    }
    return list;
  }, [products, selectedSlug, slugToId, search, activeSub]);

  const handleAdd = (p: Product) => {
    const variantId = selectedVariant[p.id];
    const variant = p.variants?.find((v) => v.id === variantId);
    if (!variant?.id) return;
    if (variant.stock < 1) {
      toastError("Out of stock");
      return;
    }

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
    success(`Added ${p.name} (${variant.name}) to cart`);
    setTimeout(() => setAdded(null), 1500);
  };

  const thumb = (p: Product) =>
    p.media?.find((m) => m.resourceType === "image")?.url ??
    p.variants?.[0]?.media?.find((m) => m.resourceType === "image")?.url;

  return (
    <section id="products" className="scroll-mt-20 py-16 md:py-20 bg-[var(--background)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="section-label">Oltimo catalog</p>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3 tracking-tight">
            Our premium product range
          </h2>
          <p className="text-base md:text-lg text-gray-500 max-w-xl mx-auto">
            {selectedSlug
              ? `Showing ${selectedSlug} — choose a variant and add to cart`
              : "Industrial & automotive lubricants, tyres and batteries engineered for performance"}
          </p>
        </div>

        <div className="mb-10 max-w-lg mx-auto relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z"
              />
            </svg>
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or variant…"
            className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-200 bg-white text-sm shadow-sm outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400"
          />
        </div>

        {visibleSubs.length > 0 && (
          <div className="mb-8 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setSubFilter(null)}
              className={pillClass(!activeSub)}
            >
              All
            </button>
            {visibleSubs.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSubFilter({ slug: selectedSlug!, id: s.id })}
                className={pillClass(activeSub === s.id)}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <ProductGridSkeleton />
        ) : filtered.length === 0 ? (
          <div className="text-center text-gray-400 py-12">
            No products match your filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filtered.map((product) => {
              const variant = product.variants?.find(
                (v) => v.id === selectedVariant[product.id],
              );
              const image = thumb(product);
              const outOfStock = !variant || variant.stock < 1;
              const lowStock =
                variant && variant.stock > 0 && variant.stock <= 5;
              const cartQty =
                variant?.id
                  ? items.find((i) => i.variantId === variant.id)?.quantity ??
                    0
                  : 0;

              return (
                <div
                  key={product.id}
                  className="card-lift bg-white rounded-2xl overflow-hidden border border-gray-100/80 shadow-sm group flex flex-col"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative h-52 overflow-hidden bg-gradient-to-b from-gray-50 to-white block"
                  >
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
                    {outOfStock && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold">
                        Out of stock
                      </span>
                    )}
                    {lowStock && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                        Only {variant!.stock} left
                      </span>
                    )}
                  </Link>
                  <div className="p-5 flex flex-col flex-1">
                    <Link href={`/products/${product.slug}`}>
                      <h3 className="font-bold text-lg text-gray-900 mb-1 hover:text-amber-600">
                        {product.name}
                      </h3>
                    </Link>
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
                            {v.stock < 1 ? " (OOS)" : ""}
                          </option>
                        ))}
                      </select>
                    )}

                    <p className="text-amber-600 font-semibold mb-3">
                      {variant
                        ? `₹${toRupees(variant.price).toLocaleString()}`
                        : "—"}
                    </p>

                    <div className="flex gap-2">
                      {outOfStock ? (
                        <button
                          type="button"
                          disabled
                          className="flex-1 py-2.5 rounded-xl bg-gray-200 text-gray-500 text-sm font-semibold cursor-not-allowed"
                        >
                          Out of stock
                        </button>
                      ) : cartQty > 0 ? (
                        <div className="flex-1 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(variant!.id!, cartQty - 1)
                            }
                            className="px-3 py-2.5 text-lg font-bold text-amber-800 hover:bg-amber-100 transition"
                            aria-label="Decrease"
                          >
                            −
                          </button>
                          <span className="text-sm font-bold text-gray-900 tabular-nums">
                            {cartQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (cartQty >= variant!.stock) {
                                toastError(
                                  `Only ${variant!.stock} in stock`,
                                );
                                return;
                              }
                              setQuantity(variant!.id!, cartQty + 1);
                            }}
                            className="px-3 py-2.5 text-lg font-bold text-amber-800 hover:bg-amber-100 transition"
                            aria-label="Increase"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAdd(product)}
                          className="flex-1 py-2.5 rounded-xl bg-gray-900 hover:bg-amber-500 text-white text-sm font-semibold transition shadow-sm"
                        >
                          {added === product.id ? "Added ✓" : "Add to cart"}
                        </button>
                      )}
                      <Link
                        href={`/products/${product.slug}${variant?.id ? `?v=${variant.id}` : ""}`}
                        className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:border-gray-300 hover:bg-gray-50"
                      >
                        View
                      </Link>
                    </div>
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