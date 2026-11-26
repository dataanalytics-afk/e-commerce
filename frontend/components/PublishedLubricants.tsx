"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
export type PublishedProductCard = {
  sourceId: number;
  slug: string;
  name: string;
  summary: string;
  grade: string | null;
  capacity: string | null;
  imageLocal: string | null;
  searchText: string;
};

const field = "min-h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-sm text-[var(--foreground)]";

export default function PublishedLubricants({ products }: { products: PublishedProductCard[] }) {
  const [search, setSearch] = useState("");
  const [grade, setGrade] = useState("");
  const [capacity, setCapacity] = useState("");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);
  const grades = useMemo(() => [...new Set(products.map(p => p.grade).filter((v): v is string => Boolean(v)))].sort(), [products]);
  const capacities = useMemo(() => [...new Set(products.map(p => p.capacity).filter((v): v is string => Boolean(v)))].sort(), [products]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter(p =>
      (!q || p.searchText.includes(q)) &&
      (!grade || p.grade === grade) && (!capacity || p.capacity === capacity));
    return list.sort((a, b) => sort === "source" ? b.sourceId - a.sourceId : a.name.localeCompare(b.name));
  }, [products, search, grade, capacity, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * 12, currentPage * 12);
  const update = (setter: (value: string) => void, value: string) => { setter(value); setPage(1); };

  return <div>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[var(--accent)]">Published range</p><h2 className="mt-3 text-3xl font-bold">Oltimo lubricant catalogue</h2><p className="mt-3 max-w-2xl opacity-80">These products appear on Oltimo’s published site. Prices and live stock are unverified, so ask the team before ordering.</p></div><span role="status" className="text-sm opacity-75">{filtered.length} products</span></div>
    <div className="mt-8 grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-4 sm:grid-cols-2 lg:grid-cols-4">
      <label className="text-sm font-semibold">Search<input type="search" value={search} onChange={e => update(setSearch, e.target.value)} placeholder="Product or application" className={`mt-2 ${field}`} /></label>
      <label className="text-sm font-semibold">Grade<select value={grade} onChange={e => update(setGrade, e.target.value)} className={`mt-2 ${field}`}><option value="">All grades</option>{grades.map(v => <option key={v}>{v}</option>)}</select></label>
      <label className="text-sm font-semibold">Pack size<select value={capacity} onChange={e => update(setCapacity, e.target.value)} className={`mt-2 ${field}`}><option value="">All sizes</option>{capacities.map(v => <option key={v}>{v}</option>)}</select></label>
      <label className="text-sm font-semibold">Sort<select value={sort} onChange={e => { setSort(e.target.value); setPage(1); }} className={`mt-2 ${field}`}><option value="name">Name A–Z</option><option value="source">Recently published</option></select></label>
    </div>
    {filtered.length === 0 ? <div className="mt-8 rounded-2xl border border-[var(--border)] p-8 text-center"><p>No products match these filters.</p><button type="button" onClick={() => { setSearch(""); setGrade(""); setCapacity(""); setPage(1); }} className="mt-4 min-h-11 font-semibold text-[var(--accent)] underline">Clear filters</button></div> :
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{visible.map(product => <article key={product.slug} className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)]"><Link href={`/lubricants/${product.slug}`} className="relative block h-52 bg-[#eee9e0]"><Image src={product.imageLocal || "/oltimo/automotive.webp"} alt={product.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-contain p-4" /></Link><div className="flex flex-1 flex-col p-5"><p className="text-xs font-bold uppercase tracking-wide text-[var(--accent)]">{[product.grade, product.capacity].filter(Boolean).join(" · ") || "Oltimo lubricant"}</p><h3 className="mt-2 line-clamp-2 min-h-12 font-bold"><Link href={`/lubricants/${product.slug}`}>{product.name}</Link></h3><p className="mt-2 line-clamp-3 text-sm leading-6 opacity-75">{product.summary}</p><p className="mt-auto pt-5 text-sm font-semibold">Price on request</p><div className="mt-3 flex flex-wrap gap-2"><Link href={`/lubricants/${product.slug}`} className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border)] px-3 text-sm font-semibold">Details</Link><Link href="/contact" className="inline-flex min-h-11 items-center rounded-lg bg-[#f88828] px-3 text-sm font-semibold text-[#202020]">Request a quote</Link></div></div></article>)}</div>}
    {pages > 1 && <nav aria-label="Catalogue pages" className="mt-9 flex items-center justify-center gap-4"><button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="min-h-11 rounded-lg border border-[var(--border)] px-4 disabled:opacity-40">Previous</button><span className="text-sm">Page {currentPage} of {pages}</span><button type="button" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)} className="min-h-11 rounded-lg border border-[var(--border)] px-4 disabled:opacity-40">Next</button></nav>}
  </div>;
}
