import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db } from "../../config/database.js";
import { getDailyReport, normalizeNameKey, type DailyReport, type EmployeeDay } from "./daily-report.service.js";
import { addDays, isValidDay, today, weekday } from "./mis.dates.js";
import { MisError } from "./mis.errors.js";
import { misDailySummary, misExpense, misVisitDetails } from "./mis.schema.js";
import { getSettings } from "./settings.service.js";

/**
 * Port of approveSingleEmployee / approveAllEmployees / getApprovalStatus.
 *
 * Approving snapshots an employee's day (summary + visits) into the database.
 * Fixes from the Apps Script version:
 *  - daily rows and weekly totals no longer share a table, so a Monday is not
 *    "approved" just because a weekly row was written with Monday's date
 *  - re-approving replaces the snapshot instead of silently skipping it
 *  - approval status is per day of activity, not "any row with this date"
 */

function summaryValues(day: string, emp: EmployeeDay, approvedBy: string | null) {
  return {
    workDate: day,
    employeeKey: normalizeNameKey(emp.employeeName),
    employeeName: emp.employeeName,
    employeeIden: emp.employeeIden || null,
    phone: emp.employeePhone || null,
    totalVisits: emp.totalVisits,
    completedVisits: emp.completedVisits,
    distanceM: Math.round(emp.totalDistanceKm * 1000),
    amountPaise: Math.round(emp.totalExpense * 100),
    workingHoursX10: Math.round(emp.workingHours * 10),
    avgRatingX10: Math.round(emp.avgRating * 10),
    firstIn: emp.firstCheckInLabel || null,
    lastOut: emp.lastCheckOutLabel || null,
    checkInAddress: emp.firstCheckInAddress || null,
    checkOutAddress: emp.lastCheckOutAddress || null,
    approvedBy,
    approvedAt: new Date(),
  };
}

function visitRows(day: string, emp: EmployeeDay) {
  const key = normalizeNameKey(emp.employeeName);
  return emp.visits.map((v) => ({
    workDate: day,
    employeeKey: key,
    employeeName: emp.employeeName,
    serialNo: v.serialNo,
    customerName: v.customerName || null,
    customerIden: v.customerIden || null,
    customerMobile: v.customerMobile || null,
    visitType: v.type || null,
    status: v.status || null,
    startTime: v.startTime ? new Date(v.startTime) : null,
    endTime: v.endTime ? new Date(v.endTime) : null,
    durationMin: v.durationMin,
    accuracy: v.accuracy || null,
    rating: v.rating || null,
    remarks: v.remarks || null,
    address: v.address || null,
  }));
}

/**
 * Approve employees for a day. `employeeKeys` = null → everyone with activity.
 * `onlyNew` = true skips employees already approved (used by auto-approve).
 */
export async function approveDay(
  day: string,
  employeeKeys: string[] | null,
  approvedBy: string | null,
  opts: { onlyNew?: boolean; report?: DailyReport } = {},
) {
  if (!isValidDay(day)) throw new MisError("Invalid date", 400);
  if (day > today()) throw new MisError("Cannot approve a future date", 400);

  const report = opts.report ?? (await getDailyReport(day));
  let emps = report.employees;
  if (employeeKeys) {
    const wanted = new Set(employeeKeys.map(normalizeNameKey));
    emps = emps.filter((e) => wanted.has(normalizeNameKey(e.employeeName)));
    if (!emps.length) throw new MisError("None of these employees has activity on this day", 400);
  }

  if (opts.onlyNew && emps.length) {
    const done = await db
      .select({ k: misDailySummary.employeeKey })
      .from(misDailySummary)
      .where(eq(misDailySummary.workDate, day));
    const doneSet = new Set(done.map((r) => r.k));
    emps = emps.filter((e) => !doneSet.has(normalizeNameKey(e.employeeName)));
  }
  if (!emps.length) return { date: day, approved: 0 };

  await db.transaction(async (tx) => {
    for (const emp of emps) {
      const values = summaryValues(day, emp, approvedBy);
      await tx
        .insert(misDailySummary)
        .values(values)
        .onConflictDoUpdate({ target: [misDailySummary.workDate, misDailySummary.employeeKey], set: values });

      await tx
        .delete(misVisitDetails)
        .where(and(eq(misVisitDetails.workDate, day), eq(misVisitDetails.employeeKey, values.employeeKey)));
      const rows = visitRows(day, emp);
      if (rows.length) await tx.insert(misVisitDetails).values(rows);
    }
  });

  return { date: day, approved: emps.length };
}

