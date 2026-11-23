import type { RequestHandler } from "express";

import {
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
} from "./auth.validator.js";
import {
  getMe,
  login,
  logout,
  logoutAll,
  refresh,
  register,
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

export const registerController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json(validationError(parsed.error.issues));
      return;
    }

    const result = await register(parsed.data, req.headers["user-agent"]);

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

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