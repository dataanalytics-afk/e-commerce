import { eq } from "drizzle-orm";
import { db } from "../../config/database.js";
import { productVariants } from "../products/product-variants.schema.js";
import { products } from "../products/products.schema.js";
import {
  createOrderWithItems,
  findAllOrders,
  findOrderById,
  findOrdersByUserId,
  updateOrderStatus,
} from "./orders.repository.js";
import type {
  CreateOrderInput,
  UpdateOrderStatusInput,
} from "./orders.validator.js";

export class OrderError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "OrderError";
  }
}

export async function createOrder(userId: string, input: CreateOrderInput) {
  const lineItems = [];

  for (const item of input.items) {
    const [variant] = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.id, item.variantId))
      .limit(1);

    if (!variant) {
      throw new OrderError(`Variant not found: ${item.variantId}`, 400);
    }

    if (variant.stock < item.quantity) {
      throw new OrderError(
        `Insufficient stock for variant "${variant.name}" (available: ${variant.stock})`,
        400,
      );
    }

    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.id, variant.productId))
      .limit(1);

    if (!product || !product.isActive) {
      throw new OrderError("Product is not available", 400);
    }

    const lineTotal = variant.price * item.quantity;
    lineItems.push({
      productId: product.id,
      variantId: variant.id,
      productName: product.name,
      variantName: variant.name,
      unitPrice: variant.price,
      quantity: item.quantity,
      lineTotal,
    });
  }

  const total = lineItems.reduce((s, i) => s + i.lineTotal, 0);

  // Decrement stock
  for (const item of input.items) {
    const [variant] = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.id, item.variantId))
      .limit(1);
    if (!variant) continue;

    await db
      .update(productVariants)
      .set({
        stock: variant.stock - item.quantity,
        updatedAt: new Date(),
      })
      .where(eq(productVariants.id, item.variantId));
  }

  const { order, items } = await createOrderWithItems(
    {
      userId,
      total,
      shippingName: input.shippingName,
      shippingPhone: input.shippingPhone,
      shippingAddress: input.shippingAddress,
      notes: input.notes,
    },
    lineItems,
  );

  return { ...order, items };
}

export async function getMyOrders(userId: string) {
  return findOrdersByUserId(userId);
}

export async function getAllOrders() {
  return findAllOrders();
}

export async function getOrderById(id: string, userId?: string, isAdmin?: boolean) {
  const order = await findOrderById(id);
  if (!order) {
    throw new OrderError("Order not found", 404);
  }
  if (!isAdmin && order.userId !== userId) {
    throw new OrderError("Order not found", 404);
  }
  return order;
}

export async function changeOrderStatus(
  id: string,
  input: UpdateOrderStatusInput,
) {
  const existing = await findOrderById(id);
  if (!existing) {
    throw new OrderError("Order not found", 404);
  }

  const updated = await updateOrderStatus(id, input.status);
  if (!updated) {
    throw new OrderError("Order not found", 404);
  }

  return findOrderById(id);
}