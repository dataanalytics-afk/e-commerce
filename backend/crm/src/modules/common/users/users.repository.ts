import { eq } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { employees, users } from "./users.schema.js";

export async function findEmployeeByCode(employeeCode: string) {
  const [result] = await db.select({ user: users, employeeCode: employees.employeeCode, employmentStatus: employees.employmentStatus })
    .from(employees).innerJoin(users, eq(employees.userId, users.id))
    .where(eq(employees.employeeCode, employeeCode)).limit(1);
  return result ?? null;
}

export async function findEmployeeByUserId(userId: string) {
  const [result] = await db.select({ user: users, employeeCode: employees.employeeCode, employmentStatus: employees.employmentStatus })
    .from(employees).innerJoin(users, eq(employees.userId, users.id))
    .where(eq(employees.userId, userId)).limit(1);
  return result ?? null;
}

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

export async function createEmployeeUser(data: {
  firstName: string; lastName?: string | null; phone: string; roleId: string;
  passwordHash: string; employeeCode: string;
  department: string; designation: string; joiningDate: string; employmentStatus: string;
  personalEmail?: string | null; emergencyContactName?: string | null; emergencyContactPhone?: string | null;
  address?: string | null; bankName?: string | null; bankAccountNumber?: string | null; bankIfsc?: string | null;
}) {
  return db.transaction(async (tx) => {
    const [user] = await tx.insert(users).values({
      firstName: data.firstName, lastName: data.lastName, phone: data.phone,
      roleId: data.roleId, passwordHash: data.passwordHash, userType: "crm",
    }).returning();
    await tx.insert(employees).values({ userId: user.id, employeeCode: data.employeeCode, firstName: data.firstName, lastName: data.lastName, phone: data.phone, department: data.department, designation: data.designation, joiningDate: data.joiningDate, employmentStatus: data.employmentStatus, personalEmail: data.personalEmail, emergencyContactName: data.emergencyContactName, emergencyContactPhone: data.emergencyContactPhone, address: data.address, bankName: data.bankName, bankAccountNumber: data.bankAccountNumber, bankIfsc: data.bankIfsc });
    return user;
  });
}

export async function createUser(data: typeof users.$inferInsert) {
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