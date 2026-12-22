import { eq } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { subcategories } from "./subcategories.schema.js";
import { products } from "../products/products.schema.js";
import type {
  CreateSubcategoryInput,
  UpdateSubcategoryInput,
} from "./subcategories.validator.js";

export async function createSubcategory(data: CreateSubcategoryInput) {
  const [row] = await db.insert(subcategories).values(data).returning();
  return row;
}

export async function findAllSubcategories(categoryId?: string) {
  let query = db.select().from(subcategories).$dynamic();
  if (categoryId) {
    query = query.where(eq(subcategories.categoryId, categoryId));
  }
  return query.orderBy(subcategories.name);
}

export async function findSubcategoryById(id: string) {
  const [row] = await db
    .select()
    .from(subcategories)
    .where(eq(subcategories.id, id))
    .limit(1);
  return row ?? null;
}

export async function findSubcategoryBySlug(slug: string) {
  const [row] = await db
    .select()
    .from(subcategories)
    .where(eq(subcategories.slug, slug))
    .limit(1);
  return row ?? null;
}

export async function updateSubcategory(id: string, data: UpdateSubcategoryInput) {
  const [row] = await db
    .update(subcategories)
    .set(data)
    .where(eq(subcategories.id, id))
    .returning();
  return row ?? null;
}

/** Clears subcategory on products that point at it (used when it moves category). */
export async function detachProductsFromSubcategory(subcategoryId: string) {
  await db
    .update(products)
    .set({ subcategoryId: null })
    .where(eq(products.subcategoryId, subcategoryId));
}

export async function deleteSubcategory(id: string) {
  const [row] = await db
    .delete(subcategories)
    .where(eq(subcategories.id, id))
    .returning();
  return row ?? null;
}
