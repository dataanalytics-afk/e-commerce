import { z } from "zod";
import { descriptionBlocksSchema } from "./product-description.validator.js";

export const mediaItemSchema = z.object({
  url: z.string().url(),
  publicId: z.string().min(1),
  resourceType: z.enum(["image", "video"]),
  sortOrder: z.number().int().min(0).optional(),
});

const variantSchema = z.object({
  name: z.string().min(1).max(100),
  price: z.number().int().positive(), // paise
  stock: z.number().int().min(0).default(0),
  media: z.array(mediaItemSchema).optional().default([]),
});

export const createProductSchema = z.object({
  name: z.string().min(2).max(200),
  slug: z
    .string()
    .min(2)
    .max(220)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase with hyphens"),
  categoryId: z.string().uuid(),
  /** Optional; must belong to categoryId (checked in the service) */
  subcategoryId: z.string().uuid().nullable().optional(),
  description: z.string().min(10),
  sku: z.string().trim().min(1).max(100).nullable().optional(),
  hsnCode: z.string().trim().regex(/^\d{4,12}$/).nullable().optional(),
  gstRate: z.number().int().min(0).max(100).nullable().optional(),
  brand: z.string().trim().max(100).nullable().optional(),
  grade: z.string().trim().max(100).nullable().optional(),
  capacity: z.string().trim().max(100).nullable().optional(),
  size: z.string().trim().max(100).nullable().optional(),
  specs: z.record(z.string(), z.string()).optional(),
  sourceUrl: z.url().nullable().optional(),
  /** Structured rich description: headings, paragraphs, lists, etc. */
  descriptionBlocks: descriptionBlocksSchema.optional().default([]),
  isActive: z.boolean().optional().default(true),
  media: z.array(mediaItemSchema).optional().default([]),
  variants: z
    .array(variantSchema)
    .min(1, "At least one variant is required"),
});

export const updateProductSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  slug: z
    .string()
    .min(2)
    .max(220)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase with hyphens")
    .optional(),
  categoryId: z.string().uuid().optional(),
  /** null clears the subcategory */
  subcategoryId: z.string().uuid().nullable().optional(),
  description: z.string().min(10).optional(),
  sku: z.string().trim().min(1).max(100).nullable().optional(),
  hsnCode: z.string().trim().regex(/^\d{4,12}$/).nullable().optional(),
  gstRate: z.number().int().min(0).max(100).nullable().optional(),
  brand: z.string().trim().max(100).nullable().optional(),
  grade: z.string().trim().max(100).nullable().optional(),
  capacity: z.string().trim().max(100).nullable().optional(),
  size: z.string().trim().max(100).nullable().optional(),
  specs: z.record(z.string(), z.string()).optional(),
  sourceUrl: z.url().nullable().optional(),
  /** If provided, replaces all description blocks */
  descriptionBlocks: descriptionBlocksSchema.optional(),
  isActive: z.boolean().optional(),
  /** If provided, replaces all product media */
  media: z.array(mediaItemSchema).optional(),
  /** If provided, replaces all existing variants (legacy bulk) */
  variants: z.array(variantSchema).min(1).optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type MediaItemInput = z.infer<typeof mediaItemSchema>;
