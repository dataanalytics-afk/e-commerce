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
  const [brand, setBrand] = useState("");
  const [grade, setGrade] = useState("");
  const [capacity, setCapacity] = useState("");
  const [size, setSize] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);
  const [loadError, setLoadError] = useState(false);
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
        if (!cancelled) { setProducts([]); setLoadError(true); }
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
      list = catId ? list.filter((p) => p.categoryId === catId) : [];
    }
    if (activeSub) {
      list = list.filter((p) => p.subcategoryId === activeSub);
    }
    if (brand) list = list.filter((p) => p.brand?.toLowerCase() === brand.toLowerCase());
    if (grade) list = list.filter((p) => p.grade?.toLowerCase() === grade.toLowerCase());
    if (capacity) list = list.filter((p) => p.capacity?.toLowerCase() === capacity.toLowerCase() || p.variants?.some((v) => v.name.toLowerCase().includes(capacity.toLowerCase())));
    if (size) list = list.filter((p) => p.size?.toLowerCase() === size.toLowerCase());
    const min = Number(minPrice) * 100;
    const max = Number(maxPrice) * 100;
    if (minPrice || maxPrice) list = list.filter((p) => p.variants?.some((v) => (!minPrice || v.price >= min) && (!maxPrice || v.price <= max)));
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          p.grade?.toLowerCase().includes(q) ||
          p.variants?.some((v) => v.name.toLowerCase().includes(q)),
      );
    }
    const price = (p: Product) => Math.min(...(p.variants?.map((v) => v.price) ?? [Infinity]));
    return [...list].sort((a, b) => sort === "price-low" ? price(a) - price(b) : sort === "price-high" ? price(b) - price(a) : sort === "newest" ? (b.createdAt || "").localeCompare(a.createdAt || "") : a.name.localeCompare(b.name));
  }, [products, selectedSlug, slugToId, search, activeSub, brand, grade, capacity, size, minPrice, maxPrice, sort]);

  const options = useMemo(() => {
    const unique = (values: (string | null | undefined)[]) => [...new Set(values.filter((v): v is string => Boolean(v)))].sort();
    const categoryId = selectedSlug ? slugToId.get(selectedSlug) : null;
    const scoped = selectedSlug ? products.filter((p) => p.categoryId === categoryId) : products;
    return { brands: unique(scoped.map((p) => p.brand)), grades: unique(scoped.map((p) => p.grade)), capacities: unique(scoped.map((p) => p.capacity)), sizes: unique(scoped.map((p) => p.size)) };
  }, [products, selectedSlug, slugToId]);
  const suggestions = useMemo(() => search.trim().length < 2 ? [] : products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())).slice(0, 8), [products, search]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / 12));
  const activePage = Math.min(page, pageCount);
  const visible = filtered.slice((activePage - 1) * 12, activePage * 12);
  const changeFilter = (setter: (value: string) => void) => (value: string) => { setter(value); setPage(1); };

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
              : "Products currently available in the live shop"}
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
            onChange={(e) => changeFilter(setSearch)(e.target.value)}
            list="product-search-suggestions"
            aria-label="Search products"
            placeholder="Search by name or variant…"
            className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-200 bg-white text-sm shadow-sm outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400"
          />
          <datalist id="product-search-suggestions">{suggestions.map((p) => <option key={p.id} value={p.name} />)}</datalist>
        </div>

        <details className="catalog-filters group mb-8 rounded-2xl border border-[var(--border)] p-4 lg:border-0 lg:p-0">
          <summary className="min-h-11 cursor-pointer font-semibold lg:hidden">Filters and sort</summary>
          <div className="catalog-filter-panel mt-4 hidden gap-3 group-open:grid sm:grid-cols-2 lg:mt-0 lg:!grid lg:grid-cols-4">
          {([ ["Brand", brand, options.brands, setBrand], ["Grade", grade, options.grades, setGrade], ["Capacity", capacity, options.capacities, setCapacity], ["Size", size, options.sizes, setSize] ] as const).map(([label, value, values, setter]) => <label key={label} className="text-sm font-medium">{label}<select value={value} onChange={(e) => changeFilter(setter)(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm"><option value="">All {label.toLowerCase()}s</option>{values.map((v) => <option key={v} value={v}>{v}</option>)}</select></label>)}
          <label className="text-sm font-medium">Min price (₹)<input type="number" min="0" inputMode="numeric" value={minPrice} onChange={(e) => changeFilter(setMinPrice)(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm" /></label>
          <label className="text-sm font-medium">Max price (₹)<input type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(e) => changeFilter(setMaxPrice)(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm" /></label>
          <label className="text-sm font-medium">Sort by<select value={sort} onChange={(e) => changeFilter(setSort)(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm"><option value="name">Name</option><option value="newest">Newest</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label>
          <div className="flex items-end"><button type="button" onClick={() => { setSearch(""); setBrand(""); setGrade(""); setCapacity(""); setSize(""); setMinPrice(""); setMaxPrice(""); setSort("name"); setPage(1); }} className="min-h-11 rounded-xl border border-gray-200 px-4 text-sm font-semibold">Clear filters</button></div>
          </div>
        </details>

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

        {loadError ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-800">The live catalogue could not be loaded. Please try again later or contact Oltimo.</p>
        ) : loading ? (
          <ProductGridSkeleton />
        ) : filtered.length === 0 ? (
          <div className="text-center text-gray-400 py-12">
            {selectedSlug && !slugToId.has(selectedSlug) ? "No live products are listed in this category yet. Contact Oltimo for availability." : "No products match your filters."}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {visible.map((product) => {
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
        {!loading && !loadError && filtered.length > 0 && <div className="mt-10 flex flex-wrap items-center justify-center gap-3 text-sm"><button type="button" disabled={activePage <= 1} onClick={() => setPage(activePage - 1)} className="min-h-11 rounded-xl border border-gray-200 px-4 disabled:opacity-50">Previous</button><span>Page {activePage} of {pageCount} · {filtered.length} products</span><button type="button" disabled={activePage >= pageCount} onClick={() => setPage(activePage + 1)} className="min-h-11 rounded-xl border border-gray-200 px-4 disabled:opacity-50">Next</button></div>}
      </div>
    </section>
  );
}
