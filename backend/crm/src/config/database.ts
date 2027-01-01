import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "./env.js";
import { logger } from "./logger.js";

import { employees, users } from "../modules/common/users/users.schema.js";
import { roles } from "../modules/common/roles/roles.schema.js";
import { permissions } from "../modules/common/permissions/permissions.schema.js";
import { rolesPermissions } from "../modules/common/roles/roles-permissions.schema.js";

import { refreshTokens } from "../modules/common/auth/refresh-tokens.schema.js";


export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

// Idle client errors are emitted by the pool, not returned by a query.
pool.on("error", (error) => {
  logger.error(`CRM database idle connection lost: ${error.message}`);
});

export const db = drizzle(pool, {
  schema: {
    users,
    employees,
    roles,
    permissions,
    rolesPermissions,
    refreshTokens,
  },
});

export async function connectDatabase() {
  await pool.query("SELECT 1");
  console.log("PostgreSQL connected successfully");
}
