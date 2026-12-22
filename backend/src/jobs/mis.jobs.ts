import { randomUUID } from "node:crypto";
import { and, desc, eq, lt, ne, or, sql } from "drizzle-orm";
import { db } from "../config/database.js";
import { env, trackolapConfigured } from "../config/env.js";
import { logger } from "../config/logger.js";
import { approveDay } from "../modules/crm/mis/services/approval.service.js";
import { syncAttendance } from "../modules/crm/mis/services/attendance.service.js";
import { getDailyReports, type DailyReport } from "../reports/daily-report.service.js";
import { sendDailyMisEmail, sendExpenseEmail, sendJobAlert, sendTestEmail, sendWeeklyReportEmail } from "../reports/email.service.js";
import { syncExpense } from "../modules/crm/mis/services/expense.service.js";
import { addDays, currentHour, currentMinute, isValidDay, today, weekday } from "../modules/crm/mis/mis.dates.js";
import { MisError } from "../modules/crm/mis/mis.errors.js";
import { misExpense, misJobClaims, misJobRuns, misSettings } from "../modules/crm/mis/mis.schema.js";
import { getSettings } from "../modules/crm/mis/services/settings.service.js";
import { sendPerformanceEmail } from "../reports/performance-email.js";

/**
 * Port of AutoSyncAndSend.gs.
 *
 * Instead of one global script lock (which made jobs silently skip each other),
 * every run claims a unique (job, slot) row in mis_job_runs:
 *  - a slot runs at most once, even with several server instances or restarts
 *  - every run — ok, failed or skipped — is recorded and visible in the CRM
 */

const STALE_RUNNING_MS = 30 * 60 * 1000;
const SUCCESS_HISTORY_MS = 24 * 60 * 60 * 1000;
const ERROR_HISTORY_MS = 72 * 60 * 60 * 1000;
const CLAIM_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_BACKFILL_DAYS = 92;

type StepResult = { name: string; ok: boolean; message: string };
type Step = { name: string; run: () => Promise<string> };

async function claim(job: string, slot: string): Promise<string | null> {
  return db.transaction(async (tx) => {
    // A crashed run may retry after 30 minutes; completed claims stay independent of logs.
    const stale = await tx.delete(misJobRuns).where(and(
      eq(misJobRuns.job, job), eq(misJobRuns.slot, slot), eq(misJobRuns.status, "running"),
      lt(misJobRuns.startedAt, new Date(Date.now() - STALE_RUNNING_MS)),
    )).returning({ id: misJobRuns.id });
    if (stale.length) await tx.delete(misJobClaims).where(and(eq(misJobClaims.job, job), eq(misJobClaims.slot, slot)));

    const [marker] = await tx.insert(misJobClaims).values({ job, slot }).onConflictDoNothing().returning({ job: misJobClaims.job });
    if (!marker) return null;
    const [row] = await tx.insert(misJobRuns).values({ job, slot, status: "running" })
      .onConflictDoNothing().returning({ id: misJobRuns.id });
    return row?.id ?? null;
  });
}

/**
 * Runs the steps of one job. A failing step never stops the steps after it.
 * `slot` makes the run unique; manual runs pass a timestamp slot.
 */
export async function runJob(job: string, slot: string, steps: Step[]) {
  const id = await claim(job, slot);
  if (!id) return { job, slot, status: "skipped" as const, steps: [] as StepResult[] };

  const results: StepResult[] = [];
  for (const s of steps) {
    try {
      results.push({ name: s.name, ok: true, message: await s.run() });
    } catch (err) {
      const message = (err as Error).message || String(err);
      results.push({ name: s.name, ok: false, message });
      logger.error(`[mis:${job}] ${s.name} failed: ${message}`);
    }
  }

  const status = results.every((r) => r.ok) ? "ok" : "failed";
  await db
    .update(misJobRuns)
    .set({ status, detail: { steps: results }, finishedAt: new Date() })
    .where(eq(misJobRuns.id, id));

  logger.info(`[mis:${job}] ${slot} -> ${status}`);
  if (status === "failed" && job !== "manual" && job !== "email-test" && job !== "report-email-test") {
    await sendJobAlert(job, slot, results.filter((r) => !r.ok));
  }
  return { job, slot, status, steps: results };
}

