import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import PDFDocument from "pdfkit";
import { db } from "../../../../config/database.js";
import { env } from "../../../../config/env.js";
import { OrderError } from "./orders.service.js";
import { findOrderById } from "../orders.repository.js";
import { taxInvoices, type InvoiceSnapshot } from "../invoices.schema.js";
import { splitInclusiveTax } from "../invoices.tax.js";

const gstinPattern = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

function configuredSeller() {
  const seller = {
    name: env.GST_SELLER_NAME.trim(), address: env.GST_SELLER_ADDRESS.trim(),
    gstin: env.GST_SELLER_GSTIN.trim().toUpperCase(), stateCode: env.GST_SELLER_STATE_CODE.trim(), stateName: env.GST_SELLER_STATE_NAME.trim(),
    signatory: env.GST_SIGNATORY_NAME.trim(), signatureImageBase64: env.GST_SIGNATURE_IMAGE_BASE64.trim(),
  };
  if (!seller.name || !seller.address || !seller.stateName || !gstinPattern.test(seller.gstin) || !/^\d{2}$/.test(seller.stateCode) || seller.gstin.slice(0, 2) !== seller.stateCode || !seller.signatory || !seller.signatureImageBase64) {
    throw new OrderError("Seller GST details and authorized signature must be configured before issuing invoices", 503);
  }
  const signature = Buffer.from(seller.signatureImageBase64, "base64");
  const isPng = signature.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = signature[0] === 0xff && signature[1] === 0xd8;
  if (signature.length > 250_000 || !(isPng || isJpeg)) throw new OrderError("Authorized signature must be a PNG or JPEG under 250 KB", 503);
  return seller;
}

export async function issueTaxInvoice(orderId: string, buyerStateCode: string, buyerStateName: string, buyerGstin?: string) {
  if (!env.SHIPPING_INCLUDED_IN_PRICES) throw new OrderError("Confirm the all-in delivery pricing policy before issuing a final invoice", 503);
  if (!/^\d{2}$/.test(buyerStateCode)) throw new OrderError("A valid destination state code is required", 400);
  if (!buyerStateName.trim() || buyerStateName.length > 100) throw new OrderError("Destination state name is required", 400);
  if (buyerGstin && (!gstinPattern.test(buyerGstin.toUpperCase()) || buyerGstin.slice(0, 2) !== buyerStateCode)) throw new OrderError("Buyer GSTIN does not match the destination state code", 400);
  const seller = configuredSeller();
  const existing = await getTaxInvoice(orderId);
  if (existing) return existing;
  const order = await findOrderById(orderId);
  if (!order) throw new OrderError("Order not found", 404);
  if (!order.shippingAddress.toLowerCase().includes(buyerStateName.trim().toLowerCase())) throw new OrderError("Destination state must match the order address", 409);
  if (order.status === "cancelled") throw new OrderError("Cancelled orders cannot be invoiced", 409);
  if (order.paymentMethod === "online" && order.paymentStatus !== "paid") throw new OrderError("Payment is pending", 409);
  if (order.paymentMethod === "cod" && !["processing", "shipped", "delivered"].includes(order.status)) throw new OrderError("COD invoice can be issued when the order is ready for dispatch", 409);
  if (order.paymentMethod === "manual" && !["processing", "shipped", "delivered"].includes(order.status)) throw new OrderError("Issue the legacy order invoice when ready for dispatch", 409);
  if (!order.items.length) throw new OrderError("Order has no invoice lines", 409);
  const sameState = seller.stateCode === buyerStateCode;
  const lines: InvoiceSnapshot["lines"] = order.items.map(item => {
    if (!item.hsnCode || item.gstRate === null) throw new OrderError(`HSN and GST rate were not recorded for ${item.productName}`, 409);
    return {
      name: `${item.productName} (${item.variantName})`, hsn: item.hsnCode,
      quantity: item.quantity, rate: item.gstRate, listGross: item.unitPrice * item.quantity, discount: item.lineDiscount, gross: item.lineTotal,
      ...splitInclusiveTax(item.lineTotal, item.gstRate, sameState),
    };
  });
  if (lines.reduce((sum, line) => sum + line.gross, 0) !== order.total) throw new OrderError("Order total does not match invoice lines", 409);
  const now = new Date();
  const india = new Date(now.getTime() + 5.5 * 60 * 60_000);
  const year = india.getUTCFullYear() - (india.getUTCMonth() < 3 ? 1 : 0);
  return db.transaction(async tx => {
    const [row] = await tx.insert(taxInvoices).values({
      orderId,
      invoiceNumber: `P${randomBytes(7).toString("hex")}`,
      snapshot: {} as InvoiceSnapshot,
    }).onConflictDoNothing().returning();
    if (!row) {
      const [found] = await tx.select().from(taxInvoices).where(eq(taxInvoices.orderId, orderId)).limit(1);
      return found;
    }
    if (row.serial > 999999) throw new OrderError("Invoice sequence exhausted; configure a new series", 503);
    const number = `OL/${String(year).slice(-2)}-${String(year + 1).slice(-2)}/${String(row.serial).padStart(6, "0")}`;
    const snapshot: InvoiceSnapshot = {
      number, issuedAt: now.toISOString(), seller,
      buyer: { name: order.shippingName, address: order.shippingAddress, stateCode: buyerStateCode, stateName: buyerStateName.trim(), gstin: buyerGstin?.toUpperCase() ?? null },
      orderId, lines, total: order.total,
    };
    const [issued] = await tx.update(taxInvoices).set({ invoiceNumber: number, snapshot, issuedAt: now }).where(eq(taxInvoices.orderId, orderId)).returning();
    return issued;
  });
}

