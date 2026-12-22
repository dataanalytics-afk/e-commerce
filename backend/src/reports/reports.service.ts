import ExcelJS from "exceljs";
import { getApprovedRange } from "../modules/crm/mis/services/approval.service.js";
import { getDailyReports } from "./daily-report.service.js";
import { getExpenses, type ExpenseCell } from "../modules/crm/mis/services/expense.service.js";
import { addDays, isValidDay, weekday } from "../modules/crm/mis/mis.dates.js";
import { MisError } from "../modules/crm/mis/mis.errors.js";
import { evaluate } from "./weekly.service.js";

/**
 * Excel reports (replace the Apps Script PDF/XLSX exports):
 *  - Final Expense: date × employee matrix, a WEEKLY TOTAL row per Mon–Sun
 *    week and a Total column (port of expenseTableGrid_ / expenseTableXlsx_)
 *  - Weekly report: Summary, KM by day, Daily import, Leaderboard,
 *    Employee summary, Visit details (port of the weekly automation sheets)
 */

const MAX_RANGE_DAYS = 92;
const BLUE = "FF1A73E8";
const BORDER = { style: "thin" as const, color: { argb: "FF9AA0A6" } };
const ALL_BORDERS = { top: BORDER, left: BORDER, bottom: BORDER, right: BORDER };
const fill = (argb: string) => ({ type: "pattern" as const, pattern: "solid" as const, fgColor: { argb } });

