import { asc, eq } from "drizzle-orm";
import { db } from "../../../../config/database.js";
import { getDailyReport, normalizeNameKey, type DailyReport, type EmployeeDay } from "../../../../reports/daily-report.service.js";
import { isValidDay, weekday } from "../mis.dates.js";
import { MisError } from "../mis.errors.js";
import { getSettings } from "./settings.service.js";
import {
  ATTENDANCE_STATUSES,
  misAttendance,
  type AttendanceStatus,
  type MisAttendance,
} from "../mis.schema.js";

/**
 * Port of Attendance.gs with its bugs fixed:
 *  - rows are keyed by (date, employee), never by sheet row number
 *  - a person-set status (statusSource = manual) is never overwritten by a sync
 *  - a person-edited In/Out time (source = manual) is never overwritten
 *  - counts are reported per status, not lumped into "present"
 */

function autoStatus(emp: EmployeeDay | undefined, day: string, closed: boolean, offDay: number): AttendanceStatus {
  if (emp && (emp.totalVisits > 0 || emp.totalDistanceKm > 0)) return "Present";
  if (weekday(day) === offDay) return "Week Off";
  return closed ? "Leave" : "Pending";
}

export async function syncAttendance(day: string, closed: boolean, force = false, prebuilt?: DailyReport) {
  if (!isValidDay(day)) throw new MisError("Invalid date", 400);
  const report = prebuilt ?? (await getDailyReport(day, force));
  const { weeklyOffDay } = await getSettings();

  const activity = new Map(report.employees.map((e) => [normalizeNameKey(e.employeeName), e]));
  // Roster + anyone with activity that is missing from the roster
  const names = new Map<string, string>();
  for (const r of report.roster) names.set(normalizeNameKey(r.name), r.name);
  for (const e of report.employees) {
    const k = normalizeNameKey(e.employeeName);
    if (!names.has(k)) names.set(k, e.employeeName);
  }

  const existing = await db.select().from(misAttendance).where(eq(misAttendance.workDate, day));
  const byKey = new Map(existing.map((r) => [r.employeeKey, r]));
  let written = 0;

  await db.transaction(async (tx) => {
    for (const [key, name] of names) {
      const emp = activity.get(key);
      const inTime = emp?.firstCheckIn ? emp.firstCheckInLabel : "";
      const outTime = emp?.lastCheckOut ? emp.lastCheckOutLabel : "";
      const status = autoStatus(emp, day, closed, weeklyOffDay);
      const cur = byKey.get(key);

      if (!cur) {
        await tx.insert(misAttendance).values({
          workDate: day,
          employeeKey: key,
          employeeName: name,
          workLocation: emp?.firstCheckInAddress || null,
          inTime: inTime || null,
          inSource: inTime ? "trackolap" : null,
          outTime: outTime || null,
          outSource: outTime ? "trackolap" : null,
          status,
          statusSource: "auto",
        });
        written++;
        continue;
      }

      const patch: Partial<MisAttendance> = {};
      if (cur.inSource !== "manual") {
        patch.inTime = inTime || null;
        patch.inSource = inTime ? "trackolap" : null;
      }
      if (cur.outSource !== "manual") {
        patch.outTime = outTime || null;
        patch.outSource = outTime ? "trackolap" : null;
      }
      if (cur.statusSource !== "manual") patch.status = status;
      if (!cur.workLocation && emp?.firstCheckInAddress) patch.workLocation = emp.firstCheckInAddress;

      const changed = (Object.keys(patch) as (keyof MisAttendance)[]).some((k) => patch[k] !== cur[k]);
      if (changed) {
        await tx
          .update(misAttendance)
          .set({ ...patch, updatedAt: new Date() })
          .where(eq(misAttendance.id, cur.id));
        written++;
      }
    }
  });

  return { date: day, closed, employees: names.size, written };
}

export async function getAttendance(day: string) {
  if (!isValidDay(day)) throw new MisError("Invalid date", 400);
  const rows = await db
    .select()
    .from(misAttendance)
    .where(eq(misAttendance.workDate, day))
    .orderBy(asc(misAttendance.employeeName));

  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.status] = (counts[r.status] || 0) + 1;

  return { date: day, statuses: ATTENDANCE_STATUSES, counts, rows };
}

export type AttendanceUpdate = {
  team?: string | null;
  workLocation?: string | null;
  inTime?: string | null;
  outTime?: string | null;
  status?: AttendanceStatus;
  remarks?: string | null;
  /** hand the status back to the sync (clears the manual lock) */
  revertStatusToAuto?: boolean;
};

export async function updateAttendance(id: string, input: AttendanceUpdate, userId: string) {
  const [cur] = await db.select().from(misAttendance).where(eq(misAttendance.id, id)).limit(1);
  if (!cur) throw new MisError("Attendance row not found", 404);

  const patch: Partial<MisAttendance> = { updatedBy: userId, updatedAt: new Date() };
  if (input.team !== undefined) patch.team = input.team || null;
  if (input.workLocation !== undefined) patch.workLocation = input.workLocation || null;
  if (input.remarks !== undefined) patch.remarks = input.remarks || null;

  if (input.inTime !== undefined && (input.inTime || null) !== cur.inTime) {
    patch.inTime = input.inTime || null;
    patch.inSource = "manual";
  }
  if (input.outTime !== undefined && (input.outTime || null) !== cur.outTime) {
    patch.outTime = input.outTime || null;
    patch.outSource = "manual";
  }

  if (input.revertStatusToAuto) {
    patch.statusSource = "auto";
  } else if (input.status !== undefined && input.status !== cur.status) {
    patch.status = input.status;
    patch.statusSource = "manual";
  }

  const [row] = await db
    .update(misAttendance)
    .set(patch)
    .where(eq(misAttendance.id, id))
    .returning();
  return row;
}
