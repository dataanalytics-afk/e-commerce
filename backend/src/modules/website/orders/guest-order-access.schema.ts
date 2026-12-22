import { pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { orders } from "./orders.schema.js";

/** Guest contact and order access are kept separate from ordinary order responses. */
export const guestOrderAccess = pgTable("guest_order_access", {
  orderId: uuid("order_id").primaryKey().references(() => orders.id, { onDelete: "cascade" }),
  email: varchar("email", { length: 200 }).notNull(),
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
