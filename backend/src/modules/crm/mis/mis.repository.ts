import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { misDailySummary, misExpense, misVisitDetails } from "./mis.schema.js";

export type DailySummaryInsert = typeof misDailySummary.$inferInsert;
export type VisitDetailInsert = typeof misVisitDetails.$inferInsert;

export async function findApprovedEmployeeKeys(day: string) {
  const rows = await db
    .select({ k: misDailySummary.employeeKey })
    .from(misDailySummary)
    .where(eq(misDailySummary.workDate, day));
  return rows.map((r) => r.k);
}

export async function saveApprovalSnapshots(
  day: string,
  snapshots: { summary: DailySummaryInsert; visits: VisitDetailInsert[] }[],
) {
  await db.transaction(async (tx) => {
    for (const { summary, visits } of snapshots) {
      await tx
        .insert(misDailySummary)
        .values(summary)
        .onConflictDoUpdate({
          target: [misDailySummary.workDate, misDailySummary.employeeKey],
          set: summary,
        });

      await tx
        .delete(misVisitDetails)
        .where(
          and(
            eq(misVisitDetails.workDate, day),
            eq(misVisitDetails.employeeKey, summary.employeeKey),
          ),
        );

      if (visits.length) {
        await tx.insert(misVisitDetails).values(visits);
      }
    }
  });
}

export async function deleteApprovalSnapshot(day: string, employeeKey: string) {
  await db.transaction(async (tx) => {
    await tx
      .delete(misDailySummary)
      .where(and(eq(misDailySummary.workDate, day), eq(misDailySummary.employeeKey, employeeKey)));
    await tx
      .delete(misVisitDetails)
      .where(and(eq(misVisitDetails.workDate, day), eq(misVisitDetails.employeeKey, employeeKey)));
  });
}

export async function findApprovalsForDay(day: string) {
  return db
    .select({
      key: misDailySummary.employeeKey,
      approvedAt: misDailySummary.approvedAt,
      approvedBy: misDailySummary.approvedBy,
    })
    .from(misDailySummary)
    .where(eq(misDailySummary.workDate, day));
}

export async function findApprovedDatesInRange(from: string, to: string) {
  return db
    .selectDistinct({ d: misDailySummary.workDate })
    .from(misDailySummary)
    .where(and(gte(misDailySummary.workDate, from), lte(misDailySummary.workDate, to)));
}

export async function findActiveExpenseDatesInRange(from: string, to: string) {
  return db
    .selectDistinct({ d: misExpense.workDate })
    .from(misExpense)
    .where(and(eq(misExpense.kind, "entry"), gte(misExpense.workDate, from), lte(misExpense.workDate, to)));
}

export async function findApprovedSummariesInRange(from: string, to: string) {
  return db
    .select()
    .from(misDailySummary)
    .where(and(gte(misDailySummary.workDate, from), lte(misDailySummary.workDate, to)))
    .orderBy(asc(misDailySummary.workDate), asc(misDailySummary.employeeName));
}

export async function findApprovedVisitsInRange(from: string, to: string) {
  return db
    .select()
    .from(misVisitDetails)
    .where(and(gte(misVisitDetails.workDate, from), lte(misVisitDetails.workDate, to)))
    .orderBy(asc(misVisitDetails.workDate), asc(misVisitDetails.employeeName), asc(misVisitDetails.serialNo));
}
