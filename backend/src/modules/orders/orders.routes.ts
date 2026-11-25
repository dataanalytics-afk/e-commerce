import { Router } from "express";
import {
  cancelMyOrderController,
  createOrderController,
  createGuestOrderController,
  getGuestOrderController,
  getAllOrdersController,
  getMyOrdersController,
  getOrderByIdController,
  updateOrderStatusController,
} from "./orders.controller.js";
import {
  authenticate,
  requirePermission,
} from "../../middlewares/auth.middleware.js";
import { rateLimit } from "../../middlewares/ratelimit.middleware.js";
import { initiatePaymentController, verifyPaymentController } from "./payments.controller.js";
import { checkServiceability } from "./shipping.service.js";
import { issueInvoiceController, downloadInvoiceController, downloadGuestInvoiceController } from "./invoices.controller.js";
import { createShipmentController, getShipmentController, recordAwbController } from "./shipments.controller.js";
import { env } from "../../config/env.js";
import { db } from "../../config/database.js";
import { eq } from "drizzle-orm";
import { orderNotifications } from "./notifications.schema.js";

const router = Router();

router.get("/checkout/config", (_req, res) => {
  const onlineAvailable = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET && env.SHIPPING_INCLUDED_IN_PRICES && env.SHIPROCKET_EMAIL && env.SHIPROCKET_PASSWORD && env.SHIPPING_ORIGIN_PIN);
  res.json({ success: true, data: { onlineAvailable, shippingIncluded: env.SHIPPING_INCLUDED_IN_PRICES } });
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
