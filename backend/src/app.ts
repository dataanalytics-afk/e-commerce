
import { pool } from "./config/database.js";


import express from "express";
import cors from "cors";
import helmet from "helmet";

import { corsOrigins, env } from "./config/env.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";

import authRoutes from "./modules/common/auth/auth.routes.js";
import roleRoutes from "./modules/common/roles/roles.routes.js";
import userRoutes from "./modules/common/users/users.routes.js";
import productRoutes from "./modules/website/products/products.routes.js";
import categoryRoutes from "./modules/website/categories/categories.routes.js";
import { httpLogger } from "./middlewares/http-logger.js";
import uploadRoutes from "./modules/common/upload/upload.routes.js";
import orderRoutes from "./modules/website/orders/orders.routes.js";
import addressesRoutes from "./modules/website/addresses/addresses.routes.js"
import subcategoryRoutes from "./modules/website/subcategories/subcategories.routes.js";
import misRoutes from "./modules/crm/mis/mis.routes.js";
import salesRoutes from "./modules/crm/sales/sales.routes.js";
import enquiryRoutes from "./modules/common/enquiries/enquiries.routes.js";
import { razorpayWebhookController } from "./modules/website/orders/controllers/payments.controller.js";
import { adminAuditMiddleware } from "./middlewares/admin-audit.middleware.js";
import commerceAdminRoutes from "./modules/website/admin/routes/commerce.routes.js";
import { logger } from "./config/logger.js";

export const app = express();

app.disable("x-powered-by");

// Behind Render's proxy: use the real client IP (rate limits are per visitor,
// not one shared bucket for the whole site)
if (env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(helmet());

app.use(
  cors({
    origin: corsOrigins,
    credentials: true,
  }),
);

app.use(httpLogger);

// Razorpay signs exact request bytes. Mount before JSON parsing.
app.post("/api/v1/payments/razorpay/webhook", express.raw({ type: "application/json", limit: "256kb" }), razorpayWebhookController);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(adminAuditMiddleware);

app.get("/api/v1/health", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    success: true,
    message: "E-commerce API is running",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/v1/ready", async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    await pool.query("SELECT 1");
    res.status(200).json({ success: true, status: "ready" });
  } catch (error) {
    logger.error(`[readiness] database check failed: ${error instanceof Error ? error.message : "unknown"}`);
    res.status(503).json({ success: false, status: "unavailable" });
  }
});



app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/roles", roleRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/subcategories", subcategoryRoutes);
app.use("/api/v1/upload", uploadRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/addresses", addressesRoutes);
app.use("/api/v1/mis", misRoutes);
app.use("/api/v1/sales", salesRoutes);
app.use("/api/v1/enquiries", enquiryRoutes);
app.use("/api/v1/admin", commerceAdminRoutes);



app.use(errorMiddleware);