const fmtSync = (r: { written: number; employees: number }) => `${r.written} changed / ${r.employees} employees`;

function daySteps(day: string, closed: boolean, force = false): Step[] {
  return [
    { name: "attendance", run: async () => fmtSync(await syncAttendance(day, closed, force)) },
    // second step reuses the report fetched by the first (10-min cache)
    { name: "expense", run: async () => fmtSync(await syncExpense(day, closed)) },
  ];
}

// ── Scheduled jobs ──────────────────────────────────────────

/** Every hour 09:00–20:59 IST: today's attendance + expense, day still open */
export function jobHourly() {
  const day = today();
  const hour = currentHour();
  return runJob("hourly", `${day}T${String(hour).padStart(2, "0")}`, daySteps(day, false, true));
}

const approveStep = (day: string): Step => ({
  name: "auto-approve",
  run: async () => {
    const { autoApproveAtClose } = await getSettings();
    if (!autoApproveAtClose) return "off in Settings";
    // keeps manual approvals; only adds employees not yet approved
    const r = await approveDay(day, null, null, { onlyNew: true });
    return `${r.approved} employee(s) approved`;
  },
});

/** Close hour: close today (absent → Leave), auto-approve, performance emails */
export function jobClose(day = today()) {
  const lastOfMonth = addDays(day, 1).slice(8) === "01";
  return runJob("close", day, [
    ...daySteps(day, true, true),
    approveStep(day),
    {
      name: "performance email",
      run: async () => {
        const s = await getSettings();
        const out: string[] = [];
        if (s.sendDailyPerformanceEmail) out.push(`daily ${await sendPerformanceEmail(day, false)}`);
        if (s.sendMonthlyPerformanceEmail && lastOfMonth) out.push(`monthly ${await sendPerformanceEmail(day, true)}`);
        return out.join(" · ") || (lastOfMonth ? "off in Settings" : "not the last day of the month");
      },
    },
  ]);
}

/** Morning: re-close yesterday (late visits / missed runs), then the MIS email */
export function jobMorning() {
  const yesterday = addDays(today(), -1);
  return runJob("morning", today(), [
    ...daySteps(yesterday, true, true),
    approveStep(yesterday),
    {
      name: "daily MIS email",
      run: async () => {
        const { sendDailyMisEmail: on } = await getSettings();
        return on ? sendDailyMisEmail(yesterday) : "off in Settings";
      },
    },
  ]);
}

/** Last closed Monday–Sunday week */
export function lastWeek() {
  const t = today();
  const back = (weekday(t) + 6) % 7; // days since Monday
  const monday = addDays(t, -back - 7);
  return { from: monday, to: addDays(monday, 6) };
}

/** Monday: Final Expense + weekly report emails for last week */
export function jobWeekly() {
  const { from, to } = lastWeek();
  const off = async () => !(await getSettings()).sendWeeklyEmails;
  return runJob("weekly", `${from}..${to}`, [
    { name: "final expense email", run: async () => ((await off()) ? "off in Settings" : sendExpenseEmail(from, to)) },
    { name: "weekly report email", run: async () => ((await off()) ? "off in Settings" : sendWeeklyReportEmail(from, to)) },
  ]);
}

/** Manual backfill / re-sync of any date from the CRM */
export async function runManualSync(day: string, closed: boolean) {
  if (!isValidDay(day)) throw new MisError("Invalid date", 400);
  if (day > today()) throw new MisError("Cannot sync a future date", 400);
  return runJob("manual", `${day}@${new Date().toISOString()}`, daySteps(day, closed, true));
}

/** One-off SMTP check; its result is visible alongside scheduled jobs. */
export async function runTestEmail(to: string) {
  const at = new Date();
  const result = await runJob("email-test", `${at.toISOString()}-${randomUUID().slice(0, 8)}`, [
    {
      name: "email delivery",
      run: async () => {
        const mail = await sendTestEmail(to, at);
        if (!mail.sent) throw new Error(mail.reason);
        return `accepted for ${to} at ${at.toISOString()}`;
      },
    },
  ]);
  return { ...result, sentAt: at.toISOString() };
}

