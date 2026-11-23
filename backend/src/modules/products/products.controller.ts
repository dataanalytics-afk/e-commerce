import type { RequestHandler } from "express";
import {
  createProductSchema,
  updateProductSchema,
} from "./products.validator.js";
import {
  createVariantSchema,
  updateVariantSchema,
} from "./product-variants.validator.js";
import {
  addVariant,
  createProduct,
  deleteProduct,
  getAllProducts,
  getProductById,
  getProductBySlug,
  listVariants,
  removeVariant,
  updateProduct,
  updateVariant,
} from "./products.service.js";

function validationFailed(issues: { path: PropertyKey[]; message: string }[]) {
  return {
    success: false as const,
    message: "Validation failed",
    errors: issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })),
  };
}

export const createProductController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = createProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(validationFailed(parsed.error.issues));
      return;
    }

    const result = await createProduct(parsed.data);
    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const canSeeInactive = (req: Parameters<RequestHandler>[0]) =>
  Boolean(req.user?.permissions.includes("product:update"));

export const getAllProductsController: RequestHandler = async (req, res, next) => {
  try {
    const products = await getAllProducts(canSeeInactive(req));
    res.status(200).json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
};

export const getProductByIdController: RequestHandler = async (req, res, next) => {
  try {
    const idOrSlug = String(req.params.id);
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        idOrSlug,
      );
    const staff = canSeeInactive(req);
    const product = isUuid
      ? await getProductById(idOrSlug, staff)
      : await getProductBySlug(idOrSlug, staff);
    res.status(200).json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

export const updateProductController: RequestHandler = async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const parsed = updateProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(validationFailed(parsed.error.issues));
      return;
    }

    const product = await updateProduct(id, parsed.data);
    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteProductController: RequestHandler = async (req, res, next) => {
  try {
    const id = String(req.params.id);
    await deleteProduct(id);
    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// ─── Variants ───────────────────────────────────────────────

export const listVariantsController: RequestHandler = async (req, res, next) => {
  try {
    const productId = String(req.params.id);
    const variants = await listVariants(productId);
    res.status(200).json({ success: true, data: variants });
  } catch (error) {
    next(error);
  }
};

export const addVariantController: RequestHandler = async (req, res, next) => {
  try {
    const productId = String(req.params.id);
    const parsed = createVariantSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(validationFailed(parsed.error.issues));
      return;
    }

    const variant = await addVariant(productId, parsed.data);
    res.status(201).json({
      success: true,
      message: "Variant created successfully",
      data: variant,
    });
  } catch (error) {
    next(error);
  }
};

export const updateVariantController: RequestHandler = async (req, res, next) => {
  try {
    const productId = String(req.params.id);
    const variantId = String(req.params.variantId);
    const parsed = updateVariantSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(validationFailed(parsed.error.issues));
      return;
    }

    const variant = await updateVariant(productId, variantId, parsed.data);
    res.status(200).json({
      success: true,
      message: "Variant updated successfully",
      data: variant,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteVariantController: RequestHandler = async (req, res, next) => {
  try {
    const productId = String(req.params.id);
    const variantId = String(req.params.variantId);
    await removeVariant(productId, variantId);
    res.status(200).json({
      success: true,
      message: "Variant deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};