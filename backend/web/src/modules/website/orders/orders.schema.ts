import {
  integer,
  boolean,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "../../common/users/users.schema.js";
import { products } from "../products/products.schema.js";
import { productVariants } from "../products/product-variants.schema.js";

export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]);

export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "restrict" }),
  status: orderStatusEnum("status").notNull().default("pending"),
  paymentMethod: varchar("payment_method", { length: 16 }).notNull().default("manual"),
  paymentStatus: varchar("payment_status", { length: 16 }).notNull().default("pending"),
  razorpayOrderId: varchar("razorpay_order_id", { length: 100 }),
  razorpayPaymentId: varchar("razorpay_payment_id", { length: 100 }),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  whatsappOptIn: boolean("whatsapp_opt_in").notNull().default(false),
  /** Total in paise */
  total: integer("total").notNull(),
  couponCode: varchar("coupon_code", { length: 32 }),
  discountTotal: integer("discount_total").notNull().default(0),
  shippingName: varchar("shipping_name", { length: 200 }).notNull(),
  shippingPhone: varchar("shipping_phone", { length: 20 }).notNull(),
  shippingAddress: text("shipping_address").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const razorpayWebhookEvents = pgTable("razorpay_webhook_events", {
  eventId: varchar("event_id", { length: 100 }).primaryKey(),
  receivedAt: timestamp("received_at", { withTimezone: true }).defaultNow().notNull(),
});

export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id, {
    onDelete: "set null",
  }),
  variantId: uuid("variant_id").references(() => productVariants.id, {
    onDelete: "set null",
  }),
  /** Snapshots so history stays correct if product changes */
  productName: varchar("product_name", { length: 200 }).notNull(),
  hsnCode: varchar("hsn_code", { length: 12 }),
  gstRate: integer("gst_rate"),
  variantName: varchar("variant_name", { length: 200 }).notNull(),
  unitPrice: integer("unit_price").notNull(), // paise
  quantity: integer("quantity").notNull(),
  lineTotal: integer("line_total").notNull(), // paise
  lineDiscount: integer("line_discount").notNull().default(0),
});

export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
