import { AppError } from "../../../shared/errors.js";
import { createCustomer, findCrmEmployee, findCustomer, listCustomers, updateCustomer } from "./customers.repository.js";
import type { z } from "zod";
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

export async function addCustomer(input: z.infer<typeof createCustomerSchema>) {
  await verifyConverter(input.convertedBy);
  return withConverterConstraint(() => createCustomer(input));
}

export async function getCustomers(limit: number, cursor?: { createdAt: Date; id: string }) {
  return listCustomers(limit, cursor);
}

export async function getCustomer(id: string) {
  const row = await findCustomer(id);
  if (!row) throw new AppError("Customer not found", 404);
  return row;
}

export async function editCustomer(id: string, input: z.infer<typeof updateCustomerSchema>) {
  await verifyConverter(input.convertedBy);
  const row = await withConverterConstraint(() => updateCustomer(id, input));
  if (!row) throw new AppError("Customer not found", 404);
  return row;
}