function assertRange(from: string, to: string) {
  if (!isValidDay(from) || !isValidDay(to) || from > to) throw new MisError("Invalid date range", 400);
  let n = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) if (++n > MAX_RANGE_DAYS) {
    throw new MisError(`Reports cover at most ${MAX_RANGE_DAYS} days`, 400);
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const inr = (n: number) => `₹${round2(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export function dayTitle(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function headerRow(ws: ExcelJS.Worksheet, values: string[]) {
  const row = ws.addRow(values);
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  row.height = 30;
  row.eachCell((c) => {
    c.fill = fill(BLUE);
    c.border = ALL_BORDERS;
  });
  ws.views = [{ state: "frozen", ySplit: row.number }];
  return row;
}

function cellText(c: ExpenseCell | undefined) {
  if (!c || c.kind === "blank") return "";
  if (c.kind === "leave") return "Leave";
  return `${round2(c.km)} Km = ${inr(c.amount)}\nVisits = ${c.visits}${c.timeRange ? `\n${c.timeRange}` : ""}`;
}

// ── Final Expense ───────────────────────────────────────────

export async function buildExpenseWorkbook(from: string, to: string) {
  assertRange(from, to);
  const data = await getExpenses(from, to);
  const emps = data.employees;
  const byDate = new Map(data.days.map((d) => [d.date, d.cells]));

  const wb = new ExcelJS.Workbook();
  wb.creator = "Oltimo CRM";
  const ws = wb.addWorksheet("Final Expense");
  ws.columns = [{ width: 18 }, ...emps.map(() => ({ width: 24 })), { width: 24 }];

  ws.addRow([`Final Expense — ${dayTitle(from)} to ${dayTitle(to)}`]).font = { bold: true, size: 13 };
  headerRow(ws, ["Date", ...emps.map((e) => e.name), "Total"]);

  type Sum = { km: number; amount: number };
  const weekSums = emps.map(() => ({ km: 0, amount: 0 }));
  let weekStart = "";
  let grand: Sum = { km: 0, amount: 0 };

  const writeWeekTotal = (lastDay: string) => {
    const total = weekSums.reduce((s, x) => ({ km: s.km + x.km, amount: s.amount + x.amount }), { km: 0, amount: 0 });
    const row = ws.addRow([
      `WEEKLY TOTAL (${dayTitle(weekStart)} – ${dayTitle(lastDay)})`,
      ...weekSums.map((s) => (s.km || s.amount ? `${round2(s.km)} Km = ${inr(s.amount)}` : "—")),
      `${round2(total.km)} Km = ${inr(total.amount)}`,
    ]);
    row.font = { bold: true, color: { argb: "FF3E2723" } };
    row.alignment = { wrapText: true, vertical: "middle" };
    row.height = 34;
    row.eachCell((c, col) => {
      c.fill = fill(col === emps.length + 2 ? "FFEF6C00" : "FFFFB74D");
      c.border = { ...ALL_BORDERS, top: { style: "medium", color: { argb: "FFE65100" } } };
      if (col === emps.length + 2) c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    });
    weekSums.forEach((s) => {
      s.km = 0;
      s.amount = 0;
    });
  };

  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (!weekStart) weekStart = d;
    const cells = byDate.get(d) ?? {};
    let dayKm = 0;
    let dayAmt = 0;
    let dayVisits = 0;

    const row = ws.addRow([dayTitle(d), ...emps.map((e) => cellText(cells[e.key])), ""]);
    row.alignment = { wrapText: true, vertical: "top" };
    row.getCell(1).font = { bold: true, color: { argb: BLUE } };

    emps.forEach((e, i) => {
      const c = cells[e.key];
      const cell = row.getCell(i + 2);
      cell.border = ALL_BORDERS;
      if (!c) return;
      if (c.kind === "leave") {
        cell.fill = fill("FFFCE4EC");
        cell.font = { bold: true, color: { argb: "FFB71C1C" } };
      } else if (c.kind === "entry") {
        weekSums[i].km += c.km;
        weekSums[i].amount += c.amount;
        dayKm += c.km;
        dayAmt += c.amount;
        dayVisits += c.visits;
        const text = cellText(c);
        const nl = text.indexOf("\n");
        cell.value = {
          richText: [
            { text: text.slice(0, nl), font: { bold: true, size: 12, color: { argb: "FFCC0000" } } },
            { text: text.slice(nl), font: { size: 10, color: { argb: "FF1A73E8" } } },
          ],
        };
      }
    });
    const totalCell = row.getCell(emps.length + 2);
    totalCell.value = dayKm || dayAmt ? `${round2(dayKm)} Km = ${inr(dayAmt)}\nVisits = ${dayVisits}` : "—";
    totalCell.fill = fill("FFFFF3E0");
    totalCell.font = { bold: true, color: { argb: "FFBF360C" } };
    totalCell.border = ALL_BORDERS;
    row.getCell(1).border = ALL_BORDERS;
    grand = { km: grand.km + dayKm, amount: grand.amount + dayAmt };

    if (weekday(d) === 0 || d === to) {
      writeWeekTotal(d);
      weekStart = "";
    }
  }

  ws.getRow(2).getCell(emps.length + 2).fill = fill("FFE65100");
  return {
    workbook: wb,
    filename: `Final Expense ${from} to ${to}.xlsx`,
    totals: { km: round2(grand.km), amount: round2(grand.amount) },
    employees: emps.length,
  };
}

// ── Weekly report ───────────────────────────────────────────

export async function buildWeeklyWorkbook(from: string, to: string) {
  assertRange(from, to);
  const reports = await getDailyReports(from, to);
  const evaluation = evaluate(reports);
  const { summaries, visits } = await getApprovedRange(from, to, true);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Oltimo CRM";

  // 1. Summary
  const s = evaluation.summary;
  const dayCount = reports.length;
  const sumWs = wb.addWorksheet("Summary");
  sumWs.columns = [{ width: 34 }, { width: 22 }];
  sumWs.addRow([`Weekly report — ${dayTitle(from)} to ${dayTitle(to)}`]).font = { bold: true, size: 13 };
  headerRow(sumWs, ["Metric", "Value"]);
  const active = s.activeEmployees || 0;
  [
    ["Active employees", active],
    ["Total distance (km)", s.totalDistanceKm],
    ["Avg km / employee", active ? round2(s.totalDistanceKm / active) : 0],
    ["Avg km / day", dayCount ? round2(s.totalDistanceKm / dayCount) : 0],
    ["Total expense (₹)", s.totalExpense],
    ["Avg expense / employee (₹)", active ? round2(s.totalExpense / active) : 0],
    ["Total visits", s.totalVisits],
    ["Completed visits", s.totalCompletedVisits],
    ["Visit completion %", `${s.completionRate}%`],
    ["Generated", new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })],
  ].forEach((r) => {
    const row = sumWs.addRow(r);
    row.eachCell((c) => (c.border = ALL_BORDERS));
  });

  // 2. KM by day (port of updateWeeklyKmSheet)
  const kmWs = wb.addWorksheet("KM by day");
  kmWs.columns = [{ width: 12 }, { width: 26 }, ...reports.map(() => ({ width: 12 })), { width: 12 }, { width: 16 }];
  headerRow(kmWs, ["Emp ID", "Employee", ...reports.map((r) => dayTitle(r.date).slice(0, 10)), "Total KM", "Expense (₹)"]);
  for (const e of evaluation.employees) {
    const row = kmWs.addRow([e.employeeIden, e.employeeName, ...e.dailyDistanceKm.map(round2), e.totalDistanceKm, e.totalExpense]);
    row.eachCell((c, col) => {
      c.border = ALL_BORDERS;
      if (col > 2) c.numFmt = "0.00";
    });
  }
  const kmTotal = kmWs.addRow([
    "",
    "GRAND TOTAL",
    ...reports.map((_, i) => round2(evaluation.employees.reduce((t, e) => t + e.dailyDistanceKm[i], 0))),
    s.totalDistanceKm,
    s.totalExpense,
  ]);
  kmTotal.font = { bold: true };
  kmTotal.eachCell((c) => {
    c.fill = fill("FFE8F5E9");
    c.border = ALL_BORDERS;
  });

  // 3. Daily import (port of updateWeeklyImportSheet)
  const imp = wb.addWorksheet("Daily import");
  imp.columns = [
    { width: 16 }, { width: 10 }, { width: 22 }, { width: 36 }, { width: 36 }, { width: 12 }, { width: 13 },
    { width: 10 }, { width: 10 }, { width: 11 }, { width: 40 }, { width: 40 },
  ];
  headerRow(imp, [
    "Date", "Emp ID", "Employee", "Check-in location", "Check-out location", "Distance (km)", "Expense (₹)",
    "Hours", "Visits", "Completed", "Parties", "Remarks",
  ]);
  for (const r of reports) {
    for (const e of r.employees) {
      const row = imp.addRow([
        dayTitle(r.date), e.employeeIden, e.employeeName, e.firstCheckInAddress, e.lastCheckOutAddress,
        e.totalDistanceKm, e.totalExpense, e.workingHours, e.totalVisits, e.completedVisits,
        e.visits.map((v) => v.customerName).filter(Boolean).join("; "),
        e.visits.map((v) => v.remarks).filter(Boolean).join("; "),
      ]);
      row.alignment = { wrapText: true, vertical: "top" };
      row.eachCell((c) => (c.border = ALL_BORDERS));
      if (e.totalDistanceKm < 15) row.getCell(6).fill = fill("FFFFCCCC");
      if (e.totalExpense < 50) row.getCell(7).fill = fill("FFFFCCCC");
    }
  }

  // 4. Leaderboard
  const lb = wb.addWorksheet("Leaderboard");
  lb.columns = [{ width: 7 }, { width: 24 }, { width: 12 }, { width: 14 }, { width: 13 }, { width: 12 }, { width: 11 }, { width: 10 }];
  headerRow(lb, ["Rank", "Employee", "Distance", "Visits (done/all)", "Completion", "Active days", "Avg rating", "Score"]);
  evaluation.employees.forEach((e, i) => {
    const row = lb.addRow([
      i + 1, e.employeeName, e.totalDistanceKm, `${e.completedVisits}/${e.totalVisits}`, `${e.completionRate}%`,
      `${e.activeDays}/${reports.length}`, e.avgRating, e.performanceScore,
    ]);
    row.eachCell((c) => (c.border = ALL_BORDERS));
    const score = row.getCell(8);
    score.font = { bold: true };
    score.fill = fill(e.performanceScore >= 80 ? "FFDCFCE7" : e.performanceScore >= 50 ? "FFFEF3C7" : "FFFCE4EC");
  });

  // 5. Employee summary (approved days)
  const es = wb.addWorksheet("Employee summary");
  es.columns = [{ width: 16 }, { width: 22 }, { width: 14 }, { width: 9 }, { width: 11 }, { width: 12 }, { width: 13 }, { width: 8 }, { width: 8 }, { width: 18 }, { width: 10 }];
  headerRow(es, ["Date", "Employee", "Contact", "Visits", "Completed", "Km", "Expense (₹)", "Hours", "Rating", "In – Out", "Approved"]);
  for (const r of summaries) {
    const row = es.addRow([
      dayTitle(r.workDate), r.employeeName, r.phone ?? "", r.totalVisits, r.completedVisits, r.distanceM / 1000,
      r.amountPaise / 100, r.workingHoursX10 / 10, r.avgRatingX10 / 10, `${r.firstIn ?? "—"} – ${r.lastOut ?? "—"}`,
      r.approvedBy ? "manual" : "auto",
    ]);
    row.eachCell((c) => (c.border = ALL_BORDERS));
  }
  if (!summaries.length) es.addRow(["No approved days in this range"]);

  // 6. Visit details (approved days)
  const vd = wb.addWorksheet("Visit details");
  vd.columns = [{ width: 16 }, { width: 20 }, { width: 28 }, { width: 18 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 8 }, { width: 36 }, { width: 40 }];
  headerRow(vd, ["Date", "Employee", "Customer", "Type", "Start", "End", "Minutes", "GPS acc.", "Rating", "Remarks", "Location"]);
  const t = (d: Date | null) =>
    d ? d.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true }) : "";
  for (const v of visits) {
    const row = vd.addRow([
      dayTitle(v.workDate), v.employeeName, v.customerName ?? "", v.visitType ?? "", t(v.startTime), t(v.endTime),
      v.durationMin, v.accuracy ?? "", v.rating ?? "", v.remarks ?? "", v.address ?? "",
    ]);
    row.alignment = { wrapText: true, vertical: "top" };
    row.eachCell((c) => (c.border = ALL_BORDERS));
  }
  if (!visits.length) vd.addRow(["No approved days in this range"]);

  return { workbook: wb, filename: `Weekly report ${from} to ${to}.xlsx`, evaluation };
}

export async function workbookBuffer(wb: ExcelJS.Workbook) {
  return Buffer.from(await wb.xlsx.writeBuffer());
}
