import { and, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db } from "../../config/database.js";
import { productVariants } from "../products/product-variants.schema.js";
import { products } from "../products/products.schema.js";
import { findAllOrders, findOrderById, findOrdersByUserId } from "./orders.repository.js";
import { orderItems, orders, type Order } from "./orders.schema.js";
import { guestOrderAccess } from "./guest-order-access.schema.js";
import { createHash } from "node:crypto";
import { isStockReserved } from "./orders.stock.js";
import type { CreateOrderInput, UpdateOrderStatusInput } from "./orders.validator.js";
import { env } from "../../config/env.js";
import { orderNotifications } from "./notifications.schema.js";
import { checkServiceability } from "./shipping.service.js";
import { canChangeOrderStatus } from "./orders.lifecycle.js";
import { taxInvoices } from "./invoices.schema.js";
import { coupons } from "../admin/coupons.schema.js";
import { allocateDiscount, couponDiscount } from "../admin/coupons.discount.js";

export class OrderError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "OrderError";
  }
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Place an order in one transaction. Account orders reserve stock immediately.
 * Guest requests check availability but reserve stock only when staff moves
 * them into processing, so anonymous requests cannot hold inventory.
 */
export async function createOrder(userId: string | null, input: CreateOrderInput, guest?: { email: string; token: string }) {
  if (input.paymentMethod === "online" && (!userId || !env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_WEBHOOK_SECRET || !env.SHIPPING_INCLUDED_IN_PRICES)) {
    throw new OrderError("Online payment is unavailable. Please select cash on delivery.", 503);
  }
  if (env.SHIPPING_INCLUDED_IN_PRICES) {
    const pin = input.shippingAddress.match(/([1-9]\d{5})\s*$/)?.[1];
    if (!pin) throw new OrderError("A valid delivery PIN is required", 400);
    if (!(await checkServiceability(pin, input.paymentMethod === "cod")).serviceable) throw new OrderError("Delivery is unavailable at this PIN and payment method", 409);
  }
  // the same variant twice in one cart counts as one line
  const qtyByVariant = new Map<string, number>();
  for (const i of input.items) qtyByVariant.set(i.variantId, (qtyByVariant.get(i.variantId) ?? 0) + i.quantity);

  return db.transaction(async (tx) => {
    const ids = [...qtyByVariant.keys()];
    const rows = await tx
      .select({ variant: productVariants, product: products })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(inArray(productVariants.id, ids));
    const byId = new Map(rows.map((r) => [r.variant.id, r]));

    const lines = [];
    for (const [variantId, quantity] of qtyByVariant) {
      const row = byId.get(variantId);
      if (!row) throw new OrderError("An item in your cart no longer exists. Please refresh your cart.", 400);
      if (!row.product.isActive) throw new OrderError(`"${row.product.name}" is no longer available`, 400);
      if (!row.product.hsnCode || row.product.gstRate === null) throw new OrderError(`"${row.product.name}" needs HSN and GST rate before checkout`, 409);

      if (guest) {
        if (row.variant.stock < quantity) throw new OrderError(`Only ${row.variant.stock} left of "${row.product.name} (${row.variant.name})". Please lower the quantity.`, 409);
      } else {
        const [taken] = await tx
          .update(productVariants)
          .set({ stock: sql`${productVariants.stock} - ${quantity}`, updatedAt: new Date() })
          .where(and(eq(productVariants.id, variantId), gte(productVariants.stock, quantity)))
          .returning({ id: productVariants.id });
        if (!taken) throw new OrderError(`Only ${row.variant.stock} left of "${row.product.name} (${row.variant.name})". Please lower the quantity.`, 409);
      }

      lines.push({
        productId: row.product.id,
        variantId,
        productName: row.product.name,
        hsnCode: row.product.hsnCode,
        gstRate: row.product.gstRate,
        variantName: row.variant.name,
        unitPrice: row.variant.price,
        quantity,
        lineTotal: row.variant.price * quantity,
        lineDiscount: 0,
      });
    }

    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    let discountTotal = 0;
    if (input.couponCode) {
      const [coupon] = await tx.select().from(coupons).where(eq(coupons.code, input.couponCode)).limit(1).for("update");
      if (guest && coupon && coupon.usageLimit !== null) throw new OrderError("Sign in to use this limited coupon", 409);
      const amount = coupon ? couponDiscount(coupon, subtotal) : null;
      if (!coupon || amount === null || amount <= 0) throw new OrderError("Coupon is unavailable for this order", 409);
      discountTotal = amount;
      await tx.update(coupons).set({ usedCount: coupon.usedCount + 1, updatedAt: new Date() }).where(eq(coupons.code, coupon.code));
    }
    const allocated = allocateDiscount(lines.map(line => line.lineTotal), discountTotal);
    lines.forEach((line, index) => { line.lineDiscount = allocated[index]; line.lineTotal -= allocated[index]; });

    const [order] = await tx
      .insert(orders)
      .values({
        userId,
        total: subtotal - discountTotal,
        couponCode: input.couponCode ?? null,
        discountTotal,
        shippingName: input.shippingName,
        shippingPhone: input.shippingPhone,
        shippingAddress: input.shippingAddress,
        notes: input.notes ?? null,
        status: "pending",
        paymentMethod: input.paymentMethod,
        whatsappOptIn: input.whatsappOptIn,
      })
      .returning();
    const items = await tx
      .insert(orderItems)
      .values(lines.map((l) => ({ ...l, orderId: order.id })))
      .returning();

    if (guest) await tx.insert(guestOrderAccess).values({ orderId: order.id, email: guest.email, tokenHash: createHash("sha256").update(guest.token).digest("hex") });
    await tx.insert(orderNotifications).values([{ orderId: order.id, eventKey: "placed", channel: "email" }, ...(input.whatsappOptIn ? [{ orderId: order.id, eventKey: "placed", channel: "whatsapp" }] : [])]);

    return { ...order, items };
  });
}

