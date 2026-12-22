import {
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { products } from "./products.schema.js";
import { productVariants } from "./product-variants.schema.js";

export const mediaTypeEnum = pgEnum("media_type", ["image", "video"]);

/** Gallery media attached to a product (not a specific variant) */
export const productMedia = pgTable("product_media", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  publicId: varchar("public_id", { length: 255 }).notNull(),
  resourceType: mediaTypeEnum("resource_type").notNull().default("image"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Media attached to a specific variant */
export const variantMedia = pgTable("variant_media", {
  id: uuid("id").defaultRandom().primaryKey(),
  variantId: uuid("variant_id")
    .notNull()
    .references(() => productVariants.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  publicId: varchar("public_id", { length: 255 }).notNull(),
  resourceType: mediaTypeEnum("resource_type").notNull().default("image"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type ProductMedia = typeof productMedia.$inferSelect;
export type VariantMedia = typeof variantMedia.$inferSelect;