import {
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "../../common/users/users.schema.js";

/**
 * MIS tables (replace the Apps Script "Attendance" and "Final Expense" sheets).
 * Every row remembers whether it was written by a sync ("auto") or by a person
 * ("manual"); syncs never overwrite manual values.
 */

export const ATTENDANCE_STATUSES = [
  "Present",
  "Pending",
  "Leave",
  "Week Off",
  "Half Day",
  "Holiday",
  "WFH",
  "Sick Leave",
  "Casual Leave",
  "Paid Leave",
] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const misAttendance = pgTable(
  "mis_attendance",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workDate: date("work_date", { mode: "string" }).notNull(),
    employeeKey: varchar("employee_key", { length: 200 }).notNull(),
    employeeName: varchar("employee_name", { length: 200 }).notNull(),
    team: varchar("team", { length: 100 }),
    workLocation: text("work_location"),
    inTime: varchar("in_time", { length: 20 }),
    inSource: varchar("in_source", { length: 20 }), // trackolap | manual
    outTime: varchar("out_time", { length: 20 }),
    outSource: varchar("out_source", { length: 20 }),
    status: varchar("status", { length: 30 }).notNull().default("Pending"),
    statusSource: varchar("status_source", { length: 10 }).notNull().default("auto"), // auto | manual
    remarks: text("remarks"),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    unique("mis_attendance_date_employee_unique").on(t.workDate, t.employeeKey),
    index("mis_attendance_work_date_idx").on(t.workDate),
  ],
);

export const misExpense = pgTable(
  "mis_expense",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workDate: date("work_date", { mode: "string" }).notNull(),
    employeeKey: varchar("employee_key", { length: 200 }).notNull(),
    employeeName: varchar("employee_name", { length: 200 }).notNull(),
    /** entry = km/amount/visits, leave = absent, blank = cleared by a person */
    kind: varchar("kind", { length: 10 }).notNull().default("entry"),
    distanceM: integer("distance_m").notNull().default(0),
    amountPaise: integer("amount_paise").notNull().default(0),
    visits: integer("visits").notNull().default(0),
    timeRange: varchar("time_range", { length: 60 }),
    source: varchar("source", { length: 10 }).notNull().default("auto"), // auto | manual
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    unique("mis_expense_date_employee_unique").on(t.workDate, t.employeeKey),
    index("mis_expense_work_date_idx").on(t.workDate),
  ],
);

/** One row per scheduled/manual job run; (job, slot) is unique so a slot runs once */
export const misJobRuns = pgTable(
  "mis_job_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    job: varchar("job", { length: 50 }).notNull(),
    slot: varchar("slot", { length: 60 }).notNull(),
    status: varchar("status", { length: 20 }).notNull(), // running | ok | failed | skipped
    detail: jsonb("detail").$type<{ steps?: { name: string; ok: boolean; message: string }[] }>(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [
    unique("mis_job_runs_job_slot_unique").on(t.job, t.slot),
    index("mis_job_runs_started_at_idx").on(t.startedAt),
  ],
);

/** Small dedupe markers survive job-history deletion, so scheduled work runs once. */
export const misJobClaims = pgTable("mis_job_claims", {
  job: varchar("job", { length: 50 }).notNull(),
  slot: varchar("slot", { length: 60 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [primaryKey({ columns: [t.job, t.slot] }), index("mis_job_claims_created_at_idx").on(t.createdAt)]);

/** Admin-editable MIS settings (km rate, schedule hours, …), one row per key */
export const misSettings = pgTable("mis_settings", {
  key: varchar("key", { length: 60 }).primaryKey(),
  value: jsonb("value").notNull(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Approved day per employee (replaces the "Employee Summary" sheet).
 * A snapshot: later changes in Trackolap don't alter an approved day unless
 * it is re-approved.
 */
export const misDailySummary = pgTable(
  "mis_daily_summary",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workDate: date("work_date", { mode: "string" }).notNull(),
    employeeKey: varchar("employee_key", { length: 200 }).notNull(),
    employeeName: varchar("employee_name", { length: 200 }).notNull(),
    employeeIden: varchar("employee_iden", { length: 50 }),
    phone: varchar("phone", { length: 30 }),
    totalVisits: integer("total_visits").notNull().default(0),
    completedVisits: integer("completed_visits").notNull().default(0),
    distanceM: integer("distance_m").notNull().default(0),
    amountPaise: integer("amount_paise").notNull().default(0),
    /** working hours × 10 (one decimal) */
    workingHoursX10: integer("working_hours_x10").notNull().default(0),
    /** average rating × 10 (one decimal) */
    avgRatingX10: integer("avg_rating_x10").notNull().default(0),
    firstIn: varchar("first_in", { length: 20 }),
    lastOut: varchar("last_out", { length: 20 }),
    checkInAddress: text("check_in_address"),
    checkOutAddress: text("check_out_address"),
    approvedBy: uuid("approved_by").references(() => users.id, { onDelete: "set null" }), // null = auto
    approvedAt: timestamp("approved_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    unique("mis_daily_summary_date_employee_unique").on(t.workDate, t.employeeKey),
    index("mis_daily_summary_work_date_idx").on(t.workDate),
  ],
);

/** Visits of an approved day (replaces the "Visit Details" sheet) */
export const misVisitDetails = pgTable(
  "mis_visit_details",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workDate: date("work_date", { mode: "string" }).notNull(),
    employeeKey: varchar("employee_key", { length: 200 }).notNull(),
    employeeName: varchar("employee_name", { length: 200 }).notNull(),
    serialNo: integer("serial_no").notNull(),
    customerName: varchar("customer_name", { length: 300 }),
    customerIden: varchar("customer_iden", { length: 100 }),
    customerMobile: varchar("customer_mobile", { length: 30 }),
    visitType: varchar("visit_type", { length: 200 }),
    status: varchar("status", { length: 40 }),
    startTime: timestamp("start_time", { withTimezone: true }),
    endTime: timestamp("end_time", { withTimezone: true }),
    durationMin: integer("duration_min").notNull().default(0),
    accuracy: varchar("accuracy", { length: 20 }),
    rating: varchar("rating", { length: 10 }),
    remarks: text("remarks"),
    address: text("address"),
  },
  (t) => [index("mis_visit_details_date_employee_idx").on(t.workDate, t.employeeKey)],
);

export type MisAttendance = typeof misAttendance.$inferSelect;
export type MisExpense = typeof misExpense.$inferSelect;
export type MisJobRun = typeof misJobRuns.$inferSelect;
