import type { RequestHandler } from "express";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { roles } from "../../common/roles/roles.schema.js";
import { listCallAssignees, findCustomer } from "./customers.repository.js";
import { validationFailed } from "../../../shared/validation.js";
import { addCall, getCalls, findFollowUps, markCallComplete } from "./customers.calls.service.js";
import { createCallSchema } from "./customers.calls.validator.js";

const idSchema = z.uuid();
const listSchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(50), cursor: z.string().optional() }).strict();
const followUpListSchema = listSchema.extend({ scope: z.literal("mine").optional() });

function parseCursor(value: string | undefined, key: "createdAt" | "followUpAt") {
  if (!value) return undefined;
  try {
    const decoded = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    const parsed = z.object({ [key]: z.iso.datetime({ offset: true }), id: idSchema }).strict().safeParse(decoded);
    if (!parsed.success || Buffer.from(JSON.stringify(decoded)).toString("base64url") !== value) return null;
    return { [key]: new Date(decoded[key]), id: decoded.id } as { createdAt: Date; followUpAt: Date; id: string };
  } catch { return null; }
}

function pageResponse<T>(rows: T[], limit: number, cursorFor: (row: T) => object) {
  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return { success: true, data: { rows: page, nextCursor: rows.length > limit && last
    ? Buffer.from(JSON.stringify(cursorFor(last))).toString("base64url") : null } };
}

export const listFollowUpsController: RequestHandler = async (req, res) => {
  const query = followUpListSchema.safeParse(req.query);
  if (!query.success) return void res.status(400).json(validationFailed(query.error.issues));
  const cursor = parseCursor(query.data.cursor, "followUpAt");
  if (cursor === null) return void res.status(400).json({ success: false, message: "Invalid cursor" });
  const rows = await findFollowUps(query.data.limit + 1, cursor, query.data.scope === "mine" ? req.user!.id : undefined);
  res.json(pageResponse(rows, query.data.limit, (row) => ({ followUpAt: row.call.followUpAt!.toISOString(), id: row.call.id })));
};

export const listCallsController: RequestHandler = async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) return void res.status(400).json({ success: false, message: "Invalid customer id" });
  const query = listSchema.safeParse(req.query);
  if (!query.success) return void res.status(400).json(validationFailed(query.error.issues));
  const cursor = parseCursor(query.data.cursor, "createdAt");
  if (cursor === null) return void res.status(400).json({ success: false, message: "Invalid cursor" });
  const rows = await getCalls(id.data, query.data.limit + 1, cursor);
  res.json(pageResponse(rows, query.data.limit, (row) => ({ createdAt: row.createdAt.toISOString(), id: row.id })));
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

export const completeCallController: RequestHandler = async (req, res) => {
  const ids = z.object({ id: idSchema, callId: idSchema }).safeParse(req.params);
  if (!ids.success) return void res.status(400).json({ success: false, message: "Invalid customer or call id" });
  const [role] = await db.select({ name: roles.name }).from(roles).where(eq(roles.id, req.user!.roleId)).limit(1);
    res.json({ success: true, data: await markCallComplete(ids.data.id, ids.data.callId, req.user!.id, role?.name === "admin") });
};
