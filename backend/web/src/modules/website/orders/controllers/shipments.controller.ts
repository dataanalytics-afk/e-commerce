import type { RequestHandler } from "express";
import { z } from "zod";
import { getOrderById } from "../services/orders.service.js";
import { createShipment, getShipment, recordShipmentAwb } from "../services/shipments.service.js";
import { OrderError } from "../services/orders.service.js";

const dimensions = z.object({
  city: z.string().min(2).max(100), state: z.string().min(2).max(100),
  pincode: z.string().regex(/^[1-9]\d{5}$/),
  weightKg: z.number().positive().max(100),
  lengthCm: z.number().positive().max(200), breadthCm: z.number().positive().max(200), heightCm: z.number().positive().max(200),
});

export const createShipmentController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = dimensions.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ success: false, message: "Enter valid shipment destination and parcel dimensions" }); return; }
    res.status(201).json({ success: true, data: await createShipment(String(req.params.id), parsed.data) });
  } catch (error) { next(error); }
};

export const getShipmentController: RequestHandler = async (req, res, next) => {
  try {
    await getOrderById(String(req.params.id), req.user!.id, req.user!.permissions.includes("order:read"));
    const shipment = await getShipment(String(req.params.id));
    res.json({ success: true, data: shipment && !req.user!.permissions.includes("order:update") ? { ...shipment, providerMessage: null } : shipment });
  } catch (error) { next(error); }
};

export const recordAwbController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = z.object({ awb: z.string() }).safeParse(req.body);
    if (!parsed.success) throw new OrderError("Enter an AWB from Shiprocket", 400);
    const body = parsed.data;
    res.json({ success: true, data: await recordShipmentAwb(String(req.params.id), body.awb) });
  } catch (error) { next(error); }
};
