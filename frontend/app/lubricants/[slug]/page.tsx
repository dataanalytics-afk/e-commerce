import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteShell from "@/components/SiteShell";
import { findOldSiteProduct, oldSiteProducts } from "@/lib/old-site-catalog";
import { absoluteUrl, safeJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() { return oldSiteProducts.map(product => ({ slug: product.slug })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = findOldSiteProduct(slug);
  if (!product) return { title: "Product not found | Oltimo" };
  return { title: `${product.name} | Oltimo Lubricants`, description: (product.summary || product.description).slice(0, 155), alternates: { canonical: `/lubricants/${slug}` }, openGraph: { type: "website", title: product.name, description: product.summary || product.description.slice(0, 155), url: absoluteUrl(`/lubricants/${slug}`), images: product.imageLocal ? [product.imageLocal] : [] } };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = findOldSiteProduct(slug);
  if (!product) notFound();
  const specs = Object.entries(product.specs);
  const whatsapp = `https://wa.me/919717139396?text=${encodeURIComponent(`Hello Oltimo, I would like a quote for ${product.name}.`)}`;
  return <SiteShell><article className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-16">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd({ "@context": "https://schema.org", "@type": "Product", name: product.name, description: product.summary || product.description, image: product.imageLocal ? [absoluteUrl(product.imageLocal)] : undefined, brand: { "@type": "Brand", name: product.brand }, sku: product.sku || undefined, url: absoluteUrl(`/lubricants/${slug}`), ...(product.pricePaise !== null && product.stock !== null ? { offers: { "@type": "Offer", priceCurrency: "INR", price: (product.pricePaise / 100).toFixed(2), availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" } } : {}) }) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") }, { "@type": "ListItem", position: 2, name: "Lubricants", item: absoluteUrl("/lubricants") }, { "@type": "ListItem", position: 3, name: product.name, item: absoluteUrl(`/lubricants/${slug}`) }] }) }} />
    <nav aria-label="Breadcrumb" className="text-sm text-gray-600 dark:text-[var(--muted)]"><Link href="/">Home</Link> / <Link href="/lubricants">Lubricants</Link> / <span aria-current="page">{product.name}</span></nav>
    <div className="mt-8 grid gap-9 lg:grid-cols-2 lg:gap-14">
      <div className="relative aspect-square overflow-hidden rounded-[28px] border border-[var(--border)] bg-[#fff]"><Image src={product.imageLocal || product.imageSource || "/oltimo/automotive.webp"} alt={product.name} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-contain p-6" /></div>
      <div><p className="text-sm font-bold uppercase tracking-[.18em] text-amber-700 dark:text-amber-300">Oltimo lubricants</p><h1 className="mt-3 text-3xl font-extrabold tracking-tight md:text-4xl">{product.name}</h1><p className="mt-5 text-base leading-7 text-gray-600 dark:text-[var(--muted)]">{product.summary || product.description.slice(0, 300)}</p><div className="mt-7 o-card p-6 dark:bg-[var(--card)]"><p className="text-2xl font-bold">Price on request</p><p className="mt-2 text-sm text-gray-600 dark:text-[var(--muted)]">The old catalogue does not provide a verified INR price or live stock. Request a quote before ordering.</p><div className="mt-6 flex flex-wrap gap-3"><a href={whatsapp} className="inline-flex min-h-11 items-center rounded-full bg-amber-400 px-5 font-semibold text-slate-950">Ask on WhatsApp</a><Link href="/contact" className="inline-flex min-h-11 items-center rounded-full border border-gray-200 px-5 font-semibold">Contact Oltimo</Link></div></div>
        <dl className="mt-7 grid grid-cols-2 gap-4 text-sm">{[["Brand", product.brand], ["Grade", product.grade], ["Capacity", product.capacity], ["Size", product.size]].filter(([, value]) => value).map(([label, value]) => <div key={label} className="rounded-xl border border-gray-200 p-4"><dt className="text-gray-600 dark:text-[var(--muted)]">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>)}</dl>
      </div>
    </div>
    {specs.length > 0 && <section className="mt-14"><h2 className="text-2xl font-bold">Specifications</h2><dl className="mt-5 overflow-hidden rounded-2xl border border-gray-200">{specs.map(([key, value]) => <div key={key} className="grid gap-1 border-b border-gray-200 bg-white px-5 py-3 last:border-b-0 sm:grid-cols-[180px_1fr] dark:bg-[var(--card)]"><dt className="font-semibold">{key}</dt><dd className="text-gray-600 dark:text-[var(--muted)]">{value}</dd></div>)}</dl></section>}
    <section className="mt-14 max-w-4xl"><h2 className="text-2xl font-bold">Product details</h2><p className="mt-5 leading-8 text-gray-600 dark:text-[var(--muted)]">{product.description}</p><p className="mt-6 text-xs text-gray-600 dark:text-[var(--muted)]">Product information is sourced from <a className="underline" href={product.sourceUrl}>Oltimo&apos;s existing listing</a>. Confirm technical suitability with Oltimo before use.</p></section>
  </article></SiteShell>;
}
