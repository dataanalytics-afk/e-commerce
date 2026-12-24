import type { ErrorRequestHandler } from "express";

import { AppError } from "../shared/errors.js";
import { logger } from "../config/logger.js";

export const errorMiddleware: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  if (err instanceof Error && "type" in err && err.type === "entity.too.large") {
    res.status(413).json({ success: false, message: "File exceeds 5 MiB" });
    return;
  }

  if (err instanceof Error && err.message.includes("Only image and video")) {
    res.status(400).json({ success: false, message: err.message });
    return;
  }

  logger.error("Unhandled application error:", err);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};
