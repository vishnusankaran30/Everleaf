import "server-only";
import { cloudinaryConfigured, configureCloudinary, DEMO_PREFIX } from "./images";

export function requireCloudinary() {
  if (!cloudinaryConfigured()) throw new Error("Cloudinary is not configured (see README)");
  return configureCloudinary();
}

/** Signed direct-upload params: the browser uploads straight to Cloudinary, our server never touches the bytes. */
export function signUpload(opts: { folder: string; kind: "image" | "audio" }) {
  const c = requireCloudinary();
  const timestamp = Math.round(Date.now() / 1000);
  const params = { timestamp, folder: opts.folder, type: "authenticated" };
  const signature = c.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    resourceType: opts.kind === "audio" ? "video" : "image",
    ...params,
    signature,
  };
}

export async function destroyAsset(publicId: string, kind: "image" | "audio" = "image") {
  if (publicId.startsWith(DEMO_PREFIX) || !cloudinaryConfigured()) return;
  const c = configureCloudinary();
  await c.uploader.destroy(publicId, {
    type: "authenticated",
    resource_type: kind === "audio" ? "video" : "image",
    invalidate: true,
  });
}

export interface Usage { used: number; limit: number; percent: number; plan?: string }

export async function getCloudinaryUsage(): Promise<Usage | null> {
  if (!cloudinaryConfigured()) return null;
  const c = configureCloudinary();
  const u = (await c.api.usage()) as Record<string, any>;
  const credits = u.credits ?? {};
  const used = Number(credits.usage ?? 0);
  const limit = Number(credits.limit ?? 25) || 25;
  const percent = credits.used_percent != null ? Number(credits.used_percent) : (used / limit) * 100;
  return { used, limit, percent, plan: u.plan };
}
