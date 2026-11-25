import {
  countVariantsForProduct,
  createProductWithVariants,
  createVariant,
  deleteProductById,
  deleteVariantById,
  findAllProducts,
  findProductById,
  findProductBySlug,
  findVariantById,
  findVariantsByProductId,
  updateProductWithVariants,
  updateVariantById,
} from "./products.repository.js";
import type {
  CreateProductInput,
  UpdateProductInput,
} from "./products.validator.js";
import { findSubcategoryById } from "../subcategories/subcategories.repository.js";
import type {
  CreateVariantInput,
  UpdateVariantInput,
} from "./product-variants.validator.js";

export class ProductError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "ProductError";
  }
}

/** A subcategory, when set, must exist and belong to the product's category. */
async function assertSubcategoryFits(
  subcategoryId: string | null | undefined,
  categoryId: string,
) {
  if (!subcategoryId) return;
  const sub = await findSubcategoryById(subcategoryId);
  if (!sub) {
    throw new ProductError("Subcategory not found", 400);
  }
  if (sub.categoryId !== categoryId) {
    throw new ProductError(
      "Subcategory does not belong to the selected category",
      400,
    );
  }
}

export async function createProduct(input: CreateProductInput) {
  const existing = await findProductBySlug(input.slug);
  if (existing) {
    throw new ProductError("Product with this slug already exists", 409);
  }

  await assertSubcategoryFits(input.subcategoryId, input.categoryId);

  const { product, variants } = await createProductWithVariants(
    {
      name: input.name,
      slug: input.slug,
      categoryId: input.categoryId,
      subcategoryId: input.subcategoryId ?? null,
      description: input.description,
      sku: input.sku ?? null,
      hsnCode: input.hsnCode ?? null,
      gstRate: input.gstRate ?? null,
      brand: input.brand ?? null,
      grade: input.grade ?? null,
      capacity: input.capacity ?? null,
      size: input.size ?? null,
      specs: input.specs ?? {},
      sourceUrl: input.sourceUrl ?? null,
      isActive: input.isActive ?? true,
    },
    input.variants.map((v) => ({
      name: v.name,
      price: v.price,
      stock: v.stock ?? 0,
      media: v.media ?? [],
    })),
    input.media ?? [],
    input.descriptionBlocks ?? [],
  );

  return { ...product, variants };
}

/** Visitors see active products only; staff who can edit products see all */
export async function getAllProducts(includeInactive = false) {
  return findAllProducts(!includeInactive);
}

export async function getProductById(id: string, includeInactive = true) {
  const product = await findProductById(id);
  if (!product || (!includeInactive && !product.isActive)) {
    throw new ProductError("Product not found", 404);
  }
  return product;
}

export async function updateProduct(id: string, input: UpdateProductInput) {
  const existing = await findProductById(id);
  if (!existing) {
    throw new ProductError("Product not found", 404);
  }

  if (input.slug && input.slug !== existing.slug) {
    const slugTaken = await findProductBySlug(input.slug);
    if (slugTaken) {
      throw new ProductError("Product with this slug already exists", 409);
    }
  }

  // Changing category without sending a subcategory drops the old one,
  // since it would belong to a different category.
  const categoryChanged =
    input.categoryId !== undefined && input.categoryId !== existing.categoryId;
  const nextCategoryId = input.categoryId ?? existing.categoryId;
  const nextSubcategoryId =
    input.subcategoryId !== undefined
      ? input.subcategoryId
      : categoryChanged
        ? null
        : existing.subcategoryId;

  await assertSubcategoryFits(nextSubcategoryId, nextCategoryId);

  const result = await updateProductWithVariants(
    id,
    {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.slug !== undefined && { slug: input.slug }),
      ...(input.categoryId !== undefined && { categoryId: input.categoryId }),
      ...((input.subcategoryId !== undefined || categoryChanged) && {
        subcategoryId: nextSubcategoryId,
      }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.sku !== undefined && { sku: input.sku }),
      ...(input.hsnCode !== undefined && { hsnCode: input.hsnCode }),
      ...(input.gstRate !== undefined && { gstRate: input.gstRate }),
      ...(input.brand !== undefined && { brand: input.brand }),
      ...(input.grade !== undefined && { grade: input.grade }),
      ...(input.capacity !== undefined && { capacity: input.capacity }),
      ...(input.size !== undefined && { size: input.size }),
      ...(input.specs !== undefined && { specs: input.specs }),
      ...(input.sourceUrl !== undefined && { sourceUrl: input.sourceUrl }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
    },
    input.variants?.map((v) => ({
      name: v.name,
      price: v.price,
      stock: v.stock ?? 0,
    })),
    input.media,
    input.descriptionBlocks,
  );

  if (!result) {
    throw new ProductError("Product not found", 404);
  }

  return { ...result.product, variants: result.variants };
}

export async function deleteProduct(id: string) {
  const deleted = await deleteProductById(id);
  if (!deleted) {
    throw new ProductError("Product not found", 404);
  }
  return deleted;
}

export async function listVariants(productId: string) {
  const product = await findProductById(productId);
  if (!product) {
    throw new ProductError("Product not found", 404);
  }
  return findVariantsByProductId(productId);
}

export async function addVariant(productId: string, input: CreateVariantInput) {
  const product = await findProductById(productId);
  if (!product) {
    throw new ProductError("Product not found", 404);
  }

  return createVariant(
    productId,
    {
      name: input.name,
      price: input.price,
      stock: input.stock ?? 0,
    },
    (input as any).media ?? [],
  );
}

export async function updateVariant(
  productId: string,
  variantId: string,
  input: UpdateVariantInput,
) {
  const product = await findProductById(productId);
  if (!product) {
    throw new ProductError("Product not found", 404);
  }

  const existing = await findVariantById(variantId);
  if (!existing || existing.productId !== productId) {
    throw new ProductError("Variant not found", 404);
  }

  const updated = await updateVariantById(
    variantId,
    {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.price !== undefined && { price: input.price }),
      ...(input.stock !== undefined && { stock: input.stock }),
    },
    (input as any).media,
  );

  if (!updated) {
    throw new ProductError("Variant not found", 404);
  }
  return updated;
}

export async function removeVariant(productId: string, variantId: string) {
  const product = await findProductById(productId);
  if (!product) {
    throw new ProductError("Product not found", 404);
  }

  const existing = await findVariantById(variantId);
  if (!existing || existing.productId !== productId) {
    throw new ProductError("Variant not found", 404);
  }

  const count = await countVariantsForProduct(productId);
  if (count <= 1) {
    throw new ProductError("Product must have at least one variant", 400);
  }

  const deleted = await deleteVariantById(variantId);
  if (!deleted) {
    throw new ProductError("Variant not found", 404);
  }
  return deleted;
}

export async function getProductBySlug(slug: string, includeInactive = true) {
  const base = await findProductBySlug(slug);
  if (!base) {
    throw new ProductError("Product not found", 404);
  }
  return getProductById(base.id, includeInactive);
}
