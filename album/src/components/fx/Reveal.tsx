"use client";
import { useEffect, useRef } from "react";

/** Scroll-reveal: fades/rises into place once, only when 3D & motion is on (CSS gates the hidden state). */
export function Reveal({ children, className = "", delay = 0, style }: { children: React.ReactNode; className?: string; delay?: number; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { el.classList.add("in"); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    io.observe(el);
    const safety = window.setTimeout(() => el.classList.add("in"), 4000); // never leave content hidden
    return () => { io.disconnect(); window.clearTimeout(safety); };
  }, []);
  return <div ref={ref} className={`reveal ${className}`} style={{ ...style, ["--rd" as string]: `${delay}ms` }}>{children}</div>;
}
