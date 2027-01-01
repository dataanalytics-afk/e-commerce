import { date, decimal, index, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { employees, users } from "../../common/users/users.schema.js";
import { crmProducts, crmProductVariants } from "../products/products.schema.js";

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
  productId: uuid("product_id").references(() => crmProducts.id, { onDelete: "set null" }),
  variantId: uuid("variant_id").references(() => crmProductVariants.id, { onDelete: "set null" }),
  accountantVerifiedAt: timestamp("accountant_verified_at", { withTimezone: true }),
  accountantVerifiedBy: uuid("accountant_verified_by").references(() => users.id, { onDelete: "set null" }),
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

export const crmCallAccountLaterPayments = pgTable("crm_call_account_later_payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  callId: uuid("call_id").notNull().references(() => crmCustomerCalls.id, { onDelete: "cascade" }),
  amount: decimal("amount", { precision: 18, scale: 2 }).notNull(),
  paidOn: date("paid_on").notNull(),
  reference: varchar("reference", { length: 120 }),
  note: varchar("note", { length: 500 }),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("crm_account_later_payments_call_idx").on(t.callId, t.createdAt, t.id)]);

export const crmCallAccountOrderDetails = pgTable("crm_call_account_order_details", {
  callId: uuid("call_id").primaryKey().references(() => crmCustomerCalls.id, { onDelete: "cascade" }),
  paymentTerms: varchar("payment_terms", { length: 500 }),
  dispatchDate: date("dispatch_date"),
  status: varchar("status", { length: 120 }),
  orderValue: decimal("order_value", { precision: 18, scale: 2 }),
  previousPendingPayment: decimal("previous_pending_payment", { precision: 18, scale: 2 }),
  paymentReceivedAtDelivery: decimal("payment_received_at_delivery", { precision: 18, scale: 2 }),
  paymentDate: date("payment_date"),
  paymentReceived: decimal("payment_received", { precision: 18, scale: 2 }),
  newOutstanding: decimal("new_outstanding", { precision: 18, scale: 2 }),
  updatedPaymentTerms: varchar("updated_payment_terms", { length: 500 }),
  approval: varchar("approval", { length: 500 }),
  stockAvailable: varchar("stock_available", { length: 500 }),
  reviewStatus: varchar("review_status", { length: 16 }).$type<"draft" | "completed">().notNull().default("draft"),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  completedBy: uuid("completed_by").references(() => users.id, { onDelete: "set null" }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});
