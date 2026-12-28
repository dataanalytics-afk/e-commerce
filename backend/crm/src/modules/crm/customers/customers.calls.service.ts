import type { z } from "zod";
import { AppError } from "../../../shared/errors.js";
import { findCallAssignee, findCustomer } from "./customers.repository.js";
import { completeCall, findCalls, findFollowUps, insertCall } from "./customers.calls.repository.js";
import type { createCallSchema } from "./customers.calls.validator.js";

export async function addCall(customerId: string, actorId: string, input: z.infer<typeof createCallSchema>) {
  if (!await findCustomer(customerId)) throw new AppError("Customer not found", 404);
  const assignedTo = input.assignedTo ?? actorId;
  if (input.nextAction !== "none" && !await findCallAssignee(assignedTo)) throw new AppError("Assigned employee must be active and able to read customers", 400);
  return insertCall({
    customerId, createdBy: actorId, outcome: input.outcome, response: input.response,
    interest: input.interest, nextAction: input.nextAction,
    followUpAt: input.followUpAt ? new Date(input.followUpAt) : null, assignedTo,
  });
}

export async function getCalls(customerId: string, limit: number, cursor?: { createdAt: Date; id: string }) {
  if (!await findCustomer(customerId)) throw new AppError("Customer not found", 404);
  return findCalls(customerId, limit, cursor);
}

export { findFollowUps };

export async function markCallComplete(customerId: string, callId: string, actorId: string, isAdmin: boolean) {
  const row = await completeCall(customerId, callId, actorId, isAdmin);
  if (!row) throw new AppError("Open follow-up not found", 404);
  return row;
}
