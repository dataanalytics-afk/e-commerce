import { findCategoryById } from "../categories/categories.repository.js";
import {
  createSubcategory,
  deleteSubcategory,
  detachProductsFromSubcategory,
  findAllSubcategories,
  findSubcategoryById,
  findSubcategoryBySlug,
  updateSubcategory,
} from "./subcategories.repository.js";
import type {
  CreateSubcategoryInput,
  UpdateSubcategoryInput,
} from "./subcategories.validator.js";

export class SubcategoryError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "SubcategoryError";
  }
}

async function assertCategoryExists(categoryId: string) {
  const category = await findCategoryById(categoryId);
  if (!category) throw new SubcategoryError("Category not found", 404);
}

export async function createSubcategoryService(input: CreateSubcategoryInput) {
  await assertCategoryExists(input.categoryId);

  const existing = await findSubcategoryBySlug(input.slug);
  if (existing) {
    throw new SubcategoryError("Subcategory with this slug already exists", 409);
  }
  return createSubcategory(input);
}

export async function getAllSubcategories(categoryId?: string) {
  return findAllSubcategories(categoryId);
}

export async function getSubcategoryById(id: string) {
  const row = await findSubcategoryById(id);
  if (!row) throw new SubcategoryError("Subcategory not found", 404);
  return row;
}

export async function updateSubcategoryService(
  id: string,
  input: UpdateSubcategoryInput,
) {
  const existing = await findSubcategoryById(id);
  if (!existing) throw new SubcategoryError("Subcategory not found", 404);

  if (input.categoryId) await assertCategoryExists(input.categoryId);

  if (input.slug && input.slug !== existing.slug) {
    const taken = await findSubcategoryBySlug(input.slug);
    if (taken && taken.id !== id) {
      throw new SubcategoryError("Subcategory with this slug already exists", 409);
    }
  }

  const movingCategory =
    input.categoryId !== undefined && input.categoryId !== existing.categoryId;
  if (movingCategory) {
    // Products under the old category must not keep a subcategory from another category
    await detachProductsFromSubcategory(id);
  }

  const updated = await updateSubcategory(id, input);
  if (!updated) throw new SubcategoryError("Subcategory not found", 404);
  return updated;
}

export async function deleteSubcategoryService(id: string) {
  const deleted = await deleteSubcategory(id);
  if (!deleted) throw new SubcategoryError("Subcategory not found", 404);
  return deleted;
}
