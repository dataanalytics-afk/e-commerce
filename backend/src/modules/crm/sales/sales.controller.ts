import type { RequestHandler } from "express";
import { z } from "zod";
import { googleSheetsConfigured } from "../../../config/env.js";
import { isValidDay, today } from "../../../shared/dates.js";
import { validationFailed } from "../../../shared/validation.js";
import { MisError } from "../mis/mis.errors.js";
import { getCustomerVisitDetails, getCustomerVisits } from "./services/customer-visits.service.js";
import { finishGoogleAuthorization, googleAuthorizationUrl, googleConnectionStatus } from "../../../integrations/google-oauth.service.js";
import { getIndustrialTab, getIndustrialTabs } from "./services/industrial.service.js";
import { getMittalDashboard, getMittalTab, getMittalTabs } from "./services/mittal.service.js";
import { sendPerformanceEmail } from "../../../reports/performance-email.js";
import { getSalesPerformance } from "./services/performance.service.js";

const day = z.string().refine(isValidDay, "Date must be yyyy-MM-dd");
const force = z
  .string()
  .optional()
  .transform((v) => v === "1" || v === "true");

export const googleCallbackController: RequestHandler = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const q = z.object({ code: z.string().min(1), state: z.string().min(1) }).safeParse(req.query);
  if (!q.success) {
    res.status(400).type("text/plain").send("Google connection was cancelled or invalid. Return to CRM Settings.");
    return;
  }
  try {
    await finishGoogleAuthorization(q.data.code, q.data.state);
    res
      .type("text/html")
      .send("<!doctype html><title>Google Sheets connected</title><p>Google Sheets connected. You can close this tab and refresh the CRM.</p>");
  } catch (error) {
    res
      .status(error instanceof MisError ? error.statusCode : 502)
      .type("text/plain")
      .send(error instanceof Error ? error.message : "Google connection failed");
  }
};

export const googleStatusController: RequestHandler = async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ success: true, data: await googleConnectionStatus() });
};

export const googleConnectController: RequestHandler = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ success: true, data: { url: await googleAuthorizationUrl(req.user!.id) } });
};

export const salesStatusController: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: { googleSheetsConfigured, today: today() } });
};

export const mittalTabsController: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await getMittalTabs() });
};

export const mittalTabController: RequestHandler = async (req, res) => {
  const q = z.object({ tab: z.string().min(1).max(200), force }).safeParse(req.query);
  if (!q.success) {
    res.status(400).json(validationFailed(q.error.issues));
    return;
  }
  res.json({ success: true, data: await getMittalTab(q.data.tab, q.data.force) });
};

export const mittalDashboardController: RequestHandler = async (req, res) => {
  const q = z.object({ force }).safeParse(req.query);
  if (!q.success) {
    res.status(400).json(validationFailed(q.error.issues));
    return;
  }
  res.json({ success: true, data: await getMittalDashboard(q.data.force) });
};

export const industrialTabsController: RequestHandler = async (req, res) => {
  const q = z.object({ force }).safeParse(req.query);
  if (!q.success) {
    res.status(400).json(validationFailed(q.error.issues));
    return;
  }
  res.json({ success: true, data: await getIndustrialTabs(q.data.force) });
};

export const industrialTabController: RequestHandler = async (req, res) => {
  const q = z.object({ tab: z.string().max(200).optional(), force }).safeParse(req.query);
  if (!q.success) {
    res.status(400).json(validationFailed(q.error.issues));
    return;
  }
  res.json({ success: true, data: await getIndustrialTab(q.data.tab, q.data.force) });
};

export const industrialLalitController: RequestHandler = async (req, res) => {
  const q = z.object({ force }).safeParse(req.query);
  if (!q.success) {
    res.status(400).json(validationFailed(q.error.issues));
    return;
  }
  res.json({ success: true, data: await getIndustrialTab("Payment Status (Lalit Mohan)", q.data.force) });
};

export const salesPerformanceController: RequestHandler = async (req, res) => {
  const q = z.object({ date: day, force }).safeParse(req.query);
  if (!q.success) {
    res.status(400).json(validationFailed(q.error.issues));
    return;
  }
  res.json({ success: true, data: await getSalesPerformance(q.data.date, q.data.force) });
};

export const sendPerformanceEmailController: RequestHandler = async (req, res) => {
  const b = z.object({ date: day, monthly: z.boolean().default(false) }).safeParse(req.body);
  if (!b.success) {
    res.status(400).json(validationFailed(b.error.issues));
    return;
  }
  const result = await sendPerformanceEmail(b.data.date, b.data.monthly);
  const sent = result.startsWith("sent");
  res.status(sent ? 200 : 409).json({ success: sent, message: `Email ${result}`, data: { result } });
};

export const customerVisitsController: RequestHandler = async (req, res) => {
  const q = z
    .object({
      date: day,
      days: z.coerce.number().int().min(1).max(365).default(90),
      employee: z.string().trim().max(120).optional(),
      force,
    })
    .safeParse(req.query);
  if (!q.success) {
    res.status(400).json(validationFailed(q.error.issues));
    return;
  }
  res.json({ success: true, data: await getCustomerVisits(q.data.date, q.data.days, q.data.force, q.data.employee) });
};

export const customerVisitDetailsController: RequestHandler = async (req, res) => {
  const q = z
    .object({
      date: day,
      days: z.coerce.number().int().min(1).max(365).default(90),
      employee: z.string().trim().max(120).optional(),
    })
    .safeParse(req.query);
  const key = String(req.params.key).toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!q.success || !key) {
    res.status(400).json(validationFailed(q.success ? [] : q.error.issues));
    return;
  }
  res.json({ success: true, data: await getCustomerVisitDetails(key, q.data.date, q.data.days, q.data.employee) });
};
