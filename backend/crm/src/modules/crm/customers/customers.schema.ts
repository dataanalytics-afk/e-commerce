import { index, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { employees, users } from "../../common/users/users.schema.js";

export const crmCustomers = pgTable("crm_customers", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerName: varchar("customer_name", { length: 120 }),
  companyName: varchar("company_name", { length: 160 }),
  customerType: varchar("customer_type", { length: 16 }).$type<"normal" | "industry">(),
  address: text("address"),
  contactNumber: varchar("contact_number", { length: 20 }),
  anotherNumber: varchar("another_number", { length: 20 }),
  email: varchar("email", { length: 255 }),
  convertedBy: uuid("converted_by").references(() => employees.userId, { onDelete: "set null" }),
  assignedTo: uuid("assigned_to").references(() => employees.userId, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("crm_customers_created_at_idx").on(t.createdAt), index("crm_customers_converted_by_idx").on(t.convertedBy), index("crm_customers_assigned_to_idx").on(t.assignedTo)]);

export const crmCustomerCalls = pgTable("crm_customer_calls", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => crmCustomers.id),
  outcome: varchar("outcome", { length: 32 }).notNull(),
  purpose: varchar("purpose", { length: 32 }),
  response: text("response"),
  interest: varchar("interest", { length: 32 }),
  nextAction: varchar("next_action", { length: 32 }).notNull(),
  followUpAt: timestamp("follow_up_at", { withTimezone: true }),
  assignedTo: uuid("assigned_to").references(() => employees.userId),
  createdBy: uuid("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  completedBy: uuid("completed_by").references(() => users.id),
}, (t) => [
  index("crm_customer_calls_customer_created_idx").on(t.customerId, t.createdAt, t.id),
  index("crm_customer_calls_open_follow_up_idx").on(t.followUpAt, t.id),
]);
