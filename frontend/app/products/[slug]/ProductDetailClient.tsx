"use client";

import { errorMessage } from "@/lib/api";

import { useCallback, useEffect, useMemo, useState, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import DescriptionBlocks from "@/components/DescriptionBlocks";
import {
  fetchProductBySlug,
  toRupees,
  type Product,
  type ProductVariant,
} from "@/lib/products";
import { useCart } from "@/lib/cart";
import { useToast } from "@/lib/toast";
import { Skeleton } from "@/components/Skeleton";
import PackSizePicker from "@/components/PackSizePicker";
import RelatedProducts from "@/components/RelatedProducts";

function ProductDetailInner({ initialProduct }: { initialProduct: Product | null }) {
  const { slug } = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const vQuery = searchParams.get("v");
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(initialProduct);
  const [loading, setLoading] = useState(!initialProduct);
  const [error, setError] = useState("");
  const [variantId, setVariantId] = useState(() => (vQuery && initialProduct?.variants?.find(v => v.id === vQuery)?.id) || initialProduct?.variants?.find(v => v.stock > 0)?.id || initialProduct?.variants?.[0]?.id || "");
  const [qty, setQty] = useState(1);
  const [mainImage, setMainImage] = useState<string | null>(() => initialProduct?.media?.find(m => m.resourceType === "image")?.url || initialProduct?.variants?.[0]?.media?.find(m => m.resourceType === "image")?.url || null);
  const { addItem, items } = useCart();
  const { success, error: toastError } = useToast();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const p = await fetchProductBySlug(slug);
        if (cancelled) return;
        setProduct(p);
        const preferred =
          (vQuery && p.variants?.find((v) => v.id === vQuery)?.id) ||
          p.variants?.find((v) => v.stock > 0)?.id ||
          p.variants?.[0]?.id ||
          "";
        setVariantId(preferred);
        const img =
          p.media?.find((m) => m.resourceType === "image")?.url ??
          p.variants
            ?.find((v) => v.id === preferred)
            ?.media?.find((m) => m.resourceType === "image")?.url ??
          null;
        setMainImage(img);
      } catch (e) {
        if (!cancelled) setError(errorMessage(e, "Product not found"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, vQuery]);

  const variant: ProductVariant | undefined = useMemo(
    () => product?.variants?.find((v) => v.id === variantId),
    [product, variantId],
  );

  const gallery = useMemo(() => {
    if (!product) return [] as string[];
    const urls: string[] = [];
    product.media
      ?.filter((m) => m.resourceType === "image")
      .forEach((m) => urls.push(m.url));
    product.variants?.forEach((v) => {
      v.media
        ?.filter((m) => m.resourceType === "image")
        .forEach((m) => {
          if (!urls.includes(m.url)) urls.push(m.url);
        });
    });
    return urls;
  }, [product]);

  const onPickVariant = useCallback(
    (id: string) => {
      setVariantId(id);
      setQty(1);
      const v = product?.variants?.find((x) => x.id === id);
      const img = v?.media?.find((m) => m.resourceType === "image")?.url;
      if (img) setMainImage(img);
    },
    [product],
  );

  const handleAdd = (buyNow = false) => {
    if (!product || !variant?.id) return;
    if (variant.stock < 1) {
      toastError("Out of stock");
      return;
    }
    const alreadyInCart = items.find(item => item.variantId === variant.id)?.quantity ?? 0;
    if (qty + alreadyInCart > variant.stock) {
      toastError(`Only ${variant.stock} available; ${alreadyInCart} already in your cart`);
      return;
    }
    const image =
      mainImage ?? product.media?.find((m) => m.resourceType === "image")?.url;
    addItem({
      productId: product.id,
      productName: product.name,
      variantId: variant.id,
      variantName: variant.name,
      unitPrice: variant.price,
      quantity: qty,
      image: image ?? undefined,
    });
    success(`Added ${product.name} (${variant.name}) × ${qty}`);
    if (buyNow) router.push("/checkout");
  };

  const stock = variant?.stock ?? 0;
  const perks = [
    ["Genuine Oltimo", "Direct from our Gurugram plant"],
    ["Fast dispatch", "PAN India delivery"],
    ["Secure checkout", "Safe, encrypted payments"],
    ["Expert help", "WhatsApp +91 97171 39396"],
  ] as const;

  return (
    <SiteShell>
      <div className="brand-container py-5 md:py-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 overflow-hidden text-sm text-[var(--muted)]">
          <Link href="/" className="hover:text-[var(--foreground)]">Home</Link><span aria-hidden>/</span>
          <Link href="/shop" className="hover:text-[var(--foreground)]">Shop</Link>
          {product && <><span aria-hidden>/</span><span className="truncate font-semibold text-[var(--foreground)]">{product.name}</span></>}
        </nav>

        {loading ? (
          <div className="grid gap-8 lg:grid-cols-2">
            <Skeleton className="aspect-square w-full rounded-[28px]" />
            <div className="space-y-4">
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          </div>
        ) : error || !product ? (
          <div className="o-card mx-auto max-w-lg p-10 text-center">
            <p className="text-lg font-bold">{error || "Product not found"}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">It may have been moved or is no longer listed.</p>
            <Link href="/shop" className="o-btn o-btn-primary mt-6">Browse all products</Link>
          </div>
        ) : (
          <>
            <div className="grid gap-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-14">
              {/* Gallery */}
              <div className="lg:sticky lg:top-[136px] lg:self-start">
                <div className="relative aspect-square overflow-hidden rounded-[28px] border border-[var(--border)] bg-[#fff]">
                  {mainImage ? (
                    <Image key={mainImage} src={mainImage} alt={product.name} fill priority sizes="(max-width: 1024px) 100vw, 55vw" className="animate-[rise-in_.4s_var(--ease-out)_both] object-contain p-6 sm:p-10" />
                  ) : (
                    <span className="grid h-full place-items-center text-sm text-[var(--muted)]">No image</span>
                  )}
                  {variant && stock > 0 && stock <= 5 && <span className="absolute left-4 top-4 rounded-full bg-[#f88828] px-3 py-1 text-xs font-bold text-[#161616]">Only {stock} left</span>}
                </div>
                {gallery.length > 1 && (
                  <div className="o-scroll-x mt-3 gap-2">
                    {gallery.map((url, n) => (
                      <button key={url} type="button" onClick={() => setMainImage(url)} aria-label={`Show image ${n + 1}`} aria-pressed={mainImage === url}
                        className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 bg-[#fff] transition ${mainImage === url ? "border-[#f88828]" : "border-transparent opacity-70 hover:opacity-100"}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt="" className="h-full w-full object-contain p-1.5" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Buy box */}
              <div>
                <p className="section-label">Oltimo{product.brand ? ` · ${product.brand}` : ""}{product.grade ? ` · ${product.grade}` : ""}</p>
                <h1 className="text-[clamp(1.75rem,3.5vw,2.75rem)] font-extrabold leading-tight">{product.name}</h1>

                {variant && (
                  <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-2">
                    <span className="text-4xl font-extrabold tracking-tight">₹{toRupees(variant.price).toLocaleString()}</span>
                    <span className="pb-1 text-sm text-[var(--muted)]">{variant.name}</span>
                    <span className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${stock < 1 ? "bg-red-500/10 text-[var(--danger)]" : "bg-emerald-500/10 text-[var(--success)]"}`}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />{stock < 1 ? "Out of stock" : stock <= 5 ? `Only ${stock} left` : "In stock"}
                    </span>
                  </div>
                )}

                <div className="mt-7 border-t border-[var(--border)] pt-6">
                  <PackSizePicker variants={product.variants ?? []} value={variantId} onChange={onPickVariant} />
                  <p className="mt-3 text-sm text-[var(--muted)]">Not sure which one? <Link href="/finder" className="font-semibold text-[var(--brand-accent-text)] hover:underline">Use the vehicle finder</Link></p>
                </div>

                {variant && (
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <div className="flex h-14 items-center justify-between rounded-full border-[1.5px] border-[var(--border)] sm:w-40" role="group" aria-label="Quantity">
                      <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={stock < 1 || qty <= 1} aria-label="Decrease quantity" className="h-14 w-14 text-xl font-bold disabled:opacity-30">−</button>
                      <span className="text-base font-extrabold tabular-nums" aria-live="polite">{qty}</span>
                      <button type="button" onClick={() => setQty((q) => Math.min(stock, q + 1))} disabled={stock < 1 || qty >= stock} aria-label="Increase quantity" className="h-14 w-14 text-xl font-bold disabled:opacity-30">+</button>
                    </div>
                    <button type="button" onClick={() => handleAdd()} disabled={stock < 1} className="o-btn o-btn-dark h-14 flex-1 disabled:cursor-not-allowed disabled:opacity-40">{stock < 1 ? "Out of stock" : "Add to cart"}</button>
                    <button type="button" onClick={() => handleAdd(true)} disabled={stock < 1} className="o-btn o-btn-primary h-14 flex-1 disabled:cursor-not-allowed disabled:opacity-40">Buy now</button>
                  </div>
                )}

                <ul className="mt-6 grid grid-cols-2 gap-3">
                  {perks.map(([t, d]) => <li key={t} className="rounded-2xl bg-[var(--surface-raised)] p-4"><p className="text-sm font-bold">{t}</p><p className="mt-0.5 text-xs text-[var(--muted)]">{d}</p></li>)}
                </ul>

                <a href={`https://wa.me/919717139396?text=${encodeURIComponent(`Hi Oltimo, I am interested in ${product.name}${variant ? ` (${variant.name})` : ""}.`)}`} className="mt-4 flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-[var(--border)] px-5 text-sm font-semibold transition-colors hover:border-[#f88828]">
                  Need bulk quantity or a custom pack? Ask on WhatsApp <span aria-hidden>↗</span>
                </a>

                <div className="mt-8 border-t border-[var(--border)] pt-7">
                  <h2 className="text-lg font-extrabold">Product details</h2>
                  {product.descriptionBlocks && product.descriptionBlocks.length > 0 ? (
                    <div className="mt-4"><DescriptionBlocks blocks={product.descriptionBlocks} /></div>
                  ) : (
                    <p className="mt-3 leading-7 text-[var(--muted)]">{product.description}</p>
                  )}
                  {variant && <Link href={`/products/${product.slug}/variants/${variant.id}`} className="mt-4 inline-block text-sm font-semibold text-[var(--brand-accent-text)] hover:underline">Full {variant.name} specifications →</Link>}
                </div>
              </div>
            </div>

            <div className="mt-14 md:mt-20"><RelatedProducts product={product} /></div>

            {/* Sticky buy bar on phones and tablets, above the bottom nav */}
            {variant && (
              <div className="fixed inset-x-0 z-40 border-t border-[var(--border)] bg-[var(--card)] px-4 py-3 shadow-[0_-8px_24px_-12px_rgba(0,0,0,.2)] lg:hidden" style={{ bottom: "calc(62px + env(safe-area-inset-bottom))" }}>
                <div className="mx-auto flex max-w-xl items-center gap-3">
                  <div className="min-w-0 flex-1"><p className="truncate text-xs text-[var(--muted)]">{variant.name}</p><p className="text-lg font-extrabold">₹{toRupees(variant.price).toLocaleString()}</p></div>
                  <button type="button" onClick={() => handleAdd()} disabled={stock < 1} className="o-btn o-btn-primary disabled:opacity-40">{stock < 1 ? "Out of stock" : "Add to cart"}</button>
                </div>
              </div>
            )}
            <div className="h-20 lg:hidden" aria-hidden />
          </>
        )}
      </div>
    </SiteShell>
  );
}

export default function ProductDetailClient({ initialProduct }: { initialProduct: Product | null }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-[var(--muted)] animate-pulse">
          Loading…
        </div>
      }
    >
      <ProductDetailInner initialProduct={initialProduct} />
    </Suspense>
  );
}
