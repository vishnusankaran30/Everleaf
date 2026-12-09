import { bad, body } from "@/lib/api";
import { authorizeDownload, signToken } from "@/lib/download-server";

/** Prepare a ZIP: returns a 10-minute stream URL plus count and estimated size for the progress UI. */
export async function POST(req: Request) {
  const b = await body<{ slug?: string; password?: string }>(req);
  if (!b.slug) return bad("slug required");
  const a = await authorizeDownload(req, b.slug, "zip", { password: b.password, limit: 6 });
  if ("res" in a) return a.res;
  if (!a.album.photos.length) return bad("This album has no photos yet");
  const estimatedBytes = a.album.photos.reduce((n, p) => n + Math.round(p.width * p.height * 0.45), 0);
  const t = await signToken({ k: "zip", s: a.album.slug }, 600);
  return Response.json({ url: `/api/download/zip/stream?t=${t}`, filename: `${a.album.slug}.zip`, count: a.album.photos.length, estimatedBytes });
}
