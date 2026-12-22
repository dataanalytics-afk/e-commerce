import { and, eq, isNull } from "drizzle-orm";
import { db } from "../../../../config/database.js";
import { env } from "../../../../config/env.js";
import { OrderError } from "./orders.service.js";
import { orders, razorpayWebhookEvents } from "../orders.schema.js";
import { orderNotifications } from "../notifications.schema.js";
import { validHmac } from "../payments.crypto.js";

type GatewayOrder = { id: string; amount: number; currency: string };
type GatewayPayment = { id: string; order_id: string; amount: number; currency: string; status: string };

async function razorpay<T>(path: string, body?: unknown): Promise<T> {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) throw new OrderError("Online payments are not configured", 503);
  const response = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new OrderError(`Payment provider unavailable (${response.status})`, 502);
  return response.json() as Promise<T>;
}

export async function initiatePayment(id: string, userId: string) {
  const [order] = await db.select().from(orders).where(and(eq(orders.id, id), eq(orders.userId, userId))).limit(1);
  if (!order) throw new OrderError("Order not found", 404);
  if (order.paymentMethod !== "online" || order.status === "cancelled" || order.paymentStatus === "paid") throw new OrderError("This order cannot be paid online", 409);
  if (Date.now() - order.createdAt.getTime() > 30 * 60_000) throw new OrderError("This payment window has expired. Please place a new order.", 409);
  if (order.razorpayOrderId) return { keyId: env.RAZORPAY_KEY_ID, gatewayOrderId: order.razorpayOrderId, amount: order.total, currency: "INR" };
  const created = await razorpay<GatewayOrder>("orders", { amount: order.total, currency: "INR", receipt: `oltimo_${order.id}` });
  if (!created.id || created.amount !== order.total || created.currency !== "INR") throw new OrderError("Invalid payment provider response", 502);
  const [stored] = await db.update(orders).set({ razorpayOrderId: created.id, updatedAt: new Date() })
    .where(and(eq(orders.id, id), isNull(orders.razorpayOrderId), eq(orders.paymentStatus, "pending"))).returning();
  if (!stored) throw new OrderError("Payment state changed. Reload the order.", 409);
  return { keyId: env.RAZORPAY_KEY_ID, gatewayOrderId: created.id, amount: order.total, currency: "INR" };
}

async function markCaptured(gatewayOrderId: string, paymentId: string) {
  const payment = await razorpay<GatewayPayment>(`payments/${encodeURIComponent(paymentId)}`);
  if (payment.id !== paymentId || payment.order_id !== gatewayOrderId || payment.status !== "captured" || payment.currency !== "INR") {
    throw new OrderError("Payment has not been captured", 409);
  }
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.razorpayOrderId, gatewayOrderId)).limit(1).for("update");
    if (!order || order.paymentMethod !== "online" || order.total !== payment.amount) throw new OrderError("Payment does not match this order", 409);
    if (order.paymentStatus === "paid") {
      if (order.razorpayPaymentId !== paymentId) throw new OrderError("Order was paid with another payment", 409);
      return order;
    }
    if (order.paymentStatus === "refund_required") {
      if (order.razorpayPaymentId !== paymentId) throw new OrderError("A second payment needs manual investigation", 409);
      return order;
    }
    if (order.status === "cancelled") {
      const [review] = await tx.update(orders).set({ paymentStatus: "refund_required", razorpayPaymentId: paymentId, paidAt: new Date(), updatedAt: new Date() }).where(eq(orders.id, order.id)).returning();
      return review;
    }
    const [paid] = await tx.update(orders).set({ paymentStatus: "paid", razorpayPaymentId: paymentId, paidAt: new Date(), updatedAt: new Date() }).where(eq(orders.id, order.id)).returning();
    await tx.insert(orderNotifications).values([{ orderId: order.id, eventKey: "paid", channel: "email" }, ...(order.whatsappOptIn ? [{ orderId: order.id, eventKey: "paid", channel: "whatsapp" }] : [])]).onConflictDoNothing();
    return paid;
  });
}

export async function verifyCheckoutPayment(id: string, userId: string, gatewayOrderId: string, paymentId: string, signature: string) {
  const [order] = await db.select().from(orders).where(and(eq(orders.id, id), eq(orders.userId, userId))).limit(1);
  if (!order || order.razorpayOrderId !== gatewayOrderId) throw new OrderError("Order not found", 404);
  if (!validHmac(`${gatewayOrderId}|${paymentId}`, signature, env.RAZORPAY_KEY_SECRET)) throw new OrderError("Invalid payment signature", 400);
  return markCaptured(gatewayOrderId, paymentId);
}

export async function handleRazorpayWebhook(rawBody: Buffer, signature: string, eventId: string) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) throw new OrderError("Webhook is not configured", 503);
  if (!Buffer.isBuffer(rawBody)) throw new OrderError("Expected a JSON webhook body", 415);
  if (!validHmac(rawBody, signature, env.RAZORPAY_WEBHOOK_SECRET)) throw new OrderError("Invalid webhook signature", 400);
  if (!/^[\w-]{1,100}$/.test(eventId)) throw new OrderError("Missing webhook event ID", 400);
  const [seen] = await db.select({ eventId: razorpayWebhookEvents.eventId }).from(razorpayWebhookEvents).where(eq(razorpayWebhookEvents.eventId, eventId)).limit(1);
  if (seen) return;
  let event: { event?: string; payload?: { payment?: { entity?: GatewayPayment } } };
  try { event = JSON.parse(rawBody.toString("utf8")); }
  catch { throw new OrderError("Invalid webhook JSON", 400); }
  if (event.event !== "payment.captured") return;
  const payment = event.payload?.payment?.entity;
  if (!payment?.id || !payment.order_id) throw new OrderError("Invalid payment event", 400);
  await markCaptured(payment.order_id, payment.id);
  await db.insert(razorpayWebhookEvents).values({ eventId }).onConflictDoNothing();
}
