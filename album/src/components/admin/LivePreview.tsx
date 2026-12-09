"use client";
import { useEffect, useRef, useState } from "react";
import { AlbumViewer } from "@/components/viewer/AlbumViewer";
import type { PublicAlbum } from "@/lib/types";

const DEVICES = {
  desktop: { label: "Desktop", w: 1100, h: 700 },
  mobile: { label: "Mobile", w: 390, h: 780 },
  landscape: { label: "Landscape", w: 844, h: 390 },
} as const;
type Device = keyof typeof DEVICES;

/** The REAL flipbook viewer, rendered at true device dimensions and scaled to fit. */
export function LivePreview({ album }: { album: PublicAlbum }) {
  const [device, setDevice] = useState<Device>("desktop");
  const box = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState({ w: 600, h: 400 });
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setAvail({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); setAvail({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);
  const d = DEVICES[device];
  const scale = Math.min(1, avail.w / d.w, avail.h / d.h);
  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 inline-flex self-start rounded-xl border border-border bg-surface p-1" role="tablist" aria-label="Preview device">
        {(Object.keys(DEVICES) as Device[]).map((k) => (
          <button key={k} role="tab" aria-selected={device === k} onClick={() => setDevice(k)} className={`min-h-9 rounded-lg px-3 text-sm font-medium ${device === k ? "bg-fg/10 text-fg" : "text-fg/55"}`}>{DEVICES[k].label}</button>
        ))}
      </div>
      <div ref={box} className="relative w-full overflow-hidden rounded-2xl border border-border bg-black/30"
        style={{ aspectRatio: `${d.w} / ${d.h}`, maxHeight: "calc(100dvh - 11rem)", minHeight: 240, marginInline: "auto", maxWidth: device === "mobile" ? 360 : undefined }}>
        <div className="absolute left-1/2 top-1/2 overflow-hidden rounded-2xl shadow-2xl" style={{ width: d.w, height: d.h, transform: `translate(-50%,-50%) scale(${scale})`, transformOrigin: "center" }}>
          <AlbumViewer key={device} album={album} embedded />
        </div>
      </div>
      <p className="mt-2 text-xs text-fg/50">Live preview — drag a page corner or use the controls. Unsaved changes show instantly.</p>
    </div>
  );
}
