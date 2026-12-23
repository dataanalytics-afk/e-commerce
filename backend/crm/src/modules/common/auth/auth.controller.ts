import type { RequestHandler } from "express";
import { z } from "zod";
import { passwordSchema } from "../../../shared/password.js";

import {
  loginSchema,
  logoutSchema,
  refreshSchema,

} from "./auth.validator.js";
import {
  getMe,
  login,
  changeAdminPassword,
  logout,
  logoutAll,
  refresh,

} from "./auth.service.js";

function validationError(issues: { path: PropertyKey[]; message: string }[]) {
  return {
    success: false as const,
    message: "Validation failed",
    errors: issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  };
}


export const loginController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json(validationError(parsed.error.issues));
      return;
    }

    const result = await login(parsed.data, req.headers["user-agent"]);

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const refreshController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = refreshSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json(validationError(parsed.error.issues));
      return;
    }

    const result = await refresh(
      parsed.data.refreshToken,
      req.headers["user-agent"],
    );

    res.status(200).json({
      success: true,
      message: "Token refreshed",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const logoutController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = logoutSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json(validationError(parsed.error.issues));
      return;
    }

    await logout(parsed.data.refreshToken);

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
};

/** Requires authenticate middleware — current user + permission names (used by the CRM) */
export const meController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }
    const user = await getMe(req.user.id);
    res.status(200).json({
      success: true,
      data: { user, permissions: req.user.permissions },
    });
  } catch (error) {
    next(error);
  }
};

/** Requires authenticate middleware — revokes all sessions for the user */
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
  confirmPassword: z.string(),
}).strict().refine((value) => value.newPassword === value.confirmPassword, {
  path: ["confirmPassword"], message: "New passwords do not match",
});

export const changePasswordController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json(validationError(parsed.error.issues));
    await changeAdminPassword(req.user!.id, parsed.data.currentPassword, parsed.data.newPassword);
    res.json({ success: true, message: "Password changed. Sign in again." });
  } catch (error) {
    next(error);
  }
};

export const logoutAllController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    await logoutAll(req.user.id);

    res.status(200).json({
      success: true,
      message: "Logged out from all devices",
    });
  } catch (error) {
    next(error);
  }
};