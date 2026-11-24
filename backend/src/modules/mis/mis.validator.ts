import { z } from "zod";
import { isValidDay } from "./mis.dates.js";
import { ATTENDANCE_STATUSES } from "./mis.schema.js";

const day = z.string().refine(isValidDay, "Date must be yyyy-MM-dd");
const optText = (max: number) => z.string().trim().max(max).nullable().optional();
const timeText = z
  .string()
  .trim()
  .max(20)
  .refine((v) => v === "" || /^\d{1,2}:\d{2}\s?(AM|PM|am|pm)?$/.test(v), "Time must look like 09:30 AM")
  .nullable()
  .optional();

export const dateQuerySchema = z.object({
  date: day,
  force: z
    .string()
    .optional()
    .transform((v) => v === "1" || v === "true"),
});

export const rangeQuerySchema = z.object({ from: day, to: day });

export const syncSchema = z.object({
  date: day,
  /** true = day is over: employees without activity become Leave */
  closed: z.boolean().default(false),
});

export const attendanceUpdateSchema = z
  .object({
    team: optText(100),
    workLocation: optText(500),
    inTime: timeText,
    outTime: timeText,
    status: z.enum(ATTENDANCE_STATUSES).optional(),
    remarks: optText(1000),
    revertStatusToAuto: z.boolean().optional(),
  })
  .strict();

export const expenseSaveSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("entry"),
    date: day,
    employeeKey: z.string().trim().min(1).max(200),
    employeeName: z.string().trim().min(1).max(200),
    km: z.number().min(0).max(2000),
    amount: z.number().min(0).max(100000),
    visits: z.number().int().min(0).max(500).default(0),
    timeRange: z.string().trim().max(40).nullable().optional(),
  }),
  ...(["leave", "clear", "auto"] as const).map((mode) =>
    z.object({
      mode: z.literal(mode),
      date: day,
      employeeKey: z.string().trim().min(1).max(200),
      employeeName: z.string().trim().min(1).max(200),
    }),
  ),
]);

export const backfillSchema = z.object({ from: day, to: day });

const hour = z.number().int().min(0).max(23);
const minute = z.number().int().min(0).max(59);
const recipients = z.array(z.string().trim().max(200)).max(20);
export const settingsUpdateSchema = z
  .object({
    kmRate: z.number().positive().max(100),
    hourlyFrom: hour,
    hourlyTo: hour,
    closeHour: hour,
    morningHour: hour,
    morningMinute: minute,
    weeklyOffDay: z.number().int().min(0).max(6),
    weeklyHour: hour,
    weeklyMinute: minute,
    autoApproveAtClose: z.boolean(),
    sendDailyMisEmail: z.boolean(),
    sendWeeklyEmails: z.boolean(),
    misRecipients: recipients,
    weeklyRecipients: recipients,
    expenseRecipients: recipients,
    alertRecipients: recipients,
    spDailyTarget: z.number().int().min(1).max(200),
    spMonthlyNewTarget: z.number().int().min(0).max(1000),
    spInactiveDays: z.number().int().min(1).max(365),
    spConversionWindowDays: z.number().int().min(0).max(90),
    sendDailyPerformanceEmail: z.boolean(),
    sendMonthlyPerformanceEmail: z.boolean(),
    performanceRecipients: recipients,
  })
  .partial()
  .strict();

export const repriceSchema = z.object({ from: day });

export const approveSchema = z.object({
  date: day,
  /** omit = approve everyone with activity that day */
  employeeKeys: z.array(z.string().trim().min(1).max(200)).max(200).optional(),
});

export const unapproveSchema = z.object({ date: day, employeeKey: z.string().trim().min(1).max(200) });

export const weeklyQuerySchema = z.object({
  date: day,
  force: z
    .string()
    .optional()
    .transform((v) => v === "1" || v === "true"),
});

export const sendEmailSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("daily"), date: day }),
  z.object({ kind: z.literal("expense"), from: day, to: day }),
  z.object({ kind: z.literal("weekly"), from: day, to: day }),
]);

export const testEmailSchema = z.object({ to: z.email().max(200) });
export const scheduleReportTestSchema = z.object({ to: z.email().max(200), runAt: z.iso.datetime({ offset: true }) });
export const jobRunIdSchema = z.uuid();

export function validationFailed(issues: { path: PropertyKey[]; message: string }[]) {
  return {
    success: false as const,
    message: "Validation failed",
    errors: issues.map((i) => ({ field: i.path.join("."), message: i.message })),
  };
}
