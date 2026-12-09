/**
 * Global (app-wide) appearance — completely separate from the per-album theme in theme.ts.
 * Stored in the browser (localStorage) and applied as CSS variables / data-attributes on <html>,
 * so it works with or without a database and survives reloads with no flash (see PRE_PAINT_SCRIPT).
 */
import { isLight, shade } from "./theme";
import { applyFx, DEFAULT_FX, saveFx, sanitizeFx, type Fx } from "./fx";

export type Mode = "dark" | "light" | "auto";
export type FontId = "inter" | "playfair" | "system" | "georgia" | "mono" | "rounded";
export type HeadingId = "same" | "playfair" | "inter";
export type ShadowId = "none" | "soft" | "medium" | "strong";
export type ButtonStyle = "gradient" | "solid" | "outline" | "soft";
export type ButtonShape = "square" | "rounded" | "pill";
export type CardStyle = "bordered" | "elevated" | "glass";
export type HeaderStyle = "solid" | "glass" | "transparent";
export type WidthId = "narrow" | "normal" | "wide";
export type SpacingId = "compact" | "comfortable" | "spacious";

export interface Appearance {
  mode: Mode;
  primary: string;
  accent: string | null;
  bg: string | null;
  surface: string | null;
  text: string | null;
  font: FontId;
  headingFont: HeadingId;
  fontSize: number;
  radius: number;
  shadow: ShadowId;
  button: ButtonStyle;
  buttonShape: ButtonShape;
  card: CardStyle;
  header: HeaderStyle;
  stickyHeader: boolean;
  width: WidthId;
  spacing: SpacingId;
  fx: Fx; // 3D & motion (see fx.ts)
}

export interface SavedTheme { id: string; name: string; appearance: Appearance }

export const DEFAULT_APPEARANCE: Appearance = {
  mode: "dark",
  primary: "#6b4388",
  accent: null,
  bg: null,
  surface: null,
  text: null,
  font: "inter",
  headingFont: "same",
  fontSize: 16,
  radius: 16,
  shadow: "soft",
  button: "gradient",
  buttonShape: "rounded",
  card: "bordered",
  header: "glass",
  stickyHeader: true,
  width: "normal",
  spacing: "comfortable",
  fx: DEFAULT_FX,
};

