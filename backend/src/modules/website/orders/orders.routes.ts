import { Router } from "express";
import { z } from "zod";
import {
  cancelMyOrderController,
  createOrderController,
  createGuestOrderController,
  getGuestOrderController,
  getAllOrdersController,
  getMyOrdersController,
  getOrderByIdController,
  updateOrderStatusController,
} from "./controllers/orders.controller.js";
import {
  authenticate,
  requirePermission,
} from "../../../middlewares/auth.middleware.js";
import { rateLimit } from "../../../middlewares/ratelimit.middleware.js";
import { initiatePaymentController, verifyPaymentController } from "./controllers/payments.controller.js";
import { checkServiceability } from "./services/shipping.service.js";
import { issueInvoiceController, downloadInvoiceController, downloadGuestInvoiceController } from "./controllers/invoices.controller.js";
import { createShipmentController, getShipmentController, recordAwbController } from "./controllers/shipments.controller.js";
import { env } from "../../../config/env.js";
import { db } from "../../../config/database.js";
import { eq } from "drizzle-orm";
import { orderNotifications } from "./notifications.schema.js";
import { createOrderSchema } from "./orders.validator.js";
import { productVariants } from "../products/product-variants.schema.js";
import { products } from "../products/products.schema.js";
import { coupons } from "../admin/coupons.schema.js";
import { couponDiscount } from "../admin/coupons.discount.js";
import { inArray } from "drizzle-orm";

const router = Router();

router.get("/checkout/config", (_req, res) => {
  const onlineAvailable = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET && env.SHIPPING_INCLUDED_IN_PRICES && env.SHIPROCKET_EMAIL && env.SHIPROCKET_PASSWORD && env.SHIPPING_ORIGIN_PIN);
  res.json({ success: true, data: { onlineAvailable, shippingIncluded: env.SHIPPING_INCLUDED_IN_PRICES } });
});

router.post("/quote", rateLimit({ windowMs: 60_000, max: 20 }), async (req, res, next) => {
  try {
    const parsed = createOrderSchema.pick({ items: true, couponCode: true }).extend({ guest: z.boolean().optional() }).safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ success: false, message: "Enter valid cart items and coupon code" }); return; }
    const quantities = new Map<string, number>();
    for (const item of parsed.data.items) quantities.set(item.variantId, (quantities.get(item.variantId) ?? 0) + item.quantity);
    const rows = await db.select({ variant: productVariants, product: products }).from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id)).where(inArray(productVariants.id, [...quantities.keys()]));
    if (rows.length !== quantities.size) { res.status(409).json({ success: false, message: "A cart item is no longer available" }); return; }
    let subtotal = 0;
    for (const row of rows) {
      const quantity = quantities.get(row.variant.id)!;
      if (!row.product.isActive || row.variant.stock < quantity || !row.product.hsnCode || row.product.gstRate === null) { res.status(409).json({ success: false, message: `${row.product.name} is not ready for checkout` }); return; }
      subtotal += row.variant.price * quantity;
    }
    let discount = 0;
    if (parsed.data.couponCode) {
      const [coupon] = await db.select().from(coupons).where(eq(coupons.code, parsed.data.couponCode)).limit(1);
      if (parsed.data.guest && coupon && coupon.usageLimit !== null) { res.status(409).json({ success: false, message: "Sign in to use this limited coupon" }); return; }
      const amount = coupon ? couponDiscount(coupon, subtotal) : null;
      if (!coupon || amount === null || amount <= 0) { res.status(409).json({ success: false, message: "Coupon is unavailable for this cart" }); return; }
      discount = amount;
    }
    res.json({ success: true, data: { subtotal, discount, total: subtotal - discount, couponCode: parsed.data.couponCode ?? null } });
  } catch (error) { next(error); }
});

router.get("/shipping/serviceability", rateLimit({ windowMs: 60_000, max: 20 }), async (req, res, next) => {
  try {
    const data = await checkServiceability(String(req.query.pin ?? ""), req.query.cod !== "false");
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

router.post("/guest", rateLimit({ windowMs: 60 * 60 * 1000, max: 5, key: req => `guest-order:${req.ip ?? "unknown"}` }), createGuestOrderController);
router.get("/guest/:id", getGuestOrderController);
router.get("/guest/:id/invoice", downloadGuestInvoiceController);

// Customer: place order + list own orders
router.post("/", authenticate, createOrderController);
router.get("/me", authenticate, getMyOrdersController);
router.post("/:id/payment/initiate", authenticate, rateLimit({ windowMs: 60_000, max: 10 }), initiatePaymentController);
router.post("/:id/payment/verify", authenticate, rateLimit({ windowMs: 60_000, max: 10 }), verifyPaymentController);

// Admin: all orders
router.get(
  "/",
  authenticate,
  requirePermission("order:read"),
  getAllOrdersController,
);

router.get("/:id", authenticate, getOrderByIdController);
router.get("/:id/invoice", authenticate, downloadInvoiceController);
router.post("/:id/invoice", authenticate, requirePermission("order:update"), issueInvoiceController);
router.get("/:id/shipment", authenticate, getShipmentController);
router.get("/:id/notifications", authenticate, requirePermission("order:read"), async (req, res, next) => {
  try {
    const rows = await db.select({ channel: orderNotifications.channel, eventKey: orderNotifications.eventKey, status: orderNotifications.status, attempts: orderNotifications.attempts, sentAt: orderNotifications.sentAt, lastError: orderNotifications.lastError })
      .from(orderNotifications).where(eq(orderNotifications.orderId, String(req.params.id)));
    res.json({ success: true, data: rows });
  } catch (error) { next(error); }
});
router.post("/:id/shipment", authenticate, requirePermission("order:update"), createShipmentController);
router.post("/:id/shipment/awb", authenticate, requirePermission("order:update"), recordAwbController);

// Customer: cancel own pending order (stock is returned)
router.post("/:id/cancel", authenticate, requirePermission("order:cancel"), cancelMyOrderController);

router.patch(
  "/:id/status",
  authenticate,
  requirePermission("order:update"),
  updateOrderStatusController,
);

export default router;
