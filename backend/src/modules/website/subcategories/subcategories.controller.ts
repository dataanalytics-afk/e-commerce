import type { RequestHandler } from "express";
import {
  createSubcategorySchema,
  updateSubcategorySchema,
} from "./subcategories.validator.js";
import {
  createSubcategoryService,
  deleteSubcategoryService,
  getAllSubcategories,
  getSubcategoryById,
  updateSubcategoryService,
} from "./subcategories.service.js";

export const createSubcategoryController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = createSubcategorySchema.safeParse(req.body);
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

    const subcategory = await createSubcategoryService(parsed.data);
    res.status(201).json({
      success: true,
      message: "Subcategory created successfully",
      data: subcategory,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllSubcategoriesController: RequestHandler = async (req, res, next) => {
  try {
    const categoryId =
      typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
    const rows = await getAllSubcategories(categoryId);
    res.status(200).json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

export const getSubcategoryByIdController: RequestHandler = async (req, res, next) => {
  try {
    const subcategory = await getSubcategoryById(String(req.params.id));
    res.status(200).json({ success: true, data: subcategory });
  } catch (error) {
    next(error);
  }
};

export const updateSubcategoryController: RequestHandler = async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const parsed = updateSubcategorySchema.safeParse(req.body);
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

    const subcategory = await updateSubcategoryService(id, parsed.data);
    res.status(200).json({
      success: true,
      message: "Subcategory updated successfully",
      data: subcategory,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteSubcategoryController: RequestHandler = async (req, res, next) => {
  try {
    await deleteSubcategoryService(String(req.params.id));
    res.status(200).json({
      success: true,
      message: "Subcategory deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
