import type { RequestHandler } from "express";
import {
  createCategorySchema,
  updateCategorySchema,
} from "./categories.validator.js";
import {
  createCategoryService,
  getAllCategories,
  getCategoryById,
  updateCategoryService,
  deleteCategoryService,
} from "./categories.service.js";

export const createCategoryController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = createCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        })),
      });
      return;
    }

    const category = await createCategoryService(parsed.data);
    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllCategoriesController: RequestHandler = async (_req, res, next) => {
  try {
    const categories = await getAllCategories();
    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
};

export const getCategoryByIdController: RequestHandler = async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const category = await getCategoryById(id);
    res.status(200).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

export const updateCategoryController: RequestHandler = async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const parsed = updateCategorySchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        })),
      });
      return;
    }

    const category = await updateCategoryService(id, parsed.data);
    res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCategoryController: RequestHandler = async (req, res, next) => {
  try {
    const id = String(req.params.id);
    await deleteCategoryService(id);
    res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};