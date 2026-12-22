import { Router } from "express";
import { authenticate, requirePermission } from "../../../middlewares/auth.middleware.js";
import {
  approvalStatusController,
  approvalsController,
  approveController,
  attendanceController,
  backfillController,
  dailyReportController,
  expensesController,
  expenseXlsxController,
  getSettingsController,
  jobRunsController,
  repriceController,
  saveExpenseController,
  sendEmailController,
  testEmailController,
  reportTestScheduleController,
  scheduleReportTestController,
  cancelReportTestController,
  clearJobHistoryController,
  deleteJobRunController,
  statusController,
  syncController,
  unapproveController,
  updateAttendanceController,
  updateSettingsController,
  weeklyController,
  weeklyXlsxController,
} from "./controllers/mis.controller.js";
import { cronTickController } from "./controllers/cron.controller.js";

const router = Router();

// External cron (secret header, no user login) — must stay above router.use(authenticate)
router.post("/cron/tick", cronTickController);

router.use(authenticate, requirePermission("mis:read"));

router.get("/status", statusController);
router.get("/daily", dailyReportController);
router.get("/weekly", weeklyController);

router.get("/attendance", attendanceController);
router.patch("/attendance/:id", requirePermission("attendance:update"), updateAttendanceController);

router.get("/expenses", expensesController);
router.put("/expenses", requirePermission("expense:update"), saveExpenseController);

router.get("/approvals", approvalsController);
router.get("/approvals/status", approvalStatusController);
router.post("/approvals", requirePermission("mis:approve"), approveController);
router.delete("/approvals", requirePermission("mis:approve"), unapproveController);

router.get("/reports/expense.xlsx", expenseXlsxController);
router.get("/reports/weekly.xlsx", weeklyXlsxController);
router.post("/reports/email", requirePermission("mis:sync"), sendEmailController);
router.post("/email/test", requirePermission("mis:settings"), testEmailController);
router.get("/email/report-test", requirePermission("mis:settings"), reportTestScheduleController);
router.post("/email/report-test", requirePermission("mis:settings"), scheduleReportTestController);
router.delete("/email/report-test", requirePermission("mis:settings"), cancelReportTestController);

router.post("/sync", requirePermission("mis:sync"), syncController);
router.post("/backfill", requirePermission("mis:sync"), backfillController);
router.get("/jobs", jobRunsController);
router.delete("/jobs", requirePermission("mis:settings"), clearJobHistoryController);
router.delete("/jobs/:id", requirePermission("mis:settings"), deleteJobRunController);

router.get("/settings", getSettingsController);
router.put("/settings", requirePermission("mis:settings"), updateSettingsController);
router.post("/settings/reprice", requirePermission("mis:settings"), repriceController);

export default router;
