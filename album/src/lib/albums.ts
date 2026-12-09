import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db, hasDb } from "@/db";
import { albums, photos } from "@/db/schema";
import { DEMO_ALBUM, DEMO_PHOTOS } from "./seed-data";
import { audioUrl, DEMO_PREFIX, photoUrl } from "./images";
import { mergeDownloads, mergeTheme, stableRotation } from "./theme";
import type { FrameStyle, PublicAlbum } from "./types";

export interface RawPhoto {
  id: number;
  publicId: string;
  caption: string;
  note: string;
  rotation: number | null;
  frameOverride: string | null;
  width: number;
  height: number;
}
export interface RawAlbum {
  id: number;
  slug: string;
  title: string;
  description?: string;
  coverTitle: string;
  coverSubtitle: string;
  dedicationText: string;
  closingText: string;
  theme: unknown;
  downloadSettings: unknown;
  musicPublicId: string | null;
}

/** Resolve DB rows (or draft theme/photos in the admin preview) into what the browser receives. */
export function toPublicAlbum(a: RawAlbum, photos: RawPhoto[]): PublicAlbum {
  const theme = mergeTheme(a.theme);
  const dl = mergeDownloads(a.downloadSettings);
  return {
    id: a.id,
    slug: a.slug,
    title: a.title,
    description: a.description ?? "",
    coverTitle: a.coverTitle || a.title,
    coverSubtitle: a.coverSubtitle,
    dedicationText: a.dedicationText,
    closingText: a.closingText,
    theme,
    musicUrl: audioUrl(a.musicPublicId),
    downloads: { enabled: dl.enabled, formats: dl.formats, hasPassword: !!dl.passwordHash },
    photos: photos.map((p) => ({
      id: p.id,
      src: photoUrl(p.publicId, "web"),
      thumb: photoUrl(p.publicId, "thumb"),
      medium: photoUrl(p.publicId, "medium"),
      caption: p.caption,
      note: p.note,
      rotation: p.rotation ?? stableRotation(p.id),
      frame: ((p.frameOverride as FrameStyle | null) ?? theme.frame) as FrameStyle,
      width: p.width,
      height: p.height,
    })),
  };
}

export function demoRaw(): { album: RawAlbum; photos: RawPhoto[] } {
  return {
    album: {
      id: 0,
      slug: DEMO_ALBUM.slug,
      title: DEMO_ALBUM.title,
      description: DEMO_ALBUM.description,
      coverTitle: DEMO_ALBUM.coverTitle,
      coverSubtitle: DEMO_ALBUM.coverSubtitle,
      dedicationText: DEMO_ALBUM.dedicationText,
      closingText: DEMO_ALBUM.closingText,
      theme: DEMO_ALBUM.theme,
      downloadSettings: DEMO_ALBUM.downloadSettings,
      musicPublicId: null,
    },
    photos: DEMO_PHOTOS.map((p, i) => ({
      id: i + 1,
      publicId: `${DEMO_PREFIX}${p.n}`,
      caption: p.caption,
      note: p.note,
      rotation: p.rotation,
      frameOverride: p.frameOverride,
      width: p.width,
      height: p.height,
    })),
  };
}

/** Public read path: only published albums. Without DATABASE_URL the demo album is served from code. */
export async function getPublishedAlbum(slug: string): Promise<PublicAlbum | null> {
  if (!hasDb()) {
    const d = demoRaw();
    return slug === d.album.slug ? toPublicAlbum(d.album, d.photos) : null;
  }
  const album = (await db().select().from(albums).where(and(eq(albums.slug, slug), eq(albums.isPublished, true))).limit(1))[0];
  if (!album) return null;
  const rows = await db().select().from(photos).where(eq(photos.albumId, album.id)).orderBy(asc(photos.position), asc(photos.id));
  return toPublicAlbum(
    { ...album, musicPublicId: album.musicPublicId },
    rows.map((p) => ({ id: p.id, publicId: p.cloudinaryPublicId, caption: p.caption, note: p.note, rotation: p.rotation, frameOverride: p.frameOverride, width: p.width, height: p.height })),
  );
}
