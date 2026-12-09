import { DEMO_PHOTOS } from "@/lib/seed-data";

// Generates pleasant placeholder "photos" (SVG) so the demo works with no external assets.
const PALETTES = [
  ["#ffd9b8", "#f6a6a0", "#8d5a97", "#ffe9a8"],
  ["#bfe3f2", "#7fb7d6", "#3d6f94", "#fff3c4"],
  ["#d8ecc7", "#9ccb9b", "#4f7f62", "#ffd98c"],
  ["#ffe0ec", "#f3a9c6", "#a65b8e", "#fff6c9"],
  ["#d9d4f5", "#a69be0", "#5a4b9c", "#ffe2a8"],
  ["#ffe7c2", "#f5b97a", "#b9633b", "#fff4cf"],
  ["#c9ecea", "#82cbc6", "#2f7f85", "#ffeab0"],
  ["#ffd2c2", "#f59c86", "#a64f5e", "#ffe9ad"],
  ["#dfe7f7", "#a8bde8", "#4d62a3", "#fff0bd"],
];

export async function GET(req: Request, { params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const idx = Math.max(1, Math.min(DEMO_PHOTOS.length, parseInt(n, 10) || 1));
  const p = DEMO_PHOTOS[idx - 1];
  const sp = new URL(req.url).searchParams;
  const thumb = sp.get("s") === "thumb";
  const [sky, mid, hill, sun] = PALETTES[(idx - 1) % PALETTES.length];
  const { width: w, height: h } = p;
  const sx = w * (0.25 + ((idx * 37) % 50) / 100);
  const sy = h * 0.3;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${thumb ? w / 4 : w}" height="${thumb ? h / 4 : h}" viewBox="0 0 ${w} ${h}">
<defs>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
<radialGradient id="g"><stop offset="0" stop-color="${sun}"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${w}" height="${h}" fill="url(#s)"/>
<circle cx="${sx}" cy="${sy}" r="${w * 0.28}" fill="url(#g)" opacity=".8"/>
<circle cx="${sx}" cy="${sy}" r="${w * 0.07}" fill="${sun}"/>
<path d="M0 ${h * 0.68} Q ${w * 0.25} ${h * 0.52} ${w * 0.5} ${h * 0.66} T ${w} ${h * 0.6} V${h} H0Z" fill="${hill}" opacity=".55"/>
<path d="M0 ${h * 0.8} Q ${w * 0.3} ${h * 0.68} ${w * 0.6} ${h * 0.8} T ${w} ${h * 0.74} V${h} H0Z" fill="${hill}"/>
<g fill="#fff" opacity=".85"><ellipse cx="${w * 0.2}" cy="${h * 0.16}" rx="${w * 0.09}" ry="${h * 0.025}"/><ellipse cx="${w * 0.78}" cy="${h * 0.22}" rx="${w * 0.07}" ry="${h * 0.02}"/></g>
</svg>`;
  if (sp.get("fmt") === "jpg") {
    // Rasterise for ZIP/PDF/photo downloads (real albums get JPGs from Cloudinary)
    const sharp = (await import("sharp")).default;
    const wpx = Math.min(2400, Math.max(100, parseInt(sp.get("w") || "1200", 10) || 1200));
    const jpg = await sharp(Buffer.from(svg), { density: 96 }).resize({ width: wpx }).jpeg({ quality: 90 }).toBuffer();
    return new Response(new Uint8Array(jpg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" } });
  }
  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
