import type { RequestHandler } from "express";
import { z } from "zod";
import { initiatePayment, verifyCheckoutPayment, handleRazorpayWebhook } from "../services/payments.service.js";
import { OrderError } from "../services/orders.service.js";

const verified = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i),
});

export const initiatePaymentController: RequestHandler = async (req, res, next) => {
  try { res.json({ success: true, data: await initiatePayment(String(req.params.id), req.user!.id) }); }
  catch (error) { next(error); }
};

export const verifyPaymentController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = verified.safeParse(req.body);
    if (!parsed.success) throw new OrderError("Invalid payment confirmation", 400);
    const body = parsed.data;
    const result = await verifyCheckoutPayment(String(req.params.id), req.user!.id, body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature);
    res.json({ success: true, data: result });
  } catch (error) { next(error); }
};

export const razorpayWebhookController: RequestHandler = async (req, res, next) => {
  try {
    await handleRazorpayWebhook(req.body as Buffer, req.header("x-razorpay-signature") ?? "", req.header("x-razorpay-event-id") ?? "");
    res.status(200).json({ success: true });
  } catch (error) { next(error); }
};
