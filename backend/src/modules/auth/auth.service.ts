import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";

import { env } from "../../config/env.js";
import {
  createUser,
  findUserByEmail,
  findUserByPhone,
  findUserById,
} from "../users/users.repository.js";
import type { LoginInput, RegisterInput } from "./auth.validator.js";
import { findRoleById, findRoleByName } from "../roles/roles.repository.js";
import { logger } from "../../config/logger.js";
import {
  createRefreshToken,
  findValidRefreshTokenByHash,
  removeAllRefreshTokensForUser,
  revokeAllRefreshTokensForUser,
  revokeRefreshTokenByHash,
} from "./refresh-tokens.repository.js";

export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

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
    email: string;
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
    phone: user.phone,
    roleId: user.roleId,
    role: roleName,
    createdAt: user.createdAt,
  };
}

export async function register(
  input: RegisterInput,
  userAgent?: string,
) {
  const existingEmail = await findUserByEmail(input.email);
  if (existingEmail) {
    throw new AuthError("Email is already registered", 409);
  }

  const existingPhone = await findUserByPhone(input.phone);
  if (existingPhone) {
    throw new AuthError("Phone number is already registered", 409);
  }

  const customerRole = await findRoleByName("customer");
  if (!customerRole) {
    throw new AuthError("Default role not found. Please run seed.", 500);
  }

  const passwordHash = await argon2.hash(input.password);

  try {
    const user = await createUser({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone,
      roleId: customerRole.id,
      passwordHash,
    });

    const role = await findRoleById(user.roleId);
    if (!role) {
      throw new AuthError("Role not found", 500);
    }

    const tokenUser: TokenUser = {
      id: user.id,
      roleId: user.roleId,
      role: role.name,
    };

    const accessToken = createAccessToken(tokenUser);
    const refreshToken = await issueRefreshToken(user.id, userAgent);

    return {
      user: toPublicUser(user, role.name),
      accessToken,
      refreshToken,
    };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new AuthError("Email or phone already registered", 409);
    }
    throw error;
  }
}

export async function login(input: LoginInput, userAgent?: string) {
  const user = await findUserByEmail(input.email);

  if (!user || !(await argon2.verify(user.passwordHash, input.password))) {
    throw new AuthError("Invalid email or password", 401);
  }

  const role = await findRoleById(user.roleId);
  if (!role) {
    throw new AuthError("Role not found", 500);
  }
  
  await removeAllRefreshTokensForUser(user.id);

  const tokenUser: TokenUser = {
    id: user.id,
    roleId: user.roleId,
    role: role.name,
  };

  const accessToken = createAccessToken(tokenUser);
  const refreshToken = await issueRefreshToken(user.id, userAgent);

  return {
    user: toPublicUser(user, role.name),
    accessToken,
    refreshToken,
  };
}

/**
 * Exchange a valid refresh token for a new access token + rotated refresh token.
 */
export async function refresh(rawRefreshToken: string, userAgent?: string) {
  const tokenHash = hashToken(rawRefreshToken);
  const stored = await findValidRefreshTokenByHash(tokenHash);

  if (!stored) {
    throw new AuthError("Invalid or expired refresh token", 401);
  }

  // Rotate: revoke old token
  await revokeRefreshTokenByHash(tokenHash);

  const user = await findUserById(stored.userId);
  if (!user) {
    throw new AuthError("User not found", 401);
  }

  const role = await findRoleById(user.roleId);
  if (!role) {
    throw new AuthError("Role not found", 500);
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
  const user = await findUserById(userId);
  if (!user) {
    throw new AuthError("User not found", 401);
  }
  const role = await findRoleById(user.roleId);
  return toPublicUser(user, role?.name ?? "customer");
}

/**
 * Revoke all refresh tokens for a user (logout everywhere).
 */
export async function logoutAll(userId: string) {
  await revokeAllRefreshTokensForUser(userId);
  return { success: true };
}