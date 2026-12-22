import { and, eq, isNotNull, isNull, lt } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { refreshTokens, type NewRefreshToken } from "./refresh-tokens.schema.js";
import e from "express";

export async function createRefreshToken(data: NewRefreshToken) {
  const [row] = await db.insert(refreshTokens).values(data).returning();
  return row;
}

export async function findValidRefreshTokenByHash(tokenHash: string) {
  const [row] = await db
    .select()
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.tokenHash, tokenHash),
        isNull(refreshTokens.revokedAt),
      ),
    )
    .limit(1);

  if (!row) return null;
  if (row.expiresAt.getTime() < Date.now()) return null;
  return row;
}

export async function revokeRefreshTokenByHash(tokenHash: string) {
  const [row] = await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(refreshTokens.tokenHash, tokenHash),
        isNull(refreshTokens.revokedAt),
      ),
    )
    .returning();

  return row ?? null;
}

export async function revokeAllRefreshTokensForUser(userId: string) {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(refreshTokens.userId, userId),
        isNull(refreshTokens.revokedAt),
      ),
    );
}

/** Optional cleanup of expired rows */
export async function deleteExpiredRefreshTokens() {
  await db
    .delete(refreshTokens)
    .where(lt(refreshTokens.expiresAt, new Date()));
}

export async function removeAllRefreshTokensForUser(userId: string) {
  await db
  .delete(refreshTokens)
  .where(
    and(
      eq(refreshTokens.userId, userId),
      isNotNull(refreshTokens.revokedAt),
    )
  )
}