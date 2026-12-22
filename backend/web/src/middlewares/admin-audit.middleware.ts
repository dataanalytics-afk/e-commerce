import type { RequestHandler } from "express";
import { db } from "../config/database.js";
import { logger } from "../config/logger.js";
import { adminAudit } from "../modules/website/admin/audit.schema.js";

const auditedPrefixes = ["/api/v1/products", "/api/v1/categories", "/api/v1/subcategories", "/api/v1/orders", "/api/v1/enquiries"];

/** Records successful staff mutations without request bodies or customer secrets. */
export const adminAuditMiddleware: RequestHandler = (req, res, next) => {
  if (!["POST", "PATCH", "PUT", "DELETE"].includes(req.method) || !auditedPrefixes.some(prefix => req.path.startsWith(prefix))) return next();
  res.on("finish", () => {
    if (res.statusCode < 200 || res.statusCode >= 300 || !req.user?.permissions.some(permission => ["product:update", "product:create", "order:update", "role:manage"].includes(permission))) return;
    const path = req.path.replace(/[^A-Za-z0-9/_-]/g, "").slice(0, 200);
    const details = res.locals.auditDetails && typeof res.locals.auditDetails === "object" ? res.locals.auditDetails : {};
    void db.insert(adminAudit).values({ actorId: req.user.id, action: `${req.method} ${path}`.slice(0, 120), target: path, details }).catch(error => logger.error(`[admin-audit] write failed: ${error instanceof Error ? error.message : "unknown"}`));
  });
  next();
};
