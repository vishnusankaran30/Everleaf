import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { albums, photos, type AlbumRow, type PhotoRow } from "@/db/schema";
import { slugify } from "./theme";
import { destroyAsset } from "./cloudinary-server";
import { photoUrl } from "./images";

export interface AlbumCard extends AlbumRow { photoCount: number; coverPublicId: string | null }

export async function listAlbumCards(): Promise<AlbumCard[]> {
  const rows = await db().select().from(albums).orderBy(desc(albums.createdAt));
  if (!rows.length) return [];
  const agg = await db()
    .select({ albumId: photos.albumId, n: sql<number>`count(*)::int` })
    .from(photos).groupBy(photos.albumId);
  const firsts = await db()
    .selectDistinctOn([photos.albumId], { albumId: photos.albumId, pid: photos.cloudinaryPublicId })
    .from(photos).orderBy(photos.albumId, asc(photos.position));
  return rows.map((a) => ({
    ...a,
    photoCount: agg.find((x) => x.albumId === a.id)?.n ?? 0,
    coverPublicId: firsts.find((x) => x.albumId === a.id)?.pid ?? null,
  }));
}

export async function getAlbumWithPhotos(id: number): Promise<{ album: AlbumRow; photos: PhotoRow[] } | null> {
  const album = (await db().select().from(albums).where(eq(albums.id, id)).limit(1))[0];
  if (!album) return null;
  const ps = await db().select().from(photos).where(eq(photos.albumId, id)).orderBy(asc(photos.position), asc(photos.id));
  return { album, photos: ps };
}

export async function uniqueSlug(base: string, excludeId?: number): Promise<string> {
  const root = slugify(base);
  let slug = root;
  for (let i = 2; i < 200; i++) {
    const hit = (await db().select({ id: albums.id }).from(albums).where(eq(albums.slug, slug)).limit(1))[0];
    if (!hit || hit.id === excludeId) return slug;
    slug = `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}

export async function nextPosition(albumId: number): Promise<number> {
  const r = await db().select({ m: sql<number>`coalesce(max(${photos.position}), -1)::int` }).from(photos).where(eq(photos.albumId, albumId));
  return (r[0]?.m ?? -1) + 1;
}

/** Remove photo rows' Cloudinary assets unless another row still references the same asset. */
export async function removePhotoAssets(publicIds: string[], excludePhotoIds: number[]) {
  if (!publicIds.length) return;
  const still = await db().select({ pid: photos.cloudinaryPublicId, id: photos.id }).from(photos).where(inArray(photos.cloudinaryPublicId, publicIds));
  const shared = new Set(still.filter((r) => !excludePhotoIds.includes(r.id)).map((r) => r.pid));
  for (const pid of new Set(publicIds)) {
    if (!shared.has(pid)) await destroyAsset(pid).catch(() => {});
  }
}


export interface EditorPhotoDTO {
  id: number; src: string; thumb: string; medium: string; caption: string; note: string; rotation: number | null;
  frameOverride: "polaroid" | "plain" | "rounded" | null; width: number; height: number;
}
export function toEditorPhotos(rows: PhotoRow[]): EditorPhotoDTO[] {
  return rows.map((p) => ({
    id: p.id, src: photoUrl(p.cloudinaryPublicId, "web"), thumb: photoUrl(p.cloudinaryPublicId, "thumb"), medium: photoUrl(p.cloudinaryPublicId, "medium"),
    caption: p.caption, note: p.note, rotation: p.rotation, frameOverride: p.frameOverride as EditorPhotoDTO["frameOverride"],
    width: p.width, height: p.height,
  }));
}