const REPORT_TEST_KEY = "scheduledReportEmailTest";
type ScheduledReportTest = { id: string; to: string; runAt: string; status?: string; finishedAt?: string };

export async function getScheduledReportTest() {
  const [row] = await db.select({ value: misSettings.value }).from(misSettings).where(eq(misSettings.key, REPORT_TEST_KEY));
  if (!row) return null;
  const schedule = row.value as ScheduledReportTest;
  const [run] = await db.select({ status: misJobRuns.status, detail: misJobRuns.detail, startedAt: misJobRuns.startedAt, finishedAt: misJobRuns.finishedAt })
    .from(misJobRuns).where(and(eq(misJobRuns.job, "report-email-test"), eq(misJobRuns.slot, schedule.id)));
  return { ...schedule, status: run?.status ?? schedule.status ?? "scheduled", startedAt: run?.startedAt ?? null, finishedAt: run?.finishedAt ?? schedule.finishedAt ?? null, steps: run?.detail?.steps ?? [] };
}

export async function scheduleReportTest(to: string, runAt: string, userId: string) {
  if ((await getScheduledReportTest())?.status === "running") throw new MisError("The report test is already running", 409);
  const when = new Date(runAt);
  if (!Number.isFinite(when.getTime()) || when.getTime() <= Date.now() || when.getTime() > Date.now() + 7 * 86_400_000) {
    throw new MisError("Choose a future time within the next 7 days", 400);
  }
  const schedule: ScheduledReportTest = { id: randomUUID(), to, runAt: when.toISOString() };
  await db.insert(misSettings).values({ key: REPORT_TEST_KEY, value: schedule, updatedBy: userId })
    .onConflictDoUpdate({ target: misSettings.key, set: { value: schedule, updatedBy: userId, updatedAt: new Date() } });
  return schedule;
}

export async function cancelScheduledReportTest() {
  const current = await getScheduledReportTest();
  if (current?.status === "running") throw new MisError("The report test is already running", 409);
  await db.delete(misSettings).where(eq(misSettings.key, REPORT_TEST_KEY));
}

async function runDueReportTest() {
  const schedule = await getScheduledReportTest();
  if (!schedule || schedule.status !== "scheduled" || Date.parse(schedule.runAt) > Date.now()) return null;
  const recipient = [schedule.to];
  const day = addDays(today(), -1);
  const monthEnd = addDays(`${today().slice(0, 7)}-01`, -1);
  const { from, to } = lastWeek();
  const required = (message: string) => {
    if (!message.startsWith("sent to ")) throw new Error(message);
    return message;
  };
  const result = await runJob("report-email-test", schedule.id, [
    { name: "daily MIS email", run: async () => required(await sendDailyMisEmail(day, recipient)) },
    { name: "final expense email", run: async () => required(await sendExpenseEmail(from, to, recipient)) },
    { name: "weekly report email", run: async () => required(await sendWeeklyReportEmail(from, to, recipient)) },
    { name: "daily performance email", run: async () => required(await sendPerformanceEmail(day, false, recipient)) },
    { name: "monthly performance email", run: async () => required(await sendPerformanceEmail(monthEnd, true, recipient)) },
  ]);
  if (result.status !== "skipped") {
    await db.update(misSettings).set({ value: { id: schedule.id, to: schedule.to, runAt: schedule.runAt, status: result.status, finishedAt: new Date().toISOString() }, updatedAt: new Date() })
      .where(and(eq(misSettings.key, REPORT_TEST_KEY), sql`${misSettings.value}->>'id' = ${schedule.id}`));
  }
  return result;
}

let backfillRunning = false;

/**
 * Closes every day in [from, to] from Trackolap history, in the background.
 * Tasks are fetched once for the whole range; each day is its own step in the
 * job log. Manually edited values are kept, as in every sync.
 */
