import Image from "next/image";
import Link from "next/link";
import SiteShell from "@/components/SiteShell";
import DeferredProductGrid from "@/components/DeferredProductGrid";
import PublishedLubricants from "@/components/PublishedLubricants";
import { oldSiteProducts } from "@/lib/old-site-catalog";

type Category = "lubricants" | "batteries" | "tyres";
const info = {
  lubricants: { title: "Lubricants", intro: "Explore Oltimo automotive and industrial oils, greases and specialty products.", image: "/oltimo/automotive-hero.webp", alt: "Oltimo lubricant product", illustrative: false },
  batteries: { title: "Batteries", intro: "Share your vehicle or application. Product specifications and availability are being confirmed.", image: "/showcase/battery.webp", alt: "Illustrative automotive battery", illustrative: true },
  tyres: { title: "Tyres", intro: "Tell us your vehicle and tyre size. Product specifications and availability are being confirmed.", image: "/showcase/tyre.webp", alt: "Illustrative vehicle tyre", illustrative: true },
} as const;
const categories = [
  { href: "/lubricants", name: "Lubricants" },
  { href: "/batteries", name: "Batteries" },
  { href: "/tyres", name: "Tyres" },
] as const;

export default function CatalogCategoryPage({ category }: { category: Category }) {
  const item = info[category];
  return <SiteShell>
    <section className="bg-[#202020] text-[#faf8f4]"><div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-2 md:items-center md:px-8 md:py-20"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ffad6b]">The Oltimo range / {item.title}</p><h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-6xl">{item.title}</h1><p className="mt-5 max-w-xl leading-7 text-[#e5e0d8]">{item.intro}</p><Link href="#catalogue" className="mt-7 inline-flex min-h-12 items-center rounded-lg bg-[#f88828] px-5 font-semibold text-[#202020]">{category === "lubricants" ? "Browse products" : "Ask about availability"}</Link></div><div className="relative h-64 overflow-hidden rounded-2xl bg-[#393936] md:h-80"><Image src={item.image} alt={item.alt} fill priority unoptimized={category === "lubricants"} sizes="(max-width: 768px) 100vw, 50vw" className="object-contain p-4" />{item.illustrative && <span className="absolute bottom-3 left-3 rounded-md bg-[#202020] px-3 py-1 text-xs font-semibold">Illustrative image</span>}</div></div></section>
    <nav aria-label="Switch product category" className="sticky top-[112px] z-30 border-b border-[var(--border)] bg-[var(--card)]/95"><div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 py-3 md:px-8">{categories.map(({ href, name }) => <Link key={href} href={href} aria-current={href === `/${category}` ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-5 text-sm font-semibold ${href === `/${category}` ? "bg-[#f88828] text-[#202020]" : "border border-[var(--border)]"}`}>{name}</Link>)}</div></nav>
    {category === "lubricants" ? <div id="catalogue" className="scroll-mt-44"><DeferredProductGrid selectedSlug="lubricants" /><section className="mx-auto max-w-7xl px-5 pb-20 md:px-8"><PublishedLubricants products={oldSiteProducts.map(product => ({ sourceId: product.sourceId, slug: product.slug, name: product.name, summary: product.summary, grade: product.grade, capacity: product.capacity, imageLocal: product.imageLocal, searchText: [product.name, product.summary, product.grade, product.capacity, product.specs.Type, product.specs.Application].filter(Boolean).join(" ").toLowerCase() }))} /></section></div> :
      <section id="catalogue" className="mx-auto max-w-7xl scroll-mt-44 px-5 py-16 md:px-8 md:py-20"><div className="grid gap-8 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 md:grid-cols-[.8fr_1.2fr] md:p-10"><div className="relative min-h-64 rounded-xl bg-[#eee9e0]"><Image src={item.image} alt={item.alt} fill sizes="(max-width: 768px) 100vw, 35vw" className="object-contain p-5" /></div><div className="flex flex-col justify-center"><p className="text-xs font-bold uppercase tracking-[.18em] text-[var(--accent)]">Catalogue preview · specifications pending</p><h2 className="mt-3 text-3xl font-bold">Find the right {category === "batteries" ? "battery" : "tyre"}</h2><p className="mt-4 leading-7 opacity-80">The published Oltimo site does not yet provide verified {category} models, sizes, prices or stock. Tell us what you need and the team can follow up with available options.</p><p className="mt-3 text-sm font-semibold">Illustrative image · no confirmed SKU</p><div className="mt-7 flex flex-wrap gap-3"><Link href="/contact" className="inline-flex min-h-12 items-center rounded-lg bg-[#f88828] px-5 font-semibold text-[#202020]">Send an enquiry</Link><a href="https://wa.me/919717139396" className="inline-flex min-h-12 items-center rounded-lg border border-[var(--border)] px-5 font-semibold">WhatsApp Oltimo</a></div></div></div></section>}
  </SiteShell>;
}
