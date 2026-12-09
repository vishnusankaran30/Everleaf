"use client";
import { useEffect, useRef } from "react";
import { fxLive } from "@/lib/fx";

/* One shared, rAF-coalesced bus for scroll (any scroller, via capture) + mouse movement. */
const subs = new Set<() => void>();
const pointer = { x: 0, y: 0 };
let raf = 0, installed = false;
const tick = () => { raf = 0; subs.forEach((f) => f()); };
const schedule = () => { if (!raf) raf = requestAnimationFrame(tick); };
function install() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("scroll", schedule, { capture: true, passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    schedule();
  }, { passive: true });
}

/**
 * Depth layer: drifts vertically with scroll (and, with `pointer`, slightly with the mouse).
 * `depth` > 0 moves against the scroll (feels further away), < 0 with it (feels closer).
 * Measures its parent, so its own transform never feeds back into the maths.
 */
export function Parallax({ children, depth = 0.2, pointer: usePointer = false, className = "", style }: { children?: React.ReactNode; depth?: number; pointer?: boolean; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current, host = el?.parentElement;
    if (!el || !host) return;
    install();
    const update = () => {
      const f = fxLive();
      if (!f.on || f.depth === 0) { el.style.transform = ""; return; }
      const r = host.getBoundingClientRect();
      const off = r.top + r.height / 2 - window.innerHeight / 2;
      const k = f.depth * f.int * 1.4;
      const y = Math.max(-140, Math.min(140, -off * depth * 0.35 * k));
      const x = usePointer ? pointer.x * depth * 26 * k : 0;
      const py = usePointer ? pointer.y * depth * 16 * k : 0;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + py).toFixed(1)}px, 0)`;
    };
    subs.add(update);
    update();
    return () => { subs.delete(update); };
  }, [depth, usePointer]);
  return <div ref={ref} className={`parallax ${className}`} style={style}>{children}</div>;
}

/** Soft ambient light orbs that give a stage some depth. Decorative only. */
export function DepthBackdrop({ className = "" }: { className?: string }) {
  return (
    <div className={`depth-backdrop ${className}`} aria-hidden>
      <Parallax depth={0.5} pointer className="depth-layer"><i className="orb orb-a" /></Parallax>
      <Parallax depth={0.9} pointer className="depth-layer"><i className="orb orb-b" /></Parallax>
      <i className="depth-vignette" />
    </div>
  );
}
