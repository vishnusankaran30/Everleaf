import { eq } from "drizzle-orm";
import { bad, body, ok, str, toId } from "@/lib/api";
import { guardApi } from "@/lib/auth";
import { db } from "@/db";
import { albums, photos } from "@/db/schema";
import { getAlbumWithPhotos, nextPosition, toEditorPhotos } from "@/lib/admin-data";

type Ctx = { params: Promise<{ id: string }> };

/** Register a photo after the browser finished its signed upload to Cloudinary. */
export async function POST(req: Request, { params }: Ctx) {
  const g = await guardApi(req); if (g) return g;
  const albumId = toId((await params).id); if (!albumId) return bad("Bad id");
  const b = await body<{ publicId?: string; width?: number; height?: number; caption?: string }>(req);
  if (!b.publicId || typeof b.publicId !== "string") return bad("publicId required");
  const a = (await db().select({ id: albums.id, slug: albums.slug }).from(albums).where(eq(albums.id, albumId)).limit(1))[0];
  if (!a) return bad("Album not found", 404);
  if (!b.publicId.startsWith(`everleaf/${a.slug}/`)) return bad("Asset does not belong to this album folder", 400);
  const w = Math.max(1, Math.min(20000, Math.round(Number(b.width) || 1200)));
  const h = Math.max(1, Math.min(20000, Math.round(Number(b.height) || 900)));
  const [row] = await db().insert(photos).values({
    albumId, cloudinaryPublicId: b.publicId, width: w, height: h,
    caption: str(b.caption, 120) ?? "", position: await nextPosition(albumId),
  }).returning();
  return ok({ id: row.id, position: row.position }, 201);
}

/** Persist drag-and-drop order: body { ids: number[] } in display order. */
export async function PUT(req: Request, { params }: Ctx) {
  const g = await guardApi(req); if (g) return g;
  const albumId = toId((await params).id); if (!albumId) return bad("Bad id");
  const b = await body<{ ids?: number[] }>(req);
  if (!Array.isArray(b.ids) || b.ids.some((n) => !Number.isInteger(n))) return bad("ids required");
  // single round trip: UPDATE … FROM (VALUES …)
  const { sql } = await import("drizzle-orm");
  if (b.ids.length) {
    const values = sql.join(b.ids.map((id, i) => sql`(${id}::int, ${i}::int)`), sql`, `);
    await db().execute(sql`UPDATE photos p SET position = v.pos FROM (VALUES ${values}) AS v(id, pos) WHERE p.id = v.id AND p.album_id = ${albumId}`);
  }
  return ok();
}

export async function GET(req: Request, { params }: Ctx) {
  const g = await guardApi(req); if (g) return g;
  const albumId = toId((await params).id); if (!albumId) return bad("Bad id");
  const d = await getAlbumWithPhotos(albumId);
  if (!d) return bad("Not found", 404);
  return ok({ photos: toEditorPhotos(d.photos) });
}
