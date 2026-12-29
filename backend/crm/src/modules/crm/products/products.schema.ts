import { index, pgTable, timestamp, unique, uuid, varchar } from "drizzle-orm/pg-core";

export const crmProducts = pgTable("crm_products", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("crm_products_created_idx").on(t.createdAt, t.id)]);

export const crmProductVariants = pgTable("crm_product_variants", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id").notNull().references(() => crmProducts.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 160 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("crm_product_variants_product_idx").on(t.productId, t.createdAt, t.id), unique("crm_product_variants_name_unique").on(t.productId, t.name)]);
