"use client";
import { useEffect, useState } from "react";
import { toggleMode } from "@/lib/appearance";

export function ModeToggle({ className = "nav-link", label = false }: { className?: string; label?: boolean }) {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const read = () => setLight(document.documentElement.getAttribute("data-mode") === "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
    return () => mo.disconnect();
  }, []);
  return (
    <button type="button" className={className} onClick={() => setLight(toggleMode() === "light")} aria-label={light ? "Switch to dark mode" : "Switch to light mode"} title={light ? "Dark mode" : "Light mode"}>
      <span aria-hidden>{light ? "☾" : "☀"}</span>
      {label && <span className="ml-2">{light ? "Dark mode" : "Light mode"}</span>}
    </button>
  );
}
