import { addDays, dayEnd, dayStart, formatTime, isValidDay, toDay } from "../modules/crm/mis/mis.dates.js";
import { MisError } from "../modules/crm/mis/mis.errors.js";
import { getSettings, onSettingsChange } from "../modules/crm/mis/services/settings.service.js";
import {
  cleanIden,
  getEmployees,
  getGpsHistoryBatch,
  getTasks,
  type GpsPoint,
  type TrackolapEmployee,
  type TrackolapTask,
} from "../integrations/trackolap.client.js";

/** Port of getDashboardData() from the Apps Script MIS dashboard. */

const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX_ENTRIES = 40;
const MAX_HOP_KM = 50; // ignore GPS jumps larger than this between two points

export type Visit = {
  serialNo: number;
  taskId: string;
  customerName: string;
  customerIden: string;
  customerMobile: string;
  status: string;
  accuracy: string;
  startTime: number;
  endTime: number;
  durationMin: number;
  address: string;
  lat: number | null;
  lng: number | null;
  remarks: string;
  type: string;
  rating: string;
};

export type EmployeeDay = {
  employeeIden: string;
  employeeName: string;
  employeeId: string;
  employeePhone: string;
  totalVisits: number;
  completedVisits: number;
  totalDistanceKm: number;
  totalExpense: number;
  distanceSource: string;
  firstCheckIn: number;
  lastCheckOut: number;
  firstCheckInLabel: string;
  lastCheckOutLabel: string;
  workingHours: number;
  avgRating: number;
  firstCheckInAddress: string;
  lastCheckOutAddress: string;
  visits: Visit[];
};

export type DailyReport = {
  date: string;
  generatedAt: string;
  kmRate: number;
  summary: {
    totalEmployeesActive: number;
    totalVisits: number;
    totalCompletedVisits: number;
    completionRate: number;
    totalDistanceKm: number;
    totalExpense: number;
  };
  employees: EmployeeDay[];
  /** full roster (for attendance / expense "who was absent") */
  roster: TrackolapEmployee[];
};

const cache = new Map<string, { at: number; value: DailyReport }>();
// reports carry ₹ amounts at the km rate of the moment — drop them when it changes
onSettingsChange(() => cache.clear());

const round2 = (n: number) => Math.round(n * 100) / 100;
const toRad = (deg: number) => (deg * Math.PI) / 180;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function pathKm(points: { lat: number; lng: number }[]) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const d = haversineKm(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng);
    if (d < MAX_HOP_KM) total += d;
  }
  return round2(total);
}

function taskDistanceKm(tasks: TrackolapTask[]) {
  const pts = tasks
    .filter((t) => t.completeGeo?.lat !== undefined && t.completeGeo?.lng !== undefined)
    .sort((a, b) => (a.started || 0) - (b.started || 0))
    .map((t) => ({ lat: Number(t.completeGeo!.lat), lng: Number(t.completeGeo!.lng) }));
  return pathKm(pts);
}

function toVisit(task: TrackolapTask, idx: number): Visit {
  const form = (task.formDetails ?? {}) as Record<string, unknown>;
  const start = task.started || 0;
  const end = task.completed || 0;
  return {
    serialNo: idx + 1,
    taskId: task.title || "",
    customerName: task.customerName || "",
    customerIden: task.customerIden || "",
    customerMobile: task.customerMobile || "",
    status: task.status || "",
    accuracy: task.accuracy !== undefined ? String(task.accuracy) : "NA",
    startTime: start,
    endTime: end,
    durationMin: start && end && end > start ? Math.round((end - start) / 60000) : 0,
    address: task.completeGeo?.address || "",
    lat: task.completeGeo?.lat ?? null,
    lng: task.completeGeo?.lng ?? null,
    remarks: String(form.Remarks ?? ""),
    type: ([] as unknown[]).concat(form.Type ?? []).join(", "),
    rating: String(form.Rating ?? ""),
  };
}

