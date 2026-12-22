import { pgTable, uuid, varchar, timestamp } from "drizzle-orm/pg-core";


export const permissions = pgTable("permissions", {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 255}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
})


export type Permission = typeof permissions.$inferSelect;
export type NewPermission = typeof permissions.$inferInsert;