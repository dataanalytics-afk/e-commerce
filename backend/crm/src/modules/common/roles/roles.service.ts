import { asc, eq, inArray, ne } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { AppError } from "../../../shared/errors.js";
import { permissions } from "../permissions/permissions.schema.js";
import { rolesPermissions } from "./roles-permissions.schema.js";
import { findRoleById, findRoleByName } from "./roles.repository.js";
import { roles } from "./roles.schema.js";

export async function listRolesWithPermissions() {
  const [allRoles, allLinks] = await Promise.all([
    db.select().from(roles).where(ne(roles.name, "customer")).orderBy(asc(roles.name)),
    db
      .select({
        roleId: rolesPermissions.roleId,
        permissionName: permissions.name,
      })
      .from(rolesPermissions)
      .innerJoin(permissions, eq(rolesPermissions.permissionId, permissions.id)),
  ]);

  const map = new Map<string, string[]>();
  for (const link of allLinks) {
    const list = map.get(link.roleId) ?? [];
    list.push(link.permissionName);
    map.set(link.roleId, list);
  }

  return allRoles.map((r) => ({
    ...r,
    permissions: (map.get(r.id) ?? []).sort(),
  }));
}

export async function listAllPermissions() {
  return db.select().from(permissions).orderBy(asc(permissions.name));
}

export async function createRoleWithPermissions(name: string, permNames: string[] = []) {
  const normalized = name.trim().toLowerCase();
  const existing = await findRoleByName(normalized);
  if (existing) {
    throw new AppError("Role already exists", 409);
  }
  if (normalized === "customer" || normalized === "admin") {
    throw new AppError("Reserved role name", 403);
  }

  return db.transaction(async (tx) => {
    const [created] = await tx.insert(roles).values({ name: normalized }).returning();
    if (permNames.length > 0) {
      const permRows = await tx
        .select({ id: permissions.id })
        .from(permissions)
        .where(inArray(permissions.name, permNames));
      if (permRows.length > 0) {
        await tx
          .insert(rolesPermissions)
          .values(permRows.map((p) => ({ roleId: created.id, permissionId: p.id })))
          .onConflictDoNothing();
      }
    }
    return { ...created, permissions: permNames };
  });
}

export async function replaceRolePermissions(roleId: string, permNames: string[]) {
  const role = await findRoleById(roleId);
  if (!role) {
    throw new AppError("Role not found", 404);
  }
  if (role.name === "admin" || role.name === "customer") throw new AppError("This role cannot be changed from CRM", 403);

  await db.transaction(async (tx) => {
    await tx.delete(rolesPermissions).where(eq(rolesPermissions.roleId, roleId));
    if (permNames.length > 0) {
      const permRows = await tx
        .select({ id: permissions.id })
        .from(permissions)
        .where(inArray(permissions.name, permNames));
      if (permRows.length > 0) {
        await tx
          .insert(rolesPermissions)
          .values(permRows.map((p) => ({ roleId, permissionId: p.id })))
          .onConflictDoNothing();
      }
    }
  });

  return { id: role.id, name: role.name, permissions: permNames };
}
