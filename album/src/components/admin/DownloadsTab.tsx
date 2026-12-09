"use client";
import type { DownloadFormat, WatermarkPosition } from "@/lib/types";
import type { EditorAlbum } from "./AlbumEditor";

const FORMATS: [DownloadFormat, string, string][] = [
  ["photo", "Single photo", "Original quality, one photo at a time"],
  ["zip", "All photos (ZIP)", "Numbered originals via Cloudinary's archive API"],
  ["pdf", "Album PDF", "Print-ready book, A4 or square"],
];
const POS: WatermarkPosition[] = ["north_west", "north", "north_east", "west", "center", "east", "south_west", "south", "south_east"];

export function DownloadsTab({ draft, update }: { draft: EditorAlbum; update: (p: Partial<EditorAlbum>) => void }) {
  const d = draft.downloads;
  const set = (p: Partial<EditorAlbum["downloads"]>) => update({ downloads: { ...d, ...p } });
  const toggleFormat = (f: DownloadFormat) => set({ formats: d.formats.includes(f) ? d.formats.filter((x) => x !== f) : [...d.formats, f] });
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="card space-y-4 p-4">
        <label className="flex min-h-11 items-center justify-between gap-3"><span><span className="block font-medium">Allow downloads</span><span className="text-sm text-fg/55">When off, visitors never see the download button and the server refuses requests.</span></span>
          <input type="checkbox" className="h-5 w-5 shrink-0 accent-[#a577a0]" checked={d.enabled} onChange={(e) => set({ enabled: e.target.checked })} /></label>
        <div className={d.enabled ? "" : "pointer-events-none opacity-50"}>
          <span className="label">Allowed formats</span>
          <div className="space-y-2">
            {FORMATS.map(([f, name, hint]) => (
              <label key={f} className="flex min-h-11 items-center gap-3 rounded-xl border border-border p-3">
                <input type="checkbox" className="h-5 w-5 accent-[#a577a0]" checked={d.formats.includes(f)} onChange={() => toggleFormat(f)} />
                <span><span className="block text-sm font-medium">{name}</span><span className="text-xs text-fg/55">{hint}</span></span>
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <h3 className="font-semibold">Download password</h3>
        <p className="text-sm text-fg/60">{d.hasPassword ? "A password is set. Visitors must enter it before downloading." : "Optional. Leave empty for open downloads."}</p>
        <input className="field" type="text" autoComplete="off" placeholder={d.hasPassword ? "Enter a new password to replace it" : "Set a password"} value={d.newPassword ?? ""} onChange={(e) => set({ newPassword: e.target.value })} />
        {d.hasPassword && <button className="btn-ghost btn-danger" onClick={() => set({ clearPassword: true, hasPassword: false })}>Remove password</button>}
      </section>

      <section className="card space-y-3 p-4">
        <label className="flex min-h-11 items-center justify-between gap-3"><span className="font-medium">Watermark photos</span>
          <input type="checkbox" className="h-5 w-5 accent-[#a577a0]" checked={d.watermark.enabled} onChange={(e) => set({ watermark: { ...d.watermark, enabled: e.target.checked } })} /></label>
        {d.watermark.enabled && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">Text</label><input className="field" maxLength={40} value={d.watermark.text} placeholder="© Your name" onChange={(e) => set({ watermark: { ...d.watermark, text: e.target.value } })} /></div>
            <div><label className="label">Position</label>
              <select className="field" value={d.watermark.position} onChange={(e) => set({ watermark: { ...d.watermark, position: e.target.value as WatermarkPosition } })}>
                {POS.map((p) => <option key={p} value={p}>{p.replace("_", " ")}</option>)}
              </select></div>
          </div>
        )}
        <p className="text-xs text-fg/50">Applied with a Cloudinary text-overlay transformation to downloaded photos.</p>
      </section>
      <section className="card p-4 text-sm text-fg/65"><p>{draft.downloadCount} downloads so far.</p></section>
    </div>
  );
}
