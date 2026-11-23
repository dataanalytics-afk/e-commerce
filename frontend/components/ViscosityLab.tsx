"use client";

import { useState } from "react";
import { useReducedMotion } from "@/lib/motion";

/**
 * Interactive "what does 5W-30 mean" demo, based on SAE J300:
 *  - the W number sets the lowest temperature the oil can still be pumped at
 *    (0W −40 °C … 20W −20 °C, low-temperature pumping limit)
 *  - the second number is the thickness band at 100 °C (kinematic viscosity, cSt)
 * The flow animation is illustrative: thicker oil = slower drops.
 */

const W_PUMP_LIMIT: Record<number, number> = { 0: -40, 5: -35, 10: -30, 15: -25, 20: -20 };
const HOT_CST: Record<number, [number, number]> = { 20: [6.9, 9.3], 30: [9.3, 12.5], 40: [12.5, 16.3], 50: [16.3, 21.9] };

const GRADES = [
  { w: 0, hot: 20 },
  { w: 5, hot: 30 },
  { w: 10, hot: 40 },
  { w: 15, hot: 40 },
  { w: 20, hot: 50 },
];

/** rough relative thickness for the animation (higher = thicker) */
function thickness(w: number, hot: number, tempC: number) {
  const hotMid = (HOT_CST[hot][0] + HOT_CST[hot][1]) / 2; // at 100 °C
  if (tempC >= 100) return hotMid;
  const limit = W_PUMP_LIMIT[w];
  if (tempC <= limit) return 400; // too thick to pump
  // exponential thickening as it cools from 100 °C to its pumping limit
  const t = (100 - tempC) / (100 - limit);
  return hotMid * Math.pow(400 / hotMid, t * t);
}

export default function ViscosityLab() {
  const [g, setG] = useState(1);
  const [temp, setTemp] = useState(0);
  const reduced = useReducedMotion();
  const grade = GRADES[g];
  const label = `${grade.w}W-${grade.hot}`;
  const limit = W_PUMP_LIMIT[grade.w];
  const tooCold = temp <= limit;
  const thick = thickness(grade.w, grade.hot, temp);
  // drop fall duration: 0.5s (thin) … 6s (very thick); no flow when too cold
  const fall = Math.min(6, 0.5 + Math.log10(thick) * 1.6);

  return (
    <div className="grid gap-8 rounded-3xl border border-gray-200 bg-white p-6 md:grid-cols-2 md:p-10">
      <div className="space-y-6">
        <div>
          <p className="mb-2 text-sm font-medium text-gray-700">Pick a grade</p>
          <div className="flex flex-wrap gap-2">
            {GRADES.map((x, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={g === i}
                onClick={() => setG(i)}
                className={`rounded-full border px-4 py-2 font-mono text-sm font-semibold transition-colors duration-150 ${
                  g === i ? "border-gray-950 bg-gray-950 text-amber-400" : "border-gray-300 text-gray-700 hover:border-gray-500"
                }`}
              >
                {x.w}W-{x.hot}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="temp" className="mb-2 flex justify-between text-sm font-medium text-gray-700">
            <span>Engine temperature</span>
            <span className="tabular-nums text-gray-900">{temp} °C</span>
          </label>
          <input
            id="temp"
            type="range"
            min={-40}
            max={110}
            step={5}
            value={temp}
            onChange={(e) => setTemp(Number(e.target.value))}
            className="w-full accent-amber-600"
          />
          <div className="mt-1 flex justify-between text-xs text-gray-500">
            <span>−40 °C winter start</span>
            <span>110 °C hot engine</span>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-sky-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-sky-800">“{grade.w}W” — cold</dt>
            <dd className="mt-1 text-sm text-sky-950">
              Still pumps down to about <strong>{limit} °C</strong>. Lower W = easier cold starts.
            </dd>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-amber-800">“{grade.hot}” — hot</dt>
            <dd className="mt-1 text-sm text-amber-950">
              {HOT_CST[grade.hot][0]}–{HOT_CST[grade.hot][1]} cSt at 100 °C. Higher = thicker film when hot.
            </dd>
          </div>
        </dl>
      </div>

      {/* flow demo */}
      <div className="relative flex min-h-72 flex-col items-center justify-end overflow-hidden rounded-2xl bg-gray-950 p-6" aria-live="polite">
        <p className="absolute left-5 top-4 font-mono text-sm text-amber-400">{label}</p>
        <p className="absolute right-5 top-4 text-xs text-gray-400">{temp} °C</p>

        <div className="relative h-48 w-24" aria-hidden>
          {/* spout */}
          <div className="absolute left-1/2 top-0 h-6 w-10 -translate-x-1/2 rounded-b-lg bg-gray-700" />
          {!tooCold &&
            !reduced &&
            [0, 1, 2].map((i) => (
              <span
                key={`${label}-${temp}-${i}`}
                className="absolute left-1/2 top-5 h-4 w-3 -ml-1.5 rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-gradient-to-b from-amber-200 to-amber-600"
                style={{
                  animation: `photo-drop ${fall}s ${(i * fall) / 3}s var(--ease-in) infinite`,
                }}
              />
            ))}
          {/* pool */}
          <div
            className="absolute bottom-0 left-1/2 h-3 w-24 -translate-x-1/2 rounded-full bg-amber-600/80 transition-transform duration-300"
            style={{ transform: `translateX(-50%) scaleX(${tooCold ? 0.3 : 1})` }}
          />
        </div>

        <p className="mt-5 text-center text-sm text-gray-300">
          {tooCold
            ? `Too cold for ${label} — it can't be pumped reliably below about ${limit} °C.`
            : thick > 150
              ? "Thick — flows slowly while the engine warms up."
              : thick > 30
                ? "Flowing — protecting while it warms."
                : "Thin and fast — full flow at running temperature."}
        </p>
      </div>
    </div>
  );
}
