import argon2 from "argon2";
import { and, desc, eq } from "drizzle-orm";
import { refreshTokens } from "../auth/refresh-tokens.schema.js";
import { mayDiscardEmployeeReference } from "../auth/employee-access.js";
import { db, pool } from "../../../config/database.js";
import { AppError } from "../../../shared/errors.js";
import { findRoleById } from "../roles/roles.repository.js";
import { roles } from "../roles/roles.schema.js";
import { createEmployeeUser, findEmployeeByCode, findUserByPhone } from "./users.repository.js";
import { employees, users } from "./users.schema.js";
import type { z } from "zod";
import type { createEmployeeSchema, updateEmployeeSchema } from "./employee-details.validator.js";

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;

export async function employeeManager(actorId: string) {
  const [actor] = await db.select({ role: roles.name }).from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .innerJoin(employees, eq(employees.userId, users.id))
    .where(and(eq(users.id, actorId), eq(users.userType, "crm"))).limit(1);
  if (actor?.role !== "admin" && actor?.role !== "hr") throw new AppError("Admin or HR access required", 403);
  return actor.role;
}

export async function getEmployeeDetails(id: string) {
  const [result] = await db.select({ userId: users.id, roleId: users.roleId, role: roles.name,
    employeeCode: employees.employeeCode, firstName: employees.firstName, lastName: employees.lastName,
    phone: employees.phone, department: employees.department, designation: employees.designation,
    joiningDate: employees.joiningDate, employmentStatus: employees.employmentStatus,
    personalEmail: employees.personalEmail, emergencyContactName: employees.emergencyContactName,
    emergencyContactPhone: employees.emergencyContactPhone, address: employees.address,
    bankName: employees.bankName, bankAccountNumber: employees.bankAccountNumber, bankIfsc: employees.bankIfsc,
    createdAt: employees.createdAt,
  }).from(employees).innerJoin(users, eq(users.id, employees.userId))
    .innerJoin(roles, eq(roles.id, users.roleId))
    .where(and(eq(users.id, id), eq(users.userType, "crm"))).limit(1);
  if (!result) throw new AppError("Employee not found", 404);
  return result;
}

