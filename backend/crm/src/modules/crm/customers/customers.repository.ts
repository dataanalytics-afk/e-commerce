import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { roles } from "../../common/roles/roles.schema.js";
import { rolesPermissions } from "../../common/roles/roles-permissions.schema.js";
import { permissions } from "../../common/permissions/permissions.schema.js";
import { db } from "../../../config/database.js";
import { employees, users } from "../../common/users/users.schema.js";
import { crmCustomers } from "./customers.schema.js";

export async function findCrmEmployee(userId: string) {
  const [employee] = await db.select({ id: employees.userId }).from(employees)
    .innerJoin(users, eq(users.id, employees.userId))
    .where(and(eq(employees.userId, userId), eq(users.userType, "crm"))).limit(1);
  return employee ?? null;
}

export async function listCallAssignees() {
  return db.selectDistinct({ id: users.id, firstName: users.firstName, lastName: users.lastName })
    .from(employees).innerJoin(users, eq(users.id, employees.userId))
    .innerJoin(roles, eq(roles.id, users.roleId))
    .leftJoin(rolesPermissions, eq(rolesPermissions.roleId, roles.id))
    .leftJoin(permissions, eq(permissions.id, rolesPermissions.permissionId))
    .where(and(eq(users.userType, "crm"), eq(employees.employmentStatus, "active"),
      or(eq(roles.name, "admin"), eq(permissions.name, "customer:read"))))
    .orderBy(asc(users.firstName), asc(users.lastName));
}

export async function findCallAssignee(userId: string) {
  const [assignee] = await db.select({ id: users.id }).from(employees)
    .innerJoin(users, eq(users.id, employees.userId))
    .innerJoin(roles, eq(roles.id, users.roleId))
    .leftJoin(rolesPermissions, eq(rolesPermissions.roleId, roles.id))
    .leftJoin(permissions, eq(permissions.id, rolesPermissions.permissionId))
    .where(and(eq(users.id, userId), eq(users.userType, "crm"), eq(employees.employmentStatus, "active"),
      or(eq(roles.name, "admin"), eq(permissions.name, "customer:read")))).limit(1);
  return assignee ?? null;
}

export async function isCustomerAdmin(userId: string) {
  const [actor] = await db.select({ id: users.id }).from(users)
    .innerJoin(roles, eq(roles.id, users.roleId))
    .where(and(eq(users.id, userId), eq(roles.name, "admin"))).limit(1);
  return !!actor;
}

export async function createCustomer(data: typeof crmCustomers.$inferInsert) {
  const [row] = await db.insert(crmCustomers).values(data).returning();
  return row;
}

export async function listCustomers(limit: number, cursor?: { createdAt: Date; id: string }, search?: string) {
  const pattern = search ? `%${search.replace(/[\\%_]/g, "\\$&")}%` : null;
  return db.select().from(crmCustomers)
    // PostgreSQL stores microseconds, but JS Date drops them. Compare with the
    // cursor row's original timestamp in the database to avoid skipping batch inserts.
    .where(and(
      cursor ? sql`(${crmCustomers.createdAt}, ${crmCustomers.id}) <
        ((SELECT created_at FROM crm_customers WHERE id = ${cursor.id}::uuid), ${cursor.id}::uuid)` : undefined,
      pattern ? or(ilike(crmCustomers.customerName, pattern), ilike(crmCustomers.companyName, pattern)) : undefined,
    ))
    .orderBy(desc(crmCustomers.createdAt), desc(crmCustomers.id)).limit(limit);
}

export async function findCustomer(id: string) {
  const [row] = await db.select().from(crmCustomers).where(eq(crmCustomers.id, id)).limit(1);
  return row ?? null;
}

export async function updateCustomer(
  id: string,
  data: Partial<typeof crmCustomers.$inferInsert>,
  validate: (current: typeof crmCustomers.$inferSelect) => void,
) {
  return db.transaction(async (tx) => {
    const [current] = await tx.select().from(crmCustomers).where(eq(crmCustomers.id, id)).for("update").limit(1);
    if (!current) return null;
    validate(current);
    const [row] = await tx.update(crmCustomers).set({ ...data, updatedAt: new Date() })
      .where(eq(crmCustomers.id, id)).returning();
    return row;
  });
}
