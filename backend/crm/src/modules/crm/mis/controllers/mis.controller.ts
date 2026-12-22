import type { RequestHandler } from "express";
import { env, mailConfigured, trackolapConfigured } from "../../../../config/env.js";
import { approveDay, getApprovals, getApprovalStatus, unapprove } from "../services/approval.service.js";
import { sendDailyMisEmail, sendExpenseEmail, sendWeeklyReportEmail } from "../../../../reports/email.service.js";
import { buildExpenseWorkbook, buildWeeklyWorkbook, workbookBuffer } from "../../../../reports/reports.service.js";
import { getWeeklyEvaluation } from "../../../../reports/weekly.service.js";
import { getAttendance, updateAttendance } from "../services/attendance.service.js";
import { getDailyReport } from "../../../../reports/daily-report.service.js";
import { getExpenses, saveExpenseCell } from "../services/expense.service.js";
import { cancelScheduledReportTest, clearJobHistory, deleteJobRun, getScheduledReportTest, listJobRuns, missingExpenseDays, runManualSync, runTestEmail, scheduleReportTest, startBackfill } from "../../../../jobs/mis.jobs.js";
import { addDays, today } from "../mis.dates.js";
import { DEFAULT_SETTINGS, getSettings, repriceExpenses, updateSettings } from "../services/settings.service.js";
import {
  approveSchema,
  attendanceUpdateSchema,
  backfillSchema,
  sendEmailSchema,
  testEmailSchema,
  scheduleReportTestSchema,
  jobRunIdSchema,
  unapproveSchema,
  weeklyQuerySchema,
  dateQuerySchema,
  expenseSaveSchema,
  rangeQuerySchema,
  repriceSchema,
  settingsUpdateSchema,
  syncSchema,
  validationFailed,
} from "../mis.validator.js";

/** Wraps an async handler so thrown errors reach the error middleware */
const handle =
  (fn: RequestHandler): RequestHandler =>
  async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (err) {
      next(err);
    }
  };

export const statusController = handle(async (_req, res) => {
  res.json({ success: true, data: { trackolapConfigured, mailConfigured, schedulerEnabled: env.MIS_SCHEDULER_ENABLED, externalCronConfigured: Boolean(env.CRON_SECRET), today: today() } });
});

// ── Approvals ──

export const approvalsController = handle(async (req, res) => {
  const parsed = dateQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  res.json({ success: true, data: await getApprovals(parsed.data.date) });
});

export const approvalStatusController = handle(async (req, res) => {
  const days = Number(req.query.days) || 7;
  res.json({ success: true, data: await getApprovalStatus(days) });
});

export const approveController = handle(async (req, res) => {
  const parsed = approveSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const r = await approveDay(parsed.data.date, parsed.data.employeeKeys ?? null, req.user!.id);
  res.json({ success: true, message: `${r.approved} employee(s) approved`, data: r });
});

export const unapproveController = handle(async (req, res) => {
  const parsed = unapproveSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  res.json({ success: true, message: "Approval removed", data: await unapprove(parsed.data.date, parsed.data.employeeKey) });
});

// ── Weekly evaluation ──

export const weeklyController = handle(async (req, res) => {
  const parsed = weeklyQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  res.json({ success: true, data: await getWeeklyEvaluation(parsed.data.date, parsed.data.force) });
});

// ── Reports (XLSX download) + send now ──

