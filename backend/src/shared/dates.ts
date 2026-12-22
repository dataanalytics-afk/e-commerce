import { env } from "../config/env.js";

/**
 * Date helpers shared across modules. All "day" strings are yyyy-MM-dd in the
 * configured timezone (IST by default), independent of the server's own timezone.
 */

const dayFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: env.MIS_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const hourFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: env.MIS_TIMEZONE,
  hour: "2-digit",
  hourCycle: "h23",
});

const timeFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: env.MIS_TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const weekdayFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: env.MIS_TIMEZONE,
  weekday: "short",
});

export const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** yyyy-MM-dd of an instant in the configured timezone */
export function toDay(d: Date | number = new Date()): string {
  return dayFmt.format(typeof d === "number" ? new Date(d) : d);
}

export function today(): string {
  return toDay(new Date());
}

/** Current hour (0-23) in the configured timezone */
export function currentHour(): number {
  return Number(hourFmt.format(new Date()));
}

export function currentMinute(): number {
  return Number(new Intl.DateTimeFormat("en-GB", {
    timeZone: env.MIS_TIMEZONE,
    minute: "2-digit",
  }).format(new Date()));
}

/** Offset of the configured timezone from UTC, in minutes, at the given instant */
function tzOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: env.MIS_TIMEZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** Epoch ms of 00:00:00.000 of `day` in the configured timezone */
export function dayStart(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  return guess - tzOffsetMinutes(new Date(guess)) * 60000;
}

/** Epoch ms of 23:59:59.999 of `day` in the configured timezone */
export function dayEnd(day: string): number {
  return dayStart(addDays(day, 1)) - 1;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday, for a calendar day */
export function weekday(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function weekdayName(day: string): string {
  return weekdayFmt.format(new Date(dayStart(day) + 12 * 3600000));
}

/** "09:05 AM" in the configured timezone, or "" for an empty epoch */
export function formatTime(epoch: number | null | undefined): string {
  return epoch ? timeFmt.format(new Date(epoch)) : "";
}

export function isValidDay(s: unknown): s is string {
  if (typeof s !== "string" || !ISO_DAY.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
