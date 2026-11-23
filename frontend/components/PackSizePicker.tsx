"use client";

import type { ProductVariant } from "@/lib/products";
import { toRupees } from "@/lib/products";
import { ampHours } from "@/lib/finder";

/** Litres in a variant name: "5 L", "5ltr", "500 ml", "210L barrel" */
export function litres(name: string): number | null {
  const ml = /(\d+(?:\.\d+)?)\s*ml\b/i.exec(name);
  if (ml) return parseFloat(ml[1]) / 1000;
  const l = /(\d+(?:\.\d+)?)\s*(l|lt|ltr|litre|liter|litres|liters)\b/i.exec(name);
  return l ? parseFloat(l[1]) : null;
}

function CanIcon({ fill }: { fill: number }) {
  // can height grows with pack size (log scale, 1 L … 210 L)
  const h = 10 + Math.round(fill * 12);
  return (
    <svg viewBox="0 0 24 26" className="h-7 w-6 shrink-0" aria-hidden>
      <rect x="9" y={24 - h - 3} width="6" height="3" rx="1" fill="currentColor" opacity="0.5" />
      <rect x="5" y={24 - h} width="14" height={h} rx="2.5" fill="currentColor" />
    </svg>
  );
}

function BatteryIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="7" width="18" height="12" rx="2" />
      <path d="M7 5v2M17 5v2" />
    </svg>
  );
}

export default function PackSizePicker({
  variants,
  value,
  onChange,
}: {
  variants: ProductVariant[];
  value: string;
  onChange: (id: string) => void;
}) {
  const sizes = variants.map((v) => litres(v.name)).filter((x): x is number => x !== null);
  const maxLog = sizes.length ? Math.log10(Math.max(...sizes) + 1) : 1;
  const perLitre = variants.map((v) => {
    const l = litres(v.name);
    return l ? v.price / 100 / l : null;
  });
  const best = Math.min(...perLitre.filter((x): x is number => x !== null));

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-gray-700">Choose a pack size</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {variants.map((v, i) => {
          const oos = v.stock < 1;
          const l = litres(v.name);
          const ah = ampHours(v.name);
          const selected = value === v.id;
          const pl = perLitre[i];
          return (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(v.id!)}
              className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-[border-color,background-color] duration-150 ${
                selected ? "border-amber-500 bg-amber-50 ring-2 ring-amber-500/25" : "border-gray-200 bg-white hover:border-gray-300"
              } ${oos ? "opacity-60" : ""}`}
            >
              <span className={selected ? "text-amber-600" : "text-gray-400"}>
                {l !== null ? <CanIcon fill={Math.log10(l + 1) / maxLog} /> : ah !== null ? <BatteryIcon /> : <CanIcon fill={0.5} />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-gray-900">{v.name}</span>
                <span className="block text-xs text-gray-600">₹{toRupees(v.price).toLocaleString("en-IN")}</span>
                {pl !== null && (
                  <span className={`block text-[11px] ${pl === best && variants.length > 1 ? "font-semibold text-emerald-700" : "text-gray-500"}`}>
                    ₹{Math.round(pl).toLocaleString("en-IN")}/L{pl === best && variants.length > 1 ? " · best value" : ""}
                  </span>
                )}
                {oos && <span className="block text-[11px] font-medium text-red-600">Out of stock</span>}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
