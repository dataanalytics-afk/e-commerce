import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { googleSheetsConfigured } from "../../config/env.js";
import { authenticate, requirePermission } from "../../middlewares/auth.middleware.js";
import { isValidDay, today } from "../mis/mis.dates.js";
import { validationFailed } from "../mis/mis.validator.js";
import { getCustomerVisitDetails, getCustomerVisits } from "./customer-visits.service.js";
import { getIndustrialTab, getIndustrialTabs } from "./industrial.service.js";
import { getMittalDashboard } from "./mittal.service.js";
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
router.use(authenticate, requirePermission("sales:read"));

router.get(
  "/status",
  handle(async (_req, res) => {
    res.json({ success: true, data: { googleSheetsConfigured, today: today() } });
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
    const q = z.object({ date: day, days: z.coerce.number().int().default(90), force }).safeParse(req.query);
    if (!q.success) return void res.status(400).json(validationFailed(q.error.issues));
    res.json({ success: true, data: await getCustomerVisits(q.data.date, q.data.days, q.data.force) });
  }),
);

router.get(
  "/customer-visits/:key",
  handle(async (req, res) => {
    const q = z.object({ date: day, days: z.coerce.number().int().default(90) }).safeParse(req.query);
    const key = String(req.params.key).toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!q.success || !key) return void res.status(400).json(validationFailed(q.success ? [] : q.error.issues));
    res.json({ success: true, data: await getCustomerVisitDetails(key, q.data.date, q.data.days) });
  }),
);

export default router;
