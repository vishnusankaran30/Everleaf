import { bad, body } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { authorizeDownload, originOf, originalUrl, recordDownload } from "@/lib/download-server";
import { buildBack, buildFront, buildPhotos, type PdfSize } from "@/lib/pdf-build";

export const maxDuration = 60;

/**
 * PDF is built in chunks (one request per part) so each call stays well inside Vercel's time and
 * response-size limits. The browser merges the parts with pdf-lib.
 *   part "front"  → cover + dedication
 *   part "photos" → photos[from, from+count)
 *   part "back"   → closing + back cover
 * GET-style meta is returned by part "plan".
 */
export async function POST(req: Request) {
  const b = await body<{ slug?: string; password?: string; part?: string; size?: PdfSize; quality?: "standard" | "high"; from?: number; count?: number }>(req);
  if (!b.slug || !b.part) return bad("slug and part required");
  const size: PdfSize = b.size === "square" ? "square" : "a4";
  const quality = b.quality === "high" ? "high" : "standard";
  const dpi = quality === "high" ? 300 : 150;
  const chunk = quality === "high" ? 3 : 6;

  const a = await authorizeDownload(req, b.slug, "pdf", { password: b.password, limit: 200 });
  if ("res" in a) return a.res;
  const { album } = a;

  try {
    if (b.part === "plan") {
      if (!(await rateLimit(`pdfstart:${album.slug}:${clientIp(req)}`, 8, 600))) return bad("Too many PDF exports — try again in a few minutes.", 429);
      await recordDownload(album, "pdf").catch(() => {});
      return Response.json({ photos: album.photos.length, chunk, total: album.photos.length });
    }
    let bytes: Uint8Array;
    if (b.part === "front") bytes = await buildFront(album, size);
    else if (b.part === "back") bytes = await buildBack(album, size, album.photos.length + 2);
    else if (b.part === "photos") {
      const from = Math.max(0, Math.floor(b.from ?? 0));
      const count = Math.min(chunk, Math.max(1, Math.floor(b.count ?? chunk)));
      const slice = album.photos.slice(from, from + count);
      if (!slice.length) return bad("No photos in range");
      const origin = originOf(req);
      bytes = await buildPhotos(album, slice.map((photo, i) => ({ photo, pageNo: from + i + 2 })), size, dpi, async (photo, px) => {
        const r = await fetch(originalUrl(album, photo, { origin, width: px }));
        if (!r.ok) throw new Error(`Image fetch failed (${r.status})`);
        return new Uint8Array(await r.arrayBuffer());
      });
    } else return bad("Unknown part");
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" } });
  } catch (e) {
    return bad(e instanceof Error ? e.message : "PDF generation failed", 500);
  }
}
