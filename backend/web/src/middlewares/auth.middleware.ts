import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";

import { env } from "../config/env.js";
import { db } from "../config/database.js";
import { users } from "../modules/common/users/users.schema.js";
import { rolesPermissions } from "../modules/common/roles/roles-permissions.schema.js";
import { permissions } from "../modules/common/permissions/permissions.schema.js";
import { AppError } from "../shared/errors.js";

export interface AuthUser {
  id: string;
  roleId: string;
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export class AuthMiddlewareError extends AppError {}

/**
 * Verifies JWT and attaches user + permissions to req.user
 */
export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header?.startsWith("Bearer ")) {
      throw new AuthMiddlewareError("Authentication required", 401);
    }

    const token = header.slice(7);

    let payload: { sub: string; roleId: string; type: string };
    try {
      payload = jwt.verify(token, env.JWT_SECRET, {
        issuer: "ecommerce-api",
        audience: "ecommerce-client",
      }) as { sub: string; roleId: string; type: string };
    } catch {
      throw new AuthMiddlewareError("Invalid or expired token", 401);
    }

    if (payload.type !== "access" || !payload.sub || !payload.roleId) {
      throw new AuthMiddlewareError("Invalid or expired token", 401);
    }
    const [account] = await db.select({ roleId: users.roleId, userType: users.userType })
      .from(users).where(eq(users.id, payload.sub)).limit(1);
    if (!account || account.userType !== "web" || account.roleId !== payload.roleId) {
      throw new AuthMiddlewareError("Invalid or expired token", 401);
    }

    // Load permissions for this role
    const userPermissions = await db
      .select({ name: permissions.name })
      .from(rolesPermissions)
      .innerJoin(permissions, eq(rolesPermissions.permissionId, permissions.id))
      .where(eq(rolesPermissions.roleId, payload.roleId));

    req.user = {
      id: payload.sub,
      roleId: payload.roleId,
      permissions: userPermissions.map((p) => p.name),
    };

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Like `authenticate`, but anonymous requests pass through without req.user.
 * A present-but-invalid token is still rejected (so the client refreshes it).
 */
export const optionalAuthenticate: RequestHandler = (req, res, next) => {
  if (!req.headers.authorization) return next();
  return authenticate(req, res, next);
};

/**
 * Requires a specific permission
 * Usage: requirePermission("product:create")
 */
export function requirePermission(...required: string[]): RequestHandler {
  return (req, _res, next) => {
    try {
      if (!req.user) {
        throw new AuthMiddlewareError("Authentication required", 401);
      }

      const hasPermission = required.some((perm) =>
        req.user!.permissions.includes(perm),
      );

      if (!hasPermission) {
        throw new AuthMiddlewareError("Insufficient permissions", 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}