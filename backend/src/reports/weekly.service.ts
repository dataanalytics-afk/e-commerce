import { getDailyReports, normalizeNameKey, type DailyReport } from "./daily-report.service.js";
import { addDays, isValidDay, today } from "../modules/crm/mis/mis.dates.js";
import { MisError } from "../modules/crm/mis/mis.errors.js";

/**
 * Port of getWeeklyEvaluationData(): 7 days ending on `endDay`.
 *
 * Score (0–100), same weights as the Apps Script dashboard:
 *   completion rate × 40% + active days (of 5) × 30%
 *   + distance (of 100 km) × 20% + avg rating (of 5) × 10%
 *
 * Difference: daily distance comes from the same GPS-based daily report as
 * the dashboard (the old version re-measured straight lines between visits),
 * so weekly and daily numbers agree.
 */

const CACHE_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; value: WeeklyEvaluation }>();

export type WeeklyEmployee = {
  employeeKey: string;
  employeeName: string;
  employeeIden: string;
  totalVisits: number;
  completedVisits: number;
  completionRate: number;
  totalDistanceKm: number;
  totalExpense: number;
  avgRating: number;
  activeDays: number;
  performanceScore: number;
  dailyDistanceKm: number[];
};

export type WeeklyEvaluation = {
  from: string;
  to: string;
  days: string[];
  summary: {
    activeEmployees: number;
    totalVisits: number;
    totalCompletedVisits: number;
    completionRate: number;
    totalDistanceKm: number;
    totalExpense: number;
  };
  employees: WeeklyEmployee[];
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function scoreFor(e: { completionRate: number; activeDays: number; totalDistanceKm: number; avgRating: number }) {
  return Math.round(
    e.completionRate * 0.4 +
      Math.min((e.activeDays / 5) * 100, 100) * 0.3 +
      Math.min((e.totalDistanceKm / 100) * 100, 100) * 0.2 +
      (e.avgRating / 5) * 100 * 0.1,
  );
}

export function evaluate(reports: DailyReport[]): WeeklyEvaluation {
  const days = reports.map((r) => r.date);
  type Acc = WeeklyEmployee & { ratingSum: number; ratingCount: number };
  const byKey = new Map<string, Acc>();

  const ensure = (name: string, iden: string) => {
    const key = normalizeNameKey(name);
    let acc = byKey.get(key);
    if (!acc) {
      acc = {
        employeeKey: key,
        employeeName: name,
        employeeIden: iden,
        totalVisits: 0,
        completedVisits: 0,
        completionRate: 0,
        totalDistanceKm: 0,
        totalExpense: 0,
        avgRating: 0,
        activeDays: 0,
        performanceScore: 0,
        dailyDistanceKm: days.map(() => 0),
        ratingSum: 0,
        ratingCount: 0,
      };
      byKey.set(key, acc);
    }
    return acc;
  };

  // everyone on the roster appears, even with no activity this week
  for (const r of reports) for (const emp of r.roster) ensure(emp.name, emp.identifier);

  reports.forEach((r, di) => {
    for (const e of r.employees) {
      const acc = ensure(e.employeeName, e.employeeIden);
      acc.totalVisits += e.totalVisits;
      acc.completedVisits += e.completedVisits;
      acc.totalDistanceKm += e.totalDistanceKm;
      acc.totalExpense += e.totalExpense;
      acc.dailyDistanceKm[di] = e.totalDistanceKm;
      if (e.totalVisits > 0) acc.activeDays++;
      for (const v of e.visits) {
        const rating = parseFloat(v.rating);
        if (!Number.isNaN(rating)) {
          acc.ratingSum += rating;
          acc.ratingCount++;
        }
      }
    }
  });

  const employees: WeeklyEmployee[] = [...byKey.values()]
    .map(({ ratingSum, ratingCount, ...e }) => {
      const out = {
        ...e,
        totalDistanceKm: round2(e.totalDistanceKm),
        totalExpense: round2(e.totalExpense),
        completionRate: e.totalVisits ? Math.round((e.completedVisits / e.totalVisits) * 100) : 0,
        avgRating: ratingCount ? Math.round((ratingSum / ratingCount) * 10) / 10 : 0,
      };
      return { ...out, performanceScore: scoreFor(out) };
    })
    .sort((a, b) => b.performanceScore - a.performanceScore || b.totalDistanceKm - a.totalDistanceKm);

  const totalVisits = employees.reduce((s, e) => s + e.totalVisits, 0);
  const totalCompleted = employees.reduce((s, e) => s + e.completedVisits, 0);
  return {
    from: days[0],
    to: days[days.length - 1],
    days,
    summary: {
      activeEmployees: employees.filter((e) => e.activeDays > 0).length,
      totalVisits,
      totalCompletedVisits: totalCompleted,
      completionRate: totalVisits ? Math.round((totalCompleted / totalVisits) * 100) : 0,
      totalDistanceKm: round2(employees.reduce((s, e) => s + e.totalDistanceKm, 0)),
      totalExpense: round2(employees.reduce((s, e) => s + e.totalExpense, 0)),
    },
    employees,
  };
}

export async function getWeeklyEvaluation(endDay: string, force = false): Promise<WeeklyEvaluation> {
  if (!isValidDay(endDay)) throw new MisError("Invalid date", 400);
  if (endDay > today()) throw new MisError("End date is in the future", 400);

  const hit = cache.get(endDay);
  if (!force && hit && Date.now() - hit.at < CACHE_MS) return hit.value;

  const value = evaluate(await getDailyReports(addDays(endDay, -6), endDay));
  cache.set(endDay, { at: Date.now(), value });
  if (cache.size > 20) cache.delete(cache.keys().next().value!);
  return value;
}
