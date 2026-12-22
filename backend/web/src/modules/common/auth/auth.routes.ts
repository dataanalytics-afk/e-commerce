import { Router } from "express";

import {
  loginController,
  logoutAllController,
  logoutController,
  meController,
  refreshController,
  registerController,
} from "./auth.controller.js";
import { authenticate } from "../../../middlewares/auth.middleware.js";
import { authRateLimit } from "../../../middlewares/ratelimit.middleware.js";

const router = Router();

router.post("/register", authRateLimit, registerController);
router.post("/login", authRateLimit, loginController);
router.post("/refresh", authRateLimit, refreshController);
router.post("/logout", logoutController);
router.post("/logout-all", authenticate, logoutAllController);
router.get("/me", authenticate, meController);

export default router;