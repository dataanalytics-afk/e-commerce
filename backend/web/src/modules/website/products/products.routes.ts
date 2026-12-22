import { Router } from "express";
import {
  addVariantController,
  createProductController,
  deleteProductController,
  deleteVariantController,
  getAllProductsController,
  getProductByIdController,
  listVariantsController,
  updateProductController,
  updateVariantController,
} from "./products.controller.js";
import {
  authenticate,
  optionalAuthenticate,
  requirePermission,
} from "../../../middlewares/auth.middleware.js";

const router = Router();

// Public — products
router.get("/", optionalAuthenticate, getAllProductsController);

// Public — variants (must be before /:id so path matches correctly)
router.get("/:id/variants", listVariantsController);

// Public — single product
router.get("/:id", optionalAuthenticate, getProductByIdController);

// Protected — products
router.post(
  "/",
  authenticate,
  requirePermission("product:create"),
  createProductController,
);

router.patch(
  "/:id",
  authenticate,
  requirePermission("product:update"),
  updateProductController,
);

router.delete(
  "/:id",
  authenticate,
  requirePermission("product:delete"),
  deleteProductController,
);

// Protected — variants
router.post(
  "/:id/variants",
  authenticate,
  requirePermission("product:update"),
  addVariantController,
);

router.patch(
  "/:id/variants/:variantId",
  authenticate,
  requirePermission("product:update"),
  updateVariantController,
);

router.delete(
  "/:id/variants/:variantId",
  authenticate,
  requirePermission("product:update"),
  deleteVariantController,
);

export default router;