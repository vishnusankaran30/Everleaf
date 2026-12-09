import { v2 as cloudinary } from "cloudinary";

/**
 * A small FIXED set of named transformation presets -> few unique derived assets,
 * which keeps the Cloudinary free-plan transformation credits low and the CDN cache hot.
 */
export const PRESETS = {
  web: "a_exif/f_auto,q_auto,w_2000,c_limit",
  medium: "a_exif/f_auto,q_auto,w_900,c_limit",
  thumb: "a_exif/f_auto,q_auto,w_300,c_limit",
  og: "a_exif/f_auto,q_auto,w_1200,h_630,c_fill",
} as const;
export type Preset = keyof typeof PRESETS;

export const DEMO_PREFIX = "demo:";

export function cloudinaryConfigured(): boolean {
  return !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

export function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

/** URL for a stored photo at a preset. Demo ids resolve to local generated placeholders. */
export function photoUrl(publicId: string, preset: Preset): string {
  if (publicId.startsWith(DEMO_PREFIX)) {
    const n = publicId.slice(DEMO_PREFIX.length);
    return `/api/demo/${encodeURIComponent(n)}${preset === "thumb" ? "?s=thumb" : ""}`;
  }
  if (!cloudinaryConfigured()) return "";
  const c = configureCloudinary();
  // Originals are "authenticated" assets -> derived URLs must be signed (deterministic => cacheable).
  return c.url(publicId, {
    type: "authenticated",
    sign_url: true,
    secure: true,
    raw_transformation: PRESETS[preset],
    resource_type: "image",
  });
}

export function audioUrl(publicId: string | null): string | null {
  if (!publicId) return null;
  if (publicId.startsWith(DEMO_PREFIX)) return null;
  if (!cloudinaryConfigured()) return null;
  const c = configureCloudinary();
  return c.url(publicId, { type: "authenticated", sign_url: true, secure: true, resource_type: "video" });
}
