import { eq } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { categories } from "./categories.schema.js";
import type { CreateCategoryInput, UpdateCategoryInput } from "./categories.validator.js";

export async function createCategory(data: CreateCategoryInput) {
  const [category] = await db.insert(categories).values(data).returning();
  return category;
}

export async function findAllCategories() {
  return db.select().from(categories).orderBy(categories.name);
}

export async function findCategoryById(id: string) {
  const [category] = await db
    .select()
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);
  return category ?? null;
}

export async function findCategoryBySlug(slug: string) {
  const [category] = await db
    .select()
    .from(categories)
    .where(eq(categories.slug, slug))
    .limit(1);
  return category ?? null;
}

export async function updateCategory(id: string, data: UpdateCategoryInput) {
  const [category] = await db
    .update(categories)
    .set(data)
    .where(eq(categories.id, id))
    .returning();
  return category ?? null;
}

export async function deleteCategory(id: string) {
  const [category] = await db
    .delete(categories)
    .where(eq(categories.id, id))
    .returning();
  return category ?? null;
}