import { cloudinary } from "../../config/cloudinary.js";

export class UploadError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "UploadError";
  }
}

export type UploadResult = {
  url: string;
  publicId: string;
  resourceType: "image" | "video";
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
};

/**
 * Upload a buffer to Cloudinary.
 * folder examples: "products", "variants"
 */
export async function uploadToCloudinary(
  buffer: Buffer,
  options: {
    folder: string;
    resourceType?: "image" | "video" | "auto";
    filename?: string;
  },
): Promise<UploadResult> {
  const resourceType = options.resourceType ?? "auto";

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `oltimo/${options.folder}`,
        resource_type: resourceType,
        public_id: options.filename
          ? options.filename.replace(/\.[^.]+$/, "")
          : undefined,
        overwrite: false,
      },
      (err, result) => {
        if (err || !result) {
          reject(
            new UploadError(
              err?.message || "Cloudinary upload failed",
              500,
            ),
          );
          return;
        }

        const type: "image" | "video" =
          result.resource_type === "video" ? "video" : "image";

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: type,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        });
      },
    );

    stream.end(buffer);
  });
}

export async function deleteFromCloudinary(
  publicId: string,
  resourceType: "image" | "video" = "image",
) {
  await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
  });
}