import { integer, pgTable, timestamp, uuid, varchar, text } from "drizzle-orm/pg-core";
import { orders } from "./orders.schema.js";

export const shipments = pgTable("shipments", {
  orderId: uuid("order_id").primaryKey().references(() => orders.id, { onDelete: "restrict" }),
  status: varchar("status", { length: 20 }).notNull().default("creating"),
  shiprocketOrderId: integer("shiprocket_order_id"),
  shiprocketShipmentId: integer("shiprocket_shipment_id"),
  awbCode: varchar("awb_code", { length: 60 }),
  providerMessage: text("provider_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
