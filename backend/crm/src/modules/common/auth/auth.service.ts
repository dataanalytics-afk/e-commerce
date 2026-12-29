import argon2 from "argon2";
import { eq } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { users } from "../users/users.schema.js";
import { refreshTokens } from "./refresh-tokens.schema.js";
import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";

import { env } from "../../../config/env.js";
import { findEmployeeByCode, findEmployeeByUserId } from "../users/users.repository.js";
import type { LoginInput } from "./auth.validator.js";
import { findRoleById } from "../roles/roles.repository.js";
import {
  createRefreshToken,
  findValidRefreshTokenByHash,

  revokeAllRefreshTokensForUser,
  revokeRefreshTokenByHash,
} from "./refresh-tokens.repository.js";
import { AppError } from "../../../shared/errors.js";
import { canEmployeeSignIn } from "./employee-access.js";

export class AuthError extends AppError {}

type TokenUser = {
  id: string;
  roleId: string;
  role: string;
};

const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

function createAccessToken(user: TokenUser): string {
  return jwt.sign(
    {
      roleId: user.roleId,
      role: user.role,
      type: "access",
    },
    env.JWT_SECRET,
    {
      subject: user.id,
      expiresIn: ACCESS_TOKEN_TTL,
      issuer: "ecommerce-api",
      audience: "ecommerce-client",
    },
  );
}

async function issueRefreshToken(
  userId: string,
  userAgent?: string,
): Promise<string> {
  const raw = randomBytes(48).toString("base64url");
  const tokenHash = hashToken(raw);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  await createRefreshToken({
    userId,
    tokenHash,
    expiresAt,
    userAgent: userAgent?.slice(0, 512) ?? null,
  });

  return raw;
}

function toPublicUser(
  user: {
    id: string;
    firstName: string;
    lastName: string | null;
    email: string | null;
    employeeCode: string;
    phone: string;
    roleId: string;
    createdAt: Date;
  },
  roleName: string,
) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    employeeCode: user.employeeCode,
    phone: user.phone,
    roleId: user.roleId,
    role: roleName,
    createdAt: user.createdAt,
  };
}


export async function login(input: LoginInput, userAgent?: string) {
  const employee = await findEmployeeByCode(input.employeeCode);
  const user = employee?.user;

  if (!user || user.userType !== "crm" || !canEmployeeSignIn(employee.employmentStatus) || !(await argon2.verify(user.passwordHash, input.password))) {
    throw new AuthError("Invalid employee code or password", 401);
  }

  const role = await findRoleById(user.roleId);
  if (!role || role.name === "customer") {
    throw new AuthError("Invalid employee role", 403);
  }

  const tokenUser: TokenUser = {
    id: user.id,
    roleId: user.roleId,
    role: role.name,
  };

  const accessToken = createAccessToken(tokenUser);
  const refreshToken = await issueRefreshToken(user.id, userAgent);

  return {
    user: toPublicUser({ ...user, employeeCode: employee.employeeCode }, role.name),
    accessToken,
    refreshToken,
  };
}

/**
 * Exchange a valid refresh token for a new access token + rotated refresh token.
 */
export async function refresh(rawRefreshToken: string, userAgent?: string) {
  const tokenHash = hashToken(rawRefreshToken);
  const stored = await revokeRefreshTokenByHash(tokenHash);

  if (!stored || stored.expiresAt.getTime() < Date.now()) {
    throw new AuthError("Invalid or expired refresh token", 401);
  }

  const employee = await findEmployeeByUserId(stored.userId);
  const user = employee?.user;
  if (!user || !canEmployeeSignIn(employee?.employmentStatus) || user.userType !== "crm") {
    throw new AuthError("User not found", 401);
  }

  const role = await findRoleById(user.roleId);
  if (!role || role.name === "customer") {
    throw new AuthError("Invalid employee role", 403);
  }

  const tokenUser: TokenUser = {
    id: user.id,
    roleId: user.roleId,
    role: role.name,
  };

  const accessToken = createAccessToken(tokenUser);
  const newRefreshToken = await issueRefreshToken(user.id, userAgent);

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
}

/**
 * Revoke the given refresh token (logout current session).
 */
export async function logout(rawRefreshToken: string) {
  const tokenHash = hashToken(rawRefreshToken);
  await revokeRefreshTokenByHash(tokenHash);
  return { success: true };
}

export async function getMe(userId: string) {
  const employee = await findEmployeeByUserId(userId);
  const user = employee?.user;
  if (!user || user.userType !== "crm") {
    throw new AuthError("User not found", 401);
  }
  const role = await findRoleById(user.roleId);
  if (!role || role.name === "customer") throw new AuthError("Invalid employee role", 403);
    return toPublicUser({ ...user, employeeCode: employee.employeeCode }, role.name);
}

/**
 * Revoke all refresh tokens for a user (logout everywhere).
 */
export async function logoutAll(userId: string) {
  await revokeAllRefreshTokensForUser(userId);
  return { success: true };
}

export async function changeAdminPassword(userId: string, currentPassword: string, newPassword: string) {
  const employee = await findEmployeeByUserId(userId);
  const user = employee?.user;
  if (!user || user.userType !== "crm") throw new AuthError("Authentication required", 401);
  const role = await findRoleById(user.roleId);
  if (role?.name !== "admin") throw new AuthError("Only CRM administrators can change their password here", 403);
  if (!(await argon2.verify(user.passwordHash, currentPassword))) throw new AuthError("Current password is incorrect", 400);
  if (currentPassword === newPassword) throw new AuthError("Choose a different password", 400);
  const passwordHash = await argon2.hash(newPassword);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, userId));
    await tx.delete(refreshTokens).where(eq(refreshTokens.userId, userId));
  });
}