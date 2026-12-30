import type { RequestHandler } from "express";
import { z } from "zod";
import { validationFailed } from "../../../shared/validation.js";
import { addCustomer, editCustomer, getCustomer, getCustomers } from "./customers.service.js";
import { createCustomerSchema, updateCustomerSchema } from "./customers.validator.js";

const idSchema = z.uuid();
const listSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: z.string().optional(),
  search: z.string().trim().max(160).optional(),
}).strict();

export const createCustomerController: RequestHandler = async (req, res) => {
  const parsed = createCustomerSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
  res.status(201).json({ success: true, data: await addCustomer(req.user!.id, parsed.data) });
};

export const listCustomersController: RequestHandler = async (req, res) => {
  const parsed = listSchema.safeParse(req.query);
  if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
  let cursor: { createdAt: Date; id: string } | undefined;
  if (parsed.data.cursor) {
    try {
      const decoded = JSON.parse(Buffer.from(parsed.data.cursor, "base64url").toString("utf8"));
      const result = z.object({ createdAt: z.iso.datetime({ offset: true }), id: idSchema }).safeParse(decoded);
      if (!result.success) throw new Error("Invalid cursor");
      cursor = { createdAt: new Date(result.data.createdAt), id: result.data.id };
    } catch {
      return void res.status(400).json({ success: false, message: "Invalid cursor" });
    }
  }
  const rows = await getCustomers(parsed.data.limit + 1, cursor, parsed.data.search);
  const page = rows.slice(0, parsed.data.limit);
  const last = page.at(-1);
  const nextCursor = rows.length > parsed.data.limit && last
    ? Buffer.from(JSON.stringify({ createdAt: last.createdAt.toISOString(), id: last.id })).toString("base64url") : null;
  res.json({ success: true, data: { rows: page, nextCursor } });
};

export const getCustomerController: RequestHandler = async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) return void res.status(400).json({ success: false, message: "Invalid customer id" });
  res.json({ success: true, data: await getCustomer(id.data) });
};

export const updateCustomerController: RequestHandler = async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) return void res.status(400).json({ success: false, message: "Invalid customer id" });
  const parsed = updateCustomerSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
  res.json({ success: true, data: await editCustomer(id.data, req.user!.id, parsed.data) });
};
