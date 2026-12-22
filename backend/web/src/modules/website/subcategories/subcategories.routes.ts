import { Router } from "express";
import {
  createSubcategoryController,
  deleteSubcategoryController,
  getAllSubcategoriesController,
  getSubcategoryByIdController,
  updateSubcategoryController,
} from "./subcategories.controller.js";
import {
  authenticate,
  requirePermission,
} from "../../../middlewares/auth.middleware.js";

const router = Router();

// Public — list (optionally ?categoryId=...) and single
router.get("/", getAllSubcategoriesController);
router.get("/:id", getSubcategoryByIdController);

// Protected — reuses category permissions
router.post(
  "/",
  authenticate,
  requirePermission("category:create"),
  createSubcategoryController,
);

router.patch(
  "/:id",
  authenticate,
  requirePermission("category:update"),
  updateSubcategoryController,
);

router.delete(
  "/:id",
  authenticate,
  requirePermission("category:delete"),
  deleteSubcategoryController,
);

export default router;
