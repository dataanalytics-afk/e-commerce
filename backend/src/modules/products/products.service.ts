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

export async function createProduct(input: CreateProductInput) {
  const existing = await findProductBySlug(input.slug);
  if (existing) {
    throw new ProductError("Product with this slug already exists", 409);
  }

  const { product, variants } = await createProductWithVariants(
    {
      name: input.name,
      slug: input.slug,
      categoryId: input.categoryId,
      description: input.description,
      isActive: input.isActive ?? true,
    },
    input.variants.map((v) => ({
      name: v.name,
      price: v.price,
      stock: v.stock ?? 0,
      media: v.media ?? [],
    })),
    input.media ?? [],
  );

  return { ...product, variants };
}

export async function getAllProducts() {
  return findAllProducts();
}

export async function getProductById(id: string) {
  const product = await findProductById(id);
  if (!product) {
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

  const result = await updateProductWithVariants(
    id,
    {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.slug !== undefined && { slug: input.slug }),
      ...(input.categoryId !== undefined && { categoryId: input.categoryId }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
    },
    input.variants?.map((v) => ({
      name: v.name,
      price: v.price,
      stock: v.stock ?? 0,
    })),
    input.media,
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

export async function getProductBySlug(slug: string) {
  const base = await findProductBySlug(slug);
  if (!base) {
    throw new ProductError("Product not found", 404);
  }
  return getProductById(base.id);
}