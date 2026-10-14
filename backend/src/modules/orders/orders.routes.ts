import { Router } from "express";
import {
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

router.patch(
  "/:id/status",
  authenticate,
  requirePermission("order:update"),
  updateOrderStatusController,
);

export default router;