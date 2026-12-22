import { z } from "zod";

const requiredText = (max: number) =>
  z.string().trim().min(1, "Content cannot be empty").max(max);

/**
 * Each block type carries only the fields it needs, so the database never
 * receives a heading without a level or a list without items.
 */
export const descriptionBlockSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("heading"),
    level: z.number().int().min(2).max(4).default(2),
    content: requiredText(200),
  }),
  z.object({
    type: z.literal("paragraph"),
    content: requiredText(5000),
  }),
  z.object({
    type: z.literal("bullet_list"),
    items: z.array(requiredText(500)).min(1, "Add at least one item").max(50),
  }),
  z.object({
    type: z.literal("numbered_list"),
    items: z.array(requiredText(500)).min(1, "Add at least one item").max(50),
  }),
  z.object({
    type: z.literal("note"),
    content: requiredText(1000),
  }),
  z.object({
    type: z.literal("divider"),
  }),
]);

export const descriptionBlocksSchema = z.array(descriptionBlockSchema).max(100);

export type DescriptionBlockInput = z.infer<typeof descriptionBlockSchema>;
