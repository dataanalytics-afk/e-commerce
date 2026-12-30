import { AppError } from "../../../shared/errors.js";
import { createCustomer, findCallAssignee, findCrmEmployee, findCustomer, isCustomerAdmin, listCustomers, updateCustomer } from "./customers.repository.js";
import type { z } from "zod";
import { validateCustomerPatch } from "./customers.validator.js";
import type { createCustomerSchema, updateCustomerSchema } from "./customers.validator.js";

async function verifyConverter(convertedBy: string | null | undefined) {
  if (convertedBy && !await findCrmEmployee(convertedBy)) {
    throw new AppError("Converted by must be a CRM employee", 400);
  }
}

async function withConverterConstraint<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23503") {
      throw new AppError("Converted by must be a CRM employee", 400);
    }
    throw error;
  }
}

async function verifyOwner(actorId: string, assignedTo: string | null | undefined) {
  if (assignedTo === undefined) return;
  if (!await isCustomerAdmin(actorId)) throw new AppError("Only admins may change customer owner", 403);
  if (assignedTo && !await findCallAssignee(assignedTo)) {
    throw new AppError("Assigned employee must be active and able to read customers", 400);
  }
}

export async function addCustomer(actorId: string, input: z.infer<typeof createCustomerSchema>) {
  await verifyOwner(actorId, input.assignedTo);
  await verifyConverter(input.convertedBy);
  return withConverterConstraint(() => createCustomer(input));
}

export async function getCustomers(limit: number, cursor?: { createdAt: Date; id: string }, search?: string) {
  return listCustomers(limit, cursor, search);
}

export async function getCustomer(id: string) {
  const row = await findCustomer(id);
  if (!row) throw new AppError("Customer not found", 404);
  return row;
}

export async function editCustomer(id: string, actorId: string, input: z.infer<typeof updateCustomerSchema>) {
  await verifyOwner(actorId, input.assignedTo);
  await verifyConverter(input.convertedBy);
  const row = await withConverterConstraint(() => updateCustomer(id, input, (current) => {
    if (!validateCustomerPatch(current, input)) {
      throw new AppError("Customer type requires additional customer fields", 400);
    }
  }));
  if (!row) throw new AppError("Customer not found", 404);
  return row;
}
