import { z } from "zod";

const required = (max: number) => z.string().trim().min(1).max(max);
const phone = z.string().trim().regex(/^\+?[0-9][0-9\s()-]*$/).refine((value) => {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}, "Enter a valid contact number").refine((value) => value.length <= 20, "Contact number is too long");
const optional = <T extends z.ZodType>(schema: T) => z.union([schema, z.literal(""), z.null()]).optional()
  .transform((value) => value === "" ? null : value);

export const createCustomerSchema = z.object({
  customerName: required(120),
  companyName: required(160),
  address: required(2000),
  contactNumber: phone,
  anotherNumber: optional(phone),
  email: optional(z.email().max(255)),
  convertedBy: z.uuid().nullable().optional(),
  assignedTo: z.uuid().nullable().optional(),
}).strict();

export const updateCustomerSchema = createCustomerSchema.partial().refine(
  (input) => Object.keys(input).length > 0, "At least one field is required",
);
