import { z } from "zod";
import { mediaItemSchema } from "./products.validator.js";

export const createVariantSchema = z.object({
  name: z.string().min(1).max(200),
  price: z.number().int().positive(), // paise
  stock: z.number().int().min(0).default(0),
  media: z.array(mediaItemSchema).optional().default([]),
});

export const updateVariantSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  price: z.number().int().positive().optional(),
  stock: z.number().int().min(0).optional(),
  /** If provided, replaces all media for this variant */
  media: z.array(mediaItemSchema).optional(),
});

export type CreateVariantInput = z.infer<typeof createVariantSchema>;
export type UpdateVariantInput = z.infer<typeof updateVariantSchema>;