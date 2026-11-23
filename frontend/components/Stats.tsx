"use client";

import { useId } from "react";
import { useCountUp, useInView } from "@/lib/motion";

/**
 * Stats as dashboard gauges: when the strip scrolls into view each needle
 * sweeps up (transform only) while the number counts up. Plays once.
 */

type Item = { label: string; value: number; max: number; suffix?: string; text?: string };

const ITEMS: Item[] = [
  { label: "Years of excellence", value: 7, max: 10, suffix: "+" },
  { label: "Expert workforce", value: 100, max: 120, suffix: "+" },
  { label: "Certified plant", value: 1, max: 1, text: "ISO" },
  { label: "Quality inspected", value: 100, max: 100, suffix: "%" },
];

const R = 40;
const C = Math.PI * R; // half-circle length

function Gauge({ item, run, delay }: { item: Item; run: boolean; delay: number }) {
  const shown = useCountUp(item.value, run);
  const gradId = `gauge-${useId().replace(/:/g, "")}`;
  const frac = Math.min(1, item.value / item.max);
  const angle = -90 + frac * 180; // needle: -90° (left) … +90° (right)

  return (
    <div className="flex flex-col items-center text-center">
      <svg viewBox="0 0 100 60" className="motion-art w-28 md:w-32" aria-hidden focusable="false">
        {/* scale ticks */}
        {Array.from({ length: 11 }, (_, i) => (
          <line
            key={i}
            x1="50" y1="12" x2="50" y2={i % 5 === 0 ? 19 : 16}
            stroke={i / 10 <= frac ? "#d97706" : "#d1d5db"}
            strokeWidth={i % 5 === 0 ? 2 : 1}
            transform={`rotate(${-90 + i * 18} 50 52)`}
          />
        ))}
        {/* track + filled arc (the fill appears via opacity, the needle carries the motion) */}
        <path d="M10 52 A40 40 0 0 1 90 52" fill="none" stroke="#f3f4f6" strokeWidth="6" strokeLinecap="round" />
        <path
          d="M10 52 A40 40 0 0 1 90 52"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${C * frac} ${C}`}
          style={{ opacity: run ? 1 : 0, transition: `opacity var(--motion-300) var(--ease-out) ${delay + 600}ms` }}
        />
        <defs>
          <linearGradient id={gradId} x1="0" x2="1">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>
        {/* needle */}
        <g
          style={{
            transformOrigin: "50px 52px",
            transform: `rotate(${run ? angle : -90}deg)`,
            transition: `transform 1.2s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
          }}
        >
          <path d="M48.5 52 L50 18 L51.5 52Z" fill="#111827" />
        </g>
        <circle cx="50" cy="52" r="4.5" fill="#111827" />
        <circle cx="50" cy="52" r="1.8" fill="#f59e0b" />
      </svg>
      <div className="-mt-1 text-2xl font-bold tracking-tight text-gray-900 tabular-nums md:text-3xl">
        {item.text ?? `${Math.round(shown)}${item.suffix ?? ""}`}
      </div>
      <div className="mt-0.5 text-xs leading-snug text-gray-500 md:text-sm">{item.label}</div>
    </div>
  );
}

export default function Stats() {
  const [ref, inView] = useInView<HTMLDivElement>(0.4);
  return (
    <section className="relative z-10 -mt-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div
          ref={ref}
          className="grid grid-cols-2 gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-xl shadow-black/5 md:grid-cols-4 md:p-7"
        >
          {ITEMS.map((item, i) => (
            <Gauge key={item.label} item={item} run={inView} delay={i * 120} />
          ))}
        </div>
      </div>
    </section>
  );
}
