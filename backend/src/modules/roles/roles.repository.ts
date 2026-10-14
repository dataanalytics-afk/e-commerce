import { eq } from "drizzle-orm";
import { db } from "../../config/database.js";
import { roles } from "./roles.schema.js";

export async function findRoleById(id: string) {
    const [role] = await db
    .select()
    .from(roles)
    .where(eq(roles.id, id))
    .limit(1);

    return role ?? null;
}

export async function findRoleByName(name: string) {
  // We'll import roles here
  const { roles } = await import("../roles/roles.schema.js");

  const [role] = await db
    .select()
    .from(roles)
    .where(eq(roles.name, name))
    .limit(1);

  return role ?? null;
}