export async function updateEmployeeDetails(id: string, input: UpdateEmployeeInput, actorId: string) {
  const actorRole = await employeeManager(actorId);
  const target = await getEmployeeDetails(id);
  if (target.employeeCode === "admin001" && actorRole !== "admin") throw new AppError("Only an administrator can manage the super administrator", 403);
  if (id === actorId && input.employmentStatus && input.employmentStatus !== "active") throw new AppError("Cannot deactivate your own account", 403);
  if (input.employmentStatus && input.employmentStatus !== target.employmentStatus && target.role === "admin" && actorRole !== "admin") throw new AppError("Only an administrator can change admin status", 403);
  if (target.employeeCode === "admin001" && input.employmentStatus && input.employmentStatus !== "active") throw new AppError("The super administrator cannot be deactivated", 403);
  if (target.employeeCode === "admin001" && input.employeeCode && input.employeeCode !== "admin001") throw new AppError("The super administrator code cannot be changed", 403);
  if (input.employeeCode === "admin001" && target.employeeCode !== "admin001") throw new AppError("The super administrator code is reserved", 403);
  try {
    await db.transaction(async tx => {
      const { firstName, lastName, phone, ...rest } = input;
      await tx.update(employees).set({ ...rest, firstName, lastName, phone }).where(eq(employees.userId, id));
      if (input.employmentStatus && input.employmentStatus !== "active") {
        await tx.delete(refreshTokens).where(eq(refreshTokens.userId, id));
      }
      if (firstName !== undefined || lastName !== undefined || phone !== undefined) {
        await tx.update(users).set({ firstName, lastName, phone, updatedAt: new Date() }).where(eq(users.id, id));
      }
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") throw new AppError("Employee code or phone already registered", 409);
    throw error;
  }
  return getEmployeeDetails(id);
}

export async function resetEmployeePassword(id: string, password: string, actorId: string) {
  const actorRole = await employeeManager(actorId);
  const target = await getEmployeeDetails(id);
  if (actorId === id) throw new AppError("Self-password change is forbidden", 403);
  if (target.employeeCode === "admin001" && actorRole !== "admin") throw new AppError("Only an administrator can reset the super administrator password", 403);
  const passwordHash = await argon2.hash(password);
  await db.transaction(async tx => {
    await tx.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, id));
    await tx.delete(refreshTokens).where(eq(refreshTokens.userId, id));
  });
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

export async function changeEmployeeRole(userId: string, roleId: string, actorId: string) {
  const [actor] = await db.select({ role: roles.name }).from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .innerJoin(employees, eq(employees.userId, users.id))
    .where(and(eq(users.id, actorId), eq(users.userType, "crm"))).limit(1);
  if (!actor) throw new AppError("Authentication required", 401);
  const [employee] = await db.select({ id: users.id, role: roles.name, employeeCode: employees.employeeCode })
    .from(users).innerJoin(roles, eq(users.roleId, roles.id))
    .innerJoin(employees, eq(employees.userId, users.id))
    .where(and(eq(users.id, userId), eq(users.userType, "crm"))).limit(1);
  if (!employee) throw new AppError("Employee not found", 404);
  const role = await findRoleById(roleId);
  if (!role || role.name === "customer") throw new AppError("Invalid employee role", 400);
  if (actorId === userId) throw new AppError("You cannot change your own role", 403);
  if (actor.role !== "admin" && (employee.role === "admin" || role.name === "admin")) {
    throw new AppError("Only an administrator can manage administrator roles", 403);
  }
  if (employee.employeeCode === "admin001" && role.name !== "admin") {
    throw new AppError("The super administrator cannot be demoted", 403);
  }
  if (employee.role === role.name) return { ...employee, roleId: role.id };
  await db.transaction(async (tx) => {
    await tx.update(users).set({ roleId: role.id, updatedAt: new Date() }).where(eq(users.id, userId));
    await tx.delete(refreshTokens).where(eq(refreshTokens.userId, userId));
  });
  return { ...employee, roleId: role.id, role: role.name };
}

export async function permanentlyDeleteEmployee(id: string, actorId: string) {
  const actorRole = await employeeManager(actorId);
  if (actorRole !== "admin") throw new AppError("Only administrators can permanently delete employees", 403);
  if (id === actorId) throw new AppError("Cannot delete your own account", 403);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const target = await client.query<{ employee_id: string; employee_code: string; role: string }>(`
      SELECT e.id AS employee_id, e.employee_code, r.name AS role FROM users u
      JOIN employees e ON e.user_id = u.id JOIN roles r ON r.id = u.role_id
      WHERE u.id = $1 AND u.user_type = 'crm' FOR UPDATE OF u, e`, [id]);
    if (!target.rowCount) throw new AppError("Employee not found", 404);
    if (target.rows[0].employee_code === "admin001") throw new AppError("Cannot delete the super administrator", 403);

    // Inspect actual database constraints rather than relying on a stale schema list.
    // No historical rows, files, or even SET NULL references may be lost.
    const refs = await client.query<{ schema_name: string; table_name: string; column_name: string | null; parent: string }>(`
      SELECT n.nspname AS schema_name, t.relname AS table_name, p.relname AS parent,
        CASE WHEN cardinality(c.conkey) = 1 AND cardinality(c.confkey) = 1 THEN a.attname ELSE NULL END AS column_name
      FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
      JOIN pg_class p ON p.oid = c.confrelid
      LEFT JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = c.conkey[1]
      WHERE c.contype = 'f' AND c.confrelid IN ('users'::regclass, 'employees'::regclass)
        AND n.nspname NOT IN ('pg_catalog', 'information_schema')`);
    const quote = (value: string) => `"${value.replaceAll('"', '""')}"`;
    for (const ref of refs.rows) {
      if (!ref.column_name) throw new AppError("Cannot safely delete employee with composite references", 409);
      if (mayDiscardEmployeeReference(ref.schema_name, ref.parent, ref.table_name)) continue;
      const value = ref.parent === "employees" ? target.rows[0].employee_id : id;
      const found = await client.query(`SELECT 1 FROM ${quote(ref.schema_name)}.${quote(ref.table_name)} WHERE ${quote(ref.column_name)} = $1 LIMIT 1`, [value]);
      if (found.rowCount) throw new AppError("Employee has dependent history or files; deactivate instead", 409);
    }
    await client.query("DELETE FROM refresh_tokens WHERE user_id = $1", [id]);
    await client.query("DELETE FROM employees WHERE user_id = $1", [id]);
    await client.query("DELETE FROM users WHERE id = $1", [id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    if (error && typeof error === "object" && "code" in error && error.code === "23503") throw new AppError("Employee has dependent history; deactivate instead", 409);
    throw error;
  } finally {
    client.release();
  }
}

export async function createEmployee(
  input: CreateEmployeeInput,
  actorId: string,
) {
  await employeeManager(actorId);
  if (input.employeeCode === "admin001") throw new AppError("The super administrator code is reserved", 403);
  const role = await findRoleById(input.roleId);
  if (!role) {
    throw new AppError("Role not found", 404);
  }

  // Elevated roles must be assigned by an actual CRM administrator, not only by a permission grant.
  if (role.name === "admin") {
    const [actor] = await db.select({ role: roles.name }).from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .innerJoin(employees, eq(employees.userId, users.id))
      .where(and(eq(users.id, actorId), eq(users.userType, "crm"))).limit(1);
    if (actor?.role !== "admin") throw new AppError("Only an administrator can assign the admin role", 403);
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
      department: input.department, designation: input.designation, joiningDate: input.joiningDate,
      employmentStatus: input.employmentStatus, personalEmail: input.personalEmail,
      emergencyContactName: input.emergencyContactName, emergencyContactPhone: input.emergencyContactPhone,
      address: input.address, bankName: input.bankName, bankAccountNumber: input.bankAccountNumber,
      bankIfsc: input.bankIfsc,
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
