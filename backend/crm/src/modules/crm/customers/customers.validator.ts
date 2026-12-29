import { z } from "zod";

const required = (max: number) => z.string().trim().min(1).max(max);
const phone = z.string().trim().regex(/^\+?[0-9][0-9\s()-]*$/).refine((value) => {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}, "Enter a valid contact number").refine((value) => value.length <= 20, "Contact number is too long");
const optional = <T extends z.ZodType>(schema: T) => z.union([schema, z.literal(""), z.null()]).optional()
  .transform((value) => value === "" ? null : value);

const customerFields = z.object({
  customerName: optional(required(120)),
  companyName: optional(required(160)),
  address: optional(required(2000)),
  contactNumber: optional(phone),
  anotherNumber: optional(phone),
  email: optional(z.email().max(255)),
  convertedBy: z.uuid().nullable().optional(),
  assignedTo: z.uuid().nullable().optional(),
}).strict();

export const importCustomerSchema = customerFields.extend({ customerName: required(120), companyName: required(160), address: required(2000), contactNumber: phone });

export const createCustomerSchema = customerFields.extend({
  customerType: z.enum(["normal", "industry"]),
}).superRefine((input, ctx) => {
  for (const field of requiredFields(input.customerType)) {
    if (!input[field]?.trim()) ctx.addIssue({ code: "custom", path: [field], message: `${field} is required for ${input.customerType} customers` });
  }
});

const requiredFields = (type: "normal" | "industry" | null) =>
  type === "industry" ? (["customerName", "companyName", "address", "contactNumber"] as const) :
  type === "normal" ? (["companyName"] as const) : ([] as const);

export function validateCustomerPatch(
  current: { customerType: "normal" | "industry" | null; customerName: string | null; companyName: string | null; address: string | null; contactNumber: string | null },
  patch: { customerType?: "normal" | "industry"; customerName?: string | null; companyName?: string | null; address?: string | null; contactNumber?: string | null },
) {
  const customerType = patch.customerType ?? current.customerType;
  const merged = { ...current, ...patch };
  return requiredFields(customerType).every((field) => !!merged[field]?.trim());
}

export const updateCustomerSchema = customerFields.extend({
  customerType: z.enum(["normal", "industry"]),
}).partial().refine(
  (input) => Object.keys(input).length > 0, "At least one field is required",
);
