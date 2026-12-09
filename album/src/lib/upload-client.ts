export interface UploadResult { publicId: string; width: number; height: number }

async function imageSize(file: File): Promise<{ width: number; height: number } | null> {
  try {
    // createImageBitmap honours EXIF orientation, so these are the *displayed* dimensions
    const bmp = await createImageBitmap(file);
    const r = { width: bmp.width, height: bmp.height };
    bmp.close();
    return r;
  } catch { return null; }
}

/** Signed, direct-to-Cloudinary upload with progress. Server only signs; bytes never touch Vercel. */
export async function uploadToCloudinary(
  file: File, albumId: number, kind: "image" | "audio", onProgress: (pct: number) => void,
): Promise<UploadResult> {
  const sigRes = await fetch("/api/admin/sign", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ albumId, kind }) });
  const sig = await sigRes.json();
  if (!sigRes.ok) throw new Error(sig.error || "Could not sign upload");
  const size = kind === "image" ? await imageSize(file) : null;

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", sig.apiKey);
  form.append("timestamp", String(sig.timestamp));
  form.append("signature", sig.signature);
  form.append("folder", sig.folder);
  form.append("type", sig.type);

  const data = await new Promise<{ public_id: string; width?: number; height?: number }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType}/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let j: any = {};
      try { j = JSON.parse(xhr.responseText); } catch {}
      if (xhr.status >= 200 && xhr.status < 300) resolve(j);
      else reject(new Error(j.error?.message || `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(form);
  });
  onProgress(100);
  return { publicId: data.public_id, width: size?.width ?? data.width ?? 1200, height: size?.height ?? data.height ?? 900 };
}
