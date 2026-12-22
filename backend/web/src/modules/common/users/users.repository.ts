import { eq } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { users, type NewUser } from "./users.schema.js";

export async function findUserByEmail(email: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  return user ?? null;
}

export async function findUserByPhone(phone: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.phone, phone))
    .limit(1);

  return user ?? null;
}

export async function createUser(data: NewUser) {
  const [user] = await db
    .insert(users)
    .values(data)
    .returning({
      id: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      phone: users.phone,
      roleId: users.roleId,
      createdAt: users.createdAt,
    });

  return user;
}

export async function findUserById(id: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  return user ?? null;
}