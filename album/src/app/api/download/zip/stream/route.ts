import { loadAlbum, originOf, originalUrl, readToken, recordDownload, zipFilename } from "@/lib/download-server";
import { zipStream } from "@/lib/zip-stream";

export const maxDuration = 60;

export async function GET(req: Request) {
  const t = await readToken<{ k: string; s: string }>(new URL(req.url).searchParams.get("t"));
  if (!t || t.k !== "zip") return new Response("Link expired — please try the download again.", { status: 410 });
  const album = await loadAlbum(t.s);
  if (!album || !album.settings.enabled || !album.settings.formats.includes("zip")) return new Response("Not available", { status: 403 });
  const origin = originOf(req);
  await recordDownload(album, "zip").catch(() => {});
  const total = album.photos.length;
  const stream = zipStream(album.photos.map((p, i) => ({
    name: zipFilename(i + 1, total, p.caption),
    open: async () => {
      const r = await fetch(originalUrl(album, p, { origin }));
      if (!r.ok || !r.body) throw new Error(`Could not fetch photo ${i + 1} (${r.status})`);
      return r.body as ReadableStream<Uint8Array>;
    },
  })));
  const estimate = album.photos.reduce((n, p) => n + Math.round(p.width * p.height * 0.45), 0);
  return new Response(stream, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${album.slug}.zip"`,
      "X-Estimated-Size": String(estimate),
      "Cache-Control": "no-store",
    },
  });
}
