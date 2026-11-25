"use client";

import { errorMessage } from "@/lib/api";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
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


export default function VariantDetailPage() {
  return (
    <Suspense fallback={<div>Loading product variant...</div>}>
      <VariantDetailContent />
    </Suspense>
  );
}

function VariantDetailContent() {
  const { slug, variantId } = useParams<{
    slug: string;
    variantId: string;
  }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [variant, setVariant] = useState<ProductVariant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [qty, setQty] = useState(1);
  const { addItem } = useCart();
  const { success, error: toastError } = useToast();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const p = await fetchProductBySlug(slug);
        if (cancelled) return;
        setProduct(p);
        const v = p.variants?.find((x) => x.id === variantId) ?? null;
        if (!v) setError("Variant not found");
        setVariant(v);
      } catch (e) {
        if (!cancelled) setError(errorMessage(e, "Not found"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, variantId]);

  const image =
    variant?.media?.find((m) => m.resourceType === "image")?.url ??
    product?.media?.find((m) => m.resourceType === "image")?.url;

  const handleAdd = () => {
    if (!product || !variant?.id) return;
    if (variant.stock < 1) {
      toastError("Out of stock");
      return;
    }
    addItem({
      productId: product.id,
      productName: product.name,
      variantId: variant.id,
      variantName: variant.name,
      unitPrice: variant.price,
      quantity: Math.min(qty, variant.stock),
      image: image ?? undefined,
    });
    success(`Added ${product.name} (${variant.name}) to cart`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-3xl mx-auto w-full px-4 py-10">
        <Link
          href={`/products/${slug}`}
          className="text-sm text-amber-600 font-medium hover:underline mb-6 inline-block"
        >
          ← Back to product
        </Link>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-4 w-full" />
          </div>
        ) : error || !product || !variant ? (
          <div className="bg-white rounded-2xl border p-10 text-center text-gray-500">
            {error || "Not found"}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row gap-6">
              <div className="w-full sm:w-48 h-48 rounded-xl bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={image}
                    alt={variant.name}
                    className="max-h-full object-contain p-2"
                  />
                ) : (
                  <span className="text-gray-300 text-sm">No image</span>
                )}
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-500">{product.name}</p>
                <h1 className="text-2xl font-bold text-gray-900 mt-1">
                  {variant.name}
                </h1>
                <p className="text-2xl font-bold text-amber-600 mt-3">
                  ₹{toRupees(variant.price).toLocaleString()}
                </p>
                <p className="text-sm mt-2">
                  {variant.stock < 1 ? (
                    <span className="text-red-600 font-medium">Out of stock</span>
                  ) : variant.stock <= 5 ? (
                    <span className="text-amber-600 font-medium">
                      Only {variant.stock} left
                    </span>
                  ) : (
                    <span className="text-green-600 font-medium">
                      In stock ({variant.stock})
                    </span>
                  )}
                </p>
                {product.descriptionBlocks && product.descriptionBlocks.length > 0 ? (
                  <div className="mt-4 text-sm">
                    <DescriptionBlocks blocks={product.descriptionBlocks} />
                  </div>
                ) : (
                  <p className="text-sm text-gray-600 mt-4">{product.description}</p>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-3">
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
                </div>
              </div>
            </div>

            {(product.variants?.length ?? 0) > 1 && (
              <div className="mt-8 pt-6 border-t border-gray-100">
                <h2 className="text-sm font-semibold text-gray-700 mb-2">
                  Other variants
                </h2>
                <div className="flex flex-wrap gap-2">
                  {product.variants!
                    .filter((v) => v.id !== variant.id)
                    .map((v) => (
                      <Link
                        key={v.id}
                        href={`/products/${product.slug}/variants/${v.id}`}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm hover:border-amber-400"
                      >
                        {v.name} — ₹{toRupees(v.price).toLocaleString()}
                      </Link>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
