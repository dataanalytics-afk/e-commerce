import type { MetadataRoute } from "next";
import { oldSiteProducts } from "@/lib/old-site-catalog";
import { absoluteUrl } from "@/lib/seo";
import { fetchProducts } from "@/lib/products";
import { connection } from "next/server";

const publicPaths = ["/", "/about", "/contact", "/shop", "/lubricants", "/batteries", "/tyres", "/services", "/finder", "/learn/viscosity"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const liveProducts = process.env.NEXT_PUBLIC_API_URL ? await fetchProducts().catch(() => []) : [];
  return [
    ...publicPaths.map(path => ({ url: absoluteUrl(path), changeFrequency: "monthly" as const, priority: path === "/" ? 1 : 0.7 })),
    ...oldSiteProducts.map(product => ({ url: absoluteUrl(`/lubricants/${product.slug}`), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...liveProducts.filter(product => product.isActive).map(product => ({ url: absoluteUrl(`/products/${product.slug}`), lastModified: product.updatedAt ? new Date(product.updatedAt) : undefined, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
