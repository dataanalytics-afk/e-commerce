"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { heroSlides } from "@/lib/data";

interface HeroProps {
  onSelectCategory?: (id: string) => void;
}

export default function Hero({ onSelectCategory }: HeroProps) {
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section id="home" className="relative h-[min(88vh,640px)] md:h-[620px] overflow-hidden bg-gray-900">
      {heroSlides.map((slide, index) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
            index === heroIndex ? "opacity-100 z-10" : "opacity-0 z-0"
          }`}
        >
          <Image
            src={slide.image}
            alt={slide.title}
            fill
            className="object-cover scale-105"
            priority={index === 0}
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
          <div className="absolute inset-0 flex items-center">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
              <div className="max-w-2xl text-white">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 mb-5 text-[11px] font-bold tracking-[0.14em] uppercase bg-amber-500/95 text-white rounded-full shadow-lg shadow-amber-500/30">
                  {slide.badge}
                </span>
                <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold mb-3 leading-[1.08] tracking-tight">
                  {slide.title}
                </h1>
                <p className="text-lg sm:text-xl text-amber-300/95 font-medium mb-3">
                  {slide.subtitle}
                </p>
                <p className="text-base sm:text-lg text-white/75 mb-9 leading-relaxed max-w-lg">
                  {slide.description}
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectCategory?.(slide.id)}
                    className="px-7 py-3.5 btn-primary shadow-xl shadow-amber-500/30"
                  >
                    Shop {slide.badge}
                  </button>
                  <a
                    href="#products"
                    className="px-7 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold border border-white/25 backdrop-blur-sm transition"
                  >
                    Browse all
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}

      <div className="absolute bottom-7 left-1/2 -translate-x-1/2 z-20 flex gap-2">
        {heroSlides.map((_, index) => (
          <button
            key={index}
            type="button"
            aria-label={`Slide ${index + 1}`}
            onClick={() => setHeroIndex(index)}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              index === heroIndex
                ? "bg-amber-400 w-9"
                : "bg-white/40 w-2.5 hover:bg-white/70"
            }`}
          />
        ))}
      </div>
    </section>
  );
}