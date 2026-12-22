import type { RequestHandler } from "express";
import { z } from "zod";
import { getOrderById, getGuestOrder, OrderError } from "../services/orders.service.js";
import { getTaxInvoice, issueTaxInvoice, renderTaxInvoice } from "../services/invoices.service.js";

const issueSchema = z.object({
  buyerStateCode: z.string().regex(/^\d{2}$/),
  buyerStateName: z.string().min(2).max(100),
  buyerGstin: z.string().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/).optional(),
});

export const issueInvoiceController: RequestHandler = async (req, res, next) => {
  try {
    const body = issueSchema.safeParse(req.body);
    if (!body.success) { res.status(400).json({ success: false, message: "Enter a valid destination state code and optional GSTIN" }); return; }
    const invoice = await issueTaxInvoice(String(req.params.id), body.data.buyerStateCode, body.data.buyerStateName, body.data.buyerGstin);
    res.status(201).json({ success: true, data: { number: invoice.invoiceNumber, issuedAt: invoice.issuedAt } });
  } catch (error) { next(error); }
};

export const downloadInvoiceController: RequestHandler = async (req, res, next) => {
  try {
    const id = String(req.params.id);
    await getOrderById(id, req.user!.id, req.user!.permissions.includes("order:read"));
    await sendInvoice(id, res);
  } catch (error) { next(error); }
};

export const downloadGuestInvoiceController: RequestHandler = async (req, res, next) => {
  try {
    await getGuestOrder(String(req.params.id), req.header("x-guest-order-token") ?? "");
    await sendInvoice(String(req.params.id), res);
  } catch (error) { next(error); }
};

async function sendInvoice(id: string, res: Parameters<RequestHandler>[1]) {
  const invoice = await getTaxInvoice(id);
  if (!invoice) throw new OrderError("Invoice is not available yet", 404);
  const file = await renderTaxInvoice(invoice.snapshot);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${invoice.invoiceNumber.replace(/\W/g, "-")}.pdf"`);
  res.setHeader("Cache-Control", "private, no-store");
  res.send(file);
}
