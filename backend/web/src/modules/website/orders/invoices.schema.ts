import { jsonb, pgTable, serial, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { orders } from "./orders.schema.js";

export type InvoiceSnapshot = {
  number: string;
  issuedAt: string;
  seller: { name: string; address: string; gstin: string; stateCode: string; stateName: string; signatory: string; signatureImageBase64: string };
  buyer: { name: string; address: string; stateCode: string; stateName: string; gstin: string | null };
  orderId: string;
  lines: { name: string; hsn: string; quantity: number; rate: number; listGross: number; discount: number; gross: number; taxable: number; cgst: number; sgst: number; igst: number }[];
  total: number;
};

export const taxInvoices = pgTable("tax_invoices", {
  orderId: uuid("order_id").primaryKey().references(() => orders.id, { onDelete: "restrict" }),
  serial: serial("serial").unique(),
  invoiceNumber: varchar("invoice_number", { length: 16 }).notNull().unique(),
  snapshot: jsonb("snapshot").$type<InvoiceSnapshot>().notNull(),
  issuedAt: timestamp("issued_at", { withTimezone: true }).defaultNow().notNull(),
});
