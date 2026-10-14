import {
  createCategory,
  findAllCategories,
  findCategoryById,
  findCategoryBySlug,
  updateCategory,
  deleteCategory,
} from "./categories.repository.js";
import type { CreateCategoryInput, UpdateCategoryInput } from "./categories.validator.js";

export class CategoryError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "CategoryError";
  }
}

export async function createCategoryService(input: CreateCategoryInput) {
  const existing = await findCategoryBySlug(input.slug);
  if (existing) {
    throw new CategoryError("Category with this slug already exists", 409);
  }
  return createCategory(input);
}

export async function getAllCategories() {
  return findAllCategories();
}

export async function getCategoryById(id: string) {
  const category = await findCategoryById(id);
  if (!category) throw new CategoryError("Category not found", 404);
  return category;
}

export async function updateCategoryService(id: string, input: UpdateCategoryInput) {
  if (input.slug) {
    const existing = await findCategoryBySlug(input.slug);
    if (existing && existing.id !== id) {
      throw new CategoryError("Category with this slug already exists", 409);
    }
  }

  const category = await updateCategory(id, input);
  if (!category) throw new CategoryError("Category not found", 404);
  return category;
}

export async function deleteCategoryService(id: string) {
  const category = await deleteCategory(id);
  if (!category) throw new CategoryError("Category not found", 404);
  return category;
}