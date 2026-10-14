const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export type UploadedMedia = {
  url: string;
  publicId: string;
  resourceType: "image" | "video";
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
};

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem("oltimo_refresh_token");
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    const data = await res.json();
    if (!res.ok) {
      localStorage.removeItem("oltimo_token");
      localStorage.removeItem("oltimo_refresh_token");
      localStorage.removeItem("oltimo_user");
      return null;
    }
    localStorage.setItem("oltimo_token", data.data.accessToken);
    localStorage.setItem("oltimo_refresh_token", data.data.refreshToken);
    return data.data.accessToken as string;
  } catch {
    return null;
  }
}

/**
 * Upload a file to backend → Cloudinary.
 * folder: "products" | "variants"
 */
export async function uploadMedia(
  file: File,
  folder: "products" | "variants" | "misc" = "products",
): Promise<UploadedMedia> {
  let token = localStorage.getItem("oltimo_token");

  if (!token) {
    token = await refreshAccessToken();
  }

  if (!token) {
    throw new Error("Not logged in — please log in again");
  }

  const form = new FormData();
  form.append("file", file);
  form.append("folder", folder);

  const doUpload = (accessToken: string) =>
    fetch(`${API_BASE}/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      // do NOT set Content-Type — browser sets multipart boundary
      body: form,
    });

  let res = await doUpload(token);

  // Retry once after refresh on 401
  if (res.status === 401) {
    const newToken = await refreshAccessToken();
    if (!newToken) {
      throw new Error("Session expired — please log in again");
    }
    res = await doUpload(newToken);
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Upload failed");
  }

  return data.data as UploadedMedia;
}