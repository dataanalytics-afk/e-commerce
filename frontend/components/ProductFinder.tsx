"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { findVehicleFitment, type VehicleFitment } from "@/lib/vehicle-fitments";

export default function ProductFinder() {
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [searched, setSearched] = useState(false);
  const [match, setMatch] = useState<VehicleFitment | null>(null);
  const askText = `Hi Oltimo, please confirm the correct oil grade, battery size and tyre size for my ${year} ${make} ${model}.`;

  function submit(event: FormEvent) {
    event.preventDefault();
    setMatch(findVehicleFitment(make, model, Number(year)));
    setSearched(true);
  }

  return <div className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-20">
    <div className="grid gap-9 lg:grid-cols-[1.1fr_.9fr]">
      <form onSubmit={submit} className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm md:p-8 dark:bg-[var(--card)]">
        <h2 className="text-2xl font-bold">Find products for your vehicle</h2>
        <p className="mt-3 leading-7 text-gray-600 dark:text-[var(--muted)]">Enter the make, model and year. We only show a fitment when its specification has been verified.</p>
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">Make<input required value={make} onChange={event => setMake(event.target.value)} placeholder="e.g. Maruti Suzuki" className="mt-2 block min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-gray-900" /></label>
          <label className="text-sm font-semibold">Model<input required value={model} onChange={event => setModel(event.target.value)} placeholder="e.g. Swift" className="mt-2 block min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-gray-900" /></label>
          <label className="text-sm font-semibold">Year<input required type="number" min="1980" max="2100" value={year} onChange={event => setYear(event.target.value)} placeholder="e.g. 2022" className="mt-2 block min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-gray-900" /></label>
        </div>
        <button type="submit" className="btn-primary mt-7 min-h-11 px-6">Check fitment</button>
      </form>
      <div className="rounded-3xl bg-[#101a2b] p-7 text-white md:p-9"><p className="text-xs font-bold uppercase tracking-[.18em] text-amber-300">Three categories</p><h2 className="mt-3 text-3xl font-extrabold">One place to start</h2><p className="mt-4 leading-7 text-slate-200">Browse the current lubricant range, or ask Oltimo about battery and tyre options for your vehicle.</p><div className="mt-7 grid gap-3">{[["Lubricants", "/lubricants"], ["Batteries", "/batteries"], ["Tyres", "/tyres"]].map(([label, href]) => <Link key={href} href={href} className="flex min-h-11 items-center justify-between rounded-xl border border-white/25 px-4 font-semibold hover:border-amber-300">{label}<span aria-hidden>↗</span></Link>)}</div></div>
    </div>
    {searched && <section aria-live="polite" className="mt-8 rounded-3xl border border-gray-200 bg-white p-7 dark:bg-[var(--card)]">
      {match ? <><h2 className="text-2xl font-bold">Verified fitment for {make} {model} ({year})</h2><dl className="mt-6 grid gap-4 sm:grid-cols-3">{[["Oil grade", match.oilGrade], ["Battery size", match.batterySize], ["Tyre size", match.tyreSize]].map(([label, value]) => <div key={label} className="rounded-xl border border-gray-200 p-4"><dt className="text-sm text-gray-600 dark:text-[var(--muted)]">{label}</dt><dd className="mt-2 font-bold">{value}</dd></div>)}</dl><p className="mt-5 text-xs text-gray-600 dark:text-[var(--muted)]">Source: {match.source}. Confirm against your vehicle manual before ordering.</p></> : <><h2 className="text-2xl font-bold">No verified fitment yet</h2><p className="mt-3 leading-7 text-gray-600 dark:text-[var(--muted)]">We do not have a confirmed oil grade, battery size or tyre size for this exact vehicle and year. Share these details with Oltimo rather than choosing a size from a generic estimate.</p><a href={`https://wa.me/919717139396?text=${encodeURIComponent(askText)}`} className="btn-primary mt-6 inline-flex min-h-11 items-center px-5">Ask Oltimo on WhatsApp</a></>}
    </section>}
  </div>;
}
