import { z } from "zod";

export const createOrderSchema = z.object({
  shippingName: z.string().min(2).max(200),
  shippingPhone: z.string().min(8).max(20),
  shippingAddress: z.string().min(10).max(1000),
  notes: z.string().max(1000).optional(),
  paymentMethod: z.enum(["cod", "online"]).default("cod"),
  whatsappOptIn: z.boolean().default(false),
  couponCode: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,32}$/).optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.number().int().min(1).max(999),
      }),
    )
    .min(1, "At least one item is required"),
});

export const createGuestOrderSchema = createOrderSchema.extend({
  email: z.email().max(200),
  paymentMethod: z.literal("cod").default("cod"),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "pending",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ]),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
