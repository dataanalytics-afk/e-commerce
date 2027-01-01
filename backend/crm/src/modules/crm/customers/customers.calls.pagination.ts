import { z } from "zod";

const idSchema = z.uuid();

export function parseCallCursor(value: string | undefined, key: "createdAt" | "followUpAt") {
  if (!value) return undefined;
  try {
    const decoded = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    const parsed = z.object({ [key]: z.iso.datetime({ offset: true }), id: idSchema }).strict().safeParse(decoded);
    if (!parsed.success || Buffer.from(JSON.stringify(decoded)).toString("base64url") !== value) return null;
    return { [key]: new Date(decoded[key]), id: decoded.id } as { createdAt: Date; followUpAt: Date; id: string };
  } catch { return null; }
}

export function callPageResponse<T>(rows: T[], limit: number, cursorFor: (row: T) => object) {
  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return { success: true, data: { rows: page, nextCursor: rows.length > limit && last
    ? Buffer.from(JSON.stringify(cursorFor(last))).toString("base64url") : null } };
}
