import type { ErrorRequestHandler } from "express";
import { AuthError } from "../modules/auth/auth.service.js";
import { ProductError } from "../modules/products/products.service.js";
import { AuthMiddlewareError } from "./auth.middleware.js";
import { CategoryError } from "../modules/categories/categories.service.js";
import { UploadError } from "../modules/upload/upload.service.js";
import { OrderError } from "../modules/orders/orders.service.js";
import { SubcategoryError } from "../modules/subcategories/subcategories.service.js";
import { AddressError } from "../modules/addresses/addresses.service.js";
import { MisError } from "../modules/mis/mis.errors.js";

export const errorMiddleware: ErrorRequestHandler = (err, _req, res, _next) => {
  if (
    err instanceof AuthError ||
    err instanceof ProductError ||
    err instanceof AuthMiddlewareError ||
    err instanceof CategoryError ||
    err instanceof UploadError ||
    err instanceof OrderError ||
    err instanceof SubcategoryError ||
    err instanceof AddressError ||
    err instanceof MisError
  ) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  if (err instanceof Error && err.message.includes("Only image and video")) {
    res.status(400).json({ success: false, message: err.message });
    return;
  }

  console.error("Unhandled application error:", err);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};