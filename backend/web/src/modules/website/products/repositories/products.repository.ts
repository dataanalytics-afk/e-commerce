import { asc, eq, inArray } from "drizzle-orm";
import { productMedia, variantMedia } from "../product-media.schema.js";
import { productDescriptionBlocks } from "../product-description.schema.js";
import { db } from "../../../../config/database.js";
import { products, type NewProduct } from "../products.schema.js";
import { productVariants } from "../product-variants.schema.js";
import {
  findProductMedia,
  findVariantMedia,
  replaceProductMedia,
  replaceVariantMedia,
  type MediaInput,
} from "./product-media.repository.js";
import {
  findDescriptionBlocks,
  replaceDescriptionBlocks,
} from "./product-description.repository.js";
import type { DescriptionBlockInput } from "../product-description.validator.js";

export async function createProductWithVariants(
  productData: NewProduct,
  variants: {
    name: string;
    price: number;
    stock: number;
    media?: MediaInput[];
  }[],
  productMediaItems: MediaInput[] = [],
  descriptionBlocks: DescriptionBlockInput[] = [],
) {
  return db.transaction(async (tx) => {
    const [product] = await tx
      .insert(products)
      .values(productData)
      .returning();

    const createdVariants = [];

    for (const v of variants) {
      const [variant] = await tx
        .insert(productVariants)
        .values({
          name: v.name,
          price: v.price,
          stock: v.stock,
          productId: product.id,
        })
        .returning();

      if (v.media && v.media.length > 0) {
        // insert variant media outside nested tx helper — use same connection via replace after commit
        // We'll attach after transaction using returned ids
        createdVariants.push({ ...variant, _pendingMedia: v.media });
      } else {
        createdVariants.push({ ...variant, _pendingMedia: [] as MediaInput[] });
      }
    }

    return {
      product,
      variants: createdVariants,
      productMediaItems,
    };
  }).then(async ({ product, variants, productMediaItems }) => {
    if (productMediaItems.length > 0) {
      await replaceProductMedia(product.id, productMediaItems);
    }
    if (descriptionBlocks.length > 0) {
      await replaceDescriptionBlocks(product.id, descriptionBlocks);
    }

    const finalVariants = [];
    for (const v of variants) {
      const pending = (v as any)._pendingMedia as MediaInput[];
      if (pending?.length) {
        await replaceVariantMedia(v.id, pending);
      }
      const media = await findVariantMedia(v.id);
      const { _pendingMedia, ...rest } = v as any;
      finalVariants.push({ ...rest, media });
    }

    const media = await findProductMedia(product.id);
    const blocks = await findDescriptionBlocks(product.id);
    return {
      product: { ...product, media, descriptionBlocks: blocks },
      variants: finalVariants,
    };
  });
}

/**
 * All products with variants, media and description blocks in five queries
 * total (was five per product). `onlyActive` hides inactive products.
 */
export async function findAllProducts(onlyActive = false) {
  const rows = await db
    .select()
    .from(products)
    .where(onlyActive ? eq(products.isActive, true) : undefined)
    .orderBy(products.createdAt);
  if (!rows.length) return [];

  const productIds = rows.map((p) => p.id);
  const [variants, pMedia, blocks] = await Promise.all([
    db.select().from(productVariants).where(inArray(productVariants.productId, productIds)),
    db.select().from(productMedia).where(inArray(productMedia.productId, productIds)).orderBy(asc(productMedia.sortOrder)),
    db
      .select()
      .from(productDescriptionBlocks)
      .where(inArray(productDescriptionBlocks.productId, productIds))
      .orderBy(asc(productDescriptionBlocks.sortOrder)),
  ]);
  const vMedia = variants.length
    ? await db
        .select()
        .from(variantMedia)
        .where(inArray(variantMedia.variantId, variants.map((v) => v.id)))
        .orderBy(asc(variantMedia.sortOrder))
    : [];

  const group = <T, K extends keyof T>(list: T[], key: K) => {
    const m = new Map<T[K], T[]>();
    for (const x of list) {
      const arr = m.get(x[key]);
      if (arr) arr.push(x);
      else m.set(x[key], [x]);
    }
    return m;
  };
  const variantsBy = group(variants, "productId");
  const pMediaBy = group(pMedia, "productId");
  const blocksBy = group(blocks, "productId");
  const vMediaBy = group(vMedia, "variantId");

  return rows.map((product) => ({
    ...product,
    media: pMediaBy.get(product.id) ?? [],
    descriptionBlocks: blocksBy.get(product.id) ?? [],
    variants: (variantsBy.get(product.id) ?? []).map((v) => ({ ...v, media: vMediaBy.get(v.id) ?? [] })),
  }));
}