export function startBackfill(from: string, to: string) {
  if (!isValidDay(from) || !isValidDay(to) || from > to) throw new MisError("Invalid date range", 400);
  if (to >= today()) throw new MisError("Backfill only covers closed days (up to yesterday)", 400);
  let days = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) days++;
  if (days > MAX_BACKFILL_DAYS) throw new MisError(`Backfill at most ${MAX_BACKFILL_DAYS} days at a time`, 400);
  if (backfillRunning) throw new MisError("A backfill is already running — wait for it to finish", 409);

  backfillRunning = true;
  const reports = new Map<string, DailyReport>();
  const steps: Step[] = [
    {
      name: "fetch trackolap",
      run: async () => {
        for (const r of await getDailyReports(from, to)) reports.set(r.date, r);
        return `${reports.size} days loaded`;
      },
    },
  ];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const day = d;
    steps.push({
      name: day,
      run: async () => {
        const report = reports.get(day);
        if (!report) throw new Error("no Trackolap data loaded");
        const a = await syncAttendance(day, true, false, report);
        const e = await syncExpense(day, true, false, report);
        const { autoApproveAtClose } = await getSettings();
        const ap = autoApproveAtClose ? (await approveDay(day, null, null, { onlyNew: true, report })).approved : 0;
        return `${report.summary.totalEmployeesActive} active · attendance ${a.written} · expense ${e.written} changed · ${ap} approved`;
      },
    });
  }

  void runJob("backfill", `${from}..${to}@${new Date().toISOString()}`, steps)
    .catch((err) => logger.error(`[mis:backfill] ${(err as Error).message}`))
    .finally(() => {
      backfillRunning = false;
    });
  return { from, to, days };
}

export async function listJobRuns(limit = 50) {
  await pruneJobHistory();
  return db
    .select()
    .from(misJobRuns)
    .orderBy(desc(misJobRuns.startedAt))
    .limit(Math.min(Math.max(limit, 1), 200));
}

/** Remove completed history while preserving run-once claims for the scheduler. */
export async function pruneJobHistory() {
  const errorCutoff = new Date(Date.now() - ERROR_HISTORY_MS);
  await db.update(misJobRuns).set({
    status: "failed",
    detail: { steps: [{ name: "job", ok: false, message: "Run stopped before completion" }] },
    finishedAt: new Date(),
  }).where(and(eq(misJobRuns.status, "running"), lt(misJobRuns.startedAt, errorCutoff)));
  const schedule = await getScheduledReportTest();
  if (schedule && ["ok", "failed"].includes(schedule.status) && schedule.finishedAt) {
    await db.update(misSettings).set({
      value: { id: schedule.id, to: schedule.to, runAt: schedule.runAt, status: schedule.status, finishedAt: new Date(schedule.finishedAt).toISOString() },
    }).where(and(eq(misSettings.key, REPORT_TEST_KEY), sql`${misSettings.value}->>'id' = ${schedule.id}`));
  }

  const successCutoff = new Date(Date.now() - SUCCESS_HISTORY_MS);
  await db.delete(misJobRuns).where(or(
    and(eq(misJobRuns.status, "failed"), lt(misJobRuns.startedAt, errorCutoff)),
    and(ne(misJobRuns.status, "failed"), ne(misJobRuns.status, "running"), lt(misJobRuns.startedAt, successCutoff)),
  ));
  await db.delete(misJobClaims).where(lt(misJobClaims.createdAt, new Date(Date.now() - CLAIM_RETENTION_MS)));

  if (schedule?.finishedAt && ["ok", "failed"].includes(schedule.status)) {
    const keepMs = schedule.status === "failed" ? ERROR_HISTORY_MS : SUCCESS_HISTORY_MS;
    if (new Date(schedule.finishedAt).getTime() < Date.now() - keepMs) {
      await db.delete(misSettings).where(and(eq(misSettings.key, REPORT_TEST_KEY), sql`${misSettings.value}->>'id' = ${schedule.id}`));
    }
  }
}

export async function deleteJobRun(id: string) {
  const [deleted] = await db.delete(misJobRuns).where(and(eq(misJobRuns.id, id), ne(misJobRuns.status, "running")))
    .returning({ job: misJobRuns.job, slot: misJobRuns.slot });
  if (!deleted) throw new MisError("Job run not found or still running", 409);
  if (deleted.job === "report-email-test") {
    await db.delete(misSettings).where(and(eq(misSettings.key, REPORT_TEST_KEY), sql`${misSettings.value}->>'id' = ${deleted.slot}`));
  }
}