export async function getTaxInvoice(orderId: string) {
  const [row] = await db.select().from(taxInvoices).where(eq(taxInvoices.orderId, orderId)).limit(1);
  return row ?? null;
}

const money = (paise: number) => `Rs ${(paise / 100).toFixed(2)}`;

export function renderTaxInvoice(snapshot: InvoiceSnapshot): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 42 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.fontSize(18).font("Helvetica-Bold").text("TAX INVOICE");
    doc.moveDown(0.5).fontSize(10).font("Helvetica").text(`Invoice ${snapshot.number}    Date ${new Date(snapshot.issuedAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}`);
    doc.moveDown().font("Helvetica-Bold").text("Supplier").font("Helvetica");
    doc.text(snapshot.seller.name).text(snapshot.seller.address).text(`GSTIN: ${snapshot.seller.gstin}   State: ${snapshot.seller.stateName} (${snapshot.seller.stateCode})`);
    doc.moveDown().font("Helvetica-Bold").text("Bill to / Deliver to").font("Helvetica");
    doc.text(snapshot.buyer.name).text(snapshot.buyer.address).text(`State: ${snapshot.buyer.stateName} (${snapshot.buyer.stateCode})`);
    if (snapshot.buyer.gstin) doc.text(`GSTIN: ${snapshot.buyer.gstin}`);
    doc.text(`Order: ${snapshot.orderId}`);
    doc.moveDown().font("Helvetica-Bold").text("Description / HSN / Qty / Discount / GST / Taxable / Tax / Total");
    doc.font("Helvetica");
    for (const line of snapshot.lines) {
      if (doc.y > 690) doc.addPage();
      const tax = line.cgst + line.sgst + line.igst;
      doc.moveDown(0.35).text(line.name, { width: 500 });
      doc.fontSize(9).text(`HSN ${line.hsn}  |  Qty ${line.quantity}  |  Discount ${money(line.discount)}  |  GST ${line.rate}%  |  Taxable ${money(line.taxable)}  |  Tax ${money(tax)}  |  Total ${money(line.gross)}`).fontSize(10);
    }
    if (doc.y > 650) doc.addPage();
    const sum = (key: "taxable" | "cgst" | "sgst" | "igst") => snapshot.lines.reduce((n, line) => n + line[key], 0);
    doc.moveDown().font("Helvetica-Bold").text(`Taxable value: ${money(sum("taxable"))}`);
    doc.text(`CGST: ${money(sum("cgst"))}    SGST: ${money(sum("sgst"))}    IGST: ${money(sum("igst"))}`);
    doc.fontSize(14).text(`Invoice total: ${money(snapshot.total)}`).fontSize(10);
    doc.moveDown().font("Helvetica").text(`Place of supply: ${snapshot.buyer.stateName} (${snapshot.buyer.stateCode})`);
    doc.text("Reverse charge: No");
    const signature = Buffer.from(snapshot.seller.signatureImageBase64, "base64");
    doc.moveDown().image(signature, { fit: [145, 55] });
    doc.text(`For ${snapshot.seller.name} — ${snapshot.seller.signatory}`);
    doc.end();
  });
}