function buildEmployeeDay(
  iden: string,
  tasks: TrackolapTask[],
  info: TrackolapEmployee | undefined,
  gps: GpsPoint[] | undefined,
  kmRate: number,
): EmployeeDay {
  tasks.sort((a, b) => (a.started || 0) - (b.started || 0));

  const firstCheckIn = tasks[0]?.started || 0;
  const lastCheckOut = tasks.reduce((m, t) => Math.max(m, t.completed || 0), 0);
  const completedVisits = tasks.filter((t) => t.status === "Completed").length;

  let distance = 0;
  let distanceSource = "none";
  if (gps && gps.length >= 2) {
    distance = pathKm(gps);
    distanceSource = `gps (${gps.length} points)`;
  }
  if (distance === 0) {
    distance = taskDistanceKm(tasks);
    distanceSource = `task-coords (${tasks.length} visits)`;
  }

  const visits = tasks.map(toVisit);
  const ratings = visits.map((v) => parseFloat(v.rating)).filter((r) => !Number.isNaN(r));
  const avgRating = ratings.length
    ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
    : 0;

  return {
    employeeIden: iden,
    employeeName: info?.name || tasks[0]?.assignedTo || "Unknown",
    employeeId: info?.id || "",
    employeePhone: info?.phone || "",
    totalVisits: tasks.length,
    completedVisits,
    totalDistanceKm: distance,
    totalExpense: round2(distance * kmRate),
    distanceSource,
    firstCheckIn,
    lastCheckOut,
    firstCheckInLabel: formatTime(firstCheckIn),
    lastCheckOutLabel: formatTime(lastCheckOut),
    workingHours:
      firstCheckIn && lastCheckOut > firstCheckIn
        ? Math.round(((lastCheckOut - firstCheckIn) / 3600000) * 10) / 10
        : 0,
    avgRating,
    firstCheckInAddress: visits[0]?.address || "",
    lastCheckOutAddress: visits[visits.length - 1]?.address || "",
    visits,
  };
}

function remember(report: DailyReport) {
  cache.set(report.date, { at: Date.now(), value: report });
  if (cache.size > CACHE_MAX_ENTRIES) {
    const oldest = [...cache.entries()].sort((a, b) => a[1].at - b[1].at)[0];
    if (oldest) cache.delete(oldest[0]);
  }
}

export async function getDailyReport(date: string, force = false): Promise<DailyReport> {
  if (!isValidDay(date)) throw new MisError("Invalid date, expected yyyy-MM-dd", 400);

  const hit = cache.get(date);
  if (!force && hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;

  const [roster, tasks, settings] = await Promise.all([
    getEmployees(),
    getTasks(dayStart(date), dayEnd(date), date, date),
    getSettings(),
  ]);
  const report = await buildReport(date, roster, tasks, settings.kmRate);
  remember(report);
  return report;
}

/**
 * Reports for every day in [from, to] with ONE Trackolap task fetch
 * (used by backfill — paging through history once instead of once per day).
 */
export async function getDailyReports(from: string, to: string): Promise<DailyReport[]> {
  if (!isValidDay(from) || !isValidDay(to) || from > to) throw new MisError("Invalid date range", 400);

  const [roster, tasks, settings] = await Promise.all([
    getEmployees(),
    getTasks(dayStart(from), dayEnd(to), from, to),
    getSettings(),
  ]);

  const byDay = new Map<string, TrackolapTask[]>();
  for (const t of tasks) {
    const d = toDay(t.started || t.created || 0);
    const list = byDay.get(d);
    if (list) list.push(t);
    else byDay.set(d, [t]);
  }

  const reports: DailyReport[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const report = await buildReport(d, roster, byDay.get(d) ?? [], settings.kmRate);
    remember(report);
    reports.push(report);
  }
  return reports;
}

async function buildReport(
  date: string,
  roster: TrackolapEmployee[],
  tasks: TrackolapTask[],
  kmRate: number,
): Promise<DailyReport> {
  const from = dayStart(date);
  const to = dayEnd(date);

  const byIden = new Map(roster.filter((e) => e.identifier).map((e) => [e.identifier, e]));
  const tasksByIden = new Map<string, TrackolapTask[]>();
  for (const t of tasks) {
    const iden = cleanIden(t.employeeIden) || "unknown";
    const list = tasksByIden.get(iden);
    if (list) list.push(t);
    else tasksByIden.set(iden, [t]);
  }

  const assetIds = [...tasksByIden.keys()]
    .map((iden) => byIden.get(iden)?.id)
    .filter((id): id is string => Boolean(id));
  const gpsMap = assetIds.length ? await getGpsHistoryBatch(assetIds, from, to) : {};

  const employees = [...tasksByIden.entries()]
    .map(([iden, list]) => {
      const info = byIden.get(iden);
      return buildEmployeeDay(iden, list, info, info ? gpsMap[info.id] : undefined, kmRate);
    })
    .sort((a, b) => b.totalVisits - a.totalVisits);

  const totalDistance = round2(employees.reduce((s, e) => s + e.totalDistanceKm, 0));
  const totalCompleted = tasks.filter((t) => t.status === "Completed").length;

  return {
    date,
    generatedAt: new Date().toISOString(),
    kmRate,
    summary: {
      totalEmployeesActive: employees.length,
      totalVisits: tasks.length,
      totalCompletedVisits: totalCompleted,
      completionRate: tasks.length ? Math.round((totalCompleted / tasks.length) * 100) : 0,
      totalDistanceKm: totalDistance,
      totalExpense: round2(totalDistance * kmRate),
    },
    employees,
    roster,
  };
}

export function normalizeNameKey(name: string): string {
  return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
}
