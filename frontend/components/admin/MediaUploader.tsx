"use client";

import { errorMessage } from "@/lib/api";

import { useState } from "react";
import { uploadMedia, type UploadedMedia } from "@/lib/upload";
import type { MediaItem } from "@/lib/products";

type Props = {
  folder: "products" | "variants";
  value: MediaItem[];
  onChange: (items: MediaItem[]) => void;
  label?: string;
};

export default function MediaUploader({
  folder,
  value,
  onChange,
  label = "Media",
}: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError("");
    setUploading(true);

    try {
      const uploaded: MediaItem[] = [];
      for (const file of Array.from(files)) {
        const result: UploadedMedia = await uploadMedia(file, folder);
        uploaded.push({
          url: result.url,
          publicId: result.publicId,
          resourceType: result.resourceType,
        });
      }
      onChange([...value, ...uploaded]);
    } catch (err) {
      setError(errorMessage(err, "Upload failed"));
    } finally {
      setUploading(false);
    }
  };

  const remove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">{label}</label>
        <label className="cursor-pointer text-xs text-amber-600 font-medium hover:underline">
          {uploading ? "Uploading…" : "+ Upload image/video"}
          <input
            type="file"
            accept="image/*,video/*"
            multiple
            disabled={uploading}
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      {error && (
        <p className="text-xs text-red-600">{error}</p>
      )}

      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((m, i) => (
            <div
              key={m.publicId + i}
              className="relative w-20 h-20 rounded-lg overflow-hidden border border-gray-200 bg-gray-50 group"
            >
              {m.resourceType === "video" ? (
                <video
                  src={m.url}
                  className="w-full h-full object-cover"
                  muted
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={m.url}
                  alt=""
                  className="w-full h-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => remove(i)}
                className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full w-5 h-5 text-xs leading-none opacity-0 group-hover:opacity-100 transition"
              >
                ×
              </button>
              <span className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[9px] text-center py-0.5">
                {m.resourceType}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}