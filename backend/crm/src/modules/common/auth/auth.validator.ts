import { z } from "zod";

export const registerSchema = z.object({
  firstName: z.string().min(2).max(100),
  lastName: z.string().min(1).max(100).optional(),
  email: z
    .string()
    .email()
    .max(255)
    .transform((val) => val.toLowerCase()),
  phone: z
    .string()
    .min(10)
    .max(20)
    .regex(/^[0-9+\-\s]+$/, "Invalid phone number"),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z
    .string()
    .email()
    .max(255)
    .transform((val) => val.toLowerCase()),
  password: z.string().min(8).max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(20, "Invalid refresh token"),
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(20, "Invalid refresh token"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;