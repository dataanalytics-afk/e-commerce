import type { RequestHandler } from "express";
import {
  createOrderSchema,
  updateOrderStatusSchema,
} from "./orders.validator.js";
import {
  cancelMyOrder,
  changeOrderStatus,
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
} from "./orders.service.js";

function validationFailed(
  issues: { path: PropertyKey[]; message: string }[],
) {
  return {
    success: false as const,
    message: "Validation failed",
    errors: issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })),
  };
}

export const createOrderController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(validationFailed(parsed.error.issues));
      return;
    }

    const order = await createOrder(req.user.id, parsed.data);
    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyOrdersController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    const orders = await getMyOrders(req.user.id);
    res.status(200).json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
};

export const getAllOrdersController: RequestHandler = async (req, res, next) => {
  try {
    const orders = await getAllOrders();
    res.status(200).json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
};

export const getOrderByIdController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    const id = String(req.params.id);
    const isAdmin = req.user.permissions.includes("order:read") &&
      req.user.permissions.includes("order:update");

    const order = await getOrderById(id, req.user.id, isAdmin);
    res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatusController: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const id = String(req.params.id);
    const parsed = updateOrderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(validationFailed(parsed.error.issues));
      return;
    }

    const order = await changeOrderStatus(id, parsed.data);
    res.status(200).json({
      success: true,
      message: "Order status updated",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};
export const cancelMyOrderController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }
    const order = await cancelMyOrder(String(req.params.id), req.user.id);
    res.status(200).json({ success: true, message: "Order cancelled", data: order });
  } catch (error) {
    next(error);
  }
};
