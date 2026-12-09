import type { CSSProperties } from "react";
import type { CaptionFont, DownloadSettings, FrameStyle, PaperStyle, Theme } from "./types";

export const COVER_PRESETS = [
  { id: "plum", name: "Plum", color: "#4a2c63", accent: "#e6cfe2", gradient: true },
  { id: "maroon", name: "Maroon", color: "#5b2a3c", accent: "#e8c9a0", gradient: false },
  { id: "navy", name: "Navy", color: "#1f2d4d", accent: "#d9c48f", gradient: false },
  { id: "sage", name: "Sage", color: "#4f6b55", accent: "#efe3c2", gradient: false },
  { id: "blush", name: "Blush", color: "#e7b8c3", accent: "#7a3b50", gradient: false },
] as const;

export const PAPERS: Record<PaperStyle, { name: string; color: string }> = {
  cream: { name: "Cream", color: "#fbf6ec" },
  white: { name: "White", color: "#ffffff" },
  kraft: { name: "Kraft", color: "#e3cfa8" },
};

export const FRAMES: Record<FrameStyle, string> = {
  polaroid: "Polaroid + tape",
  plain: "Plain thin border",
  rounded: "Rounded corners",
};

export const CAPTION_FONTS: Record<CaptionFont, { name: string; css: string }> = {
  handwritten: { name: "Handwritten", css: "var(--font-caveat), 'Caveat', cursive" },
  classic: { name: "Classic", css: "var(--font-playfair), 'Playfair Display', serif" },
  modern: { name: "Modern", css: "var(--font-inter), 'Inter', sans-serif" },
};

export const DEFAULT_THEME: Theme = {
  coverPreset: "plum",
  coverColor: "#4a2c63",
  coverGradient: true,
  accent: "#e6cfe2",
  paper: "cream",
  frame: "polaroid",
  captionFont: "handwritten",
  showNotes: true,
  showPageNumbers: true,
  layout: "flipbook",
  photoScale: 100,
  spacing: 50,
  columns: 3,
  radius: 10,
  bgColor: null,
  coverPhotoId: null,
};

export const DEFAULT_DOWNLOADS: DownloadSettings = {
  enabled: true,
  formats: ["photo", "zip", "pdf"],
  passwordHash: null,
  watermark: { enabled: false, text: "", position: "south_east" },
};

export function mergeTheme(raw: unknown): Theme {
  const t = (raw && typeof raw === "object" ? raw : {}) as Partial<Theme>;
  return { ...DEFAULT_THEME, ...t };
}

export function mergeDownloads(raw: unknown): DownloadSettings {
  const d = (raw && typeof raw === "object" ? raw : {}) as Partial<DownloadSettings>;
  return {
    ...DEFAULT_DOWNLOADS,
    ...d,
    watermark: { ...DEFAULT_DOWNLOADS.watermark, ...(d.watermark ?? {}) },
  };
}

