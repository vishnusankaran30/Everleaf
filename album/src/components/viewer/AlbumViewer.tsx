"use client";

import { fxLive } from "@/lib/fx";
import { DepthBackdrop } from "@/components/fx/Parallax";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PageFlip } from "page-flip";
import { themeVars } from "@/lib/theme";
import { buildPages, pageLabel } from "@/lib/pages";
import type { AlbumLayout, PublicAlbum } from "@/lib/types";
import { BookPage } from "./BookPages";
import { useElementSize } from "./useElementSize";
import {
  IconBack, IconBook, IconClose, IconCopy, IconGrid, IconMusic, IconMusicOff, IconNext, IconShare, IconWhatsapp,
} from "@/components/icons";
import { GalleryView } from "./GalleryView";
import { DownloadMenu } from "@/components/viewer/DownloadMenu";

const ASPECT = 3 / 4; // page width / height

interface Props {
  album: PublicAlbum;
  /** Embedded (admin live preview): fills its parent instead of the viewport, no back link. */
  embedded?: boolean;
  /** Shareable override (?view=grid|masonry|story|flipbook) of the album's default layout. */
  initialView?: AlbumLayout;
}

export function AlbumViewer({ album, embedded = false, initialView }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const stashRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLElement | null>(null);
  const pfRef = useRef<PageFlip | null>(null);
  const indexRef = useRef(0);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; action?: { label: string; run: () => void } } | null>(null);
  const [ready, setReady] = useState(false);
  // Owner picks the default layout; visitors can flip between the book and the gallery.
  const ownerLayout = initialView ?? album.theme.layout;
  const [pick, setPick] = useState<{ for: string; mode: "book" | "gallery" } | null>(null);
  const mode: "book" | "gallery" = pick && pick.for === ownerLayout ? pick.mode : ownerLayout === "flipbook" ? "book" : "gallery";
  const galleryLayout = ownerLayout === "flipbook" ? "grid" : ownerLayout;

  const pages = useMemo(() => buildPages(album), [album]);
  const total = pages.length;
  const root = useElementSize(rootRef);
  const stage = useElementSize(stageRef);

  const single = root.w > 0 && root.w < 768 && root.h > root.w;
  const short = root.w > root.h && root.h < 500; // mobile landscape
  const wide = root.w >= 1024;

  // ---- page size that fits the stage ----
  const dims = useMemo(() => {
    if (!stage.w || !stage.h) return null;
    const padX = single ? 8 : wide ? 40 : 16;
    const padY = short ? 4 : single ? 8 : 16;
    const availW = Math.max(120, stage.w - padX * 2);
    const availH = Math.max(160, stage.h - padY * 2);
    const cols = single ? 1 : 2;
    const pw = Math.floor(Math.min(availW / cols, availH * ASPECT, 900));
    const ph = Math.floor(pw / ASPECT);
    return { pw, ph, bw: pw * cols };
  }, [stage.w, stage.h, single, short, wide]);

  const contentKey = useMemo(() => JSON.stringify({ ...album, photos: album.photos.map((p) => [p.id, p.src, p.caption, p.note, p.rotation, p.frame, p.width, p.height]) }), [album]);

  // ---- lazy image window: current page - 1 … current + 3 (next two pages preloaded) ----
  const hydrate = useCallback((center: number) => {
    const host = hostRef.current;
    if (!host) return;
    host.querySelectorAll<HTMLImageElement>("img[data-src]").forEach((img) => {
      const pg = Number(img.dataset.page);
      if (pg < center - 1 || pg > center + 3) return;
      const box = img.closest(".img-box");
      if (!img.getAttribute("src")) {
        img.addEventListener("load", () => box?.classList.add("loaded"), { once: true });
        img.addEventListener("error", () => box?.classList.add("loaded"), { once: true });
        img.setAttribute("src", img.dataset.src!);
        if (img.complete && img.naturalWidth) box?.classList.add("loaded");
      }
    });
  }, []);

  // ---- (re)build the flip engine whenever size / mode / content changes; keep the current page ----
  useEffect(() => {
    if (!dims || !mountRef.current || !stashRef.current) return;
    let cancelled = false;
    let pf: PageFlip | null = null;
    const host = document.createElement("div");
    host.style.width = `${dims.bw}px`;
    host.style.height = `${dims.ph}px`;
    mountRef.current.appendChild(host);
    hostRef.current = host;

    (async () => {
      const { PageFlip } = await import("page-flip");
      if (cancelled) return;
      const turn = fxLive(); // page-turn style / speed / shadow from 3D & motion settings
      const nodes = Array.from(stashRef.current!.children).map((n) => n.cloneNode(true) as HTMLElement);
      pf = new PageFlip(host, {
        width: dims.pw,
        height: dims.ph,
        size: "fixed",
        minWidth: 100,
        minHeight: 140,
        maxWidth: 2000,
        maxHeight: 2800,
        drawShadow: turn.turn !== "instant",
        maxShadowOpacity: turn.turn === "realistic" ? 0.25 + 0.55 * turn.shadow : 0.12 + 0.3 * turn.shadow,
        flippingTime: Math.max(120, Math.round((turn.turn === "realistic" ? 950 : turn.turn === "soft" ? 620 : 140) * turn.t)),
        showCover: true,
        usePortrait: true,
        startPage: Math.min(indexRef.current, total - 1),
        startZIndex: 0,
        autoSize: false,
        mobileScrollSupport: false,
        swipeDistance: 24,
        clickEventForward: true,
        useMouseEvents: true,
        showPageCorners: true,
        disableFlipByClick: false,
      });
      pf.loadFromHTML(nodes);
      pfRef.current = pf;
      hydrate(indexRef.current);
      pf.on("flip", (e) => {
        const i = Number(e.data);
        indexRef.current = i;
        setIndex(i);
        hydrate(i);
      });
      setReady(true);
    })();

    return () => {
      cancelled = true;
      pfRef.current = null;
      hostRef.current = null;
      try { pf?.destroy(); } catch { /* already gone */ }
      host.remove();
    };
  }, [dims, contentKey, total, hydrate]);

  // ---- navigation ----
  const go = useCallback((target: number) => {
    const pf = pfRef.current;
    if (!pf) return;
    let t = Math.max(0, Math.min(total - 1, target));
    if (!single && t > 0 && t < total - 1 && t % 2 === 0) t -= 1; // spreads start on odd (left) pages
    if (t === indexRef.current) return;
    hydrate(t);
    pf.flip(t);
    indexRef.current = t;
    setIndex(t);
  }, [total, single, hydrate]);

  const next = useCallback(() => {
    const i = indexRef.current;
    if (i >= total - 1) return;
    if (single) return go(i + 1);
    go(i === 0 ? 1 : i + 2);
  }, [go, total, single]);
  const prev = useCallback(() => {
    const i = indexRef.current;
    if (i <= 0) return;
    if (single) return go(i - 1);
    go(i === 1 ? 0 : i - 2);
  }, [go, single]);

  useEffect(() => {
    if (embedded || mode !== "book") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select,[role=dialog]")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); next(); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); }
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(total - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, go, total, embedded, mode]);

  // keep the active thumbnail visible (scroll only the strip, never the page)
  useEffect(() => {
    const strip = thumbsRef.current;
    const el = strip?.querySelector<HTMLElement>(`[data-thumb="${index}"]`);
    if (strip && el) strip.scrollTo({ left: el.offsetLeft - strip.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [index]);

  // ---- server-side view counter (once per browser session; never for admin previews) ----
  useEffect(() => {
    if (embedded) return;
    const key = `everleaf-viewed-${album.slug}`;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch { /* private mode */ }
    fetch("/api/view", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: album.slug }), keepalive: true }).catch(() => {});
  }, [album.slug, embedded]);

  // ---- toast ----
  const notify = useCallback((msg: string, action?: { label: string; run: () => void }, ms = 3200) => {
    setToast({ msg, action });
    window.clearTimeout((notify as unknown as { t?: number }).t);
    (notify as unknown as { t?: number }).t = window.setTimeout(() => setToast(null), ms);
  }, []);

  // ---- music ----
  const toggleMusic = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().then(() => setPlaying(true)).catch(() => notify("Couldn't play the music"));
    else { a.pause(); setPlaying(false); }
  };

  // ---- share ----
  const shareUrl = () => (typeof window === "undefined" ? "" : `${window.location.origin}/album/${album.slug}`);
  const share = async () => {
    const url = shareUrl();
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try { await navigator.share({ title: album.title, text: `${album.title} — an Everleaf album`, url }); return; }
      catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    setShareOpen(true);
  };
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl()); notify("Link copied"); } catch { notify("Couldn't copy — long-press the address bar instead"); }
    setShareOpen(false);
  };

  const spread = !single;
  const onCover = index === 0;
  const onBack = index >= total - 1;
  const showSpine = spread && !onCover && !onBack;
  const shift = spread && dims ? (onCover ? -dims.pw / 2 : onBack ? dims.pw / 2 : 0) : 0;
  const label = pageLabel(index, total, spread);
  const countLabel = index <= 0 ? "Cover" : onBack ? "Back" : `${index}/${total - 2}`;
  const activeSet = new Set([index]);
  if (spread && index > 0 && index < total - 2) activeSet.add(index + 1);
  const progress = total > 1 ? (Math.min(index + (spread && index > 0 && index < total - 2 ? 1 : 0), total - 1) / (total - 1)) * 100 : 0;

  const barBtn = "icon-btn";
  const compact = short;

  return (
    <div
      ref={rootRef}
      className={embedded ? "viewer-root embedded" : "viewer-root"}
      style={themeVars(album.theme)}
    >
      {/* ---------- top bar ---------- */}
      <header className={`relative z-30 flex shrink-0 items-center gap-1 px-2 ${compact ? "h-11" : "h-14"} ${embedded ? "" : "pt-safe pl-safe pr-safe box-content"}`} style={{ borderBottom: "1px solid var(--vline)" }}>
        {!embedded && (
          <Link href="/" className={barBtn} aria-label="Back to home"><IconBack /></Link>
        )}
        <h1 className={`min-w-0 flex-1 truncate px-2 font-serif italic ${compact ? "text-base" : "text-lg"}`} style={{ color: "var(--vfg)" }}>{album.title}</h1>
        {mode === "book" && <span className="mr-1 hidden text-xs tabular-nums min-[380px]:inline" style={{ color: "var(--vfg-dim)" }}>{countLabel}</span>}
        {album.photos.length > 0 && (
          <button className={barBtn} onClick={() => setPick({ for: ownerLayout, mode: mode === "book" ? "gallery" : "book" })} aria-label={mode === "book" ? "Switch to gallery view" : "Switch to book view"} title={mode === "book" ? "Gallery view" : "Book view"}>
            {mode === "book" ? <IconGrid /> : <IconBook />}
          </button>
        )}
        {album.musicUrl && (
          <button className={barBtn} onClick={toggleMusic} aria-pressed={playing} aria-label={playing ? "Pause music" : "Play music"}>
            {playing ? <IconMusic /> : <IconMusicOff />}
          </button>
        )}
        <button className={barBtn} onClick={share} aria-label="Share album"><IconShare /></button>
        <DownloadMenu album={album} index={index} spread={spread} sheet={single || short} notify={notify} embedded={embedded} />
      </header>

      {/* ---------- stage ---------- */}
      <main ref={stageRef} className={mode === "book" ? "relative min-h-0 flex-1 overflow-hidden" : "hidden"}>
        <DepthBackdrop />
        <div className="absolute inset-0 flex items-center justify-center">
          {dims && (
            <div className="book-stage" style={{ transform: `translateX(${shift}px)`, width: dims.bw, height: dims.ph }}>
              <div ref={mountRef} className="book-host book-root" style={{ ...themeVars(album.theme), width: dims.bw, height: dims.ph, opacity: ready ? 1 : 0, transition: "opacity .4s" }} />
              {showSpine && <i className="spine-shadow" />}
            </div>
          )}
        </div>
      </main>

      {mode === "gallery" && <GalleryView album={album} layout={galleryLayout} embedded={embedded} />}

      {/* hidden source pages; the engine clones these */}
      <div ref={stashRef} className="stash book-root" style={themeVars(album.theme)} aria-hidden>
        {pages.map((spec, i) => (
          <BookPage key={i} spec={spec} index={i} album={album} />
        ))}
      </div>

      {/* ---------- bottom bar ---------- */}
      <footer className={`relative z-30 shrink-0 ${embedded ? "" : "pb-safe pl-safe pr-safe"} ${mode === "book" ? "" : "hidden"}`} style={{ borderTop: "1px solid var(--vline)", background: "var(--vbar)", backdropFilter: "blur(10px)" }}>
        <div className="h-[3px] w-full" style={{ background: "var(--vchip-hover)" }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
          <div className="h-full transition-[width] duration-500" style={{ width: `${progress}%`, background: album.theme.accent }} />
        </div>

        {!short && (
          <div ref={thumbsRef} className="thumb-strip flex gap-2 overflow-x-auto px-3 py-2" role="tablist" aria-label="Pages">
            {pages.map((spec, i) => {
              const active = activeSet.has(i);
              const s = single ? 1 : 1.15;
              return (
                <button
                  key={i}
                  role="tab"
                  aria-selected={active}
                  aria-label={pageLabel(i, total, false)}
                  data-thumb={i}
                  onClick={() => go(i)}
                  className="relative shrink-0 snap-center overflow-hidden rounded-[5px] transition-transform"
                  style={{
                    width: 38 * s, height: 50 * s, minWidth: 38 * s,
                    outline: active ? `2px solid ${album.theme.accent}` : "1px solid rgba(255,255,255,.14)",
                    outlineOffset: active ? 1 : 0, transform: active ? "translateY(-2px)" : undefined,
                    background: spec.kind === "cover" || spec.kind === "back" ? "var(--cover)" : "var(--paper)",
                  }}
                >
                  {spec.kind === "photo" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={spec.photo.thumb} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-[8px] font-medium uppercase tracking-wider" style={{ color: spec.kind === "cover" || spec.kind === "back" ? "var(--on-cover)" : "#5b4d63" }}>
                      {spec.kind === "cover" ? "Cover" : spec.kind === "back" ? "Back" : spec.kind === "dedication" ? "Note" : spec.kind === "closing" ? "End" : ""}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className={`mx-auto flex max-w-xl items-center justify-between gap-2 px-3 ${compact ? "h-11" : "h-14"}`}>
          <button className="btn-nav" onClick={prev} disabled={index <= 0} aria-label="Previous page"><IconBack /><span className="inline">Previous</span></button>
          <div className="min-w-0 text-center text-sm font-medium tabular-nums" style={{ color: "var(--vfg)" }} aria-live="polite">{label}</div>
          <button className="btn-nav" onClick={next} disabled={index >= total - 1} aria-label="Next page"><span className="inline">Next</span><IconNext /></button>
        </div>
      </footer>

      {album.musicUrl && <audio ref={audioRef} src={album.musicUrl} loop preload="none" onEnded={() => setPlaying(false)} />}

      {/* ---------- share sheet fallback ---------- */}
      {shareOpen && (
        <div className={`${embedded ? "absolute" : "fixed"} inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center`} onClick={() => setShareOpen(false)} role="dialog" aria-label="Share album">
          <div className="pb-safe w-full max-w-sm rounded-t-2xl border border-border bg-surface p-4 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Share this album</h2>
              <button className="icon-btn" onClick={() => setShareOpen(false)} aria-label="Close"><IconClose /></button>
            </div>
            <button className="sheet-row" onClick={copyLink}><IconCopy /> Copy link</button>
            <a className="sheet-row" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${album.title} ${shareUrl()}`)}`} onClick={() => setShareOpen(false)}><IconWhatsapp /> Share on WhatsApp</a>
          </div>
        </div>
      )}

      {/* ---------- toast ---------- */}
      {toast && (
        <div className="pointer-events-none absolute inset-x-0 bottom-28 z-[60] flex justify-center px-4" role="status">
          <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-border bg-surface/95 py-2 pl-4 pr-2 text-sm shadow-xl backdrop-blur">
            <span>{toast.msg}</span>
            {toast.action && (
              <button className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-accent" onClick={() => { toast.action!.run(); setToast(null); }}>{toast.action.label}</button>
            )}
            {!toast.action && <span className="w-2" />}
          </div>
        </div>
      )}
    </div>
  );
}
