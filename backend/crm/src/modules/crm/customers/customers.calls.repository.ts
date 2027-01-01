import { and, asc, desc, eq, gt, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { crmCallAccountLaterPayments, crmCallAccountOrderDetails, crmCustomerCalls, crmCustomers } from "./customers.schema.js";
import { crmProducts, crmProductVariants } from "../products/products.schema.js";
import { assertFinancialPatchAllowed, currentOutstanding, outstandingForPatch } from "./customers.calls.outstanding.js";
import { AppError } from "../../../shared/errors.js";

export async function findProductSelection(productId: string, variantId?: string | null) {
  const [row] = await db.select({ id: crmProducts.id }).from(crmProducts)
    .leftJoin(crmProductVariants, and(eq(crmProductVariants.productId, crmProducts.id), eq(crmProductVariants.id, variantId ?? "00000000-0000-0000-0000-000000000000")))
    .where(and(eq(crmProducts.id, productId), variantId ? isNotNull(crmProductVariants.id) : undefined)).limit(1);
  return !!row;
}

export async function verifyPaymentCall(customerId: string, callId: string, actorId: string) {
  const [row] = await db.update(crmCustomerCalls).set({ accountantVerifiedAt: new Date(), accountantVerifiedBy: actorId })
    .where(and(eq(crmCustomerCalls.id, callId), eq(crmCustomerCalls.customerId, customerId),
      eq(crmCustomerCalls.purpose, "payment"), isNull(crmCustomerCalls.accountantVerifiedAt))).returning();
  return row ?? null;
}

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

export async function paymentReviewSummary(now = new Date()) {
  const laterTotal = sql`(select coalesce(sum(p.amount), 0) from crm_call_account_later_payments p where p.call_id = ${crmCustomerCalls.id})`;
  const balance = sql`${crmCallAccountOrderDetails.newOutstanding} - ${laterTotal}`;
  const [counts] = await db.select({
    newLast7Days: sql<number>`count(*) filter (where ${crmCustomerCalls.createdAt} >= ${new Date(now.getTime() - 7 * 86400000)} and ${crmCustomerCalls.createdAt} <= ${now})::int`,
    unreviewed: sql<number>`count(*) filter (where ${crmCallAccountOrderDetails.callId} is null)::int`,
    drafts: sql<number>`count(*) filter (where ${crmCallAccountOrderDetails.reviewStatus} = 'draft')::int`,
    completed: sql<number>`count(*) filter (where ${crmCallAccountOrderDetails.reviewStatus} = 'completed')::int`,
    outstanding: sql<number>`count(*) filter (where ${balance} > 0)::int`,
    settled: sql<number>`count(*) filter (where ${balance} <= 0)::int`,
    unknown: sql<number>`count(*) filter (where ${crmCallAccountOrderDetails.newOutstanding} is null)::int`,
  }).from(crmCustomerCalls)
    .leftJoin(crmCallAccountOrderDetails, eq(crmCallAccountOrderDetails.callId, crmCustomerCalls.id))
    .where(and(eq(crmCustomerCalls.purpose, "product_requirement"),
      or(eq(crmCustomerCalls.outcome, "connected"), eq(crmCustomerCalls.outcome, "callback_requested"))));
  return counts;
}

export async function findPaymentReviews(limit: number, cursor?: { createdAt: Date; id: string }, status?: "unreviewed" | "draft" | "savedDraft" | "completed", paymentDue?: "due" | "settled" | "unknown") {
  const laterTotal = sql<string>`(select coalesce(sum(p.amount), 0) from crm_call_account_later_payments p where p.call_id = ${crmCustomerCalls.id})`;
  const balance = sql`${crmCallAccountOrderDetails.newOutstanding} - ${laterTotal}`;
  const rows = await db.select({ call: crmCustomerCalls, customer: { id: crmCustomers.id, customerName: crmCustomers.customerName }, accountsDetails: crmCallAccountOrderDetails, laterTotal })
    .from(crmCustomerCalls).innerJoin(crmCustomers, eq(crmCustomerCalls.customerId, crmCustomers.id))
    .leftJoin(crmCallAccountOrderDetails, eq(crmCallAccountOrderDetails.callId, crmCustomerCalls.id))
    .where(and(eq(crmCustomerCalls.purpose, "product_requirement"),
      or(eq(crmCustomerCalls.outcome, "connected"), eq(crmCustomerCalls.outcome, "callback_requested")),
      status === "completed" ? eq(crmCallAccountOrderDetails.reviewStatus, "completed") : status === "savedDraft" ? eq(crmCallAccountOrderDetails.reviewStatus, "draft") : status === "unreviewed" ? isNull(crmCallAccountOrderDetails.callId) : status === "draft" ? or(isNull(crmCallAccountOrderDetails.callId), eq(crmCallAccountOrderDetails.reviewStatus, "draft")) : undefined,
      paymentDue === "unknown" ? isNull(crmCallAccountOrderDetails.newOutstanding)
        : paymentDue === "due" ? sql`${balance} > 0` : paymentDue === "settled" ? sql`${balance} <= 0` : undefined,
      cursor ? or(lt(crmCustomerCalls.createdAt, cursor.createdAt),
        and(eq(crmCustomerCalls.createdAt, cursor.createdAt), lt(crmCustomerCalls.id, cursor.id))) : undefined))
    .orderBy(desc(crmCustomerCalls.createdAt), desc(crmCustomerCalls.id)).limit(limit);
  if (!rows.length) return [];
  const payments = await db.select().from(crmCallAccountLaterPayments)
    .where(inArray(crmCallAccountLaterPayments.callId, rows.map((row) => row.call.id)))
    .orderBy(asc(crmCallAccountLaterPayments.createdAt), asc(crmCallAccountLaterPayments.id));
  const byCall = new Map<string, typeof payments>();
  for (const payment of payments) {
    const group = byCall.get(payment.callId) ?? [];
    group.push(payment);
    byCall.set(payment.callId, group);
  }
  return rows.map(({ laterTotal, ...row }) => ({ ...row, payments: byCall.get(row.call.id) ?? [],
    currentOutstanding: currentOutstanding(row.accountsDetails?.newOutstanding ?? null, laterTotal) }));
}

export async function appendLaterPayment(customerId: string, callId: string, actorId: string, input: { amount: string; paidOn: string; reference?: string; note?: string }) {
  return db.transaction(async (tx) => {
    const [call] = await tx.select({ id: crmCustomerCalls.id }).from(crmCustomerCalls)
      .where(and(eq(crmCustomerCalls.id, callId), eq(crmCustomerCalls.customerId, customerId),
        eq(crmCustomerCalls.purpose, "product_requirement"),
        or(eq(crmCustomerCalls.outcome, "connected"), eq(crmCustomerCalls.outcome, "callback_requested")))).for("update").limit(1);
    if (!call) throw new AppError("Eligible product requirement call not found", 404);
    const [details] = await tx.select({ orderValue: crmCallAccountOrderDetails.orderValue }).from(crmCallAccountOrderDetails)
      .where(eq(crmCallAccountOrderDetails.callId, callId)).limit(1);
    if (details?.orderValue == null) throw new AppError("Order value is required before later payments", 400);
    const [payment] = await tx.insert(crmCallAccountLaterPayments).values({ callId, createdBy: actorId, ...input }).returning();
    return payment;
  });
}

export async function saveAccountOrderDetails(customerId: string, callId: string, actorId: string, input: Partial<typeof crmCallAccountOrderDetails.$inferInsert>) {
  return db.transaction(async (tx) => {
    const [call] = await tx.select({ id: crmCustomerCalls.id }).from(crmCustomerCalls)
      .where(and(eq(crmCustomerCalls.id, callId), eq(crmCustomerCalls.customerId, customerId),
        eq(crmCustomerCalls.purpose, "product_requirement"),
        or(eq(crmCustomerCalls.outcome, "connected"), eq(crmCustomerCalls.outcome, "callback_requested")))).for("update").limit(1);
    if (!call) return null;
    const [current] = await tx.select().from(crmCallAccountOrderDetails)
      .where(eq(crmCallAccountOrderDetails.callId, callId)).limit(1);
    const [laterPayment] = await tx.select({ id: crmCallAccountLaterPayments.id }).from(crmCallAccountLaterPayments)
      .where(eq(crmCallAccountLaterPayments.callId, callId)).limit(1);
    assertFinancialPatchAllowed(current, input, !!laterPayment);
    const merged = { ...current, ...input };
    if (merged.reviewStatus === "completed" && merged.orderValue == null) {
      throw new AppError("Order value is required to complete the review", 400);
    }
    const newOutstanding = outstandingForPatch(current, input);
    const now = new Date();
    const [row] = await tx.insert(crmCallAccountOrderDetails).values({
      callId, ...input, newOutstanding, updatedBy: actorId, updatedAt: now,
      completedBy: input.reviewStatus === "completed" ? actorId : null,
      completedAt: input.reviewStatus === "completed" ? now : null,
    }).onConflictDoUpdate({ target: crmCallAccountOrderDetails.callId, set: {
      ...input, newOutstanding, updatedBy: actorId, updatedAt: now,
      ...(input.reviewStatus === "completed" ? { completedBy: actorId, completedAt: now } : {}),
      ...(input.reviewStatus === "draft" ? { completedBy: null, completedAt: null } : {}),
    } }).returning();
    return row;
  });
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
