import type { RequestHandler } from "express";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { roles } from "../../common/roles/roles.schema.js";
import { listCallAssignees, findCustomer } from "./customers.repository.js";
import { validationFailed } from "../../../shared/validation.js";
import { addCall, addLaterPayment, getCalls, findFollowUps, findPaymentReviews, paymentReviewSummary, markCallComplete, updateAccountOrderDetails, verifyCallPayment } from "./customers.calls.service.js";
import { accountOrderDetailsSchema, createCallSchema, laterPaymentSchema } from "./customers.calls.validator.js";
import { parseCallCursor, callPageResponse } from "./customers.calls.pagination.js";

const idSchema = z.uuid();
const listSchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(50), cursor: z.string().optional() }).strict();
const paymentListSchema = listSchema.extend({ status: z.enum(["unreviewed", "draft", "savedDraft", "completed"]).optional(), paymentDue: z.enum(["due", "settled", "unknown"]).optional() });
const followUpListSchema = listSchema.extend({ scope: z.literal("mine").optional() });


export const paymentReviewSummaryController: RequestHandler = async (req, res) => {
  const [role] = await db.select({ name: roles.name }).from(roles).where(eq(roles.id, req.user!.roleId)).limit(1);
  if (role?.name !== "accountant" && role?.name !== "admin") return void res.status(403).json({ success: false, message: "Insufficient permissions" });
  res.json({ success: true, data: await paymentReviewSummary() });
};

export const listPaymentReviewsController: RequestHandler = async (req, res) => {
  const [role] = await db.select({ name: roles.name }).from(roles).where(eq(roles.id, req.user!.roleId)).limit(1);
  if (role?.name !== "accountant" && role?.name !== "admin") return void res.status(403).json({ success: false, message: "Insufficient permissions" });
  const query = paymentListSchema.safeParse(req.query);
  if (!query.success) return void res.status(400).json(validationFailed(query.error.issues));
  const cursor = parseCallCursor(query.data.cursor, "createdAt");
  if (cursor === null) return void res.status(400).json({ success: false, message: "Invalid cursor" });
  const rows = await findPaymentReviews(query.data.limit + 1, cursor, query.data.status, query.data.paymentDue);
  res.json(callPageResponse(rows, query.data.limit, (row) => ({ createdAt: row.call.createdAt.toISOString(), id: row.call.id })));
};

export const listFollowUpsController: RequestHandler = async (req, res) => {
  const query = followUpListSchema.safeParse(req.query);
  if (!query.success) return void res.status(400).json(validationFailed(query.error.issues));
  const cursor = parseCallCursor(query.data.cursor, "followUpAt");
  if (cursor === null) return void res.status(400).json({ success: false, message: "Invalid cursor" });
  const rows = await findFollowUps(query.data.limit + 1, cursor, query.data.scope === "mine" ? req.user!.id : undefined);
  res.json(callPageResponse(rows, query.data.limit, (row) => ({ followUpAt: row.call.followUpAt!.toISOString(), id: row.call.id })));
};

export const listCallsController: RequestHandler = async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) return void res.status(400).json({ success: false, message: "Invalid customer id" });
  const query = listSchema.safeParse(req.query);
  if (!query.success) return void res.status(400).json(validationFailed(query.error.issues));
  const cursor = parseCallCursor(query.data.cursor, "createdAt");
  if (cursor === null) return void res.status(400).json({ success: false, message: "Invalid cursor" });
  const rows = await getCalls(id.data, query.data.limit + 1, cursor);
  res.json(callPageResponse(rows, query.data.limit, (row) => ({ createdAt: row.createdAt.toISOString(), id: row.id })));
};

export const listAssignableEmployeesController: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await listCallAssignees() });
};

export const listCallAssigneesController: RequestHandler = async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) return void res.status(400).json({ success: false, message: "Invalid customer id" });
  if (!await findCustomer(id.data)) return void res.status(404).json({ success: false, message: "Customer not found" });
  res.json({ success: true, data: await listCallAssignees() });
};

export const createCallController: RequestHandler = async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) return void res.status(400).json({ success: false, message: "Invalid customer id" });
  const parsed = createCallSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
  res.status(201).json({ success: true, data: await addCall(id.data, req.user!.id, parsed.data) });
};

export const updateAccountOrderDetailsController: RequestHandler = async (req, res) => {
  const ids = z.object({ id: idSchema, callId: idSchema }).safeParse(req.params);
  if (!ids.success) return void res.status(400).json({ success: false, message: "Invalid customer or call id" });
  const [role] = await db.select({ name: roles.name }).from(roles).where(eq(roles.id, req.user!.roleId)).limit(1);
  if (role?.name !== "accountant" && role?.name !== "admin") return void res.status(403).json({ success: false, message: "Insufficient permissions" });
  const parsed = accountOrderDetailsSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
  res.json({ success: true, data: await updateAccountOrderDetails(ids.data.id, ids.data.callId, req.user!.id, parsed.data) });
};

export const appendLaterPaymentController: RequestHandler = async (req, res) => {
  const ids = z.object({ id: idSchema, callId: idSchema }).safeParse(req.params);
  if (!ids.success) return void res.status(400).json({ success: false, message: "Invalid customer or call id" });
  const [role] = await db.select({ name: roles.name }).from(roles).where(eq(roles.id, req.user!.roleId)).limit(1);
  if (role?.name !== "accountant" && role?.name !== "admin") return void res.status(403).json({ success: false, message: "Insufficient permissions" });
  const parsed = laterPaymentSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
  res.status(201).json({ success: true, data: await addLaterPayment(ids.data.id, ids.data.callId, req.user!.id, parsed.data) });
};

export const verifyCallPaymentController: RequestHandler = async (req, res) => {
  const ids = z.object({ id: idSchema, callId: idSchema }).safeParse(req.params);
  if (!ids.success) return void res.status(400).json({ success: false, message: "Invalid customer or call id" });
  const [role] = await db.select({ name: roles.name }).from(roles).where(eq(roles.id, req.user!.roleId)).limit(1);
  if (role?.name !== "accountant" && role?.name !== "admin") return void res.status(403).json({ success: false, message: "Insufficient permissions" });
  res.json({ success: true, data: await verifyCallPayment(ids.data.id, ids.data.callId, req.user!.id) });
};

export const completeCallController: RequestHandler = async (req, res) => {
  const ids = z.object({ id: idSchema, callId: idSchema }).safeParse(req.params);
  if (!ids.success) return void res.status(400).json({ success: false, message: "Invalid customer or call id" });
  const [role] = await db.select({ name: roles.name }).from(roles).where(eq(roles.id, req.user!.roleId)).limit(1);
    res.json({ success: true, data: await markCallComplete(ids.data.id, ids.data.callId, req.user!.id, role?.name === "admin") });
};
