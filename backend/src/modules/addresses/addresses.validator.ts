import { z } from "zod";

export const createAddressSchema = z.object({
  label: z.string().min(1).max(50).optional().default("Home"),
  fullName: z.string().min(2).max(200),
  phone: z.string().min(8).max(20),
  line1: z.string().min(5).max(500),
  line2: z.string().max(500).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  state: z.string().max(100).optional().nullable(),
  pincode: z.string().max(20).optional().nullable(),
  isDefault: z.boolean().optional().default(false),
});

export const updateAddressSchema = createAddressSchema.partial();

export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;