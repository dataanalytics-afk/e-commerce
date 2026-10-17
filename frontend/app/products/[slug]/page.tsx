"use client";

import { useCallback, useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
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

function ProductDetailInner() {
  const { slug } = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const vQuery = searchParams.get("v");

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [variantId, setVariantId] = useState("");
  const [qty, setQty] = useState(1);
  const [mainImage, setMainImage] = useState<string | null>(null);
  const { addItem } = useCart();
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
      } catch (e: any) {
        if (!cancelled) setError(e.message || "Product not found");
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

  const handleAdd = () => {
    if (!product || !variant?.id) return;
    if (variant.stock < 1) {
      toastError("Out of stock");
      return;
    }
    if (qty > variant.stock) {
      toastError(`Only ${variant.stock} available`);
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
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-10">
        <Link
          href="/#products"
          className="text-sm text-amber-600 font-medium hover:underline mb-6 inline-block"
        >
          ← Back to products
        </Link>

        {loading ? (
   <div className="flex flex-col gap-6">
    {/* Image skeleton on top */}
    <Skeleton className="w-full max-w-2xl mx-auto aspect-square" />

    {/* Add to cart / product details skeleton below image */}
    <div className="space-y-4">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-12 w-40" />
      <Skeleton className="h-10 w-48" />
    </div>

    {/* Description skeleton at the bottom */}
    <div className="space-y-3">
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-4/6" />
    </div>
  </div>
        ) : error || !product ? (
          <div className="bg-white rounded-2xl border p-10 text-center text-gray-500">
            {error || "Product not found"}
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div>
       
<div className="bg-white rounded-2xl border border-gray-200 w-full max-w-md mx-auto aspect-square flex items-center justify-center overflow-hidden">
  {mainImage ? (
    <img
      src={mainImage}
      alt={product.name}
      className="w-full h-full object-contain p-8"
    />
  ) : (
    <span>No image</span>
  )}
</div>

              {gallery.length > 1 && (
                <div className="flex gap-2 mt-3 overflow-x-auto">
                  {gallery.map((url) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setMainImage(url)}
                      className={`shrink-0 w-16 h-16 rounded-lg border overflow-hidden ${
                        mainImage === url
                          ? "border-amber-500 ring-2 ring-amber-200"
                          : "border-gray-200"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                {product.name}
              </h1>
              {product.descriptionBlocks && product.descriptionBlocks.length > 0 ? (
                <div className="mt-5">
                  <DescriptionBlocks blocks={product.descriptionBlocks} />
                </div>
              ) : (
                <p className="text-gray-600 mt-3 leading-relaxed">
                  {product.description}
                </p>
              )}

              <div className="mt-6">
                <h2 className="text-sm font-semibold text-gray-700 mb-2">
                  Variants
                </h2>
                <div className="flex flex-wrap gap-2">
                  {product.variants?.map((v) => {
                    const oos = v.stock < 1;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onPickVariant(v.id!)}
                        className={`px-3 py-2 rounded-xl border text-sm transition ${
                          variantId === v.id
                            ? "border-amber-500 bg-amber-50 text-amber-900"
                            : "border-gray-200 hover:border-gray-300"
                        } ${oos ? "opacity-50" : ""}`}
                      >
                        <span className="font-medium">{v.name}</span>
                        <span className="text-gray-500 ml-2">
                          ₹{toRupees(v.price).toLocaleString()}
                        </span>
                        {oos && (
                          <span className="ml-1 text-red-500 text-xs">OOS</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {variant && (
                <div className="mt-6 p-4 rounded-2xl bg-white border border-gray-200">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <div className="text-sm text-gray-500">{variant.name}</div>
                      <div className="text-2xl font-bold text-amber-600">
                        ₹{toRupees(variant.price).toLocaleString()}
                      </div>
                    </div>
                    <div className="text-sm">
                      {variant.stock < 1 ? (
                        <span className="text-red-600 font-medium">
                          Out of stock
                        </span>
                      ) : variant.stock <= 5 ? (
                        <span className="text-amber-600 font-medium">
                          Only {variant.stock} left
                        </span>
                      ) : (
                        <span className="text-green-600 font-medium">
                          In stock ({variant.stock})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <label className="text-sm text-gray-600">Qty</label>
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, variant.stock)}
                      value={qty}
                      disabled={variant.stock < 1}
                      onChange={(e) =>
                        setQty(
                          Math.min(
                            variant.stock,
                            Math.max(1, parseInt(e.target.value, 10) || 1),
                          ),
                        )
                      }
                      className="w-20 px-2 py-1.5 rounded-lg border text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleAdd}
                      disabled={variant.stock < 1}
                      className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white text-sm font-semibold"
                    >
                      {variant.stock < 1 ? "Out of stock" : "Add to cart"}
                    </button>
                    <Link
                      href={`/products/${product.slug}/variants/${variant.id}`}
                      className="text-sm text-amber-600 font-medium hover:underline"
                    >
                      Variant page →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-gray-400 animate-pulse">
          Loading…
        </div>
      }
    >
      <ProductDetailInner />
    </Suspense>
  );
}