import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db } from "../../../../config/database.js";
import { getDailyReport, normalizeNameKey, type DailyReport } from "../../../../reports/daily-report.service.js";
import { isValidDay, weekday } from "../mis.dates.js";
import { MisError } from "../mis.errors.js";
import { misExpense, type MisExpense } from "../mis.schema.js";
import { getSettings } from "./settings.service.js";

/**
 * Replaces the "Final Expense" matrix (syncFinalExpenseFromCRM + saveExpenseCell).
 * Fixes from the Apps Script version:
 *  - absent employees get a real "leave" entry on a closed working day
 *  - person-edited cells (source = manual) are never overwritten by a sync
 *  - values are stored as numbers (metres / paise), not parsed back out of text
 */

export type ExpenseCell = {
  kind: "entry" | "leave" | "blank";
  km: number;
  amount: number;
  visits: number;
  timeRange: string | null;
  source: "auto" | "manual";
};

function toCell(r: MisExpense): ExpenseCell {
  return {
    kind: r.kind as ExpenseCell["kind"],
    km: r.distanceM / 1000,
    amount: r.amountPaise / 100,
    visits: r.visits,
    timeRange: r.timeRange,
    source: r.source as ExpenseCell["source"],
  };
}

export async function syncExpense(day: string, closed: boolean, force = false, prebuilt?: DailyReport) {
  if (!isValidDay(day)) throw new MisError("Invalid date", 400);
  const report = prebuilt ?? (await getDailyReport(day, force));
  const { weeklyOffDay } = await getSettings();
  const isOffDay = weekday(day) === weeklyOffDay;

  const activity = new Map(report.employees.map((e) => [normalizeNameKey(e.employeeName), e]));
  const names = new Map<string, string>();
  for (const r of report.roster) names.set(normalizeNameKey(r.name), r.name);
  for (const e of report.employees) {
    const k = normalizeNameKey(e.employeeName);
    if (!names.has(k)) names.set(k, e.employeeName);
  }

  const existing = await db.select().from(misExpense).where(eq(misExpense.workDate, day));
  const byKey = new Map(existing.map((r) => [r.employeeKey, r]));
  let written = 0;

  await db.transaction(async (tx) => {
    for (const [key, name] of names) {
      const cur = byKey.get(key);
      if (cur?.source === "manual") continue;

      const emp = activity.get(key);
      const active = Boolean(emp && (emp.totalVisits > 0 || emp.totalDistanceKm > 0));

      let values: Omit<typeof misExpense.$inferInsert, "workDate" | "employeeKey" | "employeeName">;
      if (active && emp) {
        values = {
          kind: "entry",
          distanceM: Math.round(emp.totalDistanceKm * 1000),
          amountPaise: Math.round(emp.totalExpense * 100),
          visits: emp.completedVisits,
          timeRange:
            emp.firstCheckInLabel || emp.lastCheckOutLabel
              ? `${emp.firstCheckInLabel || "—"} - ${emp.lastCheckOutLabel || "—"}`
              : null,
          source: "auto",
        };
      } else if (closed && !isOffDay) {
        values = { kind: "leave", distanceM: 0, amountPaise: 0, visits: 0, timeRange: null, source: "auto" };
      } else {
        continue; // open day (or weekly off) with no activity: leave empty
      }

      if (!cur) {
        await tx.insert(misExpense).values({ workDate: day, employeeKey: key, employeeName: name, ...values });
        written++;
      } else if (
        cur.kind !== values.kind ||
        cur.distanceM !== values.distanceM ||
        cur.amountPaise !== values.amountPaise ||
        cur.visits !== values.visits ||
        cur.timeRange !== values.timeRange
      ) {
        await tx.update(misExpense).set({ ...values, updatedAt: new Date() }).where(eq(misExpense.id, cur.id));
        written++;
      }
    }
  });

  return { date: day, closed, employees: names.size, written };
}

/** Matrix for a date range: employees (columns) + one entry per day */
export async function getExpenses(from: string, to: string) {
  if (!isValidDay(from) || !isValidDay(to) || from > to) throw new MisError("Invalid date range", 400);

  const rows = await db
    .select()
    .from(misExpense)
    .where(and(gte(misExpense.workDate, from), lte(misExpense.workDate, to)))
    .orderBy(asc(misExpense.workDate));

  const employees = new Map<string, string>();
  const days = new Map<string, Record<string, ExpenseCell>>();
  for (const r of rows) {
    if (!employees.has(r.employeeKey)) employees.set(r.employeeKey, r.employeeName);
    const cells = days.get(r.workDate) ?? {};
    cells[r.employeeKey] = toCell(r);
    days.set(r.workDate, cells);
  }

  const { kmRate } = await getSettings();
  return {
    from,
    to,
    kmRate,
    employees: [...employees.entries()]
      .map(([key, name]) => ({ key, name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    days: [...days.entries()].map(([date, cells]) => ({ date, cells })),
  };
}

export type ExpenseSaveInput = {
  date: string;
  employeeKey: string;
  employeeName: string;
  /** entry/leave/clear = manual value; auto = hand the cell back to the sync */
  mode: "entry" | "leave" | "clear" | "auto";
  km?: number;
  amount?: number;
  visits?: number;
  timeRange?: string | null;
};

export async function saveExpenseCell(input: ExpenseSaveInput, userId: string) {
  const key = normalizeNameKey(input.employeeKey || input.employeeName);
  if (!key) throw new MisError("Employee is required", 400);

  if (input.mode === "auto") {
    await db
      .delete(misExpense)
      .where(and(eq(misExpense.workDate, input.date), eq(misExpense.employeeKey, key)));
    return { reverted: true };
  }

  const values = {
    kind: input.mode === "clear" ? "blank" : input.mode,
    distanceM: input.mode === "entry" ? Math.round((input.km ?? 0) * 1000) : 0,
    amountPaise: input.mode === "entry" ? Math.round((input.amount ?? 0) * 100) : 0,
    visits: input.mode === "entry" ? Math.round(input.visits ?? 0) : 0,
    timeRange: input.mode === "entry" ? input.timeRange?.trim() || null : null,
    source: "manual",
    updatedBy: userId,
    updatedAt: new Date(),
  };

  const [row] = await db
    .insert(misExpense)
    .values({ workDate: input.date, employeeKey: key, employeeName: input.employeeName.trim(), ...values })
    .onConflictDoUpdate({ target: [misExpense.workDate, misExpense.employeeKey], set: values })
    .returning();
  return toCell(row);
}
