import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "./env.js";
import { logger } from "./logger.js";

import { users } from "../modules/common/users/users.schema.js";
import { employees } from "../modules/common/users/employees.schema.js";
import { roles } from "../modules/common/roles/roles.schema.js";
import { permissions } from "../modules/common/permissions/permissions.schema.js";
import { rolesPermissions } from "../modules/common/roles/roles-permissions.schema.js";
import { categories } from "../modules/website/categories/categories.schema.js";
import { products } from "../modules/website/products/products.schema.js";
import { productVariants } from "../modules/website/products/product-variants.schema.js";
import { refreshTokens } from "../modules/common/auth/refresh-tokens.schema.js";
import {
  productMedia,
  variantMedia,
} from "../modules/website/products/product-media.schema.js";
import { orders, orderItems } from "../modules/website/orders/orders.schema.js";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

// pg emits errors from idle clients on the pool itself. Without a listener,
// a transient database disconnect terminates the entire API process.
pool.on("error", (error) => {
  logger.error(`Web database idle connection lost: ${error.message}`);
});

export const db = drizzle(pool, {
  schema: {
    users,
    employees,
    roles,
    permissions,
    rolesPermissions,
    categories,
    products,
    productVariants,
    refreshTokens,
    productMedia,
    variantMedia,
    orders,
    orderItems,
  },
});

export async function connectDatabase() {
  await pool.query("SELECT 1");
  console.log("PostgreSQL connected successfully");
}
