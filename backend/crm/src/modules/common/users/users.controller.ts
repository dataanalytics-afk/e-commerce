import type { RequestHandler } from "express";
import { z } from "zod";
import { validationFailed } from "../../../shared/validation.js";
import { createEmployee, listUsersWithRoles } from "./users.service.js";

const createEmployeeSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  employeeCode: z.string().trim().min(1).max(64),
  phone: z.string().trim().min(6).max(20),
  password: z.string().min(8).max(100),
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
  const employee = await createEmployee(parsed.data, req.user?.permissions ?? []);
  res.status(201).json({ success: true, message: "Employee created", data: employee });
};
