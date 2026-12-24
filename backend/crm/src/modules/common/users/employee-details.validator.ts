import { z } from "zod";
import { passwordSchema } from "../../../shared/password.js";

const phone = z.string().trim().min(6).max(20).regex(/^[0-9+()\-\s]+$/);
const date = z.iso.date().refine(value => value <= new Date().toISOString().slice(0, 10), "Joining date cannot be in the future");
const optionalText = (max: number) => z.string().trim().min(1).max(max).nullable().optional();

export const detailsFields = {
  firstName: z.string().trim().min(1).max(100),
  lastName: optionalText(100),
  employeeCode: z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/),
  phone,
  department: z.string().trim().min(1).max(100),
  designation: z.string().trim().min(1).max(100),
  joiningDate: date,
  employmentStatus: z.enum(["active", "on_leave", "inactive", "terminated"]),
  personalEmail: z.email().max(255).nullable().optional(),
  emergencyContactName: optionalText(100),
  emergencyContactPhone: phone.nullable().optional(),
  address: optionalText(2000),
  bankName: optionalText(100),
  bankAccountNumber: optionalText(64),
  bankIfsc: optionalText(32),
};

export const createEmployeeSchema = z.object({
  ...detailsFields,
  password: passwordSchema,
  roleId: z.uuid(),
}).strict();

export const updateEmployeeSchema = z.object(detailsFields).partial().strict().refine(
  value => Object.keys(value).length > 0, "At least one field is required",
);

export const resetPasswordSchema = z.object({ password: passwordSchema }).strict();
