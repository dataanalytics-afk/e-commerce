import { index, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { employees } from "../../common/users/users.schema.js";

export const crmCustomers = pgTable("crm_customers", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerName: varchar("customer_name", { length: 120 }).notNull(),
  companyName: varchar("company_name", { length: 160 }).notNull(),
  address: text("address").notNull(),
  contactNumber: varchar("contact_number", { length: 20 }).notNull(),
  anotherNumber: varchar("another_number", { length: 20 }),
  email: varchar("email", { length: 255 }),
  convertedBy: uuid("converted_by").references(() => employees.userId, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("crm_customers_created_at_idx").on(t.createdAt), index("crm_customers_converted_by_idx").on(t.convertedBy)]);
