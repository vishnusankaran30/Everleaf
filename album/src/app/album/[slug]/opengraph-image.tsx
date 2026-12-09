import { ImageResponse } from "next/og";
import { getPublishedAlbum } from "@/lib/albums";
import { LEAF_LEFT, LEAF_RIGHT } from "@/lib/brand";
import { shade } from "@/lib/theme";

export const alt = "Everleaf album";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

/** Open Graph share preview: Everleaf icon + wordmark + album title on the album's own cover colour. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const album = await getPublishedAlbum(slug);
  const title = album?.coverTitle || album?.title || "Everleaf";
  const base = album?.theme.coverColor ?? "#4a2c63";
  const accent = album?.theme.accent ?? "#c9a6c4";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: `linear-gradient(180deg, ${base}, ${shade(base, -0.45)})`, color: "#fff", position: "relative" }}>
        <div style={{ position: "absolute", top: 36, left: 36, right: 36, bottom: 36, border: `3px solid ${accent}`, display: "flex", opacity: 0.8 }} />
        <svg width="120" height="120" viewBox="0 0 64 64">
          <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#42275a" /><stop offset="1" stopColor="#734b6d" /></linearGradient></defs>
          <rect width="64" height="64" rx="16" fill="url(#g)" />
          <g transform="translate(32 32) scale(0.62) translate(-32 -32)"><path d={LEAF_LEFT} fill="#fff" /><path d={LEAF_RIGHT} fill="#fff" fillOpacity="0.7" /></g>
        </svg>
        <div style={{ display: "flex", fontSize: 44, fontWeight: 600, letterSpacing: -1.5, marginTop: 18 }}>Everleaf</div>
        <div style={{ display: "flex", fontSize: 76, marginTop: 44, padding: "0 120px", textAlign: "center", lineHeight: 1.1 }}>{title}</div>
        {album?.coverSubtitle ? <div style={{ display: "flex", fontSize: 28, marginTop: 28, color: accent, letterSpacing: 6, textTransform: "uppercase" }}>{album.coverSubtitle}</div> : null}
      </div>
    ),
    size,
  );
}
