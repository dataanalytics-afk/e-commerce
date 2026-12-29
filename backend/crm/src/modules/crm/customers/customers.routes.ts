import { Router, type RequestHandler } from "express";
import { eq } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { roles } from "../../common/roles/roles.schema.js";
import { authenticate, requirePermission } from "../../../middlewares/auth.middleware.js";
import { createCustomerController, getCustomerController, listCustomersController, updateCustomerController } from "./customers.controller.js";
import { importCustomerController, previewCustomerImportController } from "./customers.import.controller.js";
import { completeCallController, createCallController, listCallsController, listFollowUpsController, listCallAssigneesController, listAssignableEmployeesController } from "./customers.calls.controller.js";

const importAccess: RequestHandler = async (req, res, next) => {
  try {
    if (req.user?.permissions.includes("customer:create")) return next();
    const [role] = await db.select({ name: roles.name }).from(roles).where(eq(roles.id, req.user!.roleId)).limit(1);
    if (role?.name !== "admin") return void res.status(403).json({ success: false, message: "Insufficient permissions" });
    next();
  } catch (error) { next(error); }
};

const router = Router();
router.use(authenticate);
router.get("/", requirePermission("customer:read"), listCustomersController);
router.get("/import/preview", importAccess, previewCustomerImportController);
router.post("/import", importAccess, importCustomerController);
router.get("/follow-ups", requirePermission("customer:read"), listFollowUpsController);
router.get("/assignees", requirePermission("customer:read"), listAssignableEmployeesController);
router.get("/:id/calls", requirePermission("customer:read"), listCallsController);
router.get("/:id/call-assignees", requirePermission("customer:read"), listCallAssigneesController);
router.post("/:id/calls", requirePermission("customer:update"), createCallController);
router.post("/:id/calls/:callId/complete", requirePermission("customer:update"), completeCallController);
router.get("/:id", requirePermission("customer:read"), getCustomerController);
router.post("/", requirePermission("customer:create"), createCustomerController);
router.patch("/:id", requirePermission("customer:update"), updateCustomerController);
export default router;
