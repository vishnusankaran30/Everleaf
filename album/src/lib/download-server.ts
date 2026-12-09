import "server-only";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, hasDb } from "@/db";
import { albums, downloads, photos } from "@/db/schema";
import { configureCloudinary, cloudinaryConfigured, DEMO_PREFIX } from "./images";
import { demoRaw } from "./albums";
import { mergeDownloads, mergeTheme, slugify } from "./theme";
import { clientIp, rateLimit } from "./ratelimit";
import type { DownloadFormat, DownloadSettings, Theme } from "./types";

export interface DlPhoto { id: number; publicId: string; caption: string; note: string; rotation: number | null; frame: string | null; width: number; height: number }
export interface DlAlbum {
  id: number; slug: string; title: string; coverTitle: string; coverSubtitle: string; dedicationText: string; closingText: string;
  theme: Theme; settings: DownloadSettings; photos: DlPhoto[]; demo: boolean;
}

const secret = () => {
  const s = process.env.SESSION_SECRET || "dev-only-insecure-secret-change-me";
  return new TextEncoder().encode(s);
};

export async function signToken(payload: Record<string, unknown>, ttlSec = 300) {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${ttlSec}s`).sign(secret());
}
export async function readToken<T = Record<string, any>>(t: string | null): Promise<T | null> {
  if (!t) return null;
  try { return (await jwtVerify(t, secret())).payload as T; } catch { return null; }
}

const err = (error: string, status: number) => Response.json({ error }, { status });

/**
 * Single gatekeeper for every download endpoint: published album, downloads enabled, format allowed,
 * password (if any) correct, and rate limit not exceeded.
 */
export async function authorizeDownload(
  req: Request, slug: string, format: DownloadFormat, opts: { password?: string; limit: number; skipPassword?: boolean },
): Promise<{ album: DlAlbum } | { res: Response }> {
  if (!(await rateLimit(`dl:${format}:${clientIp(req)}`, opts.limit, 600))) {
    return { res: err("You're downloading a lot — please wait a few minutes and try again.", 429) };
  }
  const album = await loadAlbum(slug);
  if (!album) return { res: err("Album not found", 404) };
  const s = album.settings;
  if (!s.enabled || !s.formats.includes(format)) return { res: err("Downloads are turned off for this album.", 403) };
  if (s.passwordHash && !opts.skipPassword) {
    const ok = opts.password ? await bcrypt.compare(opts.password, s.passwordHash) : false;
    if (!ok) return { res: err(opts.password ? "Incorrect download password" : "This album needs a download password", 401) };
  }
  return { album };
}

export async function loadAlbum(slug: string): Promise<DlAlbum | null> {
  if (!hasDb()) {
    const d = demoRaw();
    if (slug !== d.album.slug) return null;
    return {
      id: 0, slug, title: d.album.title, coverTitle: d.album.coverTitle, coverSubtitle: d.album.coverSubtitle,
      dedicationText: d.album.dedicationText, closingText: d.album.closingText, theme: mergeTheme(d.album.theme),
      settings: mergeDownloads(d.album.downloadSettings), demo: true,
      photos: d.photos.map((p) => ({ id: p.id, publicId: p.publicId, caption: p.caption, note: p.note, rotation: p.rotation, frame: p.frameOverride, width: p.width, height: p.height })),
    };
  }
  const a = (await db().select().from(albums).where(and(eq(albums.slug, slug), eq(albums.isPublished, true))).limit(1))[0];
  if (!a) return null;
  const ps = await db().select().from(photos).where(eq(photos.albumId, a.id)).orderBy(asc(photos.position), asc(photos.id));
  return {
    id: a.id, slug: a.slug, title: a.title, coverTitle: a.coverTitle || a.title, coverSubtitle: a.coverSubtitle,
    dedicationText: a.dedicationText, closingText: a.closingText, theme: mergeTheme(a.theme), settings: mergeDownloads(a.downloadSettings), demo: false,
    photos: ps.map((p) => ({ id: p.id, publicId: p.cloudinaryPublicId, caption: p.caption, note: p.note, rotation: p.rotation, frame: p.frameOverride, width: p.width, height: p.height })),
  };
}

export async function recordDownload(album: DlAlbum, type: DownloadFormat, photoId?: number) {
  if (!hasDb() || album.demo) return;
  await db().insert(downloads).values({ albumId: album.id, type, photoId: photoId ?? null });
  await db().update(albums).set({ downloadCount: sql`${albums.downloadCount} + 1` }).where(eq(albums.id, album.id));
}

export function photoFilename(album: { slug: string }, page: number, caption: string) {
  return `${album.slug}-${page}-${slugify(caption || "photo")}.jpg`;
}
export function zipFilename(index: number, total: number, caption: string) {
  return `${String(index).padStart(Math.max(2, String(total).length), "0")}-${slugify(caption || "photo")}.jpg`;
}

const WM_POS = new Set(["north_west", "north", "north_east", "west", "center", "east", "south_west", "south", "south_east"]);

/**
 * Signed Cloudinary URL for the original (authenticated asset) as JPG, q_100, EXIF-rotated,
 * optionally watermarked via a text-overlay transformation. `width` produces a PDF-sized derivative.
 */
export function originalUrl(album: DlAlbum, p: DlPhoto, opts: { origin: string; width?: number; attachment?: string }): string {
  if (p.publicId.startsWith(DEMO_PREFIX)) {
    const n = p.publicId.slice(DEMO_PREFIX.length);
    return `${opts.origin}/api/demo/${n}?fmt=jpg${opts.width ? `&w=${opts.width}` : ""}`;
  }
  if (!cloudinaryConfigured()) throw new Error("Cloudinary is not configured");
  const c = configureCloudinary();
  const parts = ["a_exif"];
  if (opts.width) parts.push(`c_limit,w_${Math.round(opts.width)}`);
  const wm = album.settings.watermark;
  const base = `${parts.join(",")}/f_jpg,q_${opts.width ? "auto:good" : "100"}`;
  let raw = base;
  if (wm.enabled && wm.text.trim()) {
    const text = encodeURIComponent(wm.text.replace(/[,/?#%\\]/g, " ").trim().slice(0, 40));
    const size = Math.max(18, Math.round(Math.min(opts.width ?? p.width, ((opts.width ?? p.width) * p.height) / p.width) * 0.045));
    const g = WM_POS.has(wm.position) ? wm.position : "south_east";
    raw += `/l_text:Arial_${size}_bold:${text},co_white,o_75/fl_layer_apply,g_${g},x_${Math.round(size * 0.6)},y_${Math.round(size * 0.6)}`;
  }
  if (opts.attachment) raw += `/fl_attachment:${encodeURIComponent(opts.attachment.replace(/\.jpg$/, ""))}`;
  return c.url(p.publicId, { type: "authenticated", sign_url: true, secure: true, resource_type: "image", raw_transformation: raw });
}

export function originOf(req: Request) {
  const u = new URL(req.url);
  const proto = req.headers.get("x-forwarded-proto") ?? u.protocol.replace(":", "");
  return `${proto}://${req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? u.host}`;
}
