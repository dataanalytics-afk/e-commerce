import { Router } from "express";
import multer from "multer";
import {
  authenticate,
  requirePermission,
} from "../../../middlewares/auth.middleware.js";
import { uploadMediaController } from "./upload.controller.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (
      file.mimetype.startsWith("image/") ||
      file.mimetype.startsWith("video/")
    ) {
      cb(null, true);
    } else {
      cb(new Error("Only image and video files are allowed"));
    }
  },
});

const router = Router();

router.post(
  "/",
  authenticate,
  requirePermission("product:create", "product:update"),
  upload.single("file"),
  uploadMediaController,
);

export default router;