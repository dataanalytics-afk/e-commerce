import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { and, eq, ne } from "drizzle-orm";

import { env } from "../config/env.js";
import { db } from "../config/database.js";
import { employees, users } from "../modules/common/users/users.schema.js";
import { rolesPermissions } from "../modules/common/roles/roles-permissions.schema.js";
import { roles } from "../modules/common/roles/roles.schema.js";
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

    let payload: { sub: string; type?: string };
    try {
      payload = jwt.verify(token, env.JWT_SECRET, {
        issuer: "ecommerce-api",
        audience: "ecommerce-client",
      }) as { sub: string; type?: string };
            if (payload.type !== "access" || typeof payload.sub !== "string") throw new Error("Invalid token type");
    } catch {
      throw new AuthMiddlewareError("Invalid or expired token", 401);
    }

    const [user] = await db.select({ id: users.id, roleId: users.roleId })
      .from(users)
      .innerJoin(employees, eq(employees.userId, users.id))
      .innerJoin(roles, eq(roles.id, users.roleId))
      .where(and(eq(users.id, payload.sub), eq(users.userType, "crm"), eq(employees.employmentStatus, "active"), ne(roles.name, "customer")))
      .limit(1);
    if (!user) {
      throw new AuthMiddlewareError("Invalid or expired token", 401);
    }

    // Load permissions for this role
    const userPermissions = await db
      .select({ name: permissions.name })
      .from(rolesPermissions)
      .innerJoin(permissions, eq(rolesPermissions.permissionId, permissions.id))
      .where(eq(rolesPermissions.roleId, user.roleId));

    req.user = {
      id: payload.sub,
      roleId: user.roleId,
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