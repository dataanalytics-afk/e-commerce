import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.middleware.js";
import {
  createAddressController,
  deleteAddressController,
  listAddressesController,
  updateAddressController,
} from "./addresses.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", listAddressesController);
router.post("/", createAddressController);
router.patch("/:id", updateAddressController);
router.delete("/:id", deleteAddressController);

export default router;