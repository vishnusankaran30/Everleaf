import { bad, body } from "@/lib/api";
import { authorizeDownload, photoFilename, signToken } from "@/lib/download-server";

/** Step 1: authorize and hand back a 5-minute app URL (never the permanent Cloudinary asset URL). */
export async function POST(req: Request) {
  const b = await body<{ slug?: string; photoId?: number; password?: string }>(req);
  if (!b.slug || !b.photoId) return bad("slug and photoId required");
  const a = await authorizeDownload(req, b.slug, "photo", { password: b.password, limit: 60 });
  if ("res" in a) return a.res;
  const idx = a.album.photos.findIndex((p) => p.id === b.photoId);
  if (idx < 0) return bad("Photo not found", 404);
  const t = await signToken({ k: "photo", s: a.album.slug, p: b.photoId }, 300);
  return Response.json({ url: `/api/download/file?t=${t}`, filename: photoFilename(a.album, idx + 2, a.album.photos[idx].caption) });
}
