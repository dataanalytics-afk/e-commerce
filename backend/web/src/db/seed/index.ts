import "dotenv/config";
import argon2 from "argon2";
import { eq } from "drizzle-orm";

import { db, pool } from "../../config/database.js";
import { roles } from "../../modules/common/roles/roles.schema.js";
import { permissions } from "../../modules/common/permissions/permissions.schema.js";
import { rolesPermissions } from "../../modules/common/roles/roles-permissions.schema.js";
import { users } from "../../modules/common/users/users.schema.js";
import { categories } from "../../modules/website/categories/categories.schema.js";

// ─────────────────────────────────────────────
// Permissions
// ─────────────────────────────────────────────
const PERMISSIONS = [
  // Products
  "product:create",
  "product:read",
  "product:update",
  "product:delete",

  // Categories
  "category:create",
  "category:read",
  "category:update",
  "category:delete",

  // Orders
  "order:read",
  "order:update",
  "order:cancel",

  // Users
  "user:create",
  "user:read",
  "user:update",
  "user:delete",

  // Roles & Permissions (admin only)
  "role:manage",
  "permission:manage",

  // MIS / CRM (Trackolap dashboard, attendance, expense)
  "mis:read",
  "mis:sync",
  "attendance:update",
  "expense:update",
  "mis:settings",
  "mis:approve",
  "sales:read",
  "sales:update",
  "customer:read",
  "customer:create",
  "customer:update",
] as const;

// ─────────────────────────────────────────────
// Roles + which permissions they get
// ─────────────────────────────────────────────
const ROLES = {
  customer: [
    "product:read",
    "category:read",
    "order:read",
    "order:cancel",
  ],
  telecaller: [
    "sales:read",
    "sales:update",
    "mis:read",
    "product:read",
    "category:read",
  ],
  salesperson: [
    "sales:read",
    "sales:update",
    "mis:read",
    "product:read",
    "category:read",
  ],
  accounts: [
    "mis:read",
    "expense:update",
    "mis:approve",
    "order:read",
  ],
  hr: [
    "user:create",
    "user:read",
    "user:update",
    "mis:read",
    "attendance:update",
    "expense:update",
    "mis:approve",
    "sales:read",
  ],
  admin: [...PERMISSIONS], // admin gets everything
} as const;

async function seed() {
  console.log("🌱 Starting seed...\n");

  // 1. Seed Permissions
  console.log("→ Seeding permissions...");
  const permissionMap = new Map<string, string>(); // name → id

  for (const name of PERMISSIONS) {
    const [existing] = await db
      .select()
      .from(permissions)
      .where(eq(permissions.name, name))
      .limit(1);

    if (existing) {
      permissionMap.set(name, existing.id);
      continue;
    }

    const [created] = await db
      .insert(permissions)
      .values({ name })
      .returning({ id: permissions.id });

    permissionMap.set(name, created.id);
  }
  console.log(`  ✓ ${PERMISSIONS.length} permissions ready\n`);

  // 2. Seed Roles + RolePermissions
  console.log("→ Seeding roles...");
  const roleMap = new Map<string, string>(); // name → id

  for (const [roleName, permNames] of Object.entries(ROLES)) {
    let roleId: string;

    const [existingRole] = await db
      .select()
      .from(roles)
      .where(eq(roles.name, roleName))
      .limit(1);

    if (existingRole) {
      roleId = existingRole.id;
    } else {
      const [created] = await db
        .insert(roles)
        .values({ name: roleName })
        .returning({ id: roles.id });
      roleId = created.id;
    }

    roleMap.set(roleName, roleId);

    // Attach permissions
    for (const permName of permNames) {
      const permissionId = permissionMap.get(permName);
      if (!permissionId) continue;

      // Attach permission idempotently
      await db
        .insert(rolesPermissions)
        .values({ roleId, permissionId })
        .onConflictDoNothing();
    }

    console.log(`  ✓ Role "${roleName}" ready (${permNames.length} permissions)`);
  }

  // 3. Seed Admin user from env (skipped if absent or password < 12 chars)
  console.log("\n→ Seeding admin user...");

  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminPhone = process.env.SEED_ADMIN_PHONE?.trim() || "9999999999";

  if (!adminEmail || !adminPassword || adminPassword.length < 12) {
    console.log("  ↷ Skipped admin user (set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD with 12+ chars)");
  } else {
    const [existingAdmin] = await db
      .select()
      .from(users)
      .where(eq(users.email, adminEmail))
      .limit(1);

    if (existingAdmin) {
      console.log("  ✓ Admin user already exists");
    } else {
      const adminRoleId = roleMap.get("admin");
      if (!adminRoleId) throw new Error("Admin role not found");

      const passwordHash = await argon2.hash(adminPassword);

      await db.insert(users).values({
        firstName: "Super",
        lastName: "Admin",
        email: adminEmail,
        phone: adminPhone,
        roleId: adminRoleId,
        passwordHash,
      });

      console.log(`  ✓ Admin user created (${adminEmail})`);
    }
  }

  console.log("\n→ Seeding default categories...");
  const DEFAULT_CATS = [
    { name: "Lubricants", slug: "lubricants" },
    { name: "Tyres", slug: "tyres" },
    { name: "Batteries", slug: "batteries" },
  ] as const;

  for (const cat of DEFAULT_CATS) {
    const [existing] = await db
      .select()
      .from(categories)
      .where(eq(categories.slug, cat.slug))
      .limit(1);

    if (existing) {
      console.log(`  ✓ Category "${cat.name}" already exists`);
      continue;
    }

    await db.insert(categories).values({ name: cat.name, slug: cat.slug });
    console.log(`  ✓ Category "${cat.name}" created`);
  }


  console.log("\n✅ Seed completed successfully!");
}

seed()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });