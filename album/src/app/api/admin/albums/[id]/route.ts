import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { bad, body, errMsg, ok, str, toId } from "@/lib/api";
import { guardApi } from "@/lib/auth";
import { db } from "@/db";
import { albums, photos } from "@/db/schema";
import { getAlbumWithPhotos, removePhotoAssets, uniqueSlug } from "@/lib/admin-data";
import { destroyAsset } from "@/lib/cloudinary-server";
import { audioUrl } from "@/lib/images";
import { mergeDownloads, sanitizeTheme, slugify } from "@/lib/theme";
import type { DownloadFormat, WatermarkPosition } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };
const POSITIONS: WatermarkPosition[] = ["north_west", "north", "north_east", "west", "center", "east", "south_west", "south", "south_east"];

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardApi(req); if (g) return g;
  const id = toId((await params).id); if (!id) return bad("Bad id");
  const b = await body<Record<string, any>>(req);
  const cur = (await db().select().from(albums).where(eq(albums.id, id)).limit(1))[0];
  if (!cur) return bad("Not found", 404);

  const set: Partial<typeof albums.$inferInsert> = { updatedAt: new Date() };
  const t = str(b.title, 120)?.trim(); if (t) set.title = t;
  if (typeof b.description === "string") set.description = b.description.slice(0, 500);
  if (typeof b.coverTitle === "string") set.coverTitle = b.coverTitle.slice(0, 120);
  if (typeof b.coverSubtitle === "string") set.coverSubtitle = b.coverSubtitle.slice(0, 120);
  if (typeof b.dedicationText === "string") set.dedicationText = b.dedicationText.slice(0, 1200);
  if (typeof b.closingText === "string") set.closingText = b.closingText.slice(0, 600);
  if (typeof b.isPublished === "boolean") set.isPublished = b.isPublished;
  if (b.theme) set.theme = sanitizeTheme(b.theme);
  if (typeof b.slug === "string") {
    const s = slugify(b.slug);
    set.slug = await uniqueSlug(s, id);
  }
  if (b.downloadSettings) {
    const d = b.downloadSettings;
    const prev = mergeDownloads(cur.downloadSettings);
    let passwordHash = prev.passwordHash;
    if (d.clearPassword) passwordHash = null;
    else if (typeof d.password === "string" && d.password.length > 0) passwordHash = await bcrypt.hash(d.password.slice(0, 100), 10);
    set.downloadSettings = {
      enabled: !!d.enabled,
      formats: (Array.isArray(d.formats) ? d.formats : []).filter((f: string): f is DownloadFormat => ["photo", "zip", "pdf"].includes(f)),
      passwordHash,
      watermark: {
        enabled: !!d.watermark?.enabled,
        text: String(d.watermark?.text ?? "").slice(0, 40),
        position: POSITIONS.includes(d.watermark?.position) ? d.watermark.position : "south_east",
      },
    };
  }
  try {
    await db().update(albums).set(set).where(eq(albums.id, id));
  } catch (e) { return bad(errMsg(e), 500); }
  return ok({ slug: set.slug ?? cur.slug });
}

/** Delete an album and every Cloudinary asset only it uses. */
export async function DELETE(req: Request, { params }: Ctx) {
  const g = await guardApi(req); if (g) return g;
  const id = toId((await params).id); if (!id) return bad("Bad id");
  const data = await getAlbumWithPhotos(id);
  if (!data) return bad("Not found", 404);
  await removePhotoAssets(data.photos.map((p) => p.cloudinaryPublicId), data.photos.map((p) => p.id));
  if (data.album.musicPublicId) await destroyAsset(data.album.musicPublicId, "audio").catch(() => {});
  await db().delete(albums).where(eq(albums.id, id)); // cascades photos + downloads
  return ok();
}

/** Duplicate (rows only — duplicates share the same Cloudinary originals, which are ref-counted on delete). */
export async function POST(req: Request, { params }: Ctx) {
  const g = await guardApi(req); if (g) return g;
  const id = toId((await params).id); if (!id) return bad("Bad id");
  const data = await getAlbumWithPhotos(id);
  if (!data) return bad("Not found", 404);
  const { album, photos: ps } = data;
  const slug = await uniqueSlug(`${album.slug}-copy`);
  const [row] = await db().insert(albums).values({
    title: `${album.title} (copy)`, slug, description: album.description, coverTitle: album.coverTitle,
    coverSubtitle: album.coverSubtitle, dedicationText: album.dedicationText, closingText: album.closingText,
    theme: album.theme, downloadSettings: album.downloadSettings, musicPublicId: album.musicPublicId, isPublished: false,
  }).returning();
  if (ps.length) {
    await db().insert(photos).values(ps.map((p) => ({
      albumId: row.id, cloudinaryPublicId: p.cloudinaryPublicId, caption: p.caption, note: p.note,
      rotation: p.rotation, frameOverride: p.frameOverride, position: p.position, width: p.width, height: p.height,
    })));
  }
  return ok({ id: row.id }, 201);
}

export async function GET(req: Request, { params }: Ctx) {
  const g = await guardApi(req); if (g) return g;
  const id = toId((await params).id); if (!id) return bad("Bad id");
  const a = (await db().select({ m: albums.musicPublicId }).from(albums).where(eq(albums.id, id)).limit(1))[0];
  if (!a) return bad("Not found", 404);
  return ok({ musicUrl: audioUrl(a.m) });
}
