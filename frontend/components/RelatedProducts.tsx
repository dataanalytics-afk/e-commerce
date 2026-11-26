"use client";

/* eslint-disable @next/next/no-img-element -- remote Cloudinary images, sizes fixed by the layout */
import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchProducts, toRupees, type Product } from "@/lib/products";

/** "Often bought with": other active products from the same category */
export default function RelatedProducts({ product }: { product: Product }) {
  const [items, setItems] = useState<Product[]>([]);

  useEffect(() => {
    let off = false;
    fetchProducts()
      .then((all) => {
        if (off) return;
        const same = all.filter((p) => p.id !== product.id && p.isActive !== false && p.categoryId === product.categoryId);
        // prefer the same subcategory, then the rest of the category
        same.sort((a, b) => Number(b.subcategoryId === product.subcategoryId) - Number(a.subcategoryId === product.subcategoryId));
        setItems(same.slice(0, 4));
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [product.id, product.categoryId, product.subcategoryId]);

  if (!items.length) return null;

  return (
    <section className="" aria-labelledby="related-title">
      <h2 id="related-title" className="mb-6 text-[clamp(1.5rem,3vw,2rem)] font-extrabold">You may also like</h2>
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        {items.map((p) => {
          const img = p.media?.find((m) => m.resourceType === "image")?.url ?? p.variants?.[0]?.media?.find((m) => m.resourceType === "image")?.url;
          const from = p.variants?.length ? Math.min(...p.variants.map((v) => v.price)) : null;
          return (
            <li key={p.id}>
              <Link href={`/products/${p.slug}`} className="card-lift block overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--card)] group">
                <span className="flex aspect-square items-center justify-center bg-[#fff]">
                  {img ? <img src={img} alt="" className="h-full w-full object-contain p-4 transition-transform duration-700 group-hover:scale-105" /> : <span className="text-xs text-gray-300">No image</span>}
                </span>
                <span className="block p-4">
                  <span className="line-clamp-2 block text-sm font-bold">{p.name}</span>
                  {from !== null && <span className="mt-1 block text-base font-extrabold">from ₹{toRupees(from).toLocaleString("en-IN")}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
