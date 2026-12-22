import { Router, type RequestHandler } from "express";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../../config/database.js";
import { logger } from "../../../config/logger.js";
import { authenticate, requirePermission } from "../../../middlewares/auth.middleware.js";
import { rateLimit } from "../../../middlewares/ratelimit.middleware.js";
import { AppError } from "../../../shared/errors.js";
import type { z as Zod } from "zod";

const validationFailed = (issues: Zod.core.$ZodIssue[]) => ({ success: false, message: "Validation failed", errors: issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })) });
import { ENQUIRY_STATUSES, ENQUIRY_TYPES, enquiries } from "./enquiries.schema.js";

/**
 * POST /enquiries        public website form (rate limited, honeypot)
 * GET  /enquiries        CRM inbox            (sales:read)
 * PATCH /enquiries/:id   status / notes / deal value / follow-up (sales:update)
 */

const handle =
  (fn: RequestHandler): RequestHandler =>
  async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (err) {
      next(err);
    }
  };

const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

const createSchema = z.object({
  type: z.enum(ENQUIRY_TYPES),
  name: z.string().trim().min(2, "Please enter your name").max(120),
  company: opt(160),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine((v) => /^(\+?91)?[6-9]\d{9}$/.test(v) || /^\+\d{8,15}$/.test(v), "Enter a valid phone number"),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email").max(200)]).optional().transform((v) => v || null),
  city: opt(100),
  product: opt(200),
  quantity: opt(100),
  message: opt(2000),
  source: opt(60),
  /** honeypot: real people never fill this hidden field */
  website: z.string().max(200).optional(),
});

const updateSchema = z
  .object({
    status: z.enum(ENQUIRY_STATUSES).optional(),
    notes: z.string().trim().max(4000).optional(),
    dealValue: z.number().int().min(0).max(1_000_000_000).nullable().optional(),
    followUpAt: z.string().datetime({ offset: true }).nullable().optional().transform((v) => (v == null ? v : new Date(v))),
  })
  .strict();

const router = Router();

const enquiryLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  key: (req) => `enquiry:${req.ip ?? "unknown"}`,
});

router.post(
  "/",
  enquiryLimit,
  handle(async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
    const { website, ...data } = parsed.data;

    // bots fill the honeypot: answer "ok" but store nothing
    if (website) return void res.status(201).json({ success: true, message: "Thanks! We'll be in touch." });

    const [{ n }] = await db
      .select({ n: count() })
      .from(enquiries)
      .where(and(eq(enquiries.phone, data.phone), gte(enquiries.createdAt, new Date(Date.now() - 24 * 3600 * 1000))));

    await db.insert(enquiries).values({ ...data, repeatCount: n });
    logger.info(`[enquiry] ${data.type} from ${data.name}`);
    res.status(201).json({ success: true, message: "Thanks! Our team will call you shortly." });
  }),
);

router.get(
  "/",
  authenticate,
  requirePermission("sales:update"),
  handle(async (req, res) => {
    const status = typeof req.query.status === "string" && (ENQUIRY_STATUSES as readonly string[]).includes(req.query.status)
      ? req.query.status
      : null;
    const rows = await db
      .select()
      .from(enquiries)
      .where(status ? eq(enquiries.status, status) : undefined)
      .orderBy(desc(enquiries.createdAt))
      .limit(500);
    const counts = await db.select({ status: enquiries.status, n: count() }).from(enquiries).groupBy(enquiries.status);
    res.json({
      success: true,
      data: { rows, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])), statuses: ENQUIRY_STATUSES, types: ENQUIRY_TYPES },
    });
  }),
);

router.get(
  "/summary",
  authenticate,
  requirePermission("sales:read"),
  handle(async (_req, res) => {
    const counts = await db.select({ status: enquiries.status, n: count() }).from(enquiries).groupBy(enquiries.status);
    const now = new Date();
    const [{ dueFollowUps }] = await db
      .select({ dueFollowUps: count() })
      .from(enquiries)
      .where(and(eq(enquiries.status, "contacted"), gte(enquiries.followUpAt, now)));
    res.json({
      success: true,
      data: {
        counts: Object.fromEntries(counts.map((c) => [c.status, c.n])),
        dueFollowUps,
      },
    });
  }),
);

router.patch(
  "/:id",
  authenticate,
  requirePermission("sales:update"),
  handle(async (req, res) => {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
    const id = String(req.params.id);
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new AppError("Enquiry not found", 404);
    const [row] = await db
      .update(enquiries)
      .set({ ...parsed.data, handledBy: req.user!.id, updatedAt: new Date() })
      .where(eq(enquiries.id, id))
      .returning();
    if (!row) throw new AppError("Enquiry not found", 404);
    res.json({ success: true, message: "Enquiry updated", data: row });
  }),
);

export default router;
