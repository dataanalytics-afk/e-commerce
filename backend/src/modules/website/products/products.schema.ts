import { index, uniqueIndex, pgTable, uuid, varchar, text, boolean, timestamp, jsonb, integer } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { categories } from "../categories/categories.schema.js";
import { subcategories } from "../subcategories/subcategories.schema.js";


export const products = pgTable("products", {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 200 }).notNull().unique(),
    categoryId: uuid("category_id").notNull().references(() => 
        categories.id
    ),
    subcategoryId: uuid("subcategory_id").references(() => subcategories.id, {
        onDelete: "set null",
    }),
    description: text("description").notNull(),
    sku: varchar("sku", { length: 100 }),
    hsnCode: varchar("hsn_code", { length: 12 }),
    gstRate: integer("gst_rate"),
    brand: varchar("brand", { length: 100 }),
    grade: varchar("grade", { length: 100 }),
    capacity: varchar("capacity", { length: 100 }),
    size: varchar("size", { length: 100 }),
    specs: jsonb("specs").$type<Record<string, string>>().default({}).notNull(),
    sourceUrl: text("source_url"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("products_subcategory_id_idx").on(t.subcategoryId), uniqueIndex("products_sku_unique").on(t.sku).where(sql`${t.sku} IS NOT NULL`)])

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
