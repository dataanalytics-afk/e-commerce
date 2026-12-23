import { Router, type RequestHandler } from "express";
import { eq } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { users } from "../users/users.schema.js";
import { roles } from "./roles.schema.js";
import { authenticate, requirePermission } from "../../../middlewares/auth.middleware.js";
import {
  createRoleController,
  listPermissionsController,
  listRolesController,
  updateRolePermissionsController,
} from "./roles.controller.js";

const router = Router();
const adminOnly: RequestHandler = async (req, res, next) => {
  try {
    const [account] = await db.select({ role: roles.name }).from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.id, req.user!.id)).limit(1);
    if (account?.role !== "admin") return void res.status(403).json({ success: false, message: "Administrator access required" });
    next();
  } catch (error) { next(error); }
};
router.use(authenticate);

// HR can read roles to assign them when creating employees; admin can manage them
router.get("/", requirePermission("user:read", "role:manage"), listRolesController);

// Only admin can view/create roles and change role permissions
router.get("/permissions", requirePermission("permission:manage", "role:manage"), adminOnly, listPermissionsController);
router.post("/", requirePermission("role:manage"), adminOnly, createRoleController);
router.put("/:id/permissions", requirePermission("permission:manage", "role:manage"), adminOnly, updateRolePermissionsController);

export default router;