export async function clearJobHistory() {
  const schedule = await getScheduledReportTest();
  const deleted = await db.delete(misJobRuns).where(ne(misJobRuns.status, "running")).returning({ id: misJobRuns.id });
  if (schedule && ["ok", "failed"].includes(schedule.status)) {
    await db.delete(misSettings).where(and(eq(misSettings.key, REPORT_TEST_KEY), sql`${misSettings.value}->>'id' = ${schedule.id}`));
  }
  return deleted.length;
}

/** Days in [from, to] that have no expense rows at all (for the CRM "missing days" hint) */
export async function missingExpenseDays(from: string, to: string) {
  const rows = await db.selectDistinct({ d: misExpense.workDate }).from(misExpense);
  const have = new Set(rows.map((r) => r.d));
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 62; d = addDays(d, 1)) if (!have.has(d)) out.push(d);
  return out;
}

// ── Scheduler tick (in-process timer and/or external cron) ──

let timer: ReturnType<typeof setInterval> | undefined;
let ticking: Promise<TickResult> | null = null;

type TickResult = { at: string; hour: number; ran: { job: string; slot: string; status: string }[] };

/**
 * Runs whatever is due, in IST. With catch-up: a job runs once its hour has
 * PASSED today (not only during that exact hour), so a server that was asleep
 * at 21:00 still closes the day when it wakes. Every (job, slot) runs once, so
 * calling this every few minutes — from the timer, a cron, or both — is safe.
 *
 *   hourly  : only within hourlyFrom..hourlyTo (a missed hour needs no catch-up)
 *   morning : from morningHour until the close hour (late, but still useful)
 *   close   : from closeHour until midnight (the morning run covers later)
 *   weekly  : Monday from weeklyHour, catch-up through Tuesday
 */
async function tickOnce(): Promise<TickResult> {
  await pruneJobHistory();
  const hour = currentHour();
  const minuteOfDay = hour * 60 + currentMinute();
  const ran: TickResult["ran"] = [];
  const run = async (fn: () => Promise<{ job: string; slot: string; status: string }>) => {
    try {
      const r = await fn();
      if (r.status !== "skipped") ran.push({ job: r.job, slot: r.slot, status: r.status });
    } catch (err) {
      logger.error(`[mis:scheduler] ${(err as Error).message}`);
    }
  };

  const s = await getSettings();
  const dow = weekday(today());

  await run(async () => (await runDueReportTest()) ?? { job: "report-email-test", slot: "none", status: "skipped" });

  if (minuteOfDay >= s.morningHour * 60 + s.morningMinute && hour < s.closeHour) await run(jobMorning);
  if (hour >= s.hourlyFrom && hour <= s.hourlyTo) await run(jobHourly);
  if (hour >= s.closeHour) await run(() => jobClose());
  if ((dow === 1 && minuteOfDay >= s.weeklyHour * 60 + s.weeklyMinute) || dow === 2) await run(jobWeekly);

  return { at: new Date().toISOString(), hour, ran };
}

/** One tick at a time; a second caller waits for the running one */
export function tick(): Promise<TickResult> {
  ticking ??= tickOnce().finally(() => {
    ticking = null;
  });
  return ticking;
}

export function startMisScheduler() {
  if (!env.MIS_SCHEDULER_ENABLED) {
    logger.info("[mis:scheduler] disabled (MIS_SCHEDULER_ENABLED is not true)");
    return;
  }
  if (!trackolapConfigured) {
    logger.warn("[mis:scheduler] not started: Trackolap credentials are missing");
    return;
  }
  // Every slot is claimed once in the DB, so checking every 5 minutes is safe
  const safeTick = () => tick().catch((err) => logger.error(`[mis:scheduler] tick failed: ${(err as Error).message}`));
  timer = setInterval(safeTick, 5 * 60 * 1000);
  void safeTick();
  logger.info("[mis:scheduler] started (catch-up enabled)");
}

export function stopMisScheduler() {
  if (timer) clearInterval(timer);
  timer = undefined;
}
