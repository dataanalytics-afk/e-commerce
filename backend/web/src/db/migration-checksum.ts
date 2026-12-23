import { createHash } from "node:crypto";

export function migrationChecksum(sql: string): string {
  return createHash("sha256").update(sql).digest("hex");
}

/** Only permit a recorded migration to differ in CRLF versus LF bytes. */
export function recordedMigrationStatus(sql: string, recorded: string): "exact" | "line-endings" | "changed" {
  if (migrationChecksum(sql) === recorded) return "exact";
  const lf = sql.replace(/\r\n/g, "\n");
  if (migrationChecksum(lf) === recorded || migrationChecksum(lf.replace(/\n/g, "\r\n")) === recorded) {
    return "line-endings";
  }
  return "changed";
}
