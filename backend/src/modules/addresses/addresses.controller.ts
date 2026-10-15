import type { RequestHandler } from "express";
import {
  createAddressSchema,
  updateAddressSchema,
} from "./addresses.validator.js";
import {
  createAddress,
  listAddresses,
  removeAddress,
  updateAddress,
} from "./addresses.service.js";

function validationFailed(issues: { path: (string | number)[]; message: string }[]) {
  return {
    success: false as const,
    message: "Validation failed",
    errors: issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    })),
  };
}

export const listAddressesController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }
    const data = await listAddresses(req.user.id);
    res.status(200).json({ success: true, data });
  } catch (e) {
    next(e);
  }
};

export const createAddressController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }
    const parsed = createAddressSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(validationFailed(parsed.error.issues));
      return;
    }
    const data = await createAddress(req.user.id, parsed.data);
    res.status(201).json({ success: true, message: "Address saved", data });
  } catch (e) {
    next(e);
  }
};

export const updateAddressController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }
    const id = String(req.params.id);
    const parsed = updateAddressSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(validationFailed(parsed.error.issues));
      return;
    }
    const data = await updateAddress(req.user.id, id, parsed.data);
    res.status(200).json({ success: true, message: "Address updated", data });
  } catch (e) {
    next(e);
  }
};

export const deleteAddressController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }
    const id = String(req.params.id);
    await removeAddress(req.user.id, id);
    res.status(200).json({ success: true, message: "Address deleted" });
  } catch (e) {
    next(e);
  }
};