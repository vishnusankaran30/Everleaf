/**
 * 3D & motion settings ("fx"). Part of the global Appearance, but cached under its own key so the
 * comfort settings (depth, tilt, speed, page-turn) also apply on public album pages, whose
 * *colours* stay independent (see appearance.ts PRE_PAINT_SCRIPT, which skips /album/*).
 *
 * Everything is CSS-variable / data-attribute driven, so toggling a setting is instant and free.
 */
export type HoverStyle = "tilt" | "lift" | "float" | "none";
export type PageTurn = "realistic" | "soft" | "instant";

export interface Fx {
  enabled: boolean;     // master switch for 3D effects
  intensity: number;    // 0–100  overall animation strength
  tilt: number;         // 0–20°  max album/card tilt
  perspective: number;  // 600–2400px  (lower = more dramatic)
  shadow: number;       // 0–100  shadow intensity
  hover: HoverStyle;
  pageTurn: PageTurn;
  depth: number;        // 0–100  background depth / parallax
  speed: number;        // 50–200 %  transition speed
}

export const DEFAULT_FX: Fx = {
  enabled: true, intensity: 60, tilt: 10, perspective: 1200, shadow: 60,
  hover: "tilt", pageTurn: "realistic", depth: 50, speed: 100,
};

const num = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d;
const pick = <T extends string>(v: unknown, a: readonly T[], d: T): T => (a.includes(v as T) ? (v as T) : d);

export function sanitizeFx(raw: unknown): Fx {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const D = DEFAULT_FX;
  return {
    enabled: typeof o.enabled === "boolean" ? o.enabled : D.enabled,
    intensity: num(o.intensity, 0, 100, D.intensity),
    tilt: num(o.tilt, 0, 20, D.tilt),
    perspective: num(o.perspective, 600, 2400, D.perspective),
    shadow: num(o.shadow, 0, 100, D.shadow),
    hover: pick(o.hover, ["tilt", "lift", "float", "none"] as const, D.hover),
    pageTurn: pick(o.pageTurn, ["realistic", "soft", "instant"] as const, D.pageTurn),
    depth: num(o.depth, 0, 100, D.depth),
    speed: num(o.speed, 50, 200, D.speed),
  };
}

export function fxVars(f: Fx): Record<string, string> {
  return {
    "--fx-int": (f.intensity / 100).toFixed(2),
    "--fx-tilt": `${f.tilt}deg`,
    "--fx-persp": `${f.perspective}px`,
    "--fx-shadow": (f.shadow / 100).toFixed(2),
    "--fx-depth": (f.depth / 100).toFixed(2),
    "--fx-t": (100 / f.speed).toFixed(3), // duration multiplier: faster speed → shorter durations
  };
}

export function fxAttrs(f: Fx, reduced = false): Record<string, string> {
  return { fx: f.enabled && !reduced ? "on" : "off", hover: f.hover, turn: reduced ? "instant" : f.pageTurn };
}

export const FX_KEY = "everleaf-fx-v1";

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Apply to <html> immediately (live preview). Does not persist. */
export function applyFx(f: Fx) {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  for (const [k, v] of Object.entries(fxVars(f))) el.style.setProperty(k, v);
  for (const [k, v] of Object.entries(fxAttrs(f, prefersReducedMotion()))) el.setAttribute(`data-${k}`, v);
}

export function saveFx(f: Fx) {
  try { localStorage.setItem(FX_KEY, JSON.stringify({ v: 1, fx: f, vars: fxVars(f), attrs: fxAttrs(f) })); } catch { /* private mode */ }
}

export function loadFx(): Fx {
  try { return sanitizeFx(JSON.parse(localStorage.getItem(FX_KEY) || "null")?.fx); } catch { return DEFAULT_FX; }
}

/** Runs before first paint, on every page (including public albums). */
export const FX_PRE_PAINT_SCRIPT = `try{var d=document.documentElement,r=matchMedia('(prefers-reduced-motion: reduce)').matches,f=JSON.parse(localStorage.getItem('${FX_KEY}')||'null');if(f&&f.vars){for(var k in f.vars)d.style.setProperty(k,f.vars[k]);for(var a in f.attrs)d.setAttribute('data-'+a,f.attrs[a])}else{d.setAttribute('data-fx','on');d.setAttribute('data-hover','tilt');d.setAttribute('data-turn','realistic')}if(r){d.setAttribute('data-fx','off');d.setAttribute('data-turn','instant')}}catch(e){}`;

/** Cheap live read (components call this at interaction time, never during render). */
export function fxLive() {
  const D = DEFAULT_FX;
  if (typeof document === "undefined") {
    return { on: false, reduced: false, int: D.intensity / 100, tilt: D.tilt, persp: D.perspective, shadow: D.shadow / 100, depth: D.depth / 100, t: 1, hover: D.hover, turn: D.pageTurn };
  }
  const el = document.documentElement;
  const g = (n: string, d: number) => { const v = parseFloat(el.style.getPropertyValue(n)); return Number.isFinite(v) ? v : d; };
  const reduced = prefersReducedMotion();
  return {
    on: el.getAttribute("data-fx") !== "off" && !reduced,
    reduced,
    int: g("--fx-int", D.intensity / 100),
    tilt: g("--fx-tilt", D.tilt),
    persp: g("--fx-persp", D.perspective),
    shadow: g("--fx-shadow", D.shadow / 100),
    depth: g("--fx-depth", D.depth / 100),
    t: g("--fx-t", 1),
    hover: (el.getAttribute("data-hover") as HoverStyle) || D.hover,
    turn: (reduced ? "instant" : (el.getAttribute("data-turn") as PageTurn)) || D.pageTurn,
  };
}
