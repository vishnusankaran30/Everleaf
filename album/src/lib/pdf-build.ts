import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { LEAF_LEFT, LEAF_RIGHT } from "./brand";
import { PAPERS, isLight, shade } from "./theme";
import type { DlAlbum, DlPhoto } from "./download-server";
import { stableRotation } from "./theme";

export type PdfSize = "a4" | "square";
export const PAGE: Record<PdfSize, [number, number]> = { a4: [595.28, 841.89], square: [576, 576] };

const hex = (h: string) => {
  const n = parseInt(h.replace("#", ""), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const mix = (a: string, b: string, t: number) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return rgb(c(16) / 255, c(8) / 255, c(0) / 255);
};

interface Fonts { serif: PDFFont; serifItalic: PDFFont; sans: PDFFont; sansBold: PDFFont }
async function setup() {
  const doc = await PDFDocument.create();
  const f: Fonts = {
    serif: await doc.embedFont(StandardFonts.TimesRoman),
    serifItalic: await doc.embedFont(StandardFonts.TimesRomanItalic),
    sans: await doc.embedFont(StandardFonts.Helvetica),
    sansBold: await doc.embedFont(StandardFonts.HelveticaBold),
  };
  return { doc, f };
}

/** Standard PDF fonts only cover WinAnsi — drop anything they can't encode (emoji etc.). */
function safe(font: PDFFont, text: string) {
  let out = "";
  for (const ch of text) { try { font.encodeText(ch); out += ch; } catch { /* skip */ } }
  return out;
}
function wrap(font: PDFFont, text: string, size: number, maxW: number) {
  const lines: string[] = [];
  let cur = "";
  for (const w of safe(font, text).split(/\s+/)) {
    const t = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(t, size) > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
function spaced(page: PDFPage, text: string, cx: number, y: number, size: number, font: PDFFont, color: ReturnType<typeof rgb>, track: number) {
  const t = safe(font, text);
  const widths = [...t].map((c) => font.widthOfTextAtSize(c, size));
  const total = widths.reduce((a, b) => a + b, 0) + track * (t.length - 1);
  let x = cx - total / 2;
  [...t].forEach((c, i) => { page.drawText(c, { x, y, size, font, color }); x += widths[i] + track; });
}
function centered(page: PDFPage, lines: string[], font: PDFFont, size: number, cx: number, topY: number, lh: number, color: ReturnType<typeof rgb>) {
  let y = topY;
  for (const l of lines) { page.drawText(l, { x: cx - font.widthOfTextAtSize(l, size) / 2, y, size, font, color }); y -= lh; }
  return y;
}

function paper(page: PDFPage, a: DlAlbum, W: number, H: number) {
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: hex(PAPERS[a.theme.paper].color) });
}
const ink = (a: DlAlbum) => (a.theme.paper === "kraft" ? hex("#4a3a22") : hex("#3b3340"));

function coverBg(page: PDFPage, a: DlAlbum, W: number, H: number) {
  const base = a.theme.coverColor;
  const top = a.theme.coverGradient ? base : shade(base, 0.08);
  const bot = shade(base, a.theme.coverGradient ? -0.35 : -0.22);
  const steps = 90;
  for (let i = 0; i < steps; i++) {
    page.drawRectangle({ x: 0, y: H - ((i + 1) * H) / steps - 0.5, width: W, height: H / steps + 1, color: mix(top, bot, i / (steps - 1)) });
  }
  // hinge shading on the spine edge
  page.drawRectangle({ x: 0, y: 0, width: W * 0.012, height: H, color: rgb(0, 0, 0), opacity: 0.25 });
}
function border(page: PDFPage, a: DlAlbum, W: number, H: number, double = true) {
  const acc = hex(a.theme.accent);
  const i1 = W * 0.055, i2 = W * 0.076;
  page.drawRectangle({ x: i1, y: i1, width: W - 2 * i1, height: H - 2 * i1, borderColor: acc, borderWidth: 1.4 });
  if (double) page.drawRectangle({ x: i2, y: i2, width: W - 2 * i2, height: H - 2 * i2, borderColor: acc, borderWidth: 0.6 });
}
function leaf(page: PDFPage, cx: number, cy: number, size: number, color: ReturnType<typeof rgb>, opacityRight = 0.7, filled = false) {
  const s = size / 64, x = cx - size / 2, y = cy + size / 2;
  const opts = filled ? { color, borderWidth: 0 } : { borderColor: color, borderWidth: 1.2 };
  page.drawSvgPath(LEAF_LEFT, { x, y, scale: s, ...opts });
  page.drawSvgPath(LEAF_RIGHT, { x, y, scale: s, ...opts, ...(filled ? { opacity: opacityRight } : { borderOpacity: opacityRight }) });
}

function parseDedication(text: string) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  let sign = "";
  if (lines.length > 1 && /^[—–-]\s*/.test(lines[lines.length - 1])) sign = lines.pop()!.replace(/^[—–-]\s*/, "");
  return { head: lines.shift() ?? "", body: lines.join(" "), sign };
}