export const FONTS: Record<FontId, { name: string; css: string }> = {
  inter: { name: "Inter", css: "var(--font-inter), ui-sans-serif, system-ui, sans-serif" },
  playfair: { name: "Playfair", css: "var(--font-playfair), Georgia, serif" },
  system: { name: "System UI", css: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  georgia: { name: "Georgia", css: "Georgia, 'Times New Roman', serif" },
  mono: { name: "Mono", css: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace" },
  rounded: { name: "Rounded", css: "ui-rounded, 'Nunito', 'Segoe UI', system-ui, sans-serif" },
};
export const HEADINGS: Record<HeadingId, { name: string; css: string }> = {
  same: { name: "Same as body", css: "inherit" },
  playfair: { name: "Playfair serif", css: "var(--font-playfair), Georgia, serif" },
  inter: { name: "Inter bold", css: "var(--font-inter), ui-sans-serif, system-ui, sans-serif" },
};

const SHADOWS: Record<ShadowId, (k: number) => string> = {
  none: () => "none",
  soft: (k) => `0 1px 2px rgba(20,8,30,${0.1 * k}), 0 6px 18px rgba(20,8,30,${0.12 * k})`,
  medium: (k) => `0 2px 6px rgba(20,8,30,${0.16 * k}), 0 14px 34px rgba(20,8,30,${0.22 * k})`,
  strong: (k) => `0 4px 10px rgba(20,8,30,${0.22 * k}), 0 26px 60px rgba(20,8,30,${0.38 * k})`,
};

const BASE = {
  dark: { bg: "#0f0f10", surface: "#17141b", border: "#2a2430", fg: "#ece6ef", accent: "#c9a6c4" },
  light: { bg: "#f6f3f8", surface: "#ffffff", border: "#e4dbe9", fg: "#1f1626", accent: "#7a4a8a" },
} as const;

export const resolveMode = (m: Mode): "dark" | "light" =>
  m === "auto" ? (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark") : m;

/** Appearance → CSS custom properties for one resolved mode. */
export function computeVars(a: Appearance, mode: "dark" | "light"): Record<string, string> {
  const base = BASE[mode];
  const bg = a.bg ?? base.bg;
  const bgLight = isLight(bg);
  const surface = a.surface ?? (a.bg ? (bgLight ? shade(bg, 0.6) : shade(bg, 0.07)) : base.surface);
  const surfLight = isLight(surface);
  const border = a.surface || a.bg ? (surfLight ? shade(surface, -0.1) : shade(surface, 0.14)) : base.border;
  const fg = a.text ?? (bgLight ? "#1f1626" : "#ece6ef");
  const accent = a.accent ?? (bgLight ? shade(a.primary, -0.05) : shade(a.primary, 0.55));
  const from = shade(a.primary, -0.28);
  const to = shade(a.primary, 0.1);
  const r = a.radius;
  const radii: Record<string, string> = {
    "--radius-md": `${Math.round(r * 0.375)}px`,
    "--radius-lg": `${Math.round(r * 0.5)}px`,
    "--radius-xl": `${Math.round(r * 0.75)}px`,
    "--radius-2xl": `${r}px`,
    "--radius-3xl": `${Math.round(r * 1.5)}px`,
  };
  return {
    "--color-bg": bg,
    "--color-surface": surface,
    "--color-border": border,
    "--color-fg": fg,
    "--color-accent": accent,
    "--btn-from": from,
    "--btn-to": to,
    "--btn-solid": a.primary,
    "--btn-fg": isLight(a.primary) ? "#1f1626" : "#ffffff",
    "--app-font": FONTS[a.font].css,
    "--app-heading-font": HEADINGS[a.headingFont].css,
    "--app-fs": `${a.fontSize}px`,
    "--r-btn": a.buttonShape === "pill" ? "999px" : a.buttonShape === "square" ? "6px" : `${Math.max(8, Math.round(r * 0.75))}px`,
    "--r-card": `${r}px`,
    "--shadow-card": SHADOWS[a.shadow](mode === "light" ? 0.6 : 1),
    "--page-max": a.width === "narrow" ? "56rem" : a.width === "wide" ? "90rem" : "72rem",
    "--space": a.spacing === "compact" ? "0.7" : a.spacing === "spacious" ? "1.35" : "1",
    ...radii,
  };
}

export function computeAttrs(a: Appearance): Record<string, string> {
  return { btn: a.button, card: a.card, header: a.header, sticky: a.stickyHeader ? "1" : "0" };
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const pick = <T extends string>(v: unknown, allowed: readonly T[], d: T): T => (allowed.includes(v as T) ? (v as T) : d);
const hexOr = (v: unknown, d: string | null) => (typeof v === "string" && HEX.test(v) ? v : d);
const numIn = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d;

/** Merge + validate anything read from storage. */
export function sanitizeAppearance(raw: unknown): Appearance {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const D = DEFAULT_APPEARANCE;
  return {
    mode: pick(o.mode, ["dark", "light", "auto"] as const, D.mode),
    primary: hexOr(o.primary, D.primary) as string,
    accent: hexOr(o.accent, null),
    bg: hexOr(o.bg, null),
    surface: hexOr(o.surface, null),
    text: hexOr(o.text, null),
    font: pick(o.font, Object.keys(FONTS) as FontId[], D.font),
    headingFont: pick(o.headingFont, Object.keys(HEADINGS) as HeadingId[], D.headingFont),
    fontSize: numIn(o.fontSize, 13, 20, D.fontSize),
    radius: numIn(o.radius, 0, 28, D.radius),
    shadow: pick(o.shadow, ["none", "soft", "medium", "strong"] as const, D.shadow),
    button: pick(o.button, ["gradient", "solid", "outline", "soft"] as const, D.button),
    buttonShape: pick(o.buttonShape, ["square", "rounded", "pill"] as const, D.buttonShape),
    card: pick(o.card, ["bordered", "elevated", "glass"] as const, D.card),
    header: pick(o.header, ["solid", "glass", "transparent"] as const, D.header),
    stickyHeader: typeof o.stickyHeader === "boolean" ? o.stickyHeader : D.stickyHeader,
    width: pick(o.width, ["narrow", "normal", "wide"] as const, D.width),
    spacing: pick(o.spacing, ["compact", "comfortable", "spacious"] as const, D.spacing),
    fx: sanitizeFx(o.fx),
  };
}

export const PRESETS: { id: string; name: string; a: Partial<Appearance> }[] = [
  { id: "plum-night", name: "Plum Night", a: {} },
  { id: "midnight", name: "Midnight", a: { primary: "#3563c9", bg: "#0b1220", radius: 14, header: "glass" } },
  { id: "forest", name: "Forest", a: { primary: "#3b8a59", bg: "#0d1712", radius: 12, button: "solid" } },
  { id: "ember", name: "Ember", a: { primary: "#c75a24", bg: "#140e0c", radius: 18, buttonShape: "pill" } },
  { id: "rose-quartz", name: "Rose Quartz", a: { mode: "light", primary: "#c2457a", bg: "#fbf2f5", headingFont: "playfair", radius: 22, buttonShape: "pill", card: "elevated", shadow: "medium" } },
  { id: "ivory", name: "Ivory", a: { mode: "light", primary: "#7a4a8a", headingFont: "playfair", card: "elevated" } },
  { id: "slate-pro", name: "Slate Pro", a: { mode: "light", primary: "#2c5bd0", bg: "#f0f3f9", font: "system", radius: 10, button: "solid", header: "solid", shadow: "soft" } },
];

export const presetAppearance = (p: Partial<Appearance>): Appearance => sanitizeAppearance({ ...DEFAULT_APPEARANCE, ...p });

// ------------------------------------------------------------------ storage + apply (browser only)
export const STORE_KEY = "everleaf-appearance-v1";
export const THEMES_KEY = "everleaf-appearance-themes-v1";

export function loadSaved(): Appearance {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    return sanitizeAppearance(s?.appearance);
  } catch { return DEFAULT_APPEARANCE; }
}

export function saveAppearance(a: Appearance) {
  const cache = { v: 1, mode: a.mode, appearance: a, vars: { dark: computeVars(a, "dark"), light: computeVars(a, "light") }, attrs: computeAttrs(a) };
  try { localStorage.setItem(STORE_KEY, JSON.stringify(cache)); } catch { /* private mode */ }
  saveFx(a.fx);
}

export function clearSaved() {
  try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
}

/** Apply to <html> immediately (live preview). Does not persist. */
export function applyAppearance(a: Appearance) {
  const el = document.documentElement;
  const m = resolveMode(a.mode);
  for (const [k, v] of Object.entries(computeVars(a, m))) el.style.setProperty(k, v);
  for (const [k, v] of Object.entries(computeAttrs(a))) el.setAttribute(`data-${k}`, v);
  el.setAttribute("data-mode", m);
  el.style.colorScheme = m;
  applyFx(a.fx);
}

/** Quick light/dark switch used by the sidebar and header (keeps every other setting). */
export function toggleMode(): "dark" | "light" {
  const cur = loadSaved();
  const next = resolveMode(cur.mode) === "light" ? "dark" : "light";
  const a: Appearance = { ...cur, mode: next, bg: null, surface: null, text: null };
  saveAppearance(a);
  applyAppearance(a);
  return next;
}

export function loadThemes(): SavedTheme[] {
  try {
    const l = JSON.parse(localStorage.getItem(THEMES_KEY) || "[]");
    return Array.isArray(l) ? l.filter((t) => t && typeof t.id === "string").map((t) => ({ id: t.id, name: String(t.name).slice(0, 40), appearance: sanitizeAppearance(t.appearance) })) : [];
  } catch { return []; }
}
export function saveThemes(list: SavedTheme[]) {
  try { localStorage.setItem(THEMES_KEY, JSON.stringify(list)); } catch { /* ignore */ }
}

/** Runs before first paint (inline in <head>) so saved appearance never flashes. Skips public album pages. */
export const PRE_PAINT_SCRIPT = `try{if(location.pathname.indexOf('/album/')!==0){var c=JSON.parse(localStorage.getItem('${STORE_KEY}')||'null');if(c&&c.vars){var d=document.documentElement,m=c.mode==='auto'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):c.mode;if(m!=='light')m='dark';var v=c.vars[m];for(var k in v)d.style.setProperty(k,v[k]);for(var a in c.attrs)d.setAttribute('data-'+a,c.attrs[a]);d.setAttribute('data-mode',m);d.style.colorScheme=m}}}catch(e){}`;
