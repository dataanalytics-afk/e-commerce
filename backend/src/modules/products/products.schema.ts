import { index, pgTable, uuid, varchar, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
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
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("products_subcategory_id_idx").on(t.subcategoryId)])

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;