export async function getGuestOrder(id: string, token: string) {
  const hash = createHash("sha256").update(token).digest("hex");
  const [access] = await db.select({ orderId: guestOrderAccess.orderId }).from(guestOrderAccess)
    .where(and(eq(guestOrderAccess.orderId, id), eq(guestOrderAccess.tokenHash, hash))).limit(1);
  if (!access) throw new OrderError("Order not found", 404);
  return getOrderById(id, undefined, true);
}

export async function getMyOrders(userId: string) {
  return findOrdersByUserId(userId);
}

export async function getAllOrders() {
  return findAllOrders();
}

export async function getOrderById(id: string, userId?: string, isAdmin?: boolean) {
  const order = await findOrderById(id);
  if (!order || (!isAdmin && order.userId !== userId)) {
    throw new OrderError("Order not found", 404);
  }
  return order;
}

/** Give stock back (cancel) or take it again (un-cancel) for every line */
async function moveStock(tx: Tx, orderId: string, direction: "restore" | "take") {
  const lines = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  for (const l of lines) {
    if (!l.variantId) continue; // variant was deleted since — nothing to restore
    if (direction === "restore") {
      await tx
        .update(productVariants)
        .set({ stock: sql`${productVariants.stock} + ${l.quantity}`, updatedAt: new Date() })
        .where(eq(productVariants.id, l.variantId));
    } else {
      const [ok] = await tx
        .update(productVariants)
        .set({ stock: sql`${productVariants.stock} - ${l.quantity}`, updatedAt: new Date() })
        .where(and(eq(productVariants.id, l.variantId), gte(productVariants.stock, l.quantity)))
        .returning({ id: productVariants.id });
      if (!ok) throw new OrderError(`Not enough stock to re-open this order (${l.productName} – ${l.variantName})`, 409);
    }
  }
}

