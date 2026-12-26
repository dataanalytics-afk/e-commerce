import { and, desc, eq, lt, or } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { employees, users } from "../../common/users/users.schema.js";
import { crmCustomers } from "./customers.schema.js";

export async function findCrmEmployee(userId: string) {
  const [employee] = await db.select({ id: employees.userId }).from(employees)
    .innerJoin(users, eq(users.id, employees.userId))
    .where(and(eq(employees.userId, userId), eq(users.userType, "crm"))).limit(1);
  return employee ?? null;
}

export async function createCustomer(data: typeof crmCustomers.$inferInsert) {
  const [row] = await db.insert(crmCustomers).values(data).returning();
  return row;
}

export async function listCustomers(limit: number, cursor?: { createdAt: Date; id: string }) {
  return db.select().from(crmCustomers)
    .where(cursor ? or(lt(crmCustomers.createdAt, cursor.createdAt),
      and(eq(crmCustomers.createdAt, cursor.createdAt), lt(crmCustomers.id, cursor.id))) : undefined)
    .orderBy(desc(crmCustomers.createdAt), desc(crmCustomers.id)).limit(limit);
}

export async function findCustomer(id: string) {
  const [row] = await db.select().from(crmCustomers).where(eq(crmCustomers.id, id)).limit(1);
  return row ?? null;
}

export async function updateCustomer(id: string, data: Partial<typeof crmCustomers.$inferInsert>) {
  const [row] = await db.update(crmCustomers).set({ ...data, updatedAt: new Date() })
    .where(eq(crmCustomers.id, id)).returning();
  return row ?? null;
}
