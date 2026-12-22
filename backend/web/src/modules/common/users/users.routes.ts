import { Router } from "express";
import { authenticate, requirePermission } from "../../../middlewares/auth.middleware.js";
import { createEmployeeController, listUsersController } from "./users.controller.js";

const router = Router();
router.use(authenticate);

// HR can create employees with user:create; admins can also create them with role:manage.
router.get("/", requirePermission("user:read"), listUsersController);
router.post("/", requirePermission("user:create", "role:manage"), createEmployeeController);

export default router;
