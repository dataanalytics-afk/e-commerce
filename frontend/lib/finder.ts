import type { Product, ProductVariant } from "./products";

/**
 * General industry guidance for the product finders. These are typical
 * grades/ranges, not a manufacturer specification — the UI always says to
 * check the owner's manual or ask Oltimo. Matching runs against the live
 * catalogue by name, description and variant names.
 */

export type OilUse = {
  id: string;
  label: string;
  hint: string;
  /** grade tokens in order of preference (normalised, e.g. "5w30") */
  grades: string[];
  /** extra words that identify suitable products */
  keywords: string[];
};

export const OIL_USES: OilUse[] = [
  { id: "petrol-car", label: "Petrol car", hint: "Hatchbacks, sedans, petrol SUVs", grades: ["0w20", "5w30", "5w40", "10w40"], keywords: ["petrol", "pcmo", "passenger car"] },
  { id: "diesel-car", label: "Diesel car / SUV", hint: "Diesel cars, SUVs, pick-ups", grades: ["5w30", "5w40", "15w40", "10w30"], keywords: ["diesel", "suv"] },
  { id: "bike", label: "Motorcycle / scooter", hint: "4-stroke two-wheelers", grades: ["10w30", "20w40", "10w40", "20w50"], keywords: ["4t", "bike", "motorcycle", "scooter", "two wheeler", "2 wheeler"] },
  { id: "truck", label: "Truck / bus", hint: "Heavy diesel engines", grades: ["15w40", "20w50", "10w40"], keywords: ["heavy duty", "hd", "truck", "commercial", "ci-4", "ck-4", "cf-4"] },
  { id: "tractor", label: "Tractor", hint: "Engine + transmission", grades: ["15w40", "20w40", "20w50"], keywords: ["tractor", "utto", "agri"] },
  { id: "hydraulic", label: "Hydraulic machinery", hint: "Presses, JCBs, lifts", grades: ["hlp32", "hlp46", "hlp68", "aw32", "aw46", "aw68", "iso32", "iso46", "iso68"], keywords: ["hydraulic"] },
  { id: "gear", label: "Gearbox / differential", hint: "Vehicle & industrial gears", grades: ["80w90", "85w140", "ep90", "ep140", "iso220", "iso320"], keywords: ["gear"] },
  { id: "grease", label: "Bearings / greasing", hint: "Wheel bearings, chassis, machines", grades: ["ep2", "ep3", "mp2", "mp3"], keywords: ["grease"] },
];

export type BatteryUse = { id: string; label: string; hint: string; minAh: number; maxAh: number };

export const BATTERY_USES: BatteryUse[] = [
  { id: "2w", label: "Motorcycle / scooter", hint: "Two-wheelers", minAh: 2.5, maxAh: 14 },
  { id: "small-car", label: "Small car", hint: "Hatchbacks", minAh: 32, maxAh: 45 },
  { id: "sedan", label: "Sedan / compact SUV", hint: "Petrol & small diesel", minAh: 40, maxAh: 70 },
  { id: "big-suv", label: "Large SUV / van", hint: "Diesel SUVs, vans, pick-ups", minAh: 60, maxAh: 100 },
  { id: "tractor", label: "Tractor", hint: "Farm tractors", minAh: 70, maxAh: 110 },
  { id: "truck", label: "Truck / bus", hint: "Commercial vehicles", minAh: 100, maxAh: 220 },
  { id: "inverter", label: "Home inverter / UPS", hint: "Power backup", minAh: 100, maxAh: 220 },
];

/** "5W-30", "5w30", "5W 30", "SAE 5W30" → "5w30"; "HLP 68" → "hlp68" */
export function normalise(text: string) {
  return text.toLowerCase().replace(/[\s\-_/.]+/g, "");
}

const productText = (p: Product) =>
  [p.name, p.description, ...(p.variants ?? []).map((v) => v.name)].join(" ");

export type OilMatch = { product: Product; grade: string | null; score: number };

/** Active products that match a use, best first */
export function matchOil(products: Product[], use: OilUse): OilMatch[] {
  const out: OilMatch[] = [];
  for (const p of products) {
    const raw = productText(p).toLowerCase();
    const flat = normalise(raw);
    const gi = use.grades.findIndex((g) => flat.includes(g));
    const kw = use.keywords.some((k) => raw.includes(k));
    if (gi < 0 && !kw) continue;
    out.push({
      product: p,
      grade: gi >= 0 ? use.grades[gi].toUpperCase().replace(/^(\d+)W(\d+)$/, "$1W-$2") : null,
      score: (gi >= 0 ? 100 - gi * 10 : 0) + (kw ? 15 : 0),
    });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Ah capacity in a name such as "12V 35Ah" or "65 AH" */
export function ampHours(text: string): number | null {
  const m = /(\d+(?:\.\d+)?)\s*a\.?\s*h\b/i.exec(text);
  return m ? parseFloat(m[1]) : null;
}

export type BatteryMatch = { product: Product; variant: ProductVariant; ah: number };

/** Battery variants whose Ah falls in the use's range */
export function matchBattery(products: Product[], use: BatteryUse): BatteryMatch[] {
  const out: BatteryMatch[] = [];
  for (const p of products) {
    for (const v of p.variants ?? []) {
      const ah = ampHours(v.name) ?? ampHours(p.name);
      if (ah !== null && ah >= use.minAh && ah <= use.maxAh) out.push({ product: p, variant: v, ah });
    }
  }
  return out.sort((a, b) => a.ah - b.ah);
}