/** Part 1: front cover + dedication. */
export async function buildFront(a: DlAlbum, size: PdfSize) {
  const { doc, f } = await setup();
  const [W, H] = PAGE[size];
  const on = isLight(a.theme.coverColor) ? hex("#3a2330") : rgb(1, 1, 1);

  const c = doc.addPage([W, H]);
  coverBg(c, a, W, H); border(c, a, W, H);
  leaf(c, W / 2, H * 0.6, W * 0.16, hex(a.theme.accent));
  const tsize = W * 0.085;
  const tl = wrap(f.serifItalic, a.coverTitle || a.title, tsize, W * 0.64);
  let y = centered(c, tl, f.serifItalic, tsize, W / 2, H * 0.5, tsize * 1.18, on);
  if (a.coverSubtitle) {
    c.drawRectangle({ x: W / 2 - W * 0.07, y: y + tsize * 0.45, width: W * 0.14, height: 0.8, color: hex(a.theme.accent) });
    spaced(c, a.coverSubtitle.toUpperCase(), W / 2, y - tsize * 0.55, W * 0.026, f.serif, hex(a.theme.accent), W * 0.006);
  }

  const d = doc.addPage([W, H]);
  paper(d, a, W, H);
  const dd = parseDedication(a.dedicationText);
  const col = ink(a);
  let yy = H * 0.62;
  if (dd.head) yy = centered(d, wrap(f.serifItalic, dd.head, W * 0.075, W * 0.7), f.serifItalic, W * 0.075, W / 2, yy, W * 0.09, col);
  d.drawRectangle({ x: W / 2 - W * 0.08, y: yy + W * 0.02, width: W * 0.16, height: 0.7, color: col, opacity: 0.35 });
  yy -= W * 0.05;
  if (dd.body) yy = centered(d, wrap(f.serifItalic, dd.body, W * 0.037, W * 0.64), f.serifItalic, W * 0.037, W / 2, yy, W * 0.063, mix("#3b3340", "#fbf6ec", 0.2));
  if (dd.sign) {
    const s = safe(f.serifItalic, dd.sign), sz = W * 0.06;
    d.drawText(s, { x: W / 2 - f.serifItalic.widthOfTextAtSize(s, sz) / 2, y: yy - W * 0.07, size: sz, font: f.serifItalic, color: hex("#6a3d78"), rotate: degrees(3) });
  }
  if (a.theme.showPageNumbers) d.drawText("1", { x: W - W * 0.09, y: W * 0.05, size: W * 0.022, font: f.serifItalic, color: col, opacity: 0.5 });
  return doc.save();
}

