import argon2 from "argon2";
import { desc, eq } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { AppError } from "../../../shared/errors.js";
import { findRoleById } from "../roles/roles.repository.js";
import { roles } from "../roles/roles.schema.js";
import { createUser, findUserByEmail, findUserByPhone } from "./users.repository.js";
import { users } from "./users.schema.js";

export interface CreateEmployeeInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  roleId: string;
}

export async function listUsersWithRoles() {
  return db
    .select({
      id: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      phone: users.phone,
      roleId: users.roleId,
      role: roles.name,
      userType: users.userType,
      createdAt: users.createdAt,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .orderBy(desc(users.createdAt))
    .limit(500);
}

export async function createEmployee(
  input: CreateEmployeeInput,
  actorPermissions: string[],
) {
  const role = await findRoleById(input.roleId);
  if (!role) {
    throw new AppError("Role not found", 404);
  }

  // Only users with role:manage (admin) can assign the admin role
  if (role.name === "admin" && !actorPermissions.includes("role:manage")) {
    throw new AppError("Only admin can assign the admin role", 403);
  }

  const [existingEmail, existingPhone] = await Promise.all([
    findUserByEmail(input.email),
    findUserByPhone(input.phone),
  ]);
  if (existingEmail) throw new AppError("Email already registered", 409);
  if (existingPhone) throw new AppError("Phone already registered", 409);

  const passwordHash = await argon2.hash(input.password);
  const created = await createUser({
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    phone: input.phone,
    roleId: role.id,
    userType: "web",
    passwordHash,
  });

  return {
    id: created.id,
    firstName: created.firstName,
    lastName: created.lastName,
    email: created.email,
    phone: created.phone,
    roleId: created.roleId,
    role: role.name,
    createdAt: created.createdAt,
  };
}
