import type { RequestHandler } from "express";
import { z } from "zod";
import { validationFailed } from "../../../shared/validation.js";
import { createEmployeeSchema, resetPasswordSchema, updateEmployeeSchema } from "./employee-details.validator.js";
import { changeEmployeeRole, createEmployee, employeeManager, getEmployeeDetails, listUsersWithRoles, permanentlyDeleteEmployee, resetEmployeePassword, updateEmployeeDetails } from "./users.service.js";


export const deleteEmployeeController: RequestHandler = async (req, res) => {
  const id = z.uuid().safeParse(req.params.id);
  if (!id.success) return void res.status(400).json({ success: false, message: "Invalid employee id" });
  await permanentlyDeleteEmployee(id.data, req.user!.id);
  res.status(204).end();
};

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

export const getEmployeeDetailsController: RequestHandler = async (req, res) => {
  const id = z.uuid().safeParse(req.params.id);
  if (!id.success) return void res.status(400).json({ success: false, message: "Invalid employee id" });
  if (req.user!.id !== id.data) await employeeManager(req.user!.id);
  res.setHeader("Cache-Control", "no-store");
  res.json({ success: true, data: await getEmployeeDetails(id.data) });
};

export const updateEmployeeDetailsController: RequestHandler = async (req, res) => {
  const id = z.uuid().safeParse(req.params.id);
  const payload = updateEmployeeSchema.safeParse(req.body);
  if (!id.success) return void res.status(400).json({ success: false, message: "Invalid employee id" });
  if (!payload.success) return void res.status(400).json(validationFailed(payload.error.issues));
  res.setHeader("Cache-Control", "no-store");
  res.json({ success: true, data: await updateEmployeeDetails(id.data, payload.data, req.user!.id) });
};

export const resetEmployeePasswordController: RequestHandler = async (req, res) => {
  const id = z.uuid().safeParse(req.params.id);
  const payload = resetPasswordSchema.safeParse(req.body);
  if (!id.success) return void res.status(400).json({ success: false, message: "Invalid employee id" });
  if (!payload.success) return void res.status(400).json(validationFailed(payload.error.issues));
  await resetEmployeePassword(id.data, payload.data.password, req.user!.id);
  res.json({ success: true, message: "Password reset. Employee must sign in again." });
};

export const changeEmployeeRoleController: RequestHandler = async (req, res) => {
  const userId = z.uuid().safeParse(req.params.id);
  const payload = z.object({ roleId: z.uuid() }).strict().safeParse(req.body);
  if (!userId.success) return void res.status(400).json({ success: false, message: "Invalid employee id" });
  if (!payload.success) return void res.status(400).json(validationFailed(payload.error.issues));
  const updated = await changeEmployeeRole(userId.data, payload.data.roleId, req.user!.id);
  res.json({ success: true, message: "Employee role updated", data: updated });
};