const sendXlsx = (filename: string, buf: Buffer, res: Parameters<RequestHandler>[1]) => {
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="${filename.replace(/[^\w .-]/g, "_")}"`);
  res.setHeader("Cache-Control", "no-store");
  res.send(buf);
};

export const expenseXlsxController = handle(async (req, res) => {
  const parsed = rangeQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const { workbook, filename } = await buildExpenseWorkbook(parsed.data.from, parsed.data.to);
  sendXlsx(filename, await workbookBuffer(workbook), res);
});

export const weeklyXlsxController = handle(async (req, res) => {
  const parsed = rangeQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const { workbook, filename } = await buildWeeklyWorkbook(parsed.data.from, parsed.data.to);
  sendXlsx(filename, await workbookBuffer(workbook), res);
});

export const sendEmailController = handle(async (req, res) => {
  const parsed = sendEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const b = parsed.data;
  const result =
    b.kind === "daily"
      ? await sendDailyMisEmail(b.date)
      : b.kind === "expense"
        ? await sendExpenseEmail(b.from, b.to)
        : await sendWeeklyReportEmail(b.from, b.to);
  const sent = result.startsWith("sent");
  res.status(sent ? 200 : 409).json({ success: sent, message: sent ? `Email ${result}` : `Email ${result}`, data: { result } });
});

export const testEmailController = handle(async (req, res) => {
  const parsed = testEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const result = await runTestEmail(parsed.data.to);
  const sent = result.status === "ok";
  res.status(sent ? 200 : 502).json({
    success: sent,
    message: sent ? "Test email accepted by email provider" : result.steps[0]?.message ?? "Test email failed",
    data: result,
  });
});

export const reportTestScheduleController = handle(async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ success: true, data: await getScheduledReportTest() });
});

export const scheduleReportTestController = handle(async (req, res) => {
  const parsed = scheduleReportTestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  res.status(201).json({ success: true, data: await scheduleReportTest(parsed.data.to, parsed.data.runAt, req.user!.id) });
});

export const cancelReportTestController = handle(async (_req, res) => {
  await cancelScheduledReportTest();
  res.json({ success: true, message: "Scheduled report test cancelled" });
});

export const deleteJobRunController = handle(async (req, res) => {
  const parsed = jobRunIdSchema.safeParse(req.params.id);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  await deleteJobRun(parsed.data);
  res.json({ success: true, message: "Job history entry deleted" });
});

export const clearJobHistoryController = handle(async (_req, res) => {
  const deleted = await clearJobHistory();
  res.json({ success: true, data: { deleted }, message: `${deleted} job history entries deleted` });
});

export const dailyReportController = handle(async (req, res) => {
  const parsed = dateQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const report = await getDailyReport(parsed.data.date, parsed.data.force);
  // roster is only needed server-side
  const { roster: _roster, ...data } = report;
  res.json({ success: true, data });
});

export const attendanceController = handle(async (req, res) => {
  const parsed = dateQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  res.json({ success: true, data: await getAttendance(parsed.data.date) });
});

export const updateAttendanceController = handle(async (req, res) => {
  const parsed = attendanceUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const row = await updateAttendance(String(req.params.id), parsed.data, req.user!.id);
  res.json({ success: true, message: "Attendance saved", data: row });
});

export const expensesController = handle(async (req, res) => {
  const parsed = rangeQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  res.json({ success: true, data: await getExpenses(parsed.data.from, parsed.data.to) });
});

export const saveExpenseController = handle(async (req, res) => {
  const parsed = expenseSaveSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const data = await saveExpenseCell(parsed.data, req.user!.id);
  res.json({ success: true, message: "Expense saved", data });
});

export const syncController = handle(async (req, res) => {
  const parsed = syncSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const result = await runManualSync(parsed.data.date, parsed.data.closed);
  res.status(result.status === "failed" ? 502 : 200).json({
    success: result.status !== "failed",
    message: result.status === "failed" ? "Sync finished with errors" : "Sync complete",
    data: result,
  });
});

export const backfillController = handle(async (req, res) => {
  const parsed = backfillSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const started = startBackfill(parsed.data.from, parsed.data.to);
  res.status(202).json({
    success: true,
    message: `Backfill of ${started.days} day(s) started — follow it in the job log`,
    data: started,
  });
});

export const getSettingsController = handle(async (_req, res) => {
  res.json({ success: true, data: { settings: await getSettings(), defaults: DEFAULT_SETTINGS } });
});

export const updateSettingsController = handle(async (req, res) => {
  const parsed = settingsUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const result = await updateSettings(parsed.data, req.user!.id);
  res.json({ success: true, message: "Settings saved", data: result });
});

export const repriceController = handle(async (req, res) => {
  const parsed = repriceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const result = await repriceExpenses(parsed.data.from);
  res.json({ success: true, message: `${result.updated} entries re-priced`, data: result });
});

export const jobRunsController = handle(async (req, res) => {
  const rawLimit = Number(req.query.limit);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 200) : 50;
  const to = today();
  const [runs, missing] = await Promise.all([
    listJobRuns(limit),
    missingExpenseDays(addDays(to, -13), addDays(to, -1)),
  ]);
  res.json({ success: true, data: { runs, missingDays: missing } });
});
