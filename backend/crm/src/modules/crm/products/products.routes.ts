import { Router } from "express";
import { authenticate, requirePermission } from "../../../middlewares/auth.middleware.js";
import { createProductController, createVariantController, deleteProductController, deleteVariantController, getProductController, getVariantController, listProductsController, listVariantsController, updateProductController, updateVariantController, validateIds } from "./products.controller.js";

const router = Router();
router.use(authenticate);
router.get("/", requirePermission("crm_product:read"), listProductsController);
router.post("/", requirePermission("crm_product:create"), createProductController);
router.get("/:id", requirePermission("crm_product:read"), validateIds, getProductController);
router.patch("/:id", requirePermission("crm_product:update"), validateIds, updateProductController);
router.delete("/:id", requirePermission("crm_product:delete"), validateIds, deleteProductController);
router.get("/:id/variants", requirePermission("crm_product:read"), validateIds, listVariantsController);
router.post("/:id/variants", requirePermission("crm_product:create"), validateIds, createVariantController);
router.get("/:id/variants/:variantId", requirePermission("crm_product:read"), validateIds, getVariantController);
router.patch("/:id/variants/:variantId", requirePermission("crm_product:update"), validateIds, updateVariantController);
router.delete("/:id/variants/:variantId", requirePermission("crm_product:delete"), validateIds, deleteVariantController);
export default router;
