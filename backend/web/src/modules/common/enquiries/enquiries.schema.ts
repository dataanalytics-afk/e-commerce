import { index, integer, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "../users/users.schema.js";

/** Bulk / dealership / white-label enquiries from the website, handled in the CRM */
export const ENQUIRY_TYPES = ["bulk", "dealership", "white_label", "export", "product", "other"] as const;
export const ENQUIRY_STATUSES = ["new", "contacted", "quoted", "won", "lost"] as const;

export const enquiries = pgTable(
  "enquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    type: varchar("type", { length: 20 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    company: varchar("company", { length: 160 }),
    phone: varchar("phone", { length: 20 }).notNull(),
    email: varchar("email", { length: 200 }),
    city: varchar("city", { length: 100 }),
    product: varchar("product", { length: 200 }),
    quantity: varchar("quantity", { length: 100 }),
    message: text("message"),
    source: varchar("source", { length: 60 }), // page it came from
    status: varchar("status", { length: 20 }).notNull().default("new"),
    notes: text("notes"),
    /** times this phone sent an enquiry within 24h (spam signal) */
    repeatCount: integer("repeat_count").notNull().default(0),
    /** expected order value in rupees (CRM pipeline) */
    dealValue: integer("deal_value"),
    /** next follow-up reminder (CRM pipeline) */
    followUpAt: timestamp("follow_up_at", { withTimezone: true }),
    handledBy: uuid("handled_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("enquiries_created_at_idx").on(t.createdAt), index("enquiries_status_idx").on(t.status)],
);

export type Enquiry = typeof enquiries.$inferSelect;
