"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { DEFAULT_CATEGORIES } from "@/lib/data";
import { fetchCategories, type Category } from "@/lib/products";
import CategoryArt from "@/components/CategoryArt";

interface CategorySelectorProps {
  selected: string | null;
  onSelect: (slug: string) => void;
}

type DisplayCategory = {
  slug: string;
  title: string;
  description: string;
  image: string;
  badge: string;
  id?: string;
};

export default function CategorySelector({
  selected,
  onSelect,
}: CategorySelectorProps) {
  const [cats, setCats] = useState<DisplayCategory[]>(
    DEFAULT_CATEGORIES.map((c) => ({ ...c })),
  );

  useEffect(() => {
    fetchCategories()
      .then((apiCats: Category[]) => {
        // Prefer API categories, but always show defaults if API empty
        if (!apiCats.length) return;

        const defaultsBySlug = Object.fromEntries(
          DEFAULT_CATEGORIES.map((d) => [d.slug, d]),
        );

        // Merge: use API name/slug, fall back to default images for known 3
        const merged: DisplayCategory[] = apiCats.map((c) => {
          const def = defaultsBySlug[c.slug];
          return {
            id: c.id,
            slug: c.slug,
            title: c.name,
            description: def?.description ?? `Shop ${c.name}`,
            image:
              def?.image ??
              "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900&q=80",
            badge: def?.badge ?? "Shop",
          };
        });

        setCats(merged);
      })
      .catch(() => {
        // keep DEFAULT_CATEGORIES
      });
  }, []);

  return (
    <section id="categories" className="scroll-mt-20 py-16 md:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
            Select Category to Purchase
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Batteries, Lubricants and Tyres — more may appear if added by admin.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {cats.map((category) => {
            const isSelected = selected === category.slug;
            return (
              <div
                key={category.slug}
                onClick={() => onSelect(category.slug)}
                className={`cat-card group relative cursor-pointer rounded-2xl overflow-hidden bg-white border transition-[box-shadow,border-color] duration-200 ${isSelected ? "is-selected " : ""}${
                  isSelected
                    ? "border-amber-500 shadow-xl shadow-amber-100 ring-2 ring-amber-500 ring-offset-2"
                    : "border-gray-200 hover:border-amber-300 hover:shadow-xl"
                }`}
              >
                <div className="relative h-56 overflow-hidden">
                  <Image
                    src={category.image}
                    alt={category.title}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-4 right-4">
                    <CategoryArt slug={category.slug} />
                  </div>
                  <div className="absolute top-4 left-4">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/90 text-gray-800 shadow-sm">
                      {category.badge}
                    </span>
                  </div>
                  {isSelected && (
                    <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center shadow-lg">
                      <svg
                        className="w-5 h-5 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={3}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-amber-600 transition">
                    {category.title}
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed mb-5">
                    {category.description}
                  </p>
                  <button
                    type="button"
                    className={`w-full py-2.5 rounded-xl font-semibold text-sm transition-all ${
                      isSelected
                        ? "bg-amber-500 text-white"
                        : "bg-gray-100 text-gray-700 group-hover:bg-amber-500 group-hover:text-white"
                    }`}
                  >
                    {isSelected ? "Selected ✓" : "Select Category"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          {selected ? (
            <div className="inline-flex items-center gap-4">
              <div className="px-5 py-2.5 rounded-full bg-amber-50 border border-amber-200 text-sm text-amber-800">
                Selected:{" "}
                <span className="font-semibold">
                  {cats.find((c) => c.slug === selected)?.title ?? selected}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-gray-400 text-sm">
              Select a category above to filter products
            </p>
          )}
        </div>
      </div>
    </section>
  );
}