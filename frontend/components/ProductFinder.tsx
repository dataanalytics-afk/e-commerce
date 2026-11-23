"use client";

/* eslint-disable @next/next/no-img-element -- remote Cloudinary images, sizes fixed by the layout */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BATTERY_USES, matchBattery, matchOil, OIL_USES } from "@/lib/finder";
import { fetchCategories, fetchProducts, toRupees, type Category, type Product } from "@/lib/products";
import { Skeleton } from "@/components/Skeleton";

const WA = "https://wa.me/919717139396?text=";

function OilIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path d="M12 3c-3 4.5-5 7.3-5 10a5 5 0 0 0 10 0c0-2.7-2-5.5-5-10z" fill="currentColor" />
    </svg>
  );
}
function BatteryIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="7" width="16" height="12" rx="2" />
      <path d="M7 5v2M15 5v2M8 13h3M14 11v4M12 13h4" />
    </svg>
  );
}

const thumb = (p: Product) =>
  p.media?.find((m) => m.resourceType === "image")?.url ?? p.variants?.[0]?.media?.find((m) => m.resourceType === "image")?.url;
const fromPrice = (p: Product) => (p.variants?.length ? Math.min(...p.variants.map((v) => v.price)) : null);

export default function ProductFinder() {
  const [tab, setTab] = useState<"oil" | "battery">("oil");
  const [oilUse, setOilUse] = useState<string | null>(null);
  const [batUse, setBatUse] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let off = false;
    Promise.all([fetchProducts(), fetchCategories()])
      .then(([p, c]) => {
        if (off) return;
        setProducts(p.filter((x) => x.isActive !== false));
        setCategories(c);
      })
      .catch(() => !off && setFailed(true));
    return () => {
      off = true;
    };
  }, []);

  const batteryCat = categories.find((c) => /batt/i.test(c.slug))?.id;
  const oilUseObj = OIL_USES.find((u) => u.id === oilUse) ?? null;
  const batUseObj = BATTERY_USES.find((u) => u.id === batUse) ?? null;

  const oilMatches = useMemo(
    () => (products && oilUseObj ? matchOil(products.filter((p) => p.categoryId !== batteryCat), oilUseObj) : []),
    [products, oilUseObj, batteryCat],
  );
  const batMatches = useMemo(
    () => (products && batUseObj ? matchBattery(products.filter((p) => !batteryCat || p.categoryId === batteryCat), batUseObj) : []),
    [products, batUseObj, batteryCat],
  );

  const chip = (on: boolean) =>
    `rounded-2xl border p-4 text-left transition-[border-color,background-color] duration-150 ${
      on ? "border-amber-500 bg-amber-50 ring-2 ring-amber-500/30" : "border-gray-200 bg-white hover:border-amber-300"
    }`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <div role="tablist" aria-label="Finder" className="mb-8 inline-flex rounded-full border border-gray-200 bg-white p-1">
        {(
          [
            ["oil", "Find the right oil", <OilIcon key="o" />],
            ["battery", "Find a battery", <BatteryIcon key="b" />],
          ] as const
        ).map(([id, label, icon]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors duration-150 ${
              tab === id ? "bg-gray-950 text-white" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      <h2 className="mb-1 text-xl font-bold">{tab === "oil" ? "1. What are you lubricating?" : "1. What does it power?"}</h2>
      <p className="mb-5 text-sm text-gray-500">Pick the closest match.</p>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tab === "oil"
          ? OIL_USES.map((u) => (
              <button key={u.id} type="button" aria-pressed={oilUse === u.id} onClick={() => setOilUse(u.id)} className={chip(oilUse === u.id)}>
                <span className="block font-semibold text-gray-900">{u.label}</span>
                <span className="block text-xs text-gray-500">{u.hint}</span>
              </button>
            ))
          : BATTERY_USES.map((u) => (
              <button key={u.id} type="button" aria-pressed={batUse === u.id} onClick={() => setBatUse(u.id)} className={chip(batUse === u.id)}>
                <span className="block font-semibold text-gray-900">{u.label}</span>
                <span className="block text-xs text-gray-500">{u.hint}</span>
              </button>
            ))}
      </div>

      {(tab === "oil" ? oilUseObj : batUseObj) && (
        <section aria-live="polite" className="mt-10">
          <h2 className="mb-1 text-xl font-bold">2. Recommended for you</h2>
          {tab === "oil" && oilUseObj && (
            <p className="mb-5 text-sm text-gray-600">
              Typical grades for {oilUseObj.label.toLowerCase()}:{" "}
              <strong className="text-gray-900">
                {oilUseObj.grades.slice(0, 3).map((g) => g.toUpperCase().replace(/^(\d+)W(\d+)$/, "$1W-$2")).join(", ")}
              </strong>
              . Always confirm with your owner&apos;s manual.
            </p>
          )}
          {tab === "battery" && batUseObj && (
            <p className="mb-5 text-sm text-gray-600">
              Typical capacity: <strong className="text-gray-900">{batUseObj.minAh}–{batUseObj.maxAh} Ah</strong>. Match the
              size and terminal layout of your current battery.
            </p>
          )}

          {failed ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              We couldn&apos;t load the catalogue. Please refresh, or ask us on WhatsApp.
            </p>
          ) : !products ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
            </div>
          ) : (tab === "oil" ? oilMatches.length : batMatches.length) === 0 ? (
            <NoMatch
              text={
                tab === "oil"
                  ? `Hi Oltimo, which oil do you recommend for my ${oilUseObj?.label.toLowerCase()}?`
                  : `Hi Oltimo, I need a battery for my ${batUseObj?.label.toLowerCase()}.`
              }
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tab === "oil"
                ? oilMatches.slice(0, 9).map(({ product, grade }) => (
                    <ResultCard key={product.id} product={product} badge={grade ? `Grade ${grade}` : "Suitable"} price={fromPrice(product)} />
                  ))
                : batMatches.slice(0, 9).map(({ product, variant, ah }) => (
                    <ResultCard
                      key={`${product.id}-${variant.id}`}
                      product={product}
                      variantId={variant.id}
                      title={`${product.name} — ${variant.name}`}
                      badge={`${ah} Ah`}
                      price={variant.price}
                    />
                  ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function ResultCard({
  product,
  variantId,
  title,
  badge,
  price,
}: {
  product: Product;
  variantId?: string;
  title?: string;
  badge: string;
  price: number | null;
}) {
  const img = thumb(product);
  return (
    <li className="card-lift flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div className="flex h-36 items-center justify-center bg-gradient-to-b from-gray-50 to-white">
        {img ? <img src={img} alt="" className="h-full w-full object-contain p-3" /> : <span className="text-sm text-gray-300">No image</span>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <span className="mb-2 self-start rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">{badge}</span>
        <h3 className="font-semibold text-gray-900">{title ?? product.name}</h3>
        {price !== null && <p className="mt-1 text-sm font-semibold text-amber-700">from ₹{toRupees(price).toLocaleString("en-IN")}</p>}
        <Link
          href={`/products/${product.slug}${variantId ? `?v=${variantId}` : ""}`}
          className="mt-auto pt-4 text-sm font-semibold text-gray-900 underline-offset-4 hover:underline"
        >
          View & buy →
        </Link>
      </div>
    </li>
  );
}

function NoMatch({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6">
      <p className="font-semibold text-gray-900">We&apos;ll recommend one personally</p>
      <p className="mt-1 text-sm text-gray-600">
        Nothing in the online catalogue matches this yet. Message us and we&apos;ll suggest the right product.
      </p>
      <a href={WA + encodeURIComponent(text)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-4 inline-block px-5 py-2.5 text-sm">
        Ask on WhatsApp
      </a>
    </div>
  );
}
