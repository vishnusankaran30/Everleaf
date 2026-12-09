"use client";
import { COVER_PRESETS, CAPTION_FONTS, FRAMES, PAPERS, isLight, shade } from "@/lib/theme";
import type { AlbumLayout, CaptionFont, FrameStyle, PaperStyle, PublicAlbum, Theme } from "@/lib/types";
import type { EditorAlbum } from "./AlbumEditor";
import { LivePreview } from "./LivePreview";

const autoAccent = (c: string) => (isLight(c) ? shade(c, -0.55) : shade(c, 0.72));

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([v, l]) => (
        <button key={v} role="radio" aria-checked={value === v} onClick={() => onChange(v)} className={`min-h-10 rounded-xl border px-3 text-sm ${value === v ? "border-accent bg-accent/15 text-fg" : "border-border text-fg/70 hover:bg-fg/5"}`}>{l}</button>
      ))}
    </div>
  );
}

const LAYOUTS: { id: AlbumLayout; name: string; hint: string; art: React.ReactNode }[] = [
  { id: "flipbook", name: "Flipbook", hint: "Realistic 3D book", art: <g><rect x="4" y="6" width="17" height="24" rx="2" /><rect x="23" y="6" width="17" height="24" rx="2" /></g> },
  { id: "grid", name: "Grid", hint: "Even rows, big tiles", art: <g><rect x="4" y="6" width="22" height="11" rx="2" /><rect x="28" y="6" width="12" height="11" rx="2" /><rect x="4" y="19" width="12" height="11" rx="2" /><rect x="18" y="19" width="22" height="11" rx="2" /></g> },
  { id: "masonry", name: "Masonry", hint: "Staggered columns", art: <g><rect x="4" y="6" width="11" height="16" rx="2" /><rect x="17" y="6" width="11" height="9" rx="2" /><rect x="30" y="6" width="10" height="20" rx="2" /><rect x="4" y="24" width="11" height="6" rx="2" /><rect x="17" y="17" width="11" height="13" rx="2" /></g> },
  { id: "story", name: "Story", hint: "One huge photo at a time", art: <g><rect x="9" y="3" width="26" height="14" rx="2" /><rect x="9" y="19" width="26" height="14" rx="2" /></g> },
];

const BG_PRESETS = [
  { name: "Default", color: null },
  { name: "Ink", color: "#121016" },
  { name: "Midnight", color: "#101a2e" },
  { name: "Forest", color: "#14231b" },
  { name: "Wine", color: "#2a1119" },
  { name: "Linen", color: "#efe8dc" },
  { name: "Snow", color: "#f7f5f2" },
] as const;

function Slider({ label, value, min, max, step = 1, unit = "", onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between"><span className="label !mb-0">{label}</span><span className="text-xs tabular-nums text-fg/60">{value}{unit}</span></div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-6 w-full accent-[var(--color-accent)]" aria-label={label} />
    </div>
  );
}

