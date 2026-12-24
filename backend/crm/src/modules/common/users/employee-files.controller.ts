import express, { type RequestHandler } from "express";
import { z } from "zod";
import { AppError } from "../../../shared/errors.js";
import { authorizeEmployeeFile, listEmployeeFiles, readEmployeeFile, removeEmployeeFile, uploadEmployeeFile } from "./employee-files.service.js";
import { MAX_FILE_BYTES, type FileKind } from "./employee-files.validation.js";

const uuid = z.uuid();
function ids(req: express.Request) {
  const employeeId = uuid.safeParse(req.params.id);
  const fileId = req.params.fileId === undefined ? null : uuid.safeParse(req.params.fileId);
  if (!employeeId.success || (fileId && !fileId.success)) throw new AppError("Invalid employee or file id", 400);
  return { employeeId: employeeId.data, fileId: fileId?.success ? fileId.data : null };
}

export const fileAccess = (write: boolean): RequestHandler => async (req, res, next) => {
  try {
    const { employeeId } = ids(req);
    await authorizeEmployeeFile(employeeId, req.user!.id, write);
    res.setHeader("Cache-Control", "no-store");
    next();
  } catch (error) { next(error); }
};

export const rawEmployeeFile = express.raw({ type: "application/octet-stream", limit: MAX_FILE_BYTES, inflate: false });

export const listFilesController: RequestHandler = async (req, res) => {
  res.json({ success: true, data: await listEmployeeFiles(ids(req).employeeId) });
};

export const uploadFileController: RequestHandler = async (req, res) => {
  const { employeeId } = ids(req);
  if (req.headers["content-type"] !== "application/octet-stream" || !Buffer.isBuffer(req.body)) {
    throw new AppError("Use application/octet-stream with a raw binary body", 415);
  }
  const kind = z.enum(["photo", "document"]).safeParse(req.params.kind);
  const filename = z.string().trim().min(1).max(160).regex(/^[\p{L}\p{N} _.-]+$/u).safeParse(req.headers["x-file-name"]);
  const mime = z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]).safeParse(req.headers["x-file-mime"]);
  if (!kind.success || !filename.success || !mime.success || filename.data === "." || filename.data === "..") {
    throw new AppError("Invalid file kind, X-File-Name or X-File-Mime", 400);
  }
  const result = await uploadEmployeeFile(employeeId, req.user!.id, kind.data as FileKind, filename.data, mime.data, req.body);
  res.status(201).json({ success: true, data: result });
};

export const readFileController: RequestHandler = async (req, res) => {
  const { employeeId, fileId } = ids(req);
  const file = await readEmployeeFile(employeeId, fileId!);
  const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" }[file.mimeType] ?? "bin";
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
  res.setHeader("Content-Disposition", `attachment; filename="${file.id}.${extension}"`);
  res.setHeader("Content-Type", file.mimeType);
  res.send(file.contents);
};

export const removeFileController: RequestHandler = async (req, res) => {
  const { employeeId, fileId } = ids(req);
  await removeEmployeeFile(employeeId, fileId!);
  res.status(204).send();
};
