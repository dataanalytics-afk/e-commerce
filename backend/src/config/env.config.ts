import { z } from "zod";

export const envSchema = z.object({
    NODE_ENV: z
        .enum(["development", "production", "test"])
        .default("development"),
    
    PORT: z.coerce.number().int().positive().default(4000),

    FRONTEND_URL: z.string().url().default("http://localhost:3000"),
})

export function validateEnv(config: Record<string, unknown>) {
    return envSchema.parse(config);
}