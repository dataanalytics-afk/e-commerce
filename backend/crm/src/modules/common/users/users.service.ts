import argon2 from "argon2";
import { desc, eq } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { AppError } from "../../../shared/errors.js";
import { findRoleById } from "../roles/roles.repository.js";
import { roles } from "../roles/roles.schema.js";
import { createEmployeeUser, findEmployeeByCode, findUserByPhone } from "./users.repository.js";
import { employees, users } from "./users.schema.js";

export interface CreateEmployeeInput {
  firstName: string;
  lastName: string;
  employeeCode: string;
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
      employeeCode: employees.employeeCode,
      phone: users.phone,
      roleId: users.roleId,
      role: roles.name,
      createdAt: users.createdAt,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .innerJoin(employees, eq(employees.userId, users.id))
    .where(eq(users.userType, "crm"))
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

  if (role.name === "customer") throw new AppError("Cannot assign customer role to employee", 400);

  const [existingEmployee, existingPhone] = await Promise.all([
    findEmployeeByCode(input.employeeCode),
    findUserByPhone(input.phone),
  ]);
  if (existingEmployee) throw new AppError("Employee code already registered", 409);
  if (existingPhone) throw new AppError("Phone already registered", 409);

  const passwordHash = await argon2.hash(input.password);
  let created;
  try {
    created = await createEmployeeUser({
      firstName: input.firstName,
      lastName: input.lastName,
      employeeCode: input.employeeCode,
      phone: input.phone,
      roleId: role.id,
      passwordHash,
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      throw new AppError("Employee code or phone already registered", 409);
    }
    throw error;
  }

  return {
    id: created.id,
    firstName: created.firstName,
    lastName: created.lastName,
    email: created.email,
    employeeCode: input.employeeCode,
    phone: created.phone,
    roleId: created.roleId,
    role: role.name,
    createdAt: created.createdAt,
  };
}
