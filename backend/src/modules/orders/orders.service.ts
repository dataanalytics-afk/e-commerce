import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "../../config/database.js";
import { productVariants } from "../products/product-variants.schema.js";
import { products } from "../products/products.schema.js";
import { findAllOrders, findOrderById, findOrdersByUserId } from "./orders.repository.js";
import { orderItems, orders, type Order } from "./orders.schema.js";
import { guestOrderAccess } from "./guest-order-access.schema.js";
import { createHash } from "node:crypto";
import { isStockReserved } from "./orders.stock.js";
import type { CreateOrderInput, UpdateOrderStatusInput } from "./orders.validator.js";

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
        variantName: row.variant.name,
        unitPrice: row.variant.price,
        quantity,
        lineTotal: row.variant.price * quantity,
      });
    }

    const [order] = await tx
      .insert(orders)
      .values({
        userId,
        total: lines.reduce((s, l) => s + l.lineTotal, 0),
        shippingName: input.shippingName,
        shippingPhone: input.shippingPhone,
        shippingAddress: input.shippingAddress,
        notes: input.notes ?? null,
        status: "pending",
      })
      .returning();
    const items = await tx
      .insert(orderItems)
      .values(lines.map((l) => ({ ...l, orderId: order.id })))
      .returning();

    if (guest) await tx.insert(guestOrderAccess).values({ orderId: order.id, email: guest.email, tokenHash: createHash("sha256").update(guest.token).digest("hex") });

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

async function setStatus(id: string, next: Order["status"]) {
  return db.transaction(async (tx) => {
    const [cur] = await tx.select().from(orders).where(eq(orders.id, id)).limit(1).for("update");
    if (!cur) throw new OrderError("Order not found", 404);
    if (cur.status === next) return cur;

    const wasReserved = isStockReserved(cur);
    const willReserve = isStockReserved({ userId: cur.userId, status: next });
    if (wasReserved && !willReserve) await moveStock(tx, id, "restore");
    else if (!wasReserved && willReserve) await moveStock(tx, id, "take");

    const [row] = await tx.update(orders).set({ status: next, updatedAt: new Date() }).where(eq(orders.id, id)).returning();
    return row;
  });
}

/** Admin status change; cancelling returns stock, re-opening takes it again */
export async function changeOrderStatus(id: string, input: UpdateOrderStatusInput) {
  await setStatus(id, input.status);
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
