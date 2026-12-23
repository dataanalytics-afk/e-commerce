/** Apply the current schema before the HTTP server accepts traffic. */

import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { env } from "../config/env.js";
import { migrationChecksum, recordedMigrationStatus } from "./migration-checksum.js";

const folder = join(dirname(fileURLToPath(import.meta.url)), "../../src/db/migrations");
const journalTags = ["0000_third_zuras", "0001_safe_gravity", "0002_freezing_jubilee"];
const baseObjects: Record<string, string[]> = {
  "0000_third_zuras": ["type:user_role", "table:users"],
  "0001_safe_gravity": ["table:categories", "table:permissions", "table:product_variants", "table:products", "table:roles_permissions", "table:roles", "column:users.first_name", "column:users.role_id"],
  "0002_freezing_jubilee": ["type:media_type", "table:refresh_tokens", "table:product_media", "table:variant_media"],
  "0004_orders": ["type:order_status", "table:orders", "table:order_items"],
};

async function exists(client: pg.Client, object: string): Promise<boolean> {
  const [kind, name] = object.split(":", 2);
  if (kind === "table") {
    const result = await client.query<{ exists: boolean }>("SELECT to_regclass($1) IS NOT NULL AS exists", [`public.${name}`]);
    return result.rows[0].exists;
  }
  if (kind === "type") {
    const result = await client.query<{ exists: boolean }>("SELECT to_regtype($1) IS NOT NULL AS exists", [`public.${name}`]);
    return result.rows[0].exists;
  }
  const [table, column] = name.split(".", 2);
  const result = await client.query<{ exists: boolean }>(
    "SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2) AS exists",
    [table, column],
  );
  return result.rows[0].exists;
}

async function baseState(client: pg.Client, name: string): Promise<"present" | "absent"> {
  // 0001 removes the enum created by 0000. A database that has already
  // reached 0001 therefore has users but no user_role type.
  if (name === "0000_third_zuras"
    && await exists(client, "table:users")
    && await exists(client, "column:users.first_name")
    && await exists(client, "column:users.role_id")) return "present";
  const checks = baseObjects[name];
  let found = 0;
  for (const object of checks) if (await exists(client, object)) found++;
  if (found === checks.length) return "present";
  if (found === 0) return "absent";
  throw new Error(`${name} has a partial schema (${found}/${checks.length} objects). Repair it before starting the API.`);
}

async function run() {
  const journal = JSON.parse(readFileSync(join(folder, "meta/_journal.json"), "utf8")) as { entries: { tag: string }[] };
  if (JSON.stringify(journal.entries.map(entry => entry.tag)) !== JSON.stringify(journalTags)) {
    throw new Error("The Drizzle journal changed. Review its overlap with hand-written migrations before automatic startup.");
  }
  const files = readdirSync(folder).filter(name => /^\d{4}_[\w-]+\.sql$/.test(name)).sort();
  const numbers = [...new Set(files.map(file => Number(file.slice(0, 4))))].sort((a, b) => a - b);
  if (numbers.length === 0 || numbers[0] !== 0) {
    throw new Error("Migrations must start at 0000");
  }
  for (let i = 1; i < numbers.length; i++) {
    if (numbers[i] !== numbers[i - 1] + 1) {
      throw new Error(`Migration sequence gap between ${String(numbers[i - 1]).padStart(4, "0")} and ${String(numbers[i]).padStart(4, "0")}`);
    }
  }

  const client = new pg.Client({ connectionString: env.DATABASE_URL, connectionTimeoutMillis: 5_000 });
  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock(825310, 20261125)");
    await client.query(`CREATE TABLE IF NOT EXISTS app_schema_migrations (
      name text PRIMARY KEY, checksum varchar(64) NOT NULL, mode varchar(16) NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`);
    for (const file of files) {
      const name = file.slice(0, -4);
      const sql = readFileSync(join(folder, file), "utf8").replace(/--> statement-breakpoint/g, "");
      const checksum = migrationChecksum(sql);
      const previous = await client.query<{ checksum: string }>("SELECT checksum FROM app_schema_migrations WHERE name = $1", [name]);
      if (previous.rowCount) {
        const status = recordedMigrationStatus(sql, previous.rows[0].checksum);
        if (status === "changed") throw new Error(`Migration ${file} changed after it was recorded (recorded ${previous.rows[0].checksum}, file ${checksum}). Refusing to overwrite migration history.`);
        if (status === "line-endings") console.warn(`[migration] ${name}: recorded with different line endings (LF/CRLF); SQL unchanged`);
        continue;
      }

      let mode = "applied";
      let statement = sql;
      if (name === "0002_refresh_tokens") {
        if (!(await exists(client, "table:refresh_tokens"))) throw new Error("refresh_tokens is missing after the journal migration");
        mode = "covered";
        statement = "";
      } else if (name === "0003_product_media") {
        if (!(await exists(client, "table:product_media")) || !(await exists(client, "table:variant_media"))) throw new Error("Product media tables are missing after the journal migration");
        mode = "covered";
        statement = `CREATE INDEX IF NOT EXISTS product_media_product_id_idx ON product_media (product_id);
          CREATE INDEX IF NOT EXISTS variant_media_variant_id_idx ON variant_media (variant_id);`;
      } else if (baseObjects[name]) {
        const state = await baseState(client, name);
        if (state === "present") { mode = "baselined"; statement = ""; }
      }

      await client.query("BEGIN");
      try {
        if (statement) await client.query(statement);
        await client.query("INSERT INTO app_schema_migrations (name, checksum, mode) VALUES ($1, $2, $3)", [name, checksum, mode]);
        await client.query("COMMIT");
        console.log(`[migration] ${name}: ${mode}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } finally {
    await client.query("SELECT pg_advisory_unlock(825310, 20261125)").catch(() => {});
    await client.end();
  }
}

run().catch(error => {
  console.error(`[migration] startup stopped: ${error instanceof Error ? error.message : "unknown error"}`);
  process.exitCode = 1;
});
