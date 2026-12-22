import { integer, pgTable, timestamp, uuid, varchar, text, uniqueIndex } from "drizzle-orm/pg-core";
import { orders } from "./orders.schema.js";

export const orderNotifications = pgTable("order_notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  eventKey: varchar("event_key", { length: 30 }).notNull(),
  channel: varchar("channel", { length: 12 }).notNull(),
  status: varchar("status", { length: 12 }).notNull().default("pending"),
  attempts: integer("attempts").notNull().default(0),
  attemptedAt: timestamp("attempted_at", { withTimezone: true }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [uniqueIndex("order_notification_unique").on(table.orderId, table.eventKey, table.channel)]);
