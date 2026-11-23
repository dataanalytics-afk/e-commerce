/**
 * Apply one hand-written SQL migration with the app's DATABASE_URL.
 * Usage: npm run db:apply -- src/db/migrations/0007_mis.sql
 * (0003+ are not in Drizzle's journal, so `db:migrate` does not run them.)
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import pg from "pg";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run db:apply -- <path/to/file.sql>");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing from .env");
  process.exit(1);
}

const sql = readFileSync(file, "utf8").replace(/--> statement-breakpoint/g, "");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

try {
  await client.connect();
  await client.query("BEGIN");
  await client.query(sql);
  await client.query("COMMIT");
  console.log(`Applied ${file}`);
} catch (err) {
  await client.query("ROLLBACK").catch(() => {});
  console.error(`Failed to apply ${file}:`, (err as Error).message);
  process.exitCode = 1;
} finally {
  await client.end();
}
