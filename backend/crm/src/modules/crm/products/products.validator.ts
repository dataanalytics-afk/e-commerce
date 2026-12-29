import { z } from "zod";

const name = z.string().trim().min(1).max(160);
export const createProductSchema = z.object({ name }).strict();
export const updateProductSchema = createProductSchema;
export const createVariantSchema = z.object({ name }).strict();
export const updateVariantSchema = createVariantSchema;
