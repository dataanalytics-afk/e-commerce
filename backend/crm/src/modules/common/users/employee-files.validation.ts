import { AppError } from "../../../shared/errors.js";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export type FileKind = "photo" | "document";
export type FileMime = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export function detectFileMime(contents: Buffer): FileMime | null {
  if (contents.length >= 4 && contents.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) &&
      contents.subarray(-2).equals(Buffer.from([0xff, 0xd9]))) return "image/jpeg";
  if (contents.length >= 24 && contents.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
      contents.subarray(12, 16).toString("ascii") === "IHDR" && contents.subarray(-8, -4).toString("ascii") === "IEND") return "image/png";
  if (contents.length >= 20 && contents.subarray(0, 4).toString("ascii") === "RIFF" &&
      contents.subarray(8, 12).toString("ascii") === "WEBP" &&
      contents.readUInt32LE(4) === contents.length - 8 &&
      ["VP8 ", "VP8L", "VP8X"].includes(contents.subarray(12, 16).toString("ascii"))) return "image/webp";
  if (contents.length >= 10 && contents.subarray(0, 5).toString("ascii") === "%PDF-" &&
      /%%EOF\s*$/.test(contents.subarray(-1024).toString("latin1"))) return "application/pdf";
  return null;
}

export function validateFile(contents: Buffer, kind: FileKind, claimedMime: string): FileMime {
  if (!contents.length || contents.length > MAX_FILE_BYTES) throw new AppError("File must be between 1 byte and 5 MiB", 413);
  const detected = detectFileMime(contents);
  if (!detected || claimedMime !== detected || (kind === "photo" && detected === "application/pdf")) {
    throw new AppError("Unsupported or mismatched file format", 400);
  }
  if (detected === "application/pdf") {
    // PDFs can carry executable actions. Reject active features; never render PDFs inline.
    const text = contents.toString("latin1").replace(/#([0-9a-f]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));
    if (/\/(?:JavaScript|JS|AA|OpenAction|Launch|EmbeddedFile|RichMedia|XFA)\b/i.test(text)) {
      throw new AppError("Active PDF content is not allowed", 400);
    }
  }
  return detected;
}
