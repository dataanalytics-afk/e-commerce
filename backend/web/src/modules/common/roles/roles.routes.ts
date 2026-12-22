import { Router } from "express";
import { authenticate, requirePermission } from "../../../middlewares/auth.middleware.js";
import {
  createRoleController,
  listPermissionsController,
  listRolesController,
  updateRolePermissionsController,
} from "./roles.controller.js";

const router = Router();
router.use(authenticate);

// HR can read roles to assign them when creating employees; admin can manage them
router.get("/", requirePermission("user:read", "role:manage"), listRolesController);

// Only admin can view/create roles and change role permissions
router.get("/permissions", requirePermission("permission:manage", "role:manage"), listPermissionsController);
router.post("/", requirePermission("role:manage"), createRoleController);
router.put("/:id/permissions", requirePermission("permission:manage", "role:manage"), updateRolePermissionsController);

export default router;
