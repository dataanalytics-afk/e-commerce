import type { RequestHandler } from "express";
import { z } from "zod";
import { validationFailed } from "../../../shared/validation.js";
import { passwordSchema } from "../../../shared/password.js";
import { changeEmployeeRole, createEmployee, listUsersWithRoles } from "./users.service.js";

const createEmployeeSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  employeeCode: z.string().trim().min(1).max(64),
  phone: z.string().trim().min(6).max(20),
  password: passwordSchema,
  roleId: z.uuid(),
});

export const listUsersController: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await listUsersWithRoles() });
};

export const createEmployeeController: RequestHandler = async (req, res) => {
  const parsed = createEmployeeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const employee = await createEmployee(parsed.data, req.user!.id);
  res.status(201).json({ success: true, message: "Employee created", data: employee });
};

export const changeEmployeeRoleController: RequestHandler = async (req, res) => {
  const userId = z.uuid().safeParse(req.params.id);
  const payload = z.object({ roleId: z.uuid() }).strict().safeParse(req.body);
  if (!userId.success) return void res.status(400).json({ success: false, message: "Invalid employee id" });
  if (!payload.success) return void res.status(400).json(validationFailed(payload.error.issues));
  const updated = await changeEmployeeRole(userId.data, payload.data.roleId, req.user!.id);
  res.json({ success: true, message: "Employee role updated", data: updated });
};
