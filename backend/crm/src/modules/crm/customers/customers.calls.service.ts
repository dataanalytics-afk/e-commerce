import type { z } from "zod";
import { AppError } from "../../../shared/errors.js";
import { findCallAssignee, findCustomer } from "./customers.repository.js";
import { appendLaterPayment, completeCall, findCalls, findFollowUps, findPaymentReviews, paymentReviewSummary, findProductSelection, insertCall, saveAccountOrderDetails, verifyPaymentCall } from "./customers.calls.repository.js";
import type { accountOrderDetailsSchema, createCallSchema, laterPaymentSchema } from "./customers.calls.validator.js";

export async function addCall(customerId: string, actorId: string, input: z.infer<typeof createCallSchema>) {
  const customer = await findCustomer(customerId);
  if (!customer) throw new AppError("Customer not found", 404);
  if (input.nextAction !== "visit" && input.assignedTo != null) {
    throw new AppError("Explicit assignee is only allowed for visits", 400);
  }
  const owner = input.nextAction !== "none" && customer.assignedTo && await findCallAssignee(customer.assignedTo)
    ? customer.assignedTo : null;
  const assignedTo = input.assignedTo ?? owner ?? actorId;
  if (input.nextAction !== "none" && !await findCallAssignee(assignedTo)) throw new AppError("Assigned employee must be active and able to read customers", 400);
  if (input.productId && !await findProductSelection(input.productId, input.variantId)) throw new AppError("Product or variant not found", 400);
  return insertCall({
    customerId, createdBy: actorId, outcome: input.outcome, purpose: input.purpose, response: input.response,
    interest: input.interest, nextAction: input.nextAction, productId: input.productId ?? null, variantId: input.variantId ?? null,
    followUpAt: input.followUpAt ? new Date(input.followUpAt) : null, assignedTo,
  });
}

export async function getCalls(customerId: string, limit: number, cursor?: { createdAt: Date; id: string }) {
  if (!await findCustomer(customerId)) throw new AppError("Customer not found", 404);
  return findCalls(customerId, limit, cursor);
}

export { findFollowUps, findPaymentReviews, paymentReviewSummary };

export async function updateAccountOrderDetails(customerId: string, callId: string, actorId: string, input: z.infer<typeof accountOrderDetailsSchema>) {
  const row = await saveAccountOrderDetails(customerId, callId, actorId, input);
  if (!row) throw new AppError("Eligible product requirement call not found", 404);
  return row;
}

export async function addLaterPayment(customerId: string, callId: string, actorId: string, input: z.infer<typeof laterPaymentSchema>) {
  return appendLaterPayment(customerId, callId, actorId, input);
}

export async function verifyCallPayment(customerId: string, callId: string, actorId: string) {
  const row = await verifyPaymentCall(customerId, callId, actorId);
  if (!row) throw new AppError("Unverified payment call not found", 404);
  return row;
}

export async function markCallComplete(customerId: string, callId: string, actorId: string, isAdmin: boolean) {
  const row = await completeCall(customerId, callId, actorId, isAdmin);
  if (!row) throw new AppError("Open follow-up not found", 404);
  return row;
}
