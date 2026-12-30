import { and, desc, eq, asc, sql } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { crmProducts, crmProductVariants } from "./products.schema.js";

export async function listProducts(limit: number, cursor?: { createdAt: Date; id: string }) {
  return db.select().from(crmProducts)
    // Use the database timestamp: JS Date loses PostgreSQL microseconds.
    .where(cursor ? sql`(${crmProducts.createdAt}, ${crmProducts.id}) <
      ((SELECT created_at FROM crm_products WHERE id = ${cursor.id}::uuid), ${cursor.id}::uuid)` : undefined)
    .orderBy(desc(crmProducts.createdAt), desc(crmProducts.id)).limit(limit);
}
export async function findProduct(id: string) {
  const [row] = await db.select().from(crmProducts).where(eq(crmProducts.id, id)).limit(1);
  return row ?? null;
}
export async function insertProduct(name: string) {
  const [row] = await db.insert(crmProducts).values({ name }).returning();
  return row;
}
export async function changeProduct(id: string, name: string) {
  const [row] = await db.update(crmProducts).set({ name, updatedAt: new Date() }).where(eq(crmProducts.id, id)).returning();
  return row ?? null;
}
export async function removeProduct(id: string) {
  const [row] = await db.delete(crmProducts).where(eq(crmProducts.id, id)).returning({ id: crmProducts.id });
  return row ?? null;
}
export function listVariants(productId: string) {
  return db.select().from(crmProductVariants).where(eq(crmProductVariants.productId, productId))
    .orderBy(asc(crmProductVariants.createdAt), asc(crmProductVariants.id));
}
export async function findVariant(productId: string, id: string) {
  const [row] = await db.select().from(crmProductVariants).where(and(eq(crmProductVariants.productId, productId), eq(crmProductVariants.id, id))).limit(1);
  return row ?? null;
}
export async function insertVariant(productId: string, name: string) {
  const [row] = await db.insert(crmProductVariants).values({ productId, name }).returning();
  return row;
}
export async function changeVariant(productId: string, id: string, name: string) {
  const [row] = await db.update(crmProductVariants).set({ name, updatedAt: new Date() })
    .where(and(eq(crmProductVariants.productId, productId), eq(crmProductVariants.id, id))).returning();
  return row ?? null;
}
export async function removeVariant(productId: string, id: string) {
  const [row] = await db.delete(crmProductVariants)
    .where(and(eq(crmProductVariants.productId, productId), eq(crmProductVariants.id, id))).returning({ id: crmProductVariants.id });
  return row ?? null;
}
