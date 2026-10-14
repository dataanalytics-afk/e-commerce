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
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  return (
    <section id="home" className="relative h-[520px] md:h-[600px] overflow-hidden">
      {heroSlides.map((slide, index) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            index === heroIndex ? "opacity-100 z-10" : "opacity-0 z-0"
          }`}
        >
          <Image
            src={slide.image}
            alt={slide.title}
            fill
            className="object-cover"
            priority={index === 0}
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/30" />
          <div className="absolute inset-0 flex items-center">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
              <div className="max-w-2xl text-white">
                <span className="inline-block px-3 py-1 mb-4 text-xs font-semibold tracking-wider uppercase bg-amber-500 rounded-full">
                  {slide.badge}
                </span>
                <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-3 leading-tight">
                  {slide.title}
                </h2>
                <p className="text-xl text-amber-300 font-medium mb-4">{slide.subtitle}</p>
                <p className="text-lg text-white/90 mb-8 leading-relaxed max-w-xl">
                  {slide.description}
                </p>
                <div className="flex flex-wrap gap-4">
                  <button
                    onClick={() => onSelectCategory?.(slide.id)}
                    className="px-7 py-3.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-full transition shadow-lg"
                  >
                    Select to Purchase
                  </button>
                  <a
                    href="#products"
                    className="px-7 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-full border border-white/30 transition"
                  >
                    View Products
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2">
        {heroSlides.map((_, index) => (
          <button
            key={index}
            onClick={() => setHeroIndex(index)}
            className={`h-2.5 rounded-full transition-all ${
              index === heroIndex ? "bg-amber-400 w-8" : "bg-white/50 w-2.5 hover:bg-white/80"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
