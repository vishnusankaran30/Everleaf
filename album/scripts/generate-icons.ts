// Generates favicon (16/32/48 + .ico), Apple touch icon (180) and PWA icons (192, 512, maskable)
// from the single SVG source in src/lib/brand.ts.   Run: npm run icons
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { iconSvg } from "../src/lib/brand";

const out = path.join(process.cwd(), "public", "icons");
fs.mkdirSync(out, { recursive: true });

async function png(size: number, file: string, maskable = false) {
  const buf = await sharp(Buffer.from(iconSvg(size * 4, { maskable })), { density: 72 })
    .resize(size, size)
    .png()
    .toBuffer();
  fs.writeFileSync(path.join(out, file), buf);
  return buf;
}

async function main() {
  const f16 = await png(16, "favicon-16.png");
  const f32 = await png(32, "favicon-32.png");
  const f48 = await png(48, "favicon-48.png");
  await png(180, "apple-touch-icon.png", true); // iOS rounds corners itself -> full-bleed
  await png(192, "icon-192.png");
  await png(512, "icon-512.png");
  await png(512, "maskable-512.png", true);

  // Multi-size .ico with embedded PNGs
  const imgs = [
    { size: 16, buf: f16 },
    { size: 32, buf: f32 },
    { size: 48, buf: f48 },
  ];
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(imgs.length, 4);
  let offset = 6 + imgs.length * 16;
  const dir = imgs.map(({ size, buf }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size, 0);
    e.writeUInt8(size, 1);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(buf.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += buf.length;
    return e;
  });
  fs.writeFileSync(path.join(process.cwd(), "public", "favicon.ico"), Buffer.concat([header, ...dir, ...imgs.map((i) => i.buf)]));
  fs.writeFileSync(path.join(out, "icon.svg"), iconSvg(512));
  console.log("Icons written to public/icons and public/favicon.ico");
}
main();
