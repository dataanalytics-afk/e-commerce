import { pgTable, uuid, timestamp, unique } from "drizzle-orm/pg-core";
import { roles } from "./roles.schema.js";
import { permissions } from "../permissions/permissions.schema.js";


export const rolesPermissions = pgTable("roles_permissions", {
    id: uuid("id").defaultRandom().primaryKey(),
    roleId: uuid("role_id").notNull().references(() => roles.id, { onDelete: "cascade"}),
    permissionId: uuid("permission_id").notNull().references(() => permissions.id, { onDelete: "cascade"}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, 
(t) => [unique().on(t.roleId, t.permissionId)]
);

