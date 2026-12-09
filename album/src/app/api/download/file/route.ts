import { NextResponse } from "next/server";
import { loadAlbum, originOf, originalUrl, photoFilename, readToken, recordDownload } from "@/lib/download-server";

/** Step 2: valid, unexpired token -> count it -> redirect to the signed (watermarked if enabled) original. */
export async function GET(req: Request) {
  const t = await readToken<{ k: string; s: string; p: number }>(new URL(req.url).searchParams.get("t"));
  if (!t || t.k !== "photo") return new Response("Link expired — please try the download again.", { status: 410 });
  const album = await loadAlbum(t.s);
  if (!album || !album.settings.enabled || !album.settings.formats.includes("photo")) return new Response("Not available", { status: 403 });
  const idx = album.photos.findIndex((p) => p.id === t.p);
  if (idx < 0) return new Response("Not found", { status: 404 });
  const p = album.photos[idx];
  await recordDownload(album, "photo", p.id).catch(() => {});
  const url = originalUrl(album, p, { origin: originOf(req), attachment: photoFilename(album, idx + 2, p.caption) });
  return NextResponse.redirect(url, 302);
}
