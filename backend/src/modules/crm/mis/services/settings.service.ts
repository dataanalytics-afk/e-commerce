import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "../../../../config/database.js";
import { env } from "../../../../config/env.js";
import { logger } from "../../../../config/logger.js";
import { isValidDay } from "../mis.dates.js";
import { MisError } from "../mis.errors.js";
import { misExpense, misSettings } from "../mis.schema.js";

/**
 * Admin-editable settings. Stored in mis_settings; anything not stored falls
 * back to the default below (the .env value for the km rate). A stored value
 * is only used when it has the same type as its default.
 */
export type MisSettings = {
  /** Travel allowance, rupees per km */
  kmRate: number;
  /** First and last IST hour of the hourly sync */
  hourlyFrom: number;
  hourlyTo: number;
  /** IST hour the day is closed (absent employees become Leave) */
  closeHour: number;
  /** IST hour yesterday is re-checked (and the daily MIS email goes out) */
  morningHour: number;
  morningMinute: number;
  /** Day with no work: 0 = Sunday … 6 = Saturday */
  weeklyOffDay: number;
  /** IST hour on Monday when the weekly reports are emailed */
  weeklyHour: number;
  weeklyMinute: number;

  /** Approve every employee automatically when the day is closed */
  autoApproveAtClose: boolean;
  /** Email the daily MIS report for yesterday every morning */
  sendDailyMisEmail: boolean;
  /** Email the weekly Final Expense + weekly report every Monday */
  sendWeeklyEmails: boolean;

  misRecipients: string[];
  weeklyRecipients: string[];
  expenseRecipients: string[];
  alertRecipients: string[];

  /** Sales performance: completed visits per salesperson per day */
  spDailyTarget: number;
  /** Sales performance: new customers per salesperson per month */
  spMonthlyNewTarget: number;
  /** No completed visit for this many days = inactive customer */
  spInactiveDays: number;
  /** An order within N days after a visit counts as a conversion */
  spConversionWindowDays: number;
  sendDailyPerformanceEmail: boolean;
  sendMonthlyPerformanceEmail: boolean;
  performanceRecipients: string[];
};

export const DEFAULT_SETTINGS: MisSettings = {
  kmRate: env.MIS_KM_RATE,
  hourlyFrom: 9,
  hourlyTo: 20,
  closeHour: 21,
  morningHour: 8,
  morningMinute: 0,
  weeklyOffDay: 0,
  weeklyHour: 9,
  weeklyMinute: 0,

  autoApproveAtClose: true,
  sendDailyMisEmail: true,
  sendWeeklyEmails: true,

  misRecipients: [],
  weeklyRecipients: [],
  expenseRecipients: [],
  alertRecipients: [],

  spDailyTarget: 15,
  spMonthlyNewTarget: 15,
  spInactiveDays: 30,
  spConversionWindowDays: 7,
  sendDailyPerformanceEmail: false,
  sendMonthlyPerformanceEmail: true,
  performanceRecipients: [],
};

type Key = keyof MisSettings;
const KEYS = Object.keys(DEFAULT_SETTINGS) as Key[];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const LIST_KEYS = [
  "misRecipients",
  "weeklyRecipients",
  "expenseRecipients",
  "alertRecipients",
  "performanceRecipients",
] as const;

const CACHE_MS = 30_000;
let cached: { at: number; value: MisSettings } | null = null;
const listeners: (() => void)[] = [];

/** Called when settings change (e.g. to drop cached reports priced at the old rate) */
export function onSettingsChange(fn: () => void) {
  listeners.push(fn);
}

function sameType(def: unknown, v: unknown) {
  if (Array.isArray(def)) return Array.isArray(v) && v.every((x) => typeof x === "string");
  if (typeof def === "number") return typeof v === "number" && Number.isFinite(v);
  return typeof v === typeof def;
}

export async function getSettings(): Promise<MisSettings> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;
  try {
    const rows = await db.select().from(misSettings);
    const value: MisSettings = { ...DEFAULT_SETTINGS };
    for (const r of rows) {
      const k = r.key as Key;
      if (KEYS.includes(k) && sameType(DEFAULT_SETTINGS[k], r.value)) {
        (value as Record<Key, unknown>)[k] = r.value;
      }
    }
    cached = { at: Date.now(), value };
    return value;
  } catch (err) {
    // table missing (migration not applied yet) — run on defaults instead of failing
    logger.warn(`[mis:settings] using defaults: ${(err as Error).message}`);
    return { ...DEFAULT_SETTINGS };
  }
}