/** Darken/lighten a hex color by amount (-1..1). */
export function shade(hex: string, amt: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const f = (c: number) =>
    Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export function isLight(hex: string): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return false;
  const n = parseInt(m[1], 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 160;
}

/** Theme -> CSS custom properties consumed by globals.css (.book-root). */
export function themeVars(theme: Theme): CSSProperties {
  const base = theme.coverColor;
  const cover = theme.coverGradient
    ? `linear-gradient(180deg, ${base} 0%, ${shade(base, -0.35)} 100%)`
    : `linear-gradient(160deg, ${shade(base, 0.08)} 0%, ${base} 45%, ${shade(base, -0.22)} 100%)`;
  const paper = PAPERS[theme.paper].color;
  return {
    "--cover": cover,
    "--cover-base": base,
    "--accent": theme.accent,
    "--on-cover": isLight(base) ? "#3a2330" : "#ffffff",
    "--paper": paper,
    "--paper-ink": theme.paper === "kraft" ? "#4a3a22" : "#3b3340",
    "--caption-font": CAPTION_FONTS[theme.captionFont].css,
    "--cap-scale": theme.captionFont === "handwritten" ? "1.3" : theme.captionFont === "classic" ? "0.92" : "0.85",
    "--accent-ink": theme.coverGradient ? "#6a3d78" : shade(theme.coverColor, -0.1),
    "--paper-grain": theme.paper === "kraft" ? "0.55" : theme.paper === "white" ? "0.18" : "0.32",
    "--pscale": String(theme.photoScale / 100),
    "--sp": String(0.55 + theme.spacing / 110),
    "--g-gap": `${Math.round(4 + theme.spacing * 0.28)}px`,
    "--g-radius": `${theme.radius}px`,
    ...viewerVars(theme.bgColor),
  } as CSSProperties;
}

/** Stable pseudo-random rotation in [-2, 2] degrees for a photo id. */
export function stableRotation(id: number | string): number {
  const s = String(id);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const u = ((h >>> 0) % 4001) / 4000; // 0..1
  return Math.round((u * 4 - 2) * 10) / 10;
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/['’]/g, "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "photo"
  );
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const pick = <T extends string>(v: unknown, allowed: readonly T[], d: T): T =>
  allowed.includes(v as T) ? (v as T) : d;

const num = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;

/** Validate untrusted theme JSON (admin input) down to a safe Theme. */
export function sanitizeTheme(raw: unknown): Theme {
  const t = mergeTheme(raw);
  return {
    coverPreset: String(t.coverPreset).slice(0, 20),
    coverColor: HEX.test(t.coverColor) ? t.coverColor : DEFAULT_THEME.coverColor,
    coverGradient: !!t.coverGradient,
    accent: HEX.test(t.accent) ? t.accent : DEFAULT_THEME.accent,
    paper: pick(t.paper, ["cream", "white", "kraft"] as const, "cream"),
    frame: pick(t.frame, ["polaroid", "plain", "rounded"] as const, "polaroid"),
    captionFont: pick(t.captionFont, ["handwritten", "classic", "modern"] as const, "handwritten"),
    showNotes: !!t.showNotes,
    showPageNumbers: !!t.showPageNumbers,
    layout: pick(t.layout, ["flipbook", "grid", "masonry", "story"] as const, "flipbook"),
    photoScale: num(t.photoScale, 60, 100, 100),
    spacing: num(t.spacing, 0, 100, 50),
    columns: Math.round(num(t.columns, 2, 5, 3)),
    radius: Math.round(num(t.radius, 0, 28, 10)),
    bgColor: typeof t.bgColor === "string" && HEX.test(t.bgColor) ? t.bgColor : null,
    coverPhotoId: Number.isInteger(t.coverPhotoId) ? (t.coverPhotoId as number) : null,
  };
}

/** Viewer stage colours: default dark stage, or derived from the album's custom background. */
export function viewerVars(bg: string | null): Record<string, string> {
  if (!bg) {
    return {
      "--vbg": "radial-gradient(ellipse 80% 60% at 50% 45%, #2a1f33 0%, #17141b 55%, #0f0f10 100%)",
      "--vfg": "#f1eaf0", "--vfg-dim": "rgba(241,234,240,.62)", "--vline": "rgba(255,255,255,.07)",
      "--vbar": "rgba(15,15,16,.55)", "--vchip": "rgba(255,255,255,.07)", "--vchip-hover": "rgba(255,255,255,.13)",
    };
  }
  const light = isLight(bg);
  return {
    "--vbg": `radial-gradient(ellipse 80% 60% at 50% 42%, ${shade(bg, light ? 0.35 : 0.14)} 0%, ${bg} 58%, ${shade(bg, light ? -0.12 : -0.3)} 100%)`,
    "--vfg": light ? "#2a2030" : "#f6f0f5",
    "--vfg-dim": light ? "rgba(42,32,48,.62)" : "rgba(246,240,245,.62)",
    "--vline": light ? "rgba(0,0,0,.09)" : "rgba(255,255,255,.08)",
    "--vbar": light ? "rgba(255,255,255,.55)" : "rgba(0,0,0,.28)",
    "--vchip": light ? "rgba(0,0,0,.06)" : "rgba(255,255,255,.08)",
    "--vchip-hover": light ? "rgba(0,0,0,.12)" : "rgba(255,255,255,.15)",
  };
}
