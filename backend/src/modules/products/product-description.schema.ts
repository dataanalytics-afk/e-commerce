import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { products } from "./products.schema.js";

export const descriptionBlockTypeEnum = pgEnum("description_block_type", [
  "heading",
  "paragraph",
  "bullet_list",
  "numbered_list",
  "note",
  "divider",
]);

/**
 * One block of a product's rich description. Blocks are rendered in
 * `sortOrder` order. Which columns are used depends on `type`:
 *   heading        -> level, content
 *   paragraph      -> content
 *   bullet_list    -> items
 *   numbered_list  -> items
 *   note           -> content  (callout box)
 *   divider        -> (none)
 */
export const productDescriptionBlocks = pgTable(
  "product_description_blocks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    type: descriptionBlockTypeEnum("type").notNull(),
    level: integer("level"),
    content: text("content"),
    items: jsonb("items").$type<string[]>(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("product_description_blocks_product_id_idx").on(t.productId)],
);

export type ProductDescriptionBlock = typeof productDescriptionBlocks.$inferSelect;