async function setStatus(id: string, next: Order["status"], dispatch = false) {
  return db.transaction(async (tx) => {
    const [cur] = await tx.select().from(orders).where(eq(orders.id, id)).limit(1).for("update");
    if (!cur) throw new OrderError("Order not found", 404);
    if (cur.status === next) return cur;
    if (!canChangeOrderStatus(cur.status, next, dispatch)) {
      throw new OrderError(next === "shipped" ? "Record a Shiprocket AWB to mark this order shipped" : `Cannot move an order from ${cur.status} to ${next}`, 409);
    }
    if (next === "cancelled" && ["paid", "refund_required"].includes(cur.paymentStatus)) {
      throw new OrderError("A paid order needs a refund review before cancellation.", 409);
    }
    if (next === "cancelled") {
      const [invoice] = await tx.select({ orderId: taxInvoices.orderId }).from(taxInvoices).where(eq(taxInvoices.orderId, id)).limit(1);
      if (invoice) throw new OrderError("This order has a GST invoice. Handle any cancellation with a credit note review.", 409);
    }
    if (cur.paymentMethod === "online" && cur.paymentStatus !== "paid" && next !== "cancelled") {
      throw new OrderError("This order must be paid before processing or dispatch.", 409);
    }

    const wasReserved = isStockReserved(cur);
    const willReserve = isStockReserved({ userId: cur.userId, status: next });
    if (wasReserved && !willReserve) await moveStock(tx, id, "restore");
    else if (!wasReserved && willReserve) await moveStock(tx, id, "take");

    if (cur.couponCode && (cur.status === "cancelled") !== (next === "cancelled")) {
      const [coupon] = await tx.select().from(coupons).where(eq(coupons.code, cur.couponCode)).limit(1).for("update");
      if (coupon) {
        if (next !== "cancelled" && coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) throw new OrderError("Coupon has reached its use limit; this order cannot be reopened", 409);
        await tx.update(coupons).set({ usedCount: Math.max(0, coupon.usedCount + (next === "cancelled" ? -1 : 1)), updatedAt: new Date() }).where(eq(coupons.code, coupon.code));
      }
    }

    const [row] = await tx.update(orders).set({ status: next, updatedAt: new Date() }).where(eq(orders.id, id)).returning();
    await tx.insert(orderNotifications).values([{ orderId: id, eventKey: next, channel: "email" }, ...(cur.whatsappOptIn ? [{ orderId: id, eventKey: next, channel: "whatsapp" }] : [])]).onConflictDoNothing();
    return row;
  });
}

/** Admin status change; cancelling returns stock, re-opening takes it again */
export async function changeOrderStatus(id: string, input: UpdateOrderStatusInput, dispatch = false) {
  await setStatus(id, input.status, dispatch);
  return findOrderById(id);
}

/** A customer cancels their own order while it is still pending */
export async function cancelMyOrder(id: string, userId: string) {
  const order = await findOrderById(id);
  if (!order || order.userId !== userId) throw new OrderError("Order not found", 404);
  if (order.status !== "pending") {
    throw new OrderError("This order is already being processed and can't be cancelled online. Please call us.", 409);
  }
  await setStatus(id, "cancelled");
  return findOrderById(id);
}

/** Release stock from abandoned online checkouts after the payment window. */
export async function expireUnpaidOnlineOrders() {
  const cutoff = new Date(Date.now() - 30 * 60_000);
  const stale = await db.select({ id: orders.id }).from(orders).where(and(
    eq(orders.paymentMethod, "online"), eq(orders.paymentStatus, "pending"),
    eq(orders.status, "pending"), lt(orders.createdAt, cutoff),
  )).limit(100);
  for (const row of stale) {
    try { await setStatus(row.id, "cancelled"); }
    catch (error) {
      if (!(error instanceof OrderError && error.statusCode === 409)) throw error;
    }
  }
}
