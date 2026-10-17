
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { env } from "./config/env.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";


import authRoutes from "./modules/auth/auth.routes.js";
import productRoutes from "./modules/products/products.routes.js";
import categoryRoutes from "./modules/categories/categories.routes.js";
import { httpLogger } from "./middlewares/http-logger.js";
import uploadRoutes from "./modules/upload/upload.routes.js";
import orderRoutes from "./modules/orders/orders.routes.js";
import addressesRoutes from "./modules/addresses/addresses.routes.js"
import subcategoryRoutes from "./modules/subcategories/subcategories.routes.js";

export const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  }),
);

app.use(httpLogger);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.get("/api/v1/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "E-commerce API is running",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/subcategories", subcategoryRoutes);
app.use("/api/v1/upload", uploadRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/addresses", addressesRoutes);

app.use(errorMiddleware);
