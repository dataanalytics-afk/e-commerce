import { z } from "zod";

export const createCallSchema = z.object({
  outcome: z.enum(["connected", "no_answer", "busy", "switched_off", "wrong_number", "callback_requested"]),
  purpose: z.enum(["payment", "product_requirement"]),
  response: z.string().max(10000).nullable(),
  interest: z.enum(["needs_quote", "has_stock", "order_expected", "not_interested"]).nullable(),
  nextAction: z.enum(["call", "visit", "send_quote", "send_sample", "none"]),
  followUpAt: z.iso.datetime({ offset: true }).nullable(),
  assignedTo: z.uuid().nullable().optional(),
}).strict().superRefine((value, ctx) => {
  if ((value.outcome === "connected" || value.outcome === "callback_requested") && !value.response?.trim()) {
    ctx.addIssue({ code: "custom", path: ["response"], message: "Describe the customer's response" });
  }
  if (value.nextAction !== "none" && (!value.followUpAt || new Date(value.followUpAt).getTime() <= Date.now())) {
    ctx.addIssue({ code: "custom", path: ["followUpAt"], message: "A future follow-up is required" });
  }
  if (value.nextAction === "none" && value.followUpAt !== null) {
    ctx.addIssue({ code: "custom", path: ["followUpAt"], message: "Follow-up must be null when next action is none" });
  }
});
