import { eq } from "drizzle-orm";
import { db } from "../../../../config/database.js";
import { env } from "../../../../config/env.js";
import { users } from "../../../common/users/users.schema.js";
import { guestOrderAccess } from "../guest-order-access.schema.js";
import { getTaxInvoice } from "./invoices.service.js";
import { findOrderById } from "../orders.repository.js";
import { changeOrderStatus, OrderError } from "./orders.service.js";
import { shipments } from "../shipments.schema.js";
import { checkServiceability, shiprocketToken } from "./shipping.service.js";

export type ShipmentInput = {
  city: string; state: string; pincode: string; weightKg: number;
  lengthCm: number; breadthCm: number; heightCm: number;
};

export async function getShipment(orderId: string) {
  const [row] = await db.select().from(shipments).where(eq(shipments.orderId, orderId)).limit(1);
  return row ?? null;
}

export async function createShipment(orderId: string, input: ShipmentInput) {
  if (!env.SHIPPING_INCLUDED_IN_PRICES) throw new OrderError("Confirm the all-in delivery pricing policy before creating a shipment", 503);
  if (!env.SHIPROCKET_PICKUP_LOCATION) throw new OrderError("Shiprocket pickup location is not configured", 503);
  const order = await findOrderById(orderId);
  if (!order) throw new OrderError("Order not found", 404);
  if (order.status !== "processing") throw new OrderError("Move the order to processing before creating a shipment", 409);
  if (order.paymentMethod === "online" && order.paymentStatus !== "paid") throw new OrderError("Online payment is still pending", 409);
  if (order.paymentMethod === "manual") throw new OrderError("Confirm payment method for this legacy order before shipping", 409);
  if (!order.shippingAddress.match(new RegExp(`${input.pincode}$`))) throw new OrderError("Shipment PIN must match the customer order address", 409);
  const invoice = await getTaxInvoice(orderId);
  if (!invoice) throw new OrderError("Issue the GST invoice before creating a shipment", 409);
  const availability = await checkServiceability(input.pincode, order.paymentMethod === "cod", input.weightKg);
  if (!availability.serviceable) throw new OrderError("No courier serves this PIN and payment method", 409);
  const [reserved] = await db.insert(shipments).values({ orderId }).onConflictDoNothing().returning();
  if (!reserved) throw new OrderError("A shipment already exists for this order; review it in Shiprocket", 409);
  try {
    const [user] = order.userId ? await db.select({ email: users.email }).from(users).where(eq(users.id, order.userId)).limit(1) : [];
    const [guest] = order.userId ? [] : await db.select({ email: guestOrderAccess.email }).from(guestOrderAccess).where(eq(guestOrderAccess.orderId, orderId)).limit(1);
    const email = user?.email ?? guest?.email;
    if (!email) throw new OrderError("Customer email is required for shipment", 409);
    const response = await fetch("https://apiv2.shiprocket.in/v1/external/orders/create/adhoc", {
      method: "POST",
      headers: { Authorization: `Bearer ${await shiprocketToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        order_id: `OLTIMO-${order.id}`,
        order_date: order.createdAt.toISOString().slice(0, 16).replace("T", " "),
        pickup_location: env.SHIPROCKET_PICKUP_LOCATION,
        billing_customer_name: order.shippingName,
        billing_address: order.shippingAddress,
        billing_city: input.city,
        billing_pincode: input.pincode,
        billing_state: input.state,
        billing_country: "India",
        billing_email: email,
        billing_phone: order.shippingPhone,
        shipping_is_billing: true,
        order_items: order.items.map(item => ({
          name: `${item.productName} ${item.variantName}`,
          sku: item.variantId ?? item.id,
          units: item.quantity,
          selling_price: (item.unitPrice / 100).toFixed(2),
          hsn: invoice.snapshot.lines.find(line => line.name === `${item.productName} (${item.variantName})`)?.hsn,
        })),
        payment_method: order.paymentMethod === "cod" ? "COD" : "Prepaid",
        sub_total: (order.total / 100).toFixed(2),
        shipping_charges: 0,
        length: input.lengthCm, breadth: input.breadthCm, height: input.heightCm, weight: input.weightKg,
        invoice_number: invoice.invoiceNumber,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const body = await response.json() as { order_id?: number | string; shipment_id?: number | string; message?: string };
    const providerOrderId = Number(body.order_id);
    const providerShipmentId = Number(body.shipment_id);
    if (!response.ok || !Number.isSafeInteger(providerOrderId) || providerOrderId <= 0 || !Number.isSafeInteger(providerShipmentId) || providerShipmentId <= 0) throw new Error(`Shiprocket did not confirm shipment (${response.status}): ${body.message ?? "unknown response"}`);
    const [created] = await db.update(shipments).set({ status: "created", shiprocketOrderId: providerOrderId, shiprocketShipmentId: providerShipmentId }).where(eq(shipments.orderId, orderId)).returning();
    return created;
  } catch (error) {
    await db.update(shipments).set({ status: "review", providerMessage: error instanceof Error ? error.message.slice(0, 500) : "Shipment creation failed" }).where(eq(shipments.orderId, orderId));
    throw error;
  }
}

export async function recordShipmentAwb(orderId: string, awb: string) {
  const shipment = await getShipment(orderId);
  if (!shipment || shipment.status !== "created") throw new OrderError("Create and review the Shiprocket order first", 409);
  const order = await findOrderById(orderId);
  if (order?.status !== "processing") throw new OrderError("Order must still be processing before recording dispatch", 409);
  if (!/^[A-Za-z0-9-]{6,60}$/.test(awb)) throw new OrderError("Enter a valid AWB from Shiprocket", 400);
  await changeOrderStatus(orderId, { status: "shipped" }, true);
  const [updated] = await db.update(shipments).set({ status: "shipped", awbCode: awb, providerMessage: null }).where(eq(shipments.orderId, orderId)).returning();
  return updated;
}
