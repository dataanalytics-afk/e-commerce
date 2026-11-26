import type { Metadata } from "next";
import ProductDetailClient from "./ProductDetailClient";
import { fetchProductBySlug, type Product } from "@/lib/products";
import { absoluteUrl, safeJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
export const instant = false;

async function getProduct(slug: string): Promise<Product | null> {
  try {
    const product = await fetchProductBySlug(slug);
    return product.isActive ? product : null;
  } catch { return null; }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product | Oltimo", robots: { index: false } };
  const description = product.description?.trim().slice(0, 155) || `Explore ${product.name} at Oltimo.`;
  const image = product.media?.find(item => item.resourceType === "image")?.url;
  return { title: `${product.name} | Oltimo`, description, alternates: { canonical: `/products/${slug}` }, openGraph: { type: "website", title: product.name, description, url: absoluteUrl(`/products/${slug}`), images: image ? [image] : [] } };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  const firstPrice = product?.variants?.filter(v => v.stock > 0).map(v => v.price).sort((a, b) => a - b)[0];
  return <>
    {product && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd({ "@context": "https://schema.org", "@type": "Product", name: product.name, description: product.description, sku: product.sku || undefined, brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined, image: product.media?.filter(item => item.resourceType === "image").map(item => item.url), url: absoluteUrl(`/products/${slug}`), ...(firstPrice !== undefined ? { offers: { "@type": "Offer", priceCurrency: "INR", price: (firstPrice / 100).toFixed(2), availability: "https://schema.org/InStock" } } : {}) }) }} />}
    {product && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") }, { "@type": "ListItem", position: 2, name: "Shop", item: absoluteUrl("/shop") }, { "@type": "ListItem", position: 3, name: product.name, item: absoluteUrl(`/products/${slug}`) }] }) }} />}
    <ProductDetailClient initialProduct={product} />
  </>;
}
