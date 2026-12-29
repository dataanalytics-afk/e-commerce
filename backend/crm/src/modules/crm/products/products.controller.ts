import type { RequestHandler } from "express";
import { z } from "zod";
import { validationFailed } from "../../../shared/validation.js";
import * as repository from "./products.repository.js";
import * as service from "./products.service.js";
import { createProductSchema, createVariantSchema, updateProductSchema, updateVariantSchema } from "./products.validator.js";

const idSchema = z.uuid();
const listSchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(50), cursor: z.string().optional() }).strict();
function id(value: string | string[] | undefined) {
  const parsed = idSchema.safeParse(value);
  if (!parsed.success) throw new Error("Invalid id");
  return parsed.data;
}
const ids: RequestHandler = (req, res, next) => {
  try { id(req.params.id); if (req.params.variantId) id(req.params.variantId); next(); }
  catch { res.status(400).json({ success: false, message: "Invalid product or variant id" }); }
};
export { ids as validateIds };

export const listProductsController: RequestHandler = async (req, res) => {
  const parsed = listSchema.safeParse(req.query);
  if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
  let cursor: { createdAt: Date; id: string } | undefined;
  if (parsed.data.cursor) {
    try {
      const decoded = JSON.parse(Buffer.from(parsed.data.cursor, "base64url").toString("utf8"));
      const result = z.object({ createdAt: z.iso.datetime({ offset: true }), id: idSchema }).safeParse(decoded);
      if (!result.success) throw new Error("Invalid cursor");
      cursor = { createdAt: new Date(result.data.createdAt), id: result.data.id };
    } catch { return void res.status(400).json({ success: false, message: "Invalid cursor" }); }
  }
  const rows = await repository.listProducts(parsed.data.limit + 1, cursor);
  const page = rows.slice(0, parsed.data.limit);
  const last = page.at(-1);
  const nextCursor = rows.length > parsed.data.limit && last
    ? Buffer.from(JSON.stringify({ createdAt: last.createdAt.toISOString(), id: last.id })).toString("base64url") : null;
  res.json({ success: true, data: { rows: page, nextCursor } });
};
export const getProductController: RequestHandler = async (req, res) => {
  const product = await service.getProduct(id(req.params.id));
  res.json({ success: true, data: { ...product, variants: await repository.listVariants(product.id) } });
};
export const createProductController: RequestHandler = async (req, res) => {
  const parsed = createProductSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
  res.status(201).json({ success: true, data: await repository.insertProduct(parsed.data.name) });
};
export const updateProductController: RequestHandler = async (req, res) => {
  const parsed = updateProductSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
  res.json({ success: true, data: await service.editProduct(id(req.params.id), parsed.data.name) });
};
export const deleteProductController: RequestHandler = async (req, res) => {
  await service.deleteProduct(id(req.params.id)); res.status(204).end();
};
export const listVariantsController: RequestHandler = async (req, res) => {
  await service.getProduct(id(req.params.id));
  res.json({ success: true, data: await repository.listVariants(id(req.params.id)) });
};
export const getVariantController: RequestHandler = async (req, res) => {
  res.json({ success: true, data: await service.getVariant(id(req.params.id), id(req.params.variantId)) });
};
export const createVariantController: RequestHandler = async (req, res) => {
  const parsed = createVariantSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
  res.status(201).json({ success: true, data: await service.addVariant(id(req.params.id), parsed.data.name) });
};
export const updateVariantController: RequestHandler = async (req, res) => {
  const parsed = updateVariantSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(validationFailed(parsed.error.issues));
  res.json({ success: true, data: await service.editVariant(id(req.params.id), id(req.params.variantId), parsed.data.name) });
};
export const deleteVariantController: RequestHandler = async (req, res) => {
  await service.deleteVariant(id(req.params.id), id(req.params.variantId)); res.status(204).end();
};
