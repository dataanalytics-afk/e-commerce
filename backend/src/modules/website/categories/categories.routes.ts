import { Router } from "express";
import {
  createCategoryController,
  getAllCategoriesController,
  getCategoryByIdController,
  updateCategoryController,
  deleteCategoryController,
} from "./categories.controller.js";
import {
  authenticate,
  requirePermission,
} from "../../../middlewares/auth.middleware.js";

const router = Router();

// Public
router.get("/", getAllCategoriesController);
router.get("/:id", getCategoryByIdController);

// Protected
router.post(
  "/",
  authenticate,
  requirePermission("category:create"),
  createCategoryController,
);

router.patch(
  "/:id",
  authenticate,
  requirePermission("category:update"),
  updateCategoryController,
);

router.delete(
  "/:id",
  authenticate,
  requirePermission("category:delete"),
  deleteCategoryController,
);

export default router;