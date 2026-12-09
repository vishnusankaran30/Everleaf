/** Single source of truth for the Everleaf mark (React Logo + generated PNG icons). */
export const BRAND = {
  name: "Everleaf",
  tagline: "Your memories, bound forever.",
  plum: "#42275a",
  plumLight: "#734b6d",
  accentText: "#c9a6c4",
  bg: "#0f0f10",
  surface: "#17141b",
  border: "#2a2430",
};

// Leaf split by a spine: two open pages. 64x64 viewBox.
export const LEAF_LEFT = "M30 9 C17 17 9.5 31 13 50 C19.5 47.5 25.5 48.2 30 53.5 Z";
export const LEAF_RIGHT = "M34 9 C47 17 54.5 31 51 50 C44.5 47.5 38.5 48.2 34 53.5 Z";

/** Standalone SVG string of the app icon. `maskable` shrinks the symbol into the safe zone. */
export function iconSvg(size = 512, opts: { maskable?: boolean; rounded?: boolean } = {}): string {
  const { maskable = false, rounded = true } = opts;
  const r = rounded && !maskable ? size * 0.25 : 0;
  const scale = (maskable ? 0.5 : 0.62) * (size / 64);
  const off = (size - 64 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BRAND.plum}"/><stop offset="1" stop-color="${BRAND.plumLight}"/></linearGradient></defs>
<rect width="${size}" height="${size}" rx="${r}" fill="url(#g)"/>
<g transform="translate(${off} ${off}) scale(${scale})"><path d="${LEAF_LEFT}" fill="#ffffff"/><path d="${LEAF_RIGHT}" fill="#ffffff" fill-opacity="0.7"/></g>
</svg>`;
}
