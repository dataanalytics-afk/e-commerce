import { and, asc, desc, eq, gt, isNotNull, isNull, lt, or } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { crmCustomerCalls, crmCustomers } from "./customers.schema.js";

export async function insertCall(data: typeof crmCustomerCalls.$inferInsert) {
  const [row] = await db.insert(crmCustomerCalls).values(data).returning();
  return row;
}

export async function findCalls(customerId: string, limit: number, cursor?: { createdAt: Date; id: string }) {
  return db.select().from(crmCustomerCalls).where(and(eq(crmCustomerCalls.customerId, customerId),
    cursor ? or(lt(crmCustomerCalls.createdAt, cursor.createdAt),
      and(eq(crmCustomerCalls.createdAt, cursor.createdAt), lt(crmCustomerCalls.id, cursor.id))) : undefined))
    .orderBy(desc(crmCustomerCalls.createdAt), desc(crmCustomerCalls.id)).limit(limit);
}

export async function findFollowUps(limit: number, cursor?: { followUpAt: Date; id: string }, assignedTo?: string) {
  return db.select({ call: crmCustomerCalls, customer: crmCustomers }).from(crmCustomerCalls)
    .innerJoin(crmCustomers, eq(crmCustomerCalls.customerId, crmCustomers.id))
    .where(and(isNotNull(crmCustomerCalls.followUpAt), isNull(crmCustomerCalls.completedAt),
      assignedTo ? eq(crmCustomerCalls.assignedTo, assignedTo) : undefined,
      cursor ? or(gt(crmCustomerCalls.followUpAt, cursor.followUpAt),
        and(eq(crmCustomerCalls.followUpAt, cursor.followUpAt), gt(crmCustomerCalls.id, cursor.id))) : undefined))
    .orderBy(asc(crmCustomerCalls.followUpAt), asc(crmCustomerCalls.id)).limit(limit);
}

export async function completeCall(customerId: string, callId: string, actorId: string, isAdmin: boolean) {
  const [row] = await db.update(crmCustomerCalls)
    .set({ completedAt: new Date(), completedBy: actorId })
    .where(and(eq(crmCustomerCalls.id, callId), eq(crmCustomerCalls.customerId, customerId),
      isNotNull(crmCustomerCalls.followUpAt), isNull(crmCustomerCalls.completedAt),
            isAdmin ? undefined : eq(crmCustomerCalls.assignedTo, actorId))).returning();
  return row ?? null;
}
