import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "./env.js";

import { users } from "../modules/users/users.schema.js";
import { roles } from "../modules/roles/roles.schema.js";
import { permissions } from "../modules/permissions/permissions.schema.js";
import { rolesPermissions } from "../modules/roles/roles-permissions.schema.js";
import { categories } from "../modules/categories/categories.schema.js";
import { products } from "../modules/products/products.schema.js";
import { productVariants } from "../modules/products/product-variants.schema.js";
import { refreshTokens } from "../modules/auth/refresh-tokens.schema.js";
import {
  productMedia,
  variantMedia,
} from "../modules/products/product-media.schema.js";
import { orders, orderItems } from "../modules/orders/orders.schema.js";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

export const db = drizzle(pool, {
  schema: {
    users,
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
