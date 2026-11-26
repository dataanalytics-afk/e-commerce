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
  `o-chip ${on ? "!bg-[#161616] !border-[#161616] !text-white dark:!bg-[#f88828] dark:!border-[#f88828] dark:!text-[#161616]" : ""}`;

export default function ProductGrid({ selectedSlug = null }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() =>
    typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("q") ?? "",
  );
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
        <div className="mb-8">
          <p className="section-label">Oltimo catalogue</p>
          <h2 className="text-[clamp(1.75rem,3.6vw,2.75rem)] font-extrabold leading-tight">
            Shop the premium range
          </h2>
          <p className="mt-2 text-[var(--muted)] max-w-xl">
            {selectedSlug
              ? `Showing ${selectedSlug} — choose a variant and add to cart`
              : "Products currently available in the live shop"}
          </p>
        </div>

        <div className="mb-6 max-w-xl relative">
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
            className="w-full min-h-12 pl-11 pr-4 rounded-full border-[1.5px] border-[var(--border)] bg-[var(--card)] text-base sm:text-sm outline-none transition focus:border-[#f88828] focus:ring-4 focus:ring-[#f88828]/15"
          />
          <datalist id="product-search-suggestions">{suggestions.map((p) => <option key={p.id} value={p.name} />)}</datalist>
        </div>

        <details className="catalog-filters group mb-8 rounded-2xl border border-[var(--border)] p-4 lg:border-0 lg:p-0">
          <summary className="min-h-11 cursor-pointer font-semibold lg:hidden">Filters and sort</summary>
          <div className="catalog-filter-panel mt-4 hidden gap-3 group-open:grid sm:grid-cols-2 lg:mt-0 lg:!grid lg:grid-cols-4">
          {([ ["Brand", brand, options.brands, setBrand], ["Grade", grade, options.grades, setGrade], ["Capacity", capacity, options.capacities, setCapacity], ["Size", size, options.sizes, setSize] ] as const).map(([label, value, values, setter]) => <label key={label} className="text-sm font-medium">{label}<select value={value} onChange={(e) => changeFilter(setter)(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-base sm:text-sm"><option value="">All {label.toLowerCase()}s</option>{values.map((v) => <option key={v} value={v}>{v}</option>)}</select></label>)}
          <label className="text-sm font-medium">Min price (₹)<input type="number" min="0" inputMode="numeric" value={minPrice} onChange={(e) => changeFilter(setMinPrice)(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-base sm:text-sm" /></label>
          <label className="text-sm font-medium">Max price (₹)<input type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(e) => changeFilter(setMaxPrice)(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-base sm:text-sm" /></label>
          <label className="text-sm font-medium">Sort by<select value={sort} onChange={(e) => changeFilter(setSort)(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-base sm:text-sm"><option value="name">Name</option><option value="newest">Newest</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label>
          <div className="flex items-end"><button type="button" onClick={() => { setSearch(""); setBrand(""); setGrade(""); setCapacity(""); setSize(""); setMinPrice(""); setMaxPrice(""); setSort("name"); setPage(1); }} className="min-h-11 rounded-full border border-[var(--border)] px-5 font-semibold transition-colors hover:border-[#f88828] text-sm font-semibold">Clear filters</button></div>
          </div>
        </details>

        {visibleSubs.length > 0 && (
          <div className="mb-8 flex flex-wrap gap-2">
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
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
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
                  className="card-lift group flex flex-col overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--card)]"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative block aspect-square overflow-hidden bg-[#fff]"
                  >
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={image}
                        alt={product.name}
                        className="w-full h-full object-contain p-3 sm:p-5 transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300 text-sm">
                        No image
                      </div>
                    )}
                    {outOfStock && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#161616] text-white text-[10px] font-bold">
                        Out of stock
                      </span>
                    )}
                    {lowStock && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#f88828] text-[#161616] text-[10px] font-bold">
                        Only {variant!.stock} left
                      </span>
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col p-3 sm:p-4">
                    <Link href={`/products/${product.slug}`}>
                      <h3 className="mb-1 line-clamp-2 text-sm font-bold leading-snug transition-colors hover:text-[var(--brand-accent-text)] sm:text-base">
                        {product.name}
                      </h3>
                    </Link>
                    <p className="mb-3 hidden flex-1 text-sm leading-relaxed text-[var(--muted)] line-clamp-2 sm:block">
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
                        className="mb-2 min-h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-2 text-xs sm:text-sm"
                      >
                        {product.variants!.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} — ₹{toRupees(v.price).toLocaleString()}
                            {v.stock < 1 ? " (OOS)" : ""}
                          </option>
                        ))}
                      </select>
                    )}

                    <p className="mb-3 mt-auto text-lg font-extrabold tracking-tight">
                      {variant
                        ? `₹${toRupees(variant.price).toLocaleString()}`
                        : "—"}
                    </p>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      {outOfStock ? (
                        <button
                          type="button"
                          disabled
                          className="min-h-11 flex-1 rounded-full bg-[var(--surface-raised)] text-sm font-semibold text-[var(--muted)] cursor-not-allowed"
                        >
                          Out of stock
                        </button>
                      ) : cartQty > 0 ? (
                        <div className="flex min-h-11 flex-1 items-center justify-between overflow-hidden rounded-full bg-[#f88828] text-[#161616]">
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(variant!.id!, cartQty - 1)
                            }
                            className="h-11 w-11 text-lg font-bold transition hover:bg-black/10"
                            aria-label="Decrease"
                          >
                            −
                          </button>
                          <span className="text-sm font-extrabold tabular-nums">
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
                            className="h-11 w-11 text-lg font-bold transition hover:bg-black/10"
                            aria-label="Increase"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAdd(product)}
                          className="min-h-11 flex-1 rounded-full bg-[#161616] text-sm font-bold text-white transition-colors hover:bg-[#f88828] hover:text-[#161616] active:scale-[.97] dark:bg-[var(--card)] dark:text-[#161616]"
                        >
                          {added === product.id ? "Added ✓" : "Add to cart"}
                        </button>
                      )}
                      <Link
                        href={`/products/${product.slug}${variant?.id ? `?v=${variant.id}` : ""}`}
                        className="hidden min-h-11 items-center justify-center rounded-full border border-[var(--border)] px-4 text-sm font-semibold transition-colors hover:border-[#f88828] sm:inline-flex"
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
        {!loading && !loadError && filtered.length > 0 && <div className="mt-10 flex flex-wrap items-center justify-center gap-3 text-sm"><button type="button" disabled={activePage <= 1} onClick={() => setPage(activePage - 1)} className="min-h-11 rounded-full border border-[var(--border)] px-5 font-semibold transition-colors hover:border-[#f88828] disabled:opacity-50">Previous</button><span>Page {activePage} of {pageCount} · {filtered.length} products</span><button type="button" disabled={activePage >= pageCount} onClick={() => setPage(activePage + 1)} className="min-h-11 rounded-full border border-[var(--border)] px-5 font-semibold transition-colors hover:border-[#f88828] disabled:opacity-50">Next</button></div>}
      </div>
    </section>
  );
}