/** Part 3: closing message + back cover. */
export async function buildBack(a: DlAlbum, size: PdfSize, closingPageNo: number) {
  const { doc, f } = await setup();
  const [W, H] = PAGE[size];
  const col = ink(a);
  const p = doc.addPage([W, H]);
  paper(p, a, W, H);
  const lines = a.closingText.split("\n").map((l) => l.trim()).filter(Boolean);
  let y = H * 0.58;
  y = centered(p, wrap(f.serifItalic, lines[0] ?? "", W * 0.08, W * 0.72), f.serifItalic, W * 0.08, W / 2, y, W * 0.095, col);
  p.drawRectangle({ x: W / 2 - W * 0.08, y: y + W * 0.03, width: W * 0.16, height: 0.7, color: col, opacity: 0.35 });
  y -= W * 0.04;
  for (const l of lines.slice(1)) y = centered(p, wrap(f.serifItalic, l, W * 0.048, W * 0.66), f.serifItalic, W * 0.048, W / 2, y, W * 0.06, hex("#5a4a66"));
  if (a.theme.showPageNumbers) p.drawText(String(closingPageNo), { x: W - W * 0.09, y: W * 0.05, size: W * 0.022, font: f.serifItalic, color: col, opacity: 0.5 });

  const b = doc.addPage([W, H]);
  coverBg(b, a, W, H); border(b, a, W, H, false);
  const on = isLight(a.theme.coverColor) ? hex("#3a2330") : rgb(1, 1, 1);
  // small app icon
  const s = W * 0.1, x = W / 2 - s / 2, yy = H / 2 + s * 0.2;
  b.drawSvgPath(`M${s * 0.25} 0 H${s * 0.75} A${s * 0.25} ${s * 0.25} 0 0 1 ${s} ${s * 0.25} V${s * 0.75} A${s * 0.25} ${s * 0.25} 0 0 1 ${s * 0.75} ${s} H${s * 0.25} A${s * 0.25} ${s * 0.25} 0 0 1 0 ${s * 0.75} V${s * 0.25} A${s * 0.25} ${s * 0.25} 0 0 1 ${s * 0.25} 0Z`, { x, y: yy, color: hex("#5a3a6c") });
  leaf(b, W / 2, yy - s / 2, s * 0.62, rgb(1, 1, 1), 0.7, true);
  spaced(b, "MADE WITH EVERLEAF", W / 2, yy - s - W * 0.045, W * 0.024, f.sans, on, W * 0.009);
  return doc.save();
}

export interface PhotoPage { photo: DlPhoto; pageNo: number }

/** Layout of one framed photo (sizes in points) — shared by the sizing step and the drawing step. */
export function layoutPhoto(a: DlAlbum, p: DlPhoto, size: PdfSize) {
  const [W, H] = PAGE[size];
  const frame = (p.frame as string) || a.theme.frame;
  const ar = p.width / p.height;
  const maxImgW = W * 0.64, maxImgH = H * (size === "a4" ? 0.46 : 0.5);
  let iw = maxImgW, ih = iw / ar;
  if (ih > maxImgH) { ih = maxImgH; iw = ih * ar; }
  const pad = frame === "polaroid" ? W * 0.035 : W * 0.022;
  const capH = frame === "polaroid" ? W * 0.085 : p.caption ? W * 0.07 : W * 0.022;
  return { W, H, frame, iw, ih, pad, capH };
}

