import "dotenv/config";
import argon2 from "argon2";
import { eq } from "drizzle-orm";

import { db, pool } from "../../config/database.js";
import { roles } from "../../modules/roles/roles.schema.js";
import { permissions } from "../../modules/permissions/permissions.schema.js";
import { rolesPermissions } from "../../modules/roles/roles-permissions.schema.js";
import { users } from "../../modules/users/users.schema.js";
import { categories } from "../../modules/categories/categories.schema.js";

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

      // Check if already linked
      const [existingLink] = await db
        .select()
        .from(rolesPermissions)
        .where(
          eq(rolesPermissions.roleId, roleId) &&
            eq(rolesPermissions.permissionId, permissionId),
        )
        .limit(1);

      // Better unique check (Drizzle doesn't support composite easily here)
      // We'll use a try-catch or just insert and ignore conflict
      try {
        await db.insert(rolesPermissions).values({
          roleId,
          permissionId,
        });
      } catch {
        // already exists — ignore
      }
    }

    console.log(`  ✓ Role "${roleName}" ready (${permNames.length} permissions)`);
  }

  // 3. Seed default Admin user
  console.log("\n→ Seeding admin user...");

  const adminEmail = "admin@example.com";
  const adminPhone = "9999999999";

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

    const passwordHash = await argon2.hash("Admin@123");

    await db.insert(users).values({
      firstName: "Super",
      lastName: "Admin",
      email: adminEmail,
      phone: adminPhone,
      roleId: adminRoleId,
      passwordHash,
    });

    console.log("  ✓ Admin user created");
    console.log("    Email   : admin@example.com");
    console.log("    Password: Admin@123");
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