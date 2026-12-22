import type { RequestHandler } from "express";
import { z } from "zod";
import { validationFailed } from "../../../shared/validation.js";
import {
  createRoleWithPermissions,
  listAllPermissions,
  listRolesWithPermissions,
  replaceRolePermissions,
} from "./roles.service.js";

const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(50).regex(/^[a-z0-9_-]+$/i, "Use letters, numbers, - or _"),
  permissions: z.array(z.string().trim().min(1)).default([]),
});

const updatePermissionsSchema = z.object({
  permissions: z.array(z.string().trim().min(1)),
});

export const listRolesController: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await listRolesWithPermissions() });
};

export const listPermissionsController: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await listAllPermissions() });
};

export const createRoleController: RequestHandler = async (req, res) => {
  const parsed = createRoleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const role = await createRoleWithPermissions(parsed.data.name, parsed.data.permissions);
  res.status(201).json({ success: true, message: "Role created", data: role });
};

export const updateRolePermissionsController: RequestHandler = async (req, res) => {
  const roleId = String(req.params.id);
  if (!z.uuid().safeParse(roleId).success) {
    res.status(400).json({ success: false, message: "Invalid role id" });
    return;
  }
  const parsed = updatePermissionsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(validationFailed(parsed.error.issues));
    return;
  }
  const updated = await replaceRolePermissions(roleId, parsed.data.permissions);
  res.json({ success: true, message: "Role permissions updated", data: updated });
};
