import { Router } from "express";
import { authenticate, requirePermission } from "../../../middlewares/auth.middleware.js";
import {
  customerVisitDetailsController,
  customerVisitsController,
  googleCallbackController,
  googleConnectController,
  googleStatusController,
  industrialLalitController,
  industrialTabController,
  industrialTabsController,
  mittalDashboardController,
  mittalTabController,
  mittalTabsController,
  salesPerformanceController,
  salesStatusController,
  sendPerformanceEmailController,
} from "./sales.controller.js";

const router = Router();

// Google's callback has no CRM bearer token. A short-lived, single-use state
// created by an authenticated admin request authorizes only this callback.
router.get("/google/callback", googleCallbackController);

router.use(authenticate, requirePermission("sales:read"));

router.get("/google/status", requirePermission("mis:settings"), googleStatusController);
router.post("/google/connect", requirePermission("mis:settings"), googleConnectController);

router.get("/status", salesStatusController);

router.get("/mittal/tabs", mittalTabsController);
router.get("/mittal/tab", mittalTabController);
router.get("/mittal", mittalDashboardController);

router.get("/industrial/tabs", industrialTabsController);
router.get("/industrial", industrialTabController);
router.get("/industrial-lalit", industrialLalitController);

router.get("/performance", salesPerformanceController);
router.post("/performance/email", requirePermission("mis:sync"), sendPerformanceEmailController);

router.get("/customer-visits", customerVisitsController);
router.get("/customer-visits/:key", customerVisitDetailsController);

export default router;