/** Part 2: photo pages. `fetchJpeg(photo, widthPx)` supplies image bytes sized for the chosen DPI. */
export async function buildPhotos(a: DlAlbum, pages: PhotoPage[], size: PdfSize, dpi: number, fetchJpeg: (p: DlPhoto, px: number) => Promise<Uint8Array>) {
  const { doc, f } = await setup();
  const jpegs = await Promise.all(pages.map(({ photo }) => {
    const L = layoutPhoto(a, photo, size);
    return fetchJpeg(photo, Math.min(3000, Math.ceil((L.iw / 72) * dpi)));
  }));
  for (let i = 0; i < pages.length; i++) {
    const { photo: p, pageNo } = pages[i];
    const { W, H, frame, iw, ih, pad, capH } = layoutPhoto(a, p, size);
    const page = doc.addPage([W, H]);
    paper(page, a, W, H);
    const col = ink(a);
    const note = a.theme.showNotes ? safe(f.serifItalic, p.note) : "";
    const fw = iw + pad * 2, fh = ih + pad + capH;
    const noteH = note ? W * 0.075 : 0;
    const groupH = fh + noteH;
    const cx = W / 2, cy = H / 2 + groupH * 0.02;
    const phi = (-(p.rotation ?? stableRotation(p.id)) * Math.PI) / 180;
    const cos = Math.cos(phi), sin = Math.sin(phi);
    // local (x right, y up) relative to group centre -> world bottom-left of an element, rotated about the centre
    const at = (lx: number, ly: number) => ({ x: cx + lx * cos - ly * sin, y: cy + lx * sin + ly * cos });
    const rot = degrees((phi * 180) / Math.PI);
    const left = -fw / 2, bottom = -groupH / 2 + noteH; // frame bottom-left in local coords

    // soft shadow + frame
    const sh = at(left + 3, bottom - 3.5);
    page.drawRectangle({ ...sh, width: fw, height: fh, color: rgb(0.16, 0.1, 0.04), opacity: 0.18, rotate: rot });
    const fr = at(left, bottom);
    if (frame === "rounded") {
      const r = W * 0.03;
      const path = `M${r} 0 H${fw - r} Q${fw} 0 ${fw} ${r} V${fh - r} Q${fw} ${fh} ${fw - r} ${fh} H${r} Q0 ${fh} 0 ${fh - r} V${r} Q0 0 ${r} 0Z`;
      const tl = at(left, bottom + fh);
      page.drawSvgPath(path, { x: tl.x, y: tl.y, color: rgb(1, 1, 1), rotate: rot } as never);
    } else {
      page.drawRectangle({ ...fr, width: fw, height: fh, color: frame === "plain" ? hex("#fffdf9") : rgb(1, 1, 1), borderColor: frame === "plain" ? hex("#4a3f55") : undefined, borderWidth: frame === "plain" ? 0.8 : 0, rotate: rot });
    }
    // photo
    const img = await doc.embedJpg(jpegs[i]);
    const ip = at(left + pad, bottom + capH);
    page.drawImage(img, { ...ip, width: iw, height: ih, rotate: rot });
    // caption (inside the frame)
    const capFont = a.theme.captionFont === "modern" ? f.sans : f.serifItalic;
    const cap = safe(capFont, p.caption);
    if (cap) {
      let sz = Math.min(W * 0.04, capH * 0.5);
      while (capFont.widthOfTextAtSize(cap, sz) > iw && sz > 6) sz -= 0.5;
      const cp = at(-capFont.widthOfTextAtSize(cap, sz) / 2, bottom + capH * (frame === "polaroid" ? 0.38 : 0.28));
      page.drawText(cap, { ...cp, size: sz, font: capFont, color: hex("#3b3340"), rotate: rot });
    }
    if (frame === "polaroid") {
      const tw = W * 0.19, th = W * 0.052;
      const t = at(-tw / 2, bottom + fh - th * 0.5);
      page.drawRectangle({ ...t, width: tw, height: th, color: hex("#f5e6a0"), opacity: 0.82, rotate: degrees(rot.angle - 3) });
    }
    if (note) {
      let sz = W * 0.048;
      while (f.serifItalic.widthOfTextAtSize(note, sz) > W * 0.7 && sz > 7) sz -= 0.5;
      const np = at(-f.serifItalic.widthOfTextAtSize(note, sz) / 2, bottom - noteH * 0.78);
      page.drawText(note, { ...np, size: sz, font: f.serifItalic, color: hex("#3d4a78"), rotate: degrees(rot.angle + 1.2) });
    }
    if (a.theme.showPageNumbers) page.drawText(String(pageNo), { x: pageNo % 2 ? W * 0.07 : W - W * 0.09, y: W * 0.05, size: W * 0.022, font: f.serifItalic, color: col, opacity: 0.5 });
  }
  return doc.save();
}
