import type { RequestHandler } from "express";
import { uploadToCloudinary } from "./upload.service.js";

export const uploadMediaController: RequestHandler = async (req, res, next) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({
        success: false,
        message: "No file uploaded. Use field name: file",
      });
      return;
    }

    const folder =
      typeof req.body?.folder === "string" && req.body.folder.trim()
        ? req.body.folder.trim()
        : "misc";

    const allowed = ["products", "variants", "misc"];
    if (!allowed.includes(folder)) {
      res.status(400).json({
        success: false,
        message: `Invalid folder. Allowed: ${allowed.join(", ")}`,
      });
      return;
    }

    const isVideo = file.mimetype.startsWith("video/");
    const isImage = file.mimetype.startsWith("image/");

    if (!isVideo && !isImage) {
      res.status(400).json({
        success: false,
        message: "Only image and video files are allowed",
      });
      return;
    }

    const result = await uploadToCloudinary(file.buffer, {
      folder,
      resourceType: isVideo ? "video" : "image",
      filename: file.originalname,
    });

    res.status(201).json({
      success: true,
      message: "Uploaded successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};