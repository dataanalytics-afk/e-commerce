import { desc, eq, inArray } from "drizzle-orm";
import { db } from "../../../config/database.js";
import { orders, orderItems, type Order } from "./orders.schema.js";

/** Attach items to orders with ONE query (was one query per order) */
async function withItems(rows: Order[]) {
  if (!rows.length) return [];
  const items = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, rows.map((o) => o.id)));
  const byOrder = new Map<string, (typeof items)[number][]>();
  for (const it of items) {
    const list = byOrder.get(it.orderId);
    if (list) list.push(it);
    else byOrder.set(it.orderId, [it]);
  }
  return rows.map((o) => ({ ...o, items: byOrder.get(o.id) ?? [] }));
}

export async function findOrdersByUserId(userId: string) {
  return withItems(await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt)));
}

export async function findAllOrders() {
  return withItems(await db.select().from(orders).orderBy(desc(orders.createdAt)));
}

export async function findOrderById(id: string) {
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) return null;
  const [full] = await withItems([order]);
  return full;
}