function validate(next: MisSettings) {
  const hour = (h: number) => Number.isInteger(h) && h >= 0 && h <= 23;
  if (!(next.kmRate > 0 && next.kmRate <= 100)) throw new MisError("Km rate must be between 0 and 100", 400);
  for (const k of ["hourlyFrom", "hourlyTo", "closeHour", "morningHour", "weeklyHour"] as const) {
    if (!hour(next[k])) throw new MisError(`${k} must be a whole hour from 0 to 23`, 400);
  }
  for (const k of ["morningMinute", "weeklyMinute"] as const) {
    if (!Number.isInteger(next[k]) || next[k] < 0 || next[k] > 59) throw new MisError(`${k} must be a minute from 0 to 59`, 400);
  }
  if (!(next.hourlyFrom <= next.hourlyTo && next.hourlyTo < next.closeHour)) {
    throw new MisError("Hours must satisfy: hourly start ≤ hourly end < day close", 400);
  }
  if (next.morningHour >= next.hourlyFrom) {
    throw new MisError("The morning re-check must run before the hourly sync starts", 400);
  }
  if (!(Number.isInteger(next.weeklyOffDay) && next.weeklyOffDay >= 0 && next.weeklyOffDay <= 6)) {
    throw new MisError("Weekly off day must be 0 (Sunday) to 6 (Saturday)", 400);
  }
  const whole = (v: number, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi;
  if (!whole(next.spDailyTarget, 1, 200)) throw new MisError("Daily visit target must be 1–200", 400);
  if (!whole(next.spMonthlyNewTarget, 0, 1000)) throw new MisError("Monthly new-customer target must be 0–1000", 400);
  if (!whole(next.spInactiveDays, 1, 365)) throw new MisError("Inactive days must be 1–365", 400);
  if (!whole(next.spConversionWindowDays, 0, 90)) throw new MisError("Conversion window must be 0–90 days", 400);
  for (const k of LIST_KEYS) {
    const bad = next[k].find((a) => !EMAIL.test(a));
    if (bad) throw new MisError(`"${bad}" is not a valid email address`, 400);
    if (next[k].length > 20) throw new MisError("At most 20 recipients per list", 400);
  }
}

export async function updateSettings(patch: Partial<MisSettings>, userId: string) {
  const current = await getSettings();
  const clean: Partial<MisSettings> = { ...patch };
  for (const k of LIST_KEYS) {
    const list = clean[k];
    if (list) clean[k] = [...new Set(list.map((a) => a.trim().toLowerCase()).filter(Boolean))];
  }
  const next = { ...current, ...clean };
  validate(next);

  const changed = (Object.keys(clean) as Key[]).filter(
    (k) => JSON.stringify(clean[k]) !== JSON.stringify(current[k]),
  );
  if (changed.length) {
    await db.transaction(async (tx) => {
      for (const key of changed) {
        const value = next[key];
        await tx
          .insert(misSettings)
          .values({ key, value, updatedBy: userId })
          .onConflictDoUpdate({ target: misSettings.key, set: { value, updatedBy: userId, updatedAt: new Date() } });
      }
    });
    cached = null;
    listeners.forEach((fn) => fn());
  }
  return { settings: next, changed };
}

/**
 * Re-price automatic expense entries from `fromDay` onwards at the current
 * km rate. Manually edited cells are left alone.
 */
export async function repriceExpenses(fromDay: string) {
  if (!isValidDay(fromDay)) throw new MisError("Invalid date", 400);
  const { kmRate } = await getSettings();
  const paisePerMetre = (kmRate * 100) / 1000;
  const rows = await db
    .update(misExpense)
    .set({
      amountPaise: sql`round(${misExpense.distanceM} * ${paisePerMetre})::int`,
      updatedAt: new Date(),
    })
    .where(and(eq(misExpense.source, "auto"), eq(misExpense.kind, "entry"), gte(misExpense.workDate, fromDay)))
    .returning({ id: misExpense.id });
  return { updated: rows.length, kmRate, from: fromDay };
}
