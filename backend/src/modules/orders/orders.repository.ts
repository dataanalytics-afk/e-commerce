import { desc, eq } from "drizzle-orm";
import { db } from "../../config/database.js";
import { orders, orderItems, type Order } from "./orders.schema.js";

export type NewOrderItem = {
  productId: string | null;
  variantId: string | null;
  productName: string;
  variantName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export async function createOrderWithItems(
  orderData: {
    userId: string;
    total: number;
    shippingName: string;
    shippingPhone: string;
    shippingAddress: string;
    notes?: string | null;
  },
  items: NewOrderItem[],
) {
  return db.transaction(async (tx) => {
    const [order] = await tx
      .insert(orders)
      .values({
        userId: orderData.userId,
        total: orderData.total,
        shippingName: orderData.shippingName,
        shippingPhone: orderData.shippingPhone,
        shippingAddress: orderData.shippingAddress,
        notes: orderData.notes ?? null,
        status: "pending",
      })
      .returning();

    const createdItems = await tx
      .insert(orderItems)
      .values(items.map((i) => ({ ...i, orderId: order.id })))
      .returning();

    return { order, items: createdItems };
  });
}

export async function findOrdersByUserId(userId: string) {
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt));

  return Promise.all(
    rows.map(async (order) => {
      const items = await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));
      return { ...order, items };
    }),
  );
}

export async function findAllOrders() {
  const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));

  return Promise.all(
    rows.map(async (order) => {
      const items = await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));
      return { ...order, items };
    }),
  );
}

export async function findOrderById(id: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);

  if (!order) return null;

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, id));

  return { ...order, items };
}

export async function updateOrderStatus(
  id: string,
  status: Order["status"],
) {
  const [row] = await db
    .update(orders)
    .set({ status, updatedAt: new Date() })
    .where(eq(orders.id, id))
    .returning();
  return row ?? null;
}