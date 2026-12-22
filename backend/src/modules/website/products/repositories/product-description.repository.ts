import { asc, eq } from "drizzle-orm";
import { db } from "../../../../config/database.js";
import { productDescriptionBlocks } from "../product-description.schema.js";
import type { DescriptionBlockInput } from "../product-description.validator.js";

function toRow(productId: string, block: DescriptionBlockInput, sortOrder: number) {
  const base = {
    productId,
    sortOrder,
    level: null as number | null,
    content: null as string | null,
    items: null as string[] | null,
  };

  switch (block.type) {
    case "heading":
      return { ...base, type: block.type, level: block.level, content: block.content };
    case "paragraph":
    case "note":
      return { ...base, type: block.type, content: block.content };
    case "bullet_list":
    case "numbered_list":
      return { ...base, type: block.type, items: block.items };
    case "divider":
      return { ...base, type: block.type };
  }
}

export async function findDescriptionBlocks(productId: string) {
  return db
    .select()
    .from(productDescriptionBlocks)
    .where(eq(productDescriptionBlocks.productId, productId))
    .orderBy(asc(productDescriptionBlocks.sortOrder));
}

/** Replaces every block for a product, keeping the array order as sortOrder. */
export async function replaceDescriptionBlocks(
  productId: string,
  blocks: DescriptionBlockInput[],
) {
  await db
    .delete(productDescriptionBlocks)
    .where(eq(productDescriptionBlocks.productId, productId));

  if (blocks.length === 0) return [];

  return db
    .insert(productDescriptionBlocks)
    .values(blocks.map((b, i) => toRow(productId, b, i)))
    .returning();
}
