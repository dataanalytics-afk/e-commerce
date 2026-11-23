import { Router } from "express";
import {
  cancelMyOrderController,
  createOrderController,
  getAllOrdersController,
  getMyOrdersController,
  getOrderByIdController,
  updateOrderStatusController,
} from "./orders.controller.js";
import {
  authenticate,
  requirePermission,
} from "../../middlewares/auth.middleware.js";

const router = Router();

// Customer: place order + list own orders
router.post("/", authenticate, createOrderController);
router.get("/me", authenticate, getMyOrdersController);

// Admin: all orders
router.get(
  "/",
  authenticate,
  requirePermission("order:read"),
  getAllOrdersController,
);

router.get("/:id", authenticate, getOrderByIdController);

// Customer: cancel own pending order (stock is returned)
router.post("/:id/cancel", authenticate, requirePermission("order:cancel"), cancelMyOrderController);

router.patch(
  "/:id/status",
  authenticate,
  requirePermission("order:update"),
  updateOrderStatusController,
);

export default router;