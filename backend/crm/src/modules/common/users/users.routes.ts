import { Router } from "express";
import { authenticate, requirePermission } from "../../../middlewares/auth.middleware.js";
import { changeEmployeeRoleController, createEmployeeController, deleteEmployeeController, getEmployeeDetailsController, listUsersController, resetEmployeePasswordController, updateEmployeeDetailsController } from "./users.controller.js";
import { fileAccess, listFilesController, rawEmployeeFile, readFileController, removeFileController, uploadFileController } from "./employee-files.controller.js";

const router = Router();
router.use(authenticate);

// HR can create employees with user:create; admins can also create them with role:manage.
router.get("/", requirePermission("user:read"), listUsersController);
router.post("/", requirePermission("user:create", "role:manage"), createEmployeeController);
router.get("/:id/details", getEmployeeDetailsController);
router.patch("/:id/details", updateEmployeeDetailsController);
router.post("/:id/reset-password", resetEmployeePasswordController);
router.get("/:id/files", fileAccess(false), listFilesController);
router.post("/:id/files/:kind", fileAccess(true), rawEmployeeFile, uploadFileController);
router.get("/:id/files/:fileId", fileAccess(false), readFileController);
router.delete("/:id/files/:fileId", fileAccess(true), removeFileController);
router.patch("/:id/role", requirePermission("user:update", "role:manage"), changeEmployeeRoleController);
router.delete("/:id", requirePermission("user:delete"), requirePermission("role:manage"), deleteEmployeeController);

export default router;