export async function findProductById(id: string) {
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);

  if (!product) return null;

  const variants = await db
    .select()
    .from(productVariants)
    .where(eq(productVariants.productId, id));

  const variantsWithMedia = await Promise.all(
    variants.map(async (v) => ({
      ...v,
      media: await findVariantMedia(v.id),
    })),
  );

  const media = await findProductMedia(id);
  const descriptionBlocks = await findDescriptionBlocks(id);
  return { ...product, media, descriptionBlocks, variants: variantsWithMedia };
}

export async function findProductBySlug(slug: string) {
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.slug, slug))
    .limit(1);

  return product ?? null;
}

export async function updateProductWithVariants(
  id: string,
  data: Partial<{
    name: string;
    slug: string;
    categoryId: string;
    subcategoryId: string | null;
    description: string;
    sku: string | null;
    brand: string | null;
    grade: string | null;
    capacity: string | null;
    size: string | null;
    specs: Record<string, string>;
    sourceUrl: string | null;
    isActive: boolean;
  }>,
  variants?: { name: string; price: number; stock: number }[],
  media?: MediaInput[],
  descriptionBlocks?: DescriptionBlockInput[],
) {
  return db.transaction(async (tx) => {
    const [product] = await tx
      .update(products)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();

    if (!product) return null;

    let updatedVariants;

    if (variants) {
      await tx
        .delete(productVariants)
        .where(eq(productVariants.productId, id));

      updatedVariants = await tx
        .insert(productVariants)
        .values(variants.map((v) => ({ ...v, productId: id })))
        .returning();
    } else {
      updatedVariants = await tx
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, id));
    }

    return { product, variants: updatedVariants };
  }).then(async (result) => {
    if (!result) return null;

    if (media !== undefined) {
      await replaceProductMedia(id, media);
    }
    if (descriptionBlocks !== undefined) {
      await replaceDescriptionBlocks(id, descriptionBlocks);
    }

    const productMediaList = await findProductMedia(id);
    const blockList = await findDescriptionBlocks(id);
    const variantsWithMedia = await Promise.all(
      result.variants.map(async (v) => ({
        ...v,
        media: await findVariantMedia(v.id),
      })),
    );

    return {
      product: {
        ...result.product,
        media: productMediaList,
        descriptionBlocks: blockList,
      },
      variants: variantsWithMedia,
    };
  });
}

export async function deleteProductById(id: string) {
  const [deleted] = await db
    .delete(products)
    .where(eq(products.id, id))
    .returning({ id: products.id });

  return deleted ?? null;
}

// ─── Variants ───────────────────────────────────────────────

export async function findVariantsByProductId(productId: string) {
  const variants = await db
    .select()
    .from(productVariants)
    .where(eq(productVariants.productId, productId));

  return Promise.all(
    variants.map(async (v) => ({
      ...v,
      media: await findVariantMedia(v.id),
    })),
  );
}

export async function findVariantById(variantId: string) {
  const [row] = await db
    .select()
    .from(productVariants)
    .where(eq(productVariants.id, variantId))
    .limit(1);
  if (!row) return null;
  const media = await findVariantMedia(variantId);
  return { ...row, media };
}

export async function createVariant(
  productId: string,
  data: { name: string; price: number; stock: number },
  media: MediaInput[] = [],
) {
  const [row] = await db
    .insert(productVariants)
    .values({ ...data, productId })
    .returning();

  if (media.length > 0) {
    await replaceVariantMedia(row.id, media);
  }

  const mediaRows = await findVariantMedia(row.id);
  return { ...row, media: mediaRows };
}

export async function updateVariantById(
  variantId: string,
  data: Partial<{ name: string; price: number; stock: number }>,
  media?: MediaInput[],
) {
  const [row] = await db
    .update(productVariants)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(productVariants.id, variantId))
    .returning();

  if (!row) return null;

  if (media !== undefined) {
    await replaceVariantMedia(variantId, media);
  }

  const mediaRows = await findVariantMedia(variantId);
  return { ...row, media: mediaRows };
}

export async function deleteVariantById(variantId: string) {
  const [row] = await db
    .delete(productVariants)
    .where(eq(productVariants.id, variantId))
    .returning({ id: productVariants.id });
  return row ?? null;
}

export async function countVariantsForProduct(productId: string) {
  const rows = await db
    .select({ id: productVariants.id })
    .from(productVariants)
    .where(eq(productVariants.productId, productId));
  return rows.length;
}