export function ThemeTab({ draft, update, preview }: { draft: EditorAlbum; update: (p: Partial<EditorAlbum>) => void; preview: PublicAlbum }) {
  const t = draft.theme;
  const setTheme = (p: Partial<Theme>) => update({ theme: { ...t, ...p } });
  const preset = COVER_PRESETS.find((x) => x.id === t.coverPreset);
  const accentAuto = t.accent.toLowerCase() === (preset ? preset.accent : autoAccent(t.coverColor)).toLowerCase();

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <div className="space-y-6">
        <section className="card space-y-4 p-4">
          <h3 className="font-semibold">Album basics</h3>
          <div><label className="label">Album title</label><input className="field" value={draft.title} maxLength={120} onChange={(e) => update({ title: e.target.value })} /></div>
          <div><label className="label">Description</label><textarea className="field" rows={3} maxLength={500} value={draft.description} placeholder="Shown on the gallery view and when sharing" onChange={(e) => update({ description: e.target.value })} /></div>
        </section>

        <section className="card space-y-4 p-4">
          <h3 className="font-semibold">Layout &amp; image arrangement</h3>
          <div role="radiogroup" aria-label="Album layout" className="grid grid-cols-2 gap-2">
            {LAYOUTS.map((l) => (
              <button key={l.id} role="radio" aria-checked={t.layout === l.id} onClick={() => setTheme({ layout: l.id })}
                className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${t.layout === l.id ? "border-accent bg-accent/12" : "border-border hover:bg-fg/5"}`}>
                <svg viewBox="0 0 44 36" className="h-9 w-full fill-current text-accent/70" aria-hidden>{l.art}</svg>
                <span className="text-sm font-semibold">{l.name}</span><span className="text-xs text-fg/55">{l.hint}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-fg/55">Visitors always get a toggle to switch between the book and the gallery.</p>
          <Slider label="Photo size in the book" value={t.photoScale} min={60} max={100} unit="%" onChange={(v) => setTheme({ photoScale: v })} />
          <Slider label="Spacing" value={t.spacing} min={0} max={100} onChange={(v) => setTheme({ spacing: v })} />
          {t.layout !== "flipbook" && t.layout !== "story" && <Slider label="Gallery columns" value={t.columns} min={2} max={5} onChange={(v) => setTheme({ columns: v })} />}
          {t.layout !== "flipbook" && <Slider label="Tile corner radius" value={t.radius} min={0} max={28} unit="px" onChange={(v) => setTheme({ radius: v })} />}
        </section>

        <section className="card space-y-4 p-4">
          <h3 className="font-semibold">Background</h3>
          <div className="flex flex-wrap items-center gap-2">
            {BG_PRESETS.map((b) => (
              <button key={b.name} title={b.name} aria-label={b.name} aria-pressed={t.bgColor === b.color} onClick={() => setTheme({ bgColor: b.color })}
                className="h-11 w-11 rounded-full border-2" style={{ background: b.color ?? "radial-gradient(circle at 50% 40%, #2a1f33, #0f0f10)", borderColor: t.bgColor === b.color ? "var(--color-accent)" : "var(--color-border)" }} />
            ))}
            <label className="relative flex h-11 w-11 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-border text-xs" title="Custom colour"
              style={t.bgColor && !BG_PRESETS.some((b) => b.color === t.bgColor) ? { background: t.bgColor, borderStyle: "solid", borderColor: "var(--color-accent)" } : undefined}>
              +<input type="color" className="absolute inset-0 cursor-pointer opacity-0" value={t.bgColor ?? "#121016"} aria-label="Custom background colour" onChange={(e) => setTheme({ bgColor: e.target.value })} />
            </label>
          </div>
        </section>

        <section className="card space-y-4 p-4">
          <h3 className="font-semibold">Cover</h3>
          <div>
            <span className="label">Cover image</span>
            {preview.photos.length === 0 ? <p className="text-sm text-fg/55">Add photos first, then pick one for the cover.</p> : (
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button onClick={() => setTheme({ coverPhotoId: null })} aria-pressed={t.coverPhotoId === null} className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border-2 text-[11px] ${t.coverPhotoId === null ? "border-accent" : "border-border"}`}>None</button>
                {preview.photos.map((p) => (
                  <button key={p.id} onClick={() => setTheme({ coverPhotoId: p.id })} aria-pressed={t.coverPhotoId === p.id} aria-label={p.caption || "Photo"} className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${t.coverPhotoId === p.id ? "border-accent" : "border-transparent"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.thumb} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <span className="label">Colour</span>
            <div className="flex flex-wrap items-center gap-2">
              {COVER_PRESETS.map((p) => (
                <button key={p.id} aria-label={p.name} title={p.name} aria-pressed={t.coverPreset === p.id}
                  onClick={() => setTheme({ coverPreset: p.id, coverColor: p.color, coverGradient: p.gradient, ...(accentAuto ? { accent: p.accent } : {}) })}
                  className="h-11 w-11 rounded-full border-2" style={{ background: p.gradient ? `linear-gradient(180deg,${p.color},#2e1b40)` : p.color, borderColor: t.coverPreset === p.id ? "var(--color-accent)" : "transparent", boxShadow: "inset 0 0 0 2px rgba(255,255,255,.15)" }} />
              ))}
              <label className="relative flex h-11 w-11 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-border text-xs" title="Custom colour" style={t.coverPreset === "custom" ? { background: t.coverColor, borderStyle: "solid", borderColor: "var(--color-accent)" } : undefined}>
                {t.coverPreset === "custom" ? "" : "+"}
                <input type="color" className="absolute inset-0 cursor-pointer opacity-0" value={t.coverColor} aria-label="Custom cover colour"
                  onChange={(e) => setTheme({ coverPreset: "custom", coverColor: e.target.value, coverGradient: false, ...(accentAuto ? { accent: autoAccent(e.target.value) } : {}) })} />
              </label>
            </div>
          </div>
          <div>
            <span className="label">Accent (borders &amp; progress){accentAuto ? " — auto" : ""}</span>
            <div className="flex items-center gap-3">
              <input type="color" className="h-11 w-14 cursor-pointer rounded-lg border border-border bg-transparent" value={t.accent} onChange={(e) => setTheme({ accent: e.target.value })} aria-label="Accent colour" />
              {!accentAuto && <button className="text-sm text-accent underline" onClick={() => setTheme({ accent: preset ? preset.accent : autoAccent(t.coverColor) })}>Reset to match cover</button>}
            </div>
          </div>
          <div><label className="label">Cover title</label><input className="field" value={draft.coverTitle} maxLength={120} onChange={(e) => update({ coverTitle: e.target.value })} /></div>
          <div><label className="label">Subtitle / date range</label><input className="field" value={draft.coverSubtitle} maxLength={120} onChange={(e) => update({ coverSubtitle: e.target.value })} /></div>
        </section>

        <section className="card space-y-4 p-4">
          <h3 className="font-semibold">Pages</h3>
          <div><span className="label">Paper</span>
            <Seg label="Paper" value={t.paper} onChange={(v: PaperStyle) => setTheme({ paper: v })} options={(Object.keys(PAPERS) as PaperStyle[]).map((k) => [k, PAPERS[k].name])} /></div>
          <div><span className="label">Photo frame</span>
            <Seg label="Frame" value={t.frame} onChange={(v: FrameStyle) => setTheme({ frame: v })} options={(Object.keys(FRAMES) as FrameStyle[]).map((k) => [k, FRAMES[k]])} /></div>
          <div><span className="label">Caption font</span>
            <Seg label="Caption font" value={t.captionFont} onChange={(v: CaptionFont) => setTheme({ captionFont: v })} options={(Object.keys(CAPTION_FONTS) as CaptionFont[]).map((k) => [k, CAPTION_FONTS[k].name])} /></div>
          <label className="flex min-h-11 items-center justify-between gap-3 text-sm"><span>Show handwritten notes</span><input type="checkbox" className="h-5 w-5 accent-[#a577a0]" checked={t.showNotes} onChange={(e) => setTheme({ showNotes: e.target.checked })} /></label>
          <label className="flex min-h-11 items-center justify-between gap-3 text-sm"><span>Show page numbers</span><input type="checkbox" className="h-5 w-5 accent-[#a577a0]" checked={t.showPageNumbers} onChange={(e) => setTheme({ showPageNumbers: e.target.checked })} /></label>
        </section>

        <section className="card space-y-4 p-4">
          <h3 className="font-semibold">Words</h3>
          <div><label className="label">Dedication (first line = greeting, last line starting with “—” = signature)</label><textarea className="field" rows={5} maxLength={1200} value={draft.dedicationText} onChange={(e) => update({ dedicationText: e.target.value })} /></div>
          <div><label className="label">Closing message (first line is large)</label><textarea className="field" rows={3} maxLength={600} value={draft.closingText} onChange={(e) => update({ closingText: e.target.value })} /></div>
        </section>
      </div>

      <div className="xl:sticky xl:top-4 xl:h-[calc(100dvh-7rem)]"><LivePreview album={preview} /></div>
    </div>
  );
}
