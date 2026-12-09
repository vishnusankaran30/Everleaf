"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AlbumLayout, PublicAlbum, PublicPhoto } from "@/lib/types";
import { IconBack, IconClose, IconExpand, IconNext } from "@/components/icons";
import { useTilt } from "@/components/fx/Tilt";
import { Parallax } from "@/components/fx/Parallax";
import { fxLive } from "@/lib/fx";

const ar = (p: PublicPhoto) => (p.width && p.height ? p.width / p.height : 4 / 3);

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setW(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function Tile({ photo, index, style, onOpen, big }: { photo: PublicPhoto; index: number; style?: React.CSSProperties; onOpen: (i: number, from?: DOMRect) => void; big?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const { ref: tiltRef, bind } = useTilt<HTMLButtonElement>(0.45);
  const img = useRef<HTMLImageElement>(null);
  // images that finished loading before hydration never fire onLoad
  useEffect(() => { if (img.current?.complete) setLoaded(true); }, []);
  return (
    <button
      type="button"
      ref={tiltRef}
      className={`g-tile tilt${loaded ? " loaded" : ""}`}
      style={{ ...style, aspectRatio: String(ar(photo)), ["--i" as string]: index }}
      onClick={(e) => onOpen(index, e.currentTarget.getBoundingClientRect())}
      {...bind}
      aria-label={photo.caption ? `Open photo: ${photo.caption}` : `Open photo ${index + 1}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={img}
        src={big ? photo.src : photo.medium || photo.src}
        alt={photo.caption || `Photo ${index + 1}`}
        width={photo.width || undefined}
        height={photo.height || undefined}
        loading={index < 4 ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
      <span className="g-over">
        <span className="g-cap">{photo.caption}</span>
        <span className="g-zoom" aria-hidden><IconExpand width={16} height={16} /></span>
      </span>
      <span className="tilt-glare" aria-hidden />
    </button>
  );
}

/** Large, aspect-ratio-preserving gallery layouts (grid / masonry / story) with a lightbox. */
export function GalleryView({ album, layout, embedded }: { album: PublicAlbum; layout: Exclude<AlbumLayout, "flipbook">; embedded: boolean }) {
  const { photos, theme } = album;
  const [wrapRef, w] = useWidth<HTMLDivElement>();
  const [open, setOpen] = useState<{ i: number; from?: DOMRect } | null>(null);
  const openAt = useCallback((i: number, from?: DOMRect) => setOpen({ i, from }), []);

  const cols = useMemo(() => {
    if (layout === "story") return 1;
    if (w && w < 560) return Math.min(theme.columns, 2);
    if (w && w < 900) return Math.min(theme.columns, 3);
    return theme.columns;
  }, [w, theme.columns, layout]);

  const gap = Math.round(4 + theme.spacing * 0.28);
  const rowH = useMemo(() => {
    if (!w) return 220;
    const avg = photos.length ? photos.reduce((s, p) => s + ar(p), 0) / photos.length : 1.3;
    // 0.84: rows are justified (they stretch to fill), so size slightly under target to fit `cols` per row
    return Math.max(110, ((w - gap * (cols - 1)) / cols / avg) * 0.84);
  }, [w, cols, gap, photos]);

  return (
    <div className="gallery-scroll" ref={wrapRef}>
      <div className="gallery-inner">
        <Parallax depth={0.35} className="gallery-head-wrap"><header className="gallery-head">
          <p className="gallery-kicker">{album.coverSubtitle || "Photo album"}</p>
          <h2 className="gallery-title">{album.coverTitle}</h2>
          {album.description && <p className="gallery-desc">{album.description}</p>}
          <p className="gallery-count">{photos.length} photo{photos.length === 1 ? "" : "s"}</p>
        </header></Parallax>

        {photos.length === 0 ? (
          <p className="py-16 text-center" style={{ color: "var(--vfg-dim)" }}>No photos yet.</p>
        ) : layout === "grid" ? (
          <div className="g-justified" style={{ gap }}>
            {photos.map((p, i) => (
              <Tile key={p.id} photo={p} index={i} onOpen={openAt} style={{ flexGrow: ar(p) * 100, flexBasis: ar(p) * rowH }} />
            ))}
          </div>
        ) : layout === "masonry" ? (
          <div className="g-masonry" style={{ columnCount: cols, columnGap: gap }}>
            {photos.map((p, i) => (
              <div key={p.id} style={{ breakInside: "avoid", marginBottom: gap }}>
                <Tile photo={p} index={i} onOpen={openAt} />
              </div>
            ))}
          </div>
        ) : (
          <div className="g-story" style={{ gap: gap * 3 }}>
            {photos.map((p, i) => (
              <figure key={p.id} className="g-story-item">
                <Tile photo={p} index={i} onOpen={openAt} big />
                {(p.caption || p.note) && (
                  <figcaption>
                    {p.caption && <span className="s-cap">{p.caption}</span>}
                    {theme.showNotes && p.note && <span className="s-note">{p.note}</span>}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        )}
        <p className="gallery-end">Made with Everleaf</p>
      </div>
      {open !== null && <Lightbox photos={photos} start={open.i} origin={open.from} onClose={() => setOpen(null)} embedded={embedded} />}
    </div>
  );
}

const MAX_Z = 5;

function Lightbox({ photos, start, origin, onClose, embedded }: { photos: PublicPhoto[]; start: number; origin?: DOMRect; onClose: () => void; embedded: boolean }) {
  const [i, setI] = useState(start);
  const [dir, setDir] = useState<0 | 1 | -1>(0);
  const [loaded, setLoaded] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [z, setZ] = useState({ s: 1, x: 0, y: 0 });
  const [drag, setDrag] = useState(false);
  const zr = useRef(z); zr.current = z;
  const stage = useRef<HTMLDivElement>(null);
  const imgEl = useRef<HTMLImageElement | null>(null);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; s: number } | null>(null);
  const pan = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const first = useRef(true);
  const n = photos.length;

  const close = useCallback(() => {
    const f = fxLive();
    if (!f.on) return onClose();
    setLeaving(true);
    window.setTimeout(onClose, 240 * f.t);
  }, [onClose]);
  const go = useCallback((d: number) => { setLoaded(false); setDir(d > 0 ? 1 : -1); setZ({ s: 1, x: 0, y: 0 }); setI((x) => (x + d + n) % n); }, [n]);

  /** Zoom to `s`, keeping the point under (cx, cy) (client coords) fixed. */
  const zoomTo = useCallback((s: number, cx?: number, cy?: number) => {
    const el = stage.current; if (!el) return;
    const ns = Math.max(1, Math.min(MAX_Z, s));
    const cur = zr.current;
    if (ns === 1) return setZ({ s: 1, x: 0, y: 0 });
    const r = el.getBoundingClientRect();
    const px = (cx ?? r.left + r.width / 2) - (r.left + r.width / 2);
    const py = (cy ?? r.top + r.height / 2) - (r.top + r.height / 2);
    const k = ns / cur.s;
    const img = imgEl.current;
    const lim = (dim: number, view: number) => Math.max(0, (dim * ns - view) / 2) + 40;
    const mx = lim(img?.clientWidth ?? r.width, r.width), my = lim(img?.clientHeight ?? r.height, r.height);
    setZ({ s: ns, x: Math.max(-mx, Math.min(mx, px - (px - cur.x) * k)), y: Math.max(-my, Math.min(my, py - (py - cur.y) * k)) });
  }, []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "+" || e.key === "=") zoomTo(zr.current.s * 1.5);
      else if (e.key === "-" || e.key === "_") zoomTo(zr.current.s / 1.5);
      else if (e.key === "0") zoomTo(1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go, close, zoomTo]);

  // wheel / trackpad-pinch zoom (needs a non-passive listener to stop the page scrolling)
  useEffect(() => {
    const el = stage.current; if (!el) return;
    const w = (e: WheelEvent) => { e.preventDefault(); zoomTo(zr.current.s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)), e.clientX, e.clientY); };
    el.addEventListener("wheel", w, { passive: false });
    return () => el.removeEventListener("wheel", w);
  }, [zoomTo]);

  const p = photos[i];
  const nextP = photos[(i + 1) % n];

  // first image: grow out of the thumbnail that was clicked (3D & motion on only)
  const onImgLoad = (el: HTMLImageElement) => {
    setLoaded(true);
    if (!first.current) return;
    first.current = false;
    const f = fxLive();
    if (!origin || !f.on || !el.animate) return;
    requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dx = origin.left + origin.width / 2 - (r.left + r.width / 2);
      const dy = origin.top + origin.height / 2 - (r.top + r.height / 2);
      el.animate(
        [{ transform: `translate3d(${dx}px, ${dy}px, 0) scale(${origin.width / r.width}, ${origin.height / r.height})`, opacity: 0.4 }, { transform: "translate3d(0,0,0) scale(1)", opacity: 1 }],
        { duration: 460 * f.t, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
    });
  };

  const down = (e: React.PointerEvent) => {
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()];
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), s: zr.current.s };
      pan.current = null; swipe.current = null;
    } else if (zr.current.s > 1) {
      pan.current = { x: e.clientX, y: e.clientY, ox: zr.current.x, oy: zr.current.y }; setDrag(true);
    } else {
      swipe.current = { x: e.clientX, y: e.clientY };
    }
  };
  const move = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId)) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size === 2 && pinch.current) {
      const [a, b] = [...ptrs.current.values()];
      zoomTo(pinch.current.s * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.d), (a.x + b.x) / 2, (a.y + b.y) / 2);
    } else if (pan.current) {
      const r = stage.current!.getBoundingClientRect();
      const img = imgEl.current;
      const s = zr.current.s;
      const mx = Math.max(0, ((img?.clientWidth ?? r.width) * s - r.width) / 2) + 40;
      const my = Math.max(0, ((img?.clientHeight ?? r.height) * s - r.height) / 2) + 40;
      setZ({ s, x: Math.max(-mx, Math.min(mx, pan.current.ox + e.clientX - pan.current.x)), y: Math.max(-my, Math.min(my, pan.current.oy + e.clientY - pan.current.y)) });
    }
  };
  const up = (e: React.PointerEvent) => {
    const sw = swipe.current;
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinch.current = null;
    pan.current = null; swipe.current = null; setDrag(false);
    if (sw && zr.current.s === 1 && e.pointerType !== "mouse") {
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) close();
    }
  };

  return (
    <div
      className={`lightbox ${embedded ? "absolute" : "fixed"} inset-0${leaving ? " leaving" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      onClick={close}
    >
      <div className="lb-ambient" style={{ backgroundImage: `url("${p.medium || p.src}")` }} aria-hidden />
      <div className="lb-top relative" onClick={(e) => e.stopPropagation()}>
        <span className="tabular-nums">{i + 1} / {n}</span>
        <span className="flex items-center">
          <span className="lb-zoom" role="group" aria-label="Zoom">
            <button className="lb-btn" onClick={() => zoomTo(zr.current.s / 1.5)} disabled={z.s <= 1} aria-label="Zoom out">−</button>
            <output aria-live="polite">{Math.round(z.s * 100)}%</output>
            <button className="lb-btn" onClick={() => zoomTo(zr.current.s * 1.5)} disabled={z.s >= MAX_Z} aria-label="Zoom in">+</button>
          </span>
          <button className="lb-btn" onClick={close} aria-label="Close"><IconClose /></button>
        </span>
      </div>
      <div ref={stage} className="lb-stage" onClick={(e) => e.stopPropagation()}>
        {n > 1 && <button className="lb-btn lb-nav lb-prev" onClick={() => go(-1)} aria-label="Previous photo"><IconBack /></button>}
        <div
          className={`lb-img${loaded ? " loaded" : ""}${dir > 0 ? " d-next" : dir < 0 ? " d-prev" : ""}${z.s > 1 ? " zoomed" : ""}${drag ? " dragging" : ""}`}
          style={{ ["--zx" as string]: `${z.x}px`, ["--zy" as string]: `${z.y}px`, ["--zs" as string]: z.s }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          onDoubleClick={(e) => zoomTo(zr.current.s > 1 ? 1 : 2.5, e.clientX, e.clientY)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={p.id} ref={(el) => { imgEl.current = el; if (el?.complete && el.naturalWidth) onImgLoad(el); }} src={p.src} alt={p.caption || `Photo ${i + 1}`} draggable={false} onLoad={(e) => onImgLoad(e.currentTarget)} onError={() => setLoaded(true)} />
        </div>
        {n > 1 && <button className="lb-btn lb-nav lb-next" onClick={() => go(1)} aria-label="Next photo"><IconNext /></button>}
      </div>
      {(p.caption || p.note) && (
        <div className="lb-caption relative" onClick={(e) => e.stopPropagation()}>
          {p.caption && <div className="lb-cap">{p.caption}</div>}
          {p.note && <div className="lb-note">{p.note}</div>}
        </div>
      )}
      {/* preload the next photo */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {n > 1 && <img src={nextP.src} alt="" className="hidden" />}
    </div>
  );
}
