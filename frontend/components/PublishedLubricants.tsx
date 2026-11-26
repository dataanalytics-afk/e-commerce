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

const field = "o-input";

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
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[var(--accent)]">Published range</p><h2 className="mt-3 text-3xl font-extrabold">Oltimo lubricant catalogue</h2><p className="mt-3 max-w-2xl opacity-80">These products appear on Oltimo’s published site. Prices and live stock are unverified, so ask the team before ordering.</p></div><span role="status" className="text-sm opacity-75">{filtered.length} products</span></div>
    <div className="mt-8 grid gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--surface-raised)] p-4 sm:p-5 sm:grid-cols-2 lg:grid-cols-4">
      <label className="text-sm font-semibold">Search<input type="search" value={search} onChange={e => update(setSearch, e.target.value)} placeholder="Product or application" className={`mt-2 ${field}`} /></label>
      <label className="text-sm font-semibold">Grade<select value={grade} onChange={e => update(setGrade, e.target.value)} className={`mt-2 ${field}`}><option value="">All grades</option>{grades.map(v => <option key={v}>{v}</option>)}</select></label>
      <label className="text-sm font-semibold">Pack size<select value={capacity} onChange={e => update(setCapacity, e.target.value)} className={`mt-2 ${field}`}><option value="">All sizes</option>{capacities.map(v => <option key={v}>{v}</option>)}</select></label>
      <label className="text-sm font-semibold">Sort<select value={sort} onChange={e => { setSort(e.target.value); setPage(1); }} className={`mt-2 ${field}`}><option value="name">Name A–Z</option><option value="source">Recently published</option></select></label>
    </div>
    {filtered.length === 0 ? <div className="mt-8 rounded-2xl border border-[var(--border)] p-8 text-center"><p>No products match these filters.</p><button type="button" onClick={() => { setSearch(""); setGrade(""); setCapacity(""); setPage(1); }} className="mt-4 min-h-11 font-semibold text-[var(--accent)] underline">Clear filters</button></div> :
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">{visible.map(product => <article key={product.slug} className="card-lift group flex flex-col overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--card)]"><Link href={`/lubricants/${product.slug}`} className="relative block aspect-square overflow-hidden bg-[#fff]"><Image src={product.imageLocal || "/oltimo/automotive.webp"} alt={product.name} fill sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw" className="object-contain p-3 transition-transform duration-700 ease-out group-hover:scale-[1.06] sm:p-5" /></Link><div className="flex flex-1 flex-col p-3 sm:p-4"><p className="truncate text-[11px] font-bold uppercase tracking-wide text-[var(--accent)]">{[product.grade, product.capacity].filter(Boolean).join(" · ") || "Oltimo lubricant"}</p><h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug sm:text-base"><Link href={`/lubricants/${product.slug}`}>{product.name}</Link></h3><p className="mt-2 hidden line-clamp-2 text-sm leading-6 text-[var(--muted)] sm:block">{product.summary}</p><p className="mt-auto pt-3 text-sm font-extrabold">Price on request</p><div className="mt-3 flex flex-col gap-2 sm:flex-row"><Link href={`/lubricants/${product.slug}`} className="hidden min-h-11 items-center justify-center rounded-full border border-[var(--border)] px-4 text-sm font-semibold transition-colors hover:border-[#f88828] sm:inline-flex">Details</Link><Link href="/contact" className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-[#161616] px-4 text-sm font-bold text-white transition-colors hover:bg-[#f88828] hover:text-[#161616] dark:bg-[#f88828] dark:text-[#161616]">Get a quote</Link></div></div></article>)}</div>}
    {pages > 1 && <nav aria-label="Catalogue pages" className="mt-9 flex items-center justify-center gap-4"><button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="min-h-11 rounded-full border border-[var(--border)] px-4 disabled:opacity-40">Previous</button><span className="text-sm">Page {currentPage} of {pages}</span><button type="button" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)} className="min-h-11 rounded-full border border-[var(--border)] px-4 disabled:opacity-40">Next</button></nav>}
  </div>;
}
