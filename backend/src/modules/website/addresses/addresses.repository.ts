import { and, desc, eq } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { addresses, type NewAddress } from "./addresses.schema.js";

export async function findAddressesByUserId(userId: string) {
  return db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, userId))
    .orderBy(desc(addresses.isDefault), desc(addresses.updatedAt));
}

export async function findAddressById(id: string, userId: string) {
  const [row] = await db
    .select()
    .from(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function clearDefaultForUser(userId: string) {
  await db
    .update(addresses)
    .set({ isDefault: false, updatedAt: new Date() })
    .where(and(eq(addresses.userId, userId), eq(addresses.isDefault, true)));
}

export async function insertAddress(data: NewAddress) {
  const [row] = await db.insert(addresses).values(data).returning();
  return row;
}

export async function updateAddressRow(
  id: string,
  userId: string,
  data: Partial<{
    label: string;
    fullName: string;
    phone: string;
    line1: string;
    line2: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    isDefault: boolean;
  }>,
) {
  const [row] = await db
    .update(addresses)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
    .returning();
  return row ?? null;
}

export async function deleteAddressRow(id: string, userId: string) {
  const [row] = await db
    .delete(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
    .returning({ id: addresses.id });
  return row ?? null;
}

export async function countAddressesForUser(userId: string) {
  const rows = await findAddressesByUserId(userId);
  return rows.length;
}