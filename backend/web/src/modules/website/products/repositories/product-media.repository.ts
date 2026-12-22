import { asc, eq } from "drizzle-orm";
import { db } from "../../../../config/database.js";
import { productMedia, variantMedia } from "../product-media.schema.js";

export type MediaInput = {
  url: string;
  publicId: string;
  resourceType: "image" | "video";
  sortOrder?: number;
};

export async function findProductMedia(productId: string) {
  return db
    .select()
    .from(productMedia)
    .where(eq(productMedia.productId, productId))
    .orderBy(asc(productMedia.sortOrder));
}

export async function findVariantMedia(variantId: string) {
  return db
    .select()
    .from(variantMedia)
    .where(eq(variantMedia.variantId, variantId))
    .orderBy(asc(variantMedia.sortOrder));
}

export async function replaceProductMedia(
  productId: string,
  items: MediaInput[],
) {
  await db.delete(productMedia).where(eq(productMedia.productId, productId));

  if (items.length === 0) return [];

  return db
    .insert(productMedia)
    .values(
      items.map((m, i) => ({
        productId,
        url: m.url,
        publicId: m.publicId,
        resourceType: m.resourceType,
        sortOrder: m.sortOrder ?? i,
      })),
    )
    .returning();
}

export async function replaceVariantMedia(
  variantId: string,
  items: MediaInput[],
) {
  await db.delete(variantMedia).where(eq(variantMedia.variantId, variantId));

  if (items.length === 0) return [];

  return db
    .insert(variantMedia)
    .values(
      items.map((m, i) => ({
        variantId,
        url: m.url,
        publicId: m.publicId,
        resourceType: m.resourceType,
        sortOrder: m.sortOrder ?? i,
      })),
    )
    .returning();
}

export async function addProductMedia(productId: string, item: MediaInput) {
  const [row] = await db
    .insert(productMedia)
    .values({
      productId,
      url: item.url,
      publicId: item.publicId,
      resourceType: item.resourceType,
      sortOrder: item.sortOrder ?? 0,
    })
    .returning();
  return row;
}

export async function addVariantMedia(variantId: string, item: MediaInput) {
  const [row] = await db
    .insert(variantMedia)
    .values({
      variantId,
      url: item.url,
      publicId: item.publicId,
      resourceType: item.resourceType,
      sortOrder: item.sortOrder ?? 0,
    })
    .returning();
  return row;
}

export async function deleteProductMediaById(id: string) {
  const [row] = await db
    .delete(productMedia)
    .where(eq(productMedia.id, id))
    .returning();
  return row ?? null;
}

export async function deleteVariantMediaById(id: string) {
  const [row] = await db
    .delete(variantMedia)
    .where(eq(variantMedia.id, id))
    .returning();
  return row ?? null;
}