import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { googleSheetsConfigured } from "../../config/env.js";
import { authenticate, requirePermission } from "../../middlewares/auth.middleware.js";
import { isValidDay, today } from "../mis/mis.dates.js";
import { validationFailed } from "../mis/mis.validator.js";
import { MisError } from "../mis/mis.errors.js";
import { getCustomerVisitDetails, getCustomerVisits } from "./customer-visits.service.js";
import { getIndustrialTab, getIndustrialTabs } from "./industrial.service.js";
import { getMittalDashboard, getMittalTab, getMittalTabs } from "./mittal.service.js";
import { finishGoogleAuthorization, googleAuthorizationUrl, googleConnectionStatus } from "./google-oauth.service.js";
import { sendPerformanceEmail } from "./performance-email.js";
import { getSalesPerformance } from "./performance.service.js";

const handle =
  (fn: RequestHandler): RequestHandler =>
  async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (err) {
      next(err);
    }
  };

const day = z.string().refine(isValidDay, "Date must be yyyy-MM-dd");
const force = z
  .string()
  .optional()
  .transform((v) => v === "1" || v === "true");

const router = Router();
// Google's callback has no CRM bearer token. A short-lived, single-use state
// created by an authenticated admin request authorizes only this callback.
router.get("/google/callback", handle(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const q = z.object({ code: z.string().min(1), state: z.string().min(1) }).safeParse(req.query);
  if (!q.success) return void res.status(400).type("text/plain").send("Google connection was cancelled or invalid. Return to CRM Settings.");
  try {
    await finishGoogleAuthorization(q.data.code, q.data.state);
    res.type("text/html").send("<!doctype html><title>Google Sheets connected</title><p>Google Sheets connected. You can close this tab and refresh the CRM.</p>");
  } catch (error) {
    res.status(error instanceof MisError ? error.statusCode : 502).type("text/plain").send(error instanceof Error ? error.message : "Google connection failed");
  }
}));
router.use(authenticate, requirePermission("sales:read"));

router.get("/google/status", requirePermission("mis:settings"), handle(async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ success: true, data: await googleConnectionStatus() });
}));

router.post("/google/connect", requirePermission("mis:settings"), handle(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ success: true, data: { url: await googleAuthorizationUrl(req.user!.id) } });
}));

router.get(
  "/status",
  handle(async (_req, res) => {
    res.json({ success: true, data: { googleSheetsConfigured, today: today() } });
  }),
);

router.get(
  "/mittal/tabs",
  handle(async (_req, res) => {
    res.json({ success: true, data: await getMittalTabs() });
  }),
);

router.get(
  "/mittal/tab",
  handle(async (req, res) => {
    const q = z.object({ tab: z.string().min(1).max(200), force }).safeParse(req.query);
    if (!q.success) return void res.status(400).json(validationFailed(q.error.issues));
    res.json({ success: true, data: await getMittalTab(q.data.tab, q.data.force) });
  }),
);

router.get(
  "/mittal",
  handle(async (req, res) => {
    const q = z.object({ force }).safeParse(req.query);
    if (!q.success) return void res.status(400).json(validationFailed(q.error.issues));
    res.json({ success: true, data: await getMittalDashboard(q.data.force) });
  }),
);

router.get(
  "/industrial/tabs",
  handle(async (req, res) => {
    const q = z.object({ force }).safeParse(req.query);
    if (!q.success) return void res.status(400).json(validationFailed(q.error.issues));
    res.json({ success: true, data: await getIndustrialTabs(q.data.force) });
  }),
);

router.get(
  "/industrial",
  handle(async (req, res) => {
    const q = z.object({ tab: z.string().max(200).optional(), force }).safeParse(req.query);
    if (!q.success) return void res.status(400).json(validationFailed(q.error.issues));
    res.json({ success: true, data: await getIndustrialTab(q.data.tab, q.data.force) });
  }),
);

router.get(
  "/industrial-lalit",
  handle(async (req, res) => {
    const q = z.object({ force }).safeParse(req.query);
    if (!q.success) return void res.status(400).json(validationFailed(q.error.issues));
    res.json({ success: true, data: await getIndustrialTab("Payment Status (Lalit Mohan)", q.data.force) });
  }),
);

router.get(
  "/performance",
  handle(async (req, res) => {
    const q = z.object({ date: day, force }).safeParse(req.query);
    if (!q.success) return void res.status(400).json(validationFailed(q.error.issues));
    res.json({ success: true, data: await getSalesPerformance(q.data.date, q.data.force) });
  }),
);

router.post(
  "/performance/email",
  requirePermission("mis:sync"),
  handle(async (req, res) => {
    const b = z.object({ date: day, monthly: z.boolean().default(false) }).safeParse(req.body);
    if (!b.success) return void res.status(400).json(validationFailed(b.error.issues));
    const result = await sendPerformanceEmail(b.data.date, b.data.monthly);
    const sent = result.startsWith("sent");
    res.status(sent ? 200 : 409).json({ success: sent, message: `Email ${result}`, data: { result } });
  }),
);

router.get(
  "/customer-visits",
  handle(async (req, res) => {
    const q = z.object({ date: day, days: z.coerce.number().int().default(90), employee: z.string().trim().max(120).optional(), force }).safeParse(req.query);
    if (!q.success) return void res.status(400).json(validationFailed(q.error.issues));
    res.json({ success: true, data: await getCustomerVisits(q.data.date, q.data.days, q.data.force, q.data.employee) });
  }),
);

router.get(
  "/customer-visits/:key",
  handle(async (req, res) => {
    const q = z.object({ date: day, days: z.coerce.number().int().default(90), employee: z.string().trim().max(120).optional() }).safeParse(req.query);
    const key = String(req.params.key).toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!q.success || !key) return void res.status(400).json(validationFailed(q.success ? [] : q.error.issues));
    res.json({ success: true, data: await getCustomerVisitDetails(key, q.data.date, q.data.days, q.data.employee) });
  }),
);

export default router;
