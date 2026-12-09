"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { buildPages } from "@/lib/pages";
import { slugify } from "@/lib/theme";
import type { PublicAlbum, PublicPhoto } from "@/lib/types";
import {
  DownloadError, fmtBytes, preparePdf, preparePhoto, prepareZip, saveBlob, type PdfOpts, type Prepared,
} from "@/lib/download-client";
import { IconClose, IconDownload, IconImage, IconPdf, IconZip } from "@/components/icons";

type Notify = (msg: string, action?: { label: string; run: () => void }, ms?: number) => void;
type View = "menu" | "pick" | "pdf";

interface Props {
  album: PublicAlbum;
  index: number;
  spread: boolean;
  sheet: boolean; // bottom sheet (mobile) vs dropdown (desktop)
  notify: Notify;
  embedded?: boolean;
}

export function DownloadMenu({ album, index, spread, sheet, notify, embedded }: Props) {
  const { enabled, formats, hasPassword } = album.downloads;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("menu");
  const [password, setPassword] = useState("");
  const [pwError, setPwError] = useState(false);
  const [busy, setBusy] = useState<{ label: string; pct: number | null } | null>(null);
  const [pdf, setPdf] = useState<PdfOpts>({ size: "a4", quality: "standard" });
  const panelRef = useRef<HTMLDivElement>(null);

  const pages = useMemo(() => buildPages(album), [album]);
  const visible = useMemo(() => {
    const idxs = spread && index > 0 ? [index, index + 1] : [index];
    return idxs.map((i) => ({ i, spec: pages[i] })).filter((x) => x.spec?.kind === "photo") as { i: number; spec: { kind: "photo"; photo: PublicPhoto } }[];
  }, [pages, index, spread]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!enabled || formats.length === 0 || embedded) return null;

  const close = () => { setOpen(false); setView("menu"); };
  const estZip = album.photos.reduce((n, p) => n + p.width * p.height * 0.45, 0);

  function friendly(e: unknown) {
    if (e instanceof DownloadError) return e.message;
    return "Something went wrong preparing your download.";
  }

  async function run(label: string, exec: () => Promise<Prepared>, setPct?: boolean) {
    if (busy) return;
    if (hasPassword && !password) { setPwError(true); setOpen(true); setView("menu"); return; }
    setPwError(false);
    setBusy({ label, pct: setPct ? 0 : null });
    notify("Preparing your download…", undefined, 120000);
    try {
      const file = await exec();
      setBusy(null);
      if (sheet) {
        notify("Download ready", { label: "Save", run: () => { void saveBlob(file.blob, file.filename, true); } }, 30000);
      } else {
        await saveBlob(file.blob, file.filename, false);
        notify("Download ready");
      }
    } catch (e) {
      setBusy(null);
      if (e instanceof DownloadError && e.status === 401) { setPwError(true); setOpen(true); setView("menu"); }
      notify(friendly(e), { label: "Retry", run: () => void run(label, exec, setPct) }, 12000);
    }
  }

  const downloadPhoto = (p: PublicPhoto, pageNo: number) => {
    close();
    // The server names the file {album-slug}-{page}-{caption-slug}.jpg; keep client name identical for the fallback
    void run("Photo", async () => {
      const f = await preparePhoto(album.slug, p.id, password || undefined);
      return { ...f, filename: f.filename || `${album.slug}-${pageNo}-${slugify(p.caption)}.jpg` };
    });
  };
  const onPhoto = () => {
    if (visible.length === 0) return;
    if (visible.length === 1) return downloadPhoto(visible[0].spec.photo, visible[0].i);
    setView("pick");
  };
  const onZip = () => {
    close();
    void run("ZIP", () => prepareZip(album.slug, password || undefined, (l, t) => setBusy((b) => (b ? { ...b, pct: Math.min(99, Math.round((l / t) * 100)) } : b))), true);
  };
  const onPdf = () => {
    close();
    void run("PDF", () => preparePdf(album.slug, password || undefined, pdf, (d, t) => setBusy((b) => (b ? { ...b, pct: Math.round((d / t) * 100) } : b))), true);
  };

  const row = "sheet-row !min-h-14";
  const body = (
    <div ref={panelRef}>
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-sm font-semibold text-white">{view === "pick" ? "Which photo?" : view === "pdf" ? "PDF options" : "Download"}</h2>
        <button className="icon-btn !min-h-9 !min-w-9" onClick={close} aria-label="Close"><IconClose width={18} height={18} /></button>
      </div>

      {hasPassword && view === "menu" && (
        <div className="mb-2 px-1">
          <label className="mb-1 block text-xs text-white/60" htmlFor="dlpw">Download password</label>
          <input id="dlpw" type="password" autoComplete="off" value={password} onChange={(e) => { setPassword(e.target.value); setPwError(false); }}
            className="w-full rounded-xl border bg-white/5 px-3 text-sm text-white outline-none focus:border-[#c9a6c4]" style={{ minHeight: 44, borderColor: pwError ? "#f0707e" : "rgba(255,255,255,.14)" }} />
          {pwError && <p className="mt-1 text-xs text-[#f0707e]" role="alert">Enter the correct password to download.</p>}
        </div>
      )}

      {view === "menu" && (
        <>
          {formats.includes("photo") && (
            <button className={row} onClick={onPhoto} disabled={visible.length === 0}>
              <IconImage />
              <span className="flex-1">
                <span className="block">Download this photo</span>
                <span className="block text-xs text-white/50">{visible.length === 0 ? "Turn to a photo page first" : visible.length === 2 ? "Choose from this spread · original quality" : "Original quality · JPG"}</span>
              </span>
            </button>
          )}
          {formats.includes("zip") && (
            <button className={row} onClick={onZip}>
              <IconZip />
              <span className="flex-1"><span className="block">Download all photos (ZIP)</span>
                <span className="block text-xs text-white/50">{album.photos.length} originals · ~{fmtBytes(estZip)}</span></span>
            </button>
          )}
          {formats.includes("pdf") && (
            <button className={row} onClick={() => setView("pdf")}>
              <IconPdf />
              <span className="flex-1"><span className="block">Download album as PDF</span>
                <span className="block text-xs text-white/50">Print-ready · A4 or square</span></span>
            </button>
          )}
        </>
      )}

      {view === "pick" && (
        <div className="grid grid-cols-2 gap-3 px-1 pb-1">
          {visible.map(({ i, spec }) => (
            <button key={i} onClick={() => downloadPhoto(spec.photo, i)} className="overflow-hidden rounded-xl border border-white/15 bg-white/5 text-left transition hover:bg-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={spec.photo.thumb} alt="" className="aspect-[4/3] w-full object-cover" />
              <span className="block truncate px-2 py-2 text-xs text-white/80">Page {i} · {spec.photo.caption || "Photo"}</span>
            </button>
          ))}
          <button className="col-span-2 text-xs text-white/55 underline" onClick={() => setView("menu")}>Back</button>
        </div>
      )}

      {view === "pdf" && (
        <div className="space-y-4 px-1 pb-1">
          <fieldset>
            <legend className="mb-1.5 text-xs text-white/60">Page size</legend>
            <div className="grid grid-cols-2 gap-2">
              {([["a4", "A4"], ["square", 'Square 8×8"']] as const).map(([v, l]) => (
                <button key={v} aria-pressed={pdf.size === v} onClick={() => setPdf({ ...pdf, size: v })} className={`min-h-11 rounded-xl border text-sm ${pdf.size === v ? "border-[#c9a6c4] bg-[#c9a6c4]/15 text-white" : "border-white/15 text-white/70"}`}>{l}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-xs text-white/60">Quality</legend>
            <div className="grid grid-cols-2 gap-2">
              {([["standard", "Standard · 150 DPI"], ["high", "High · 300 DPI"]] as const).map(([v, l]) => (
                <button key={v} aria-pressed={pdf.quality === v} onClick={() => setPdf({ ...pdf, quality: v })} className={`min-h-11 rounded-xl border text-sm ${pdf.quality === v ? "border-[#c9a6c4] bg-[#c9a6c4]/15 text-white" : "border-white/15 text-white/70"}`}>{l}</button>
              ))}
            </div>
          </fieldset>
          <p className="text-xs text-white/45">{pdf.quality === "high" ? "Best for printing — larger file, takes a little longer." : "Great for screens and sharing."}</p>
          <div className="flex gap-2">
            <button className="btn-nav flex-1" onClick={() => setView("menu")}>Back</button>
            <button className="btn-primary min-h-11 flex-[2] text-sm" onClick={onPdf}>Create PDF</button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="relative">
      <button className="icon-btn relative" onClick={() => (open ? close() : setOpen(true))} aria-label="Download" aria-haspopup="dialog" aria-expanded={open}>
        {busy ? (
          <span className="text-[11px] font-semibold tabular-nums text-[#c9a6c4]" aria-live="polite">{busy.pct !== null ? `${busy.pct}%` : "…"}</span>
        ) : (
          <IconDownload />
        )}
      </button>

      {open && !sheet && (
        <>
          <div className="fixed inset-0 z-40" onClick={close} />
          <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-2xl border border-border bg-surface p-3 shadow-2xl" role="dialog" aria-label="Download options">{body}</div>
        </>
      )}
      {open && sheet && typeof document !== "undefined" && createPortal(
        <div className="viewer-tokens fixed inset-0 z-[70] flex items-end bg-black/60" onClick={close} role="dialog" aria-label="Download options">
          <div className="pb-safe w-full rounded-t-3xl border-t border-border bg-surface p-4 text-[#ece6ef]" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
            {body}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
