import { z } from "zod";

const amount = z.string().regex(/^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/).nullable().optional();
const day = z.iso.date().nullable().optional();
const text = (max: number) => z.string().max(max).nullable().optional();

export const accountOrderDetailsSchema = z.object({
  paymentTerms: text(500), dispatchDate: day, status: text(120), orderValue: amount,
  previousPendingPayment: amount, paymentReceivedAtDelivery: amount, paymentDate: day,
  paymentReceived: amount, updatedPaymentTerms: text(500),
  approval: text(500), stockAvailable: text(500),
  reviewStatus: z.enum(["draft", "completed"]).optional(),
}).strict();

export const laterPaymentSchema = z.object({
  amount: z.string().regex(/^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/).refine((value) => /[1-9]/.test(value)),
  paidOn: z.iso.date(),
  reference: z.string().max(120).optional(),
  note: z.string().max(500).optional(),
}).strict();

export const createCallSchema = z.object({
  outcome: z.enum(["connected", "no_answer", "busy", "switched_off", "wrong_number", "callback_requested"]),
  purpose: z.enum(["payment", "product_requirement"]),
  productId: z.uuid().nullable().optional(),
  variantId: z.uuid().nullable().optional(),
  response: z.string().max(10000).nullable(),
  interest: z.enum(["needs_quote", "has_stock", "order_expected", "not_interested"]).nullable(),
  nextAction: z.enum(["call", "visit", "send_quote", "send_sample", "none"]),
  followUpAt: z.iso.datetime({ offset: true }).nullable(),
  assignedTo: z.uuid().nullable().optional(),
}).strict().superRefine((value, ctx) => {
  if (value.variantId && !value.productId) ctx.addIssue({ code: "custom", path: ["productId"], message: "Product is required for a variant" });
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
