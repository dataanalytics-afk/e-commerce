import { and, eq, isNull, lt, or } from "drizzle-orm";
import { db } from "../../../../config/database.js";
import { env, mailConfigured } from "../../../../config/env.js";
import { logger } from "../../../../config/logger.js";
import { sendMail } from "../../../../config/mailer.js";
import { users } from "../../../common/users/users.schema.js";
import { guestOrderAccess } from "../guest-order-access.schema.js";
import { orderNotifications } from "../notifications.schema.js";
import { orders } from "../orders.schema.js";

function whatsappConfigured() {
  return Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID && /^v\d+\.\d+$/.test(env.WHATSAPP_GRAPH_VERSION) && env.WHATSAPP_ORDER_TEMPLATE);
}

function recipientPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  if (!/^\d{10,15}$/.test(normalized)) throw new Error("Invalid WhatsApp destination number");
  return normalized;
}

async function sendWhatsApp(phone: string, orderId: string, event: string) {
  const response = await fetch(`https://graph.facebook.com/${env.WHATSAPP_GRAPH_VERSION}/${encodeURIComponent(env.WHATSAPP_PHONE_NUMBER_ID)}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", to: recipientPhone(phone), type: "template",
      template: { name: env.WHATSAPP_ORDER_TEMPLATE, language: { code: env.WHATSAPP_TEMPLATE_LANGUAGE },
        components: [{ type: "body", parameters: [{ type: "text", text: orderId.slice(0, 8) }, { type: "text", text: event }] }] },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`WhatsApp provider rejected notification (${response.status})`);
}

async function sendOne(row: typeof orderNotifications.$inferSelect) {
  const [order] = await db.select().from(orders).where(eq(orders.id, row.orderId)).limit(1);
  if (!order) throw new Error("Order was removed");
  if (row.channel === "whatsapp") {
    if (!order.whatsappOptIn) throw new Error("Customer did not opt in to WhatsApp");
    await sendWhatsApp(order.shippingPhone, order.id, row.eventKey);
    return;
  }
  const [user] = order.userId ? await db.select({ email: users.email }).from(users).where(eq(users.id, order.userId)).limit(1) : [];
  const [guest] = order.userId ? [] : await db.select({ email: guestOrderAccess.email }).from(guestOrderAccess).where(eq(guestOrderAccess.orderId, order.id)).limit(1);
  const to = user?.email ?? guest?.email;
  if (!to) throw new Error("Customer email is missing");
  const status = row.eventKey === "placed" ? "received" : row.eventKey === "paid" ? "paid" : row.eventKey;
  const result = await sendMail({
    to: [to], subject: `Oltimo order ${order.id.slice(0, 8)}: ${status}`,
    text: `Your Oltimo order ${order.id} is ${status}. Total: Rs ${(order.total / 100).toFixed(2)}. Please contact Oltimo if you need help.`,
    html: `<p>Your Oltimo order <strong>${order.id}</strong> is <strong>${status}</strong>.</p><p>Total: Rs ${(order.total / 100).toFixed(2)}</p><p>Please contact Oltimo if you need help.</p>`,
  });
  if (!result.sent) throw new Error(result.reason);
}

let running = false;
export async function processOrderNotifications() {
  if (running) return;
  running = true;
  try {
    const retryBefore = new Date(Date.now() - 5 * 60_000);
    const candidates = await db.select().from(orderNotifications).where(or(
      eq(orderNotifications.status, "pending"),
      and(eq(orderNotifications.status, "failed"), lt(orderNotifications.attemptedAt, retryBefore)),
      and(eq(orderNotifications.status, "sending"), lt(orderNotifications.attemptedAt, retryBefore)),
    )).limit(20);
    for (const row of candidates) {
      if (row.channel === "email" && !mailConfigured) continue;
      if (row.channel === "whatsapp" && !whatsappConfigured()) continue;
      const [claimed] = await db.update(orderNotifications).set({ status: "sending", attemptedAt: new Date(), attempts: row.attempts + 1 })
        .where(and(eq(orderNotifications.id, row.id), eq(orderNotifications.status, row.status), row.attemptedAt ? eq(orderNotifications.attemptedAt, row.attemptedAt) : isNull(orderNotifications.attemptedAt))).returning();
      if (!claimed) continue;
      try {
        await sendOne(claimed);
        await db.update(orderNotifications).set({ status: "sent", sentAt: new Date(), lastError: null }).where(eq(orderNotifications.id, claimed.id));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Notification failed";
        logger.error(`[order-notification] ${claimed.id} ${claimed.channel}: ${message}`);
        await db.update(orderNotifications).set({ status: "failed", lastError: message.slice(0, 500) }).where(eq(orderNotifications.id, claimed.id));
      }
    }
  } finally { running = false; }
}
