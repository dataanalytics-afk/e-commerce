"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const slides = [
  {
    eyebrow: "Oltimo Lubes & Chemicals",
    title: "Powering industries with premium lubricants",
    body: "Automotive and industrial lubricants manufactured for protection, performance and longer equipment life.",
    href: "/shop",
    action: "Explore products",
    image: "/oltimo/automotive.webp",
    alt: "Oltimo UTTO Plus tractor transmission oil pack",
  },
  {
    eyebrow: "Industrial lubricants",
    title: "Lubrication for demanding equipment",
    body: "Explore hydraulic oils, industrial gear oils and cutting fluids from Oltimo's product range.",
    href: "/shop",
    action: "Shop lubricants",
    image: "/oltimo/industrial.webp",
    alt: "Oltimo OLTI-CUT 39 industrial cutting fluid pack",
  },
  {
    eyebrow: "Greases and specialties",
    title: "Protection for more applications",
    body: "The Oltimo range includes industrial greases and specialty lubricants for machinery.",
    href: "/shop",
    action: "Explore the range",
    image: "/oltimo/greases.webp",
    alt: "Oltimo AP-3 grease pail",
  },
] as const;

export default function HomeHeroSlider() {
  const [active, setActive] = useState(0);
  const slide = slides[active];

  return (
    <section aria-label="Oltimo highlights" className="relative overflow-hidden bg-[#101a2b] text-white">
      <div className="mx-auto grid min-h-[520px] max-w-7xl items-center gap-8 px-5 py-14 md:grid-cols-2 md:px-8 md:py-20">
        <div className="relative z-10 max-w-xl">
          <p className="text-sm font-bold uppercase tracking-[.2em] text-amber-300">{slide.eyebrow}</p>
          <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">{slide.title}</h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-200 sm:text-lg">{slide.body}</p>
          <Link className="mt-8 inline-flex min-h-11 items-center rounded-full bg-amber-400 px-6 font-semibold text-slate-950 transition-transform duration-200 hover:translate-y-[-2px]" href={slide.href}>{slide.action}</Link>
        </div>
        <div className="relative min-h-[260px] overflow-hidden rounded-3xl bg-white/10 sm:min-h-[360px]">
          <Image src={slide.image} alt={slide.alt} fill priority={active === 0} sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl gap-2 px-5 pb-7 md:px-8" role="group" aria-label="Choose a highlight">
        {slides.map((item, index) => (
          <button key={item.eyebrow} type="button" onClick={() => setActive(index)} aria-label={`Show slide ${index + 1}: ${item.eyebrow}`} aria-pressed={active === index} className={`min-h-11 min-w-11 rounded-full border px-3 text-sm font-semibold transition-colors duration-200 ${active === index ? "border-amber-400 bg-amber-400 text-slate-950" : "border-white/40 text-white hover:bg-white/10"}`}>{String(index + 1).padStart(2, "0")}</button>
        ))}
      </div>
    </section>
  );
}