export async function unapprove(day: string, employeeKey: string) {
  const key = normalizeNameKey(employeeKey);
  await db.transaction(async (tx) => {
    await tx
      .delete(misDailySummary)
      .where(and(eq(misDailySummary.workDate, day), eq(misDailySummary.employeeKey, key)));
    await tx
      .delete(misVisitDetails)
      .where(and(eq(misVisitDetails.workDate, day), eq(misVisitDetails.employeeKey, key)));
  });
  return { date: day, employeeKey: key };
}

/** Approved employees of a day: key -> { approvedAt, auto } */
export async function getApprovals(day: string) {
  if (!isValidDay(day)) throw new MisError("Invalid date", 400);
  const rows = await db
    .select({
      key: misDailySummary.employeeKey,
      approvedAt: misDailySummary.approvedAt,
      approvedBy: misDailySummary.approvedBy,
    })
    .from(misDailySummary)
    .where(eq(misDailySummary.workDate, day));
  return Object.fromEntries(
    rows.map((r) => [r.key, { approvedAt: r.approvedAt, auto: r.approvedBy === null }]),
  );
}

/**
 * Last `days` days (excluding today and the weekly off day): which have
 * nothing approved. Days without any field activity count as approved
 * (nothing to approve), using the expense table as the activity record.
 */
export async function getApprovalStatus(days = 7) {
  const { weeklyOffDay } = await getSettings();
  const to = addDays(today(), -1);
  const from = addDays(to, -(Math.min(Math.max(days, 1), 31) - 1));

  const [approved, active] = await Promise.all([
    db
      .selectDistinct({ d: misDailySummary.workDate })
      .from(misDailySummary)
      .where(and(gte(misDailySummary.workDate, from), lte(misDailySummary.workDate, to))),
    // days with at least one travel entry = days with field activity
    db
      .selectDistinct({ d: misExpense.workDate })
      .from(misExpense)
      .where(and(eq(misExpense.kind, "entry"), gte(misExpense.workDate, from), lte(misExpense.workDate, to))),
  ]);
  const approvedSet = new Set(approved.map((r) => r.d));
  const activeSet = new Set(active.map((r) => r.d));

  const approvedDates: string[] = [];
  const unapprovedDates: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (weekday(d) === weeklyOffDay && !activeSet.has(d)) continue;
    if (approvedSet.has(d) || !activeSet.has(d)) approvedDates.push(d);
    else unapprovedDates.push(d);
  }
  return { from, to, approvedDates, unapprovedDates };
}

/** Approved summaries + visits for a range (used by the weekly reports) */
export async function getApprovedRange(from: string, to: string, withVisits = false) {
  const summaries = await db
    .select()
    .from(misDailySummary)
    .where(and(gte(misDailySummary.workDate, from), lte(misDailySummary.workDate, to)))
    .orderBy(asc(misDailySummary.workDate), asc(misDailySummary.employeeName));
  const visits = withVisits
    ? await db
        .select()
        .from(misVisitDetails)
        .where(and(gte(misVisitDetails.workDate, from), lte(misVisitDetails.workDate, to)))
        .orderBy(asc(misVisitDetails.workDate), asc(misVisitDetails.employeeName), asc(misVisitDetails.serialNo))
    : [];
  return { summaries, visits };
}
