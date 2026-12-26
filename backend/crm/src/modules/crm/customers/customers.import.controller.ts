import type { RequestHandler } from "express";
import { importSoniaCustomers, previewCustomerImport } from "./customers.import.js";

export const previewCustomerImportController: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await previewCustomerImport() });
};
export const importCustomerController: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await importSoniaCustomers() });
};
