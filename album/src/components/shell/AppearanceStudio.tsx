"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_APPEARANCE, FONTS, computeVars, HEADINGS, PRESETS, applyAppearance, loadSaved, loadThemes, presetAppearance,
  saveAppearance, saveThemes, type Appearance, type SavedTheme,
} from "@/lib/appearance";
import { DEFAULT_FX, prefersReducedMotion, type Fx } from "@/lib/fx";
import { AlbumBook } from "@/components/fx/AlbumBook";
import { MiniFlip } from "@/components/fx/MiniFlip";

function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div>
      <span className="label">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
            className={`min-h-10 border px-3 text-sm transition ${value === v ? "border-accent bg-accent/15 text-fg" : "border-border text-fg/70 hover:bg-fg/5"}`} style={{ borderRadius: "var(--r-btn)" }}>{l}</button>
        ))}
      </div>
    </div>
  );
}

function Slider({ label, value, min, max, unit = "", onChange }: { label: string; value: number; min: number; max: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between"><span className="label !mb-0">{label}</span><span className="text-xs tabular-nums text-fg/60">{value}{unit}</span></div>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} className="h-6 w-full accent-[var(--color-accent)]" />
    </div>
  );
}

function Color({ label, value, auto, onChange, onAuto }: { label: string; value: string; auto?: boolean; onChange: (v: string) => void; onAuto?: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <label className="relative h-11 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-border" style={{ background: value }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={label} />
      </label>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-fg/55">{auto ? "Automatic" : value.toUpperCase()}</div>
      </div>
      {onAuto && !auto && <button type="button" className="text-xs text-accent underline" onClick={onAuto}>Auto</button>}
    </div>
  );
}

function Preview({ fx }: { fx: Fx }) {
  const [tab, setTab] = useState<"albums" | "customize">("albums");
  const [note, setNote] = useState("");
  const [on, setOn] = useState(true);
  const [size, setSize] = useState<"S" | "M" | "L">("M");
  const [text, setText] = useState("");
  const say = (t: string) => { setNote(t); window.setTimeout(() => setNote(""), 1600); };
  return (
    <div className="overflow-hidden border border-border" style={{ borderRadius: "var(--r-card)", background: "var(--color-bg)", boxShadow: "var(--shadow-card)" }} aria-label="Live preview">
      <div className="app-header flex h-12 items-center justify-between px-4" style={{ position: "relative" }}>
        <span className="font-semibold">Everleaf</span>
        <span className="flex gap-1 text-xs" role="tablist" aria-label="Preview sections">
          <button type="button" role="tab" aria-selected={tab === "albums"} aria-current={tab === "albums" ? "page" : undefined} className="nav-link !min-h-8 !px-2.5" onClick={() => setTab("albums")}>Albums</button>
          <button type="button" role="tab" aria-selected={tab === "customize"} aria-current={tab === "customize" ? "page" : undefined} className="nav-link !min-h-8 !px-2.5" onClick={() => setTab("customize")}>Customize</button>
        </span>
      </div>
      <div className="space-y-4 p-4 sm:p-5" style={{ padding: "calc(var(--space, 1) * 1.25rem)" }}>
        <div className="grid items-center gap-4 sm:grid-cols-2">
          <div className="shelf !py-6" style={{ borderRadius: "var(--r-card)" }}>
            <AlbumBook width={112} title="Summer in Lisbon" subtitle="Sample album" cover="/api/demo/2?s=thumb" color="#1f4f5a" />
          </div>
          <MiniFlip fx={fx} />
        </div>
        <div>
          <h3 className="text-xl font-semibold">{tab === "albums" ? "Summer in Lisbon" : "Customize sample"}</h3>
          <p className="mt-1 text-sm text-fg/65">A sample paragraph in your body font. <span className="text-accent underline">Accent link</span></p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary min-h-10 px-4 text-sm" onClick={() => say("Primary button clicked")}>Primary</button>
          <button type="button" className="btn-ghost" onClick={() => say("Secondary button clicked")}>Secondary</button>
          <span role="status" className="text-xs text-accent">{note}</span>
        </div>
        {tab === "albums" ? (
          <>
            <input className="field" placeholder="Text field" value={text} onChange={(e) => setText(e.target.value)} aria-label="Sample input" />
            <div className="grid grid-cols-2 gap-3">
              {[1, 4].map((n) => (
                <button type="button" key={n} onClick={() => say("Album card opened")} className="card overflow-hidden text-left transition hover:-translate-y-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/demo/${n}?s=thumb`} alt="" className="aspect-[4/3] w-full object-cover" />
                  <div className="p-3"><div className="text-sm font-semibold">Album card</div><div className="text-xs text-fg/55">12 photos</div></div>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="card space-y-4 p-4">
            <label className="flex min-h-10 items-center justify-between gap-3 text-sm"><span>Sample switch</span>
              <input type="checkbox" className="h-5 w-5 accent-[var(--color-accent)]" checked={on} onChange={(e) => setOn(e.target.checked)} /></label>
            <div>
              <span className="label">Sample size</span>
              <div role="radiogroup" aria-label="Sample size" className="flex gap-2">
                {(["S", "M", "L"] as const).map((v) => (
                  <button key={v} type="button" role="radio" aria-checked={size === v} onClick={() => setSize(v)}
                    className={`min-h-10 min-w-12 border px-3 text-sm transition ${size === v ? "border-accent bg-accent/15 text-fg" : "border-border text-fg/70 hover:bg-fg/5"}`} style={{ borderRadius: "var(--r-btn)" }}>{v}</button>
                ))}
              </div>
            </div>
            <input className="field" placeholder="Text field" value={text} onChange={(e) => setText(e.target.value)} aria-label="Sample input" />
          </div>
        )}
      </div>
    </div>
  );
}

export function AppearanceStudio() {
  const [draft, setDraft] = useState<Appearance>(DEFAULT_APPEARANCE);
  const [saved, setSaved] = useState<Appearance>(DEFAULT_APPEARANCE);
  const [themes, setThemes] = useState<SavedTheme[]>([]);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const savedRef = useRef(saved); savedRef.current = saved;
  const dirtyRef = useRef(false);

  useEffect(() => {
    const s = loadSaved();
    setDraft(s); setSaved(s); setThemes(loadThemes());
  }, []);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);
  dirtyRef.current = dirty;

  // leaving the page with unsaved changes → fall back to what is saved
  useEffect(() => () => { if (dirtyRef.current) applyAppearance(savedRef.current); }, []);
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirtyRef.current) e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, []);

  const flash = (t: string) => { setMsg(t); window.setTimeout(() => setMsg(""), 2400); };
  const set = useCallback((p: Partial<Appearance>) => setDraft((d) => { const n = { ...d, ...p }; applyAppearance(n); return n; }), []);
  const replace = (n: Appearance) => { applyAppearance(n); setDraft(n); };
  const setFx = (p: Partial<Fx>) => setDraft((d) => { const n = { ...d, fx: { ...d.fx, ...p } }; applyAppearance(n); return n; });
  const [reduced, setReduced] = useState(false);
  useEffect(() => setReduced(prefersReducedMotion()), []);

  const save = () => { saveAppearance(draft); setSaved(draft); flash("Saved — applied across the app"); };
  const reset = () => { replace(DEFAULT_APPEARANCE); flash("Reset to default — press Save to keep it"); };
  const discard = () => { replace(saved); flash("Changes discarded"); };

  const saveTheme = () => {
    const n = name.trim(); if (!n) return;
    const list = [...themes, { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: n.slice(0, 40), appearance: draft }];
    setThemes(list); saveThemes(list); setName(""); flash(`Theme “${n}” stored`);
  };
  const deleteTheme = (id: string) => { const l = themes.filter((t) => t.id !== id); setThemes(l); saveThemes(l); };

  const resolvedDark = draft.mode === "dark" || (draft.mode === "auto" && !(typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: light)").matches));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
      <div className="space-y-5">
        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">Presets</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
            {PRESETS.map((p) => {
              const a = presetAppearance(p.a);
              const dark = a.mode !== "light";
              const bg = a.bg ?? (dark ? "#0f0f10" : "#f6f3f8");
              return (
                <button key={p.id} type="button" onClick={() => replace({ ...a, fx: draft.fx })} className="group overflow-hidden border border-border text-left transition hover:border-accent" style={{ borderRadius: "var(--r-btn)" }}>
                  <div className="flex h-12 items-end gap-1 p-2" style={{ background: bg }}>
                    <span className="h-3 w-8 rounded" style={{ background: a.primary }} /><span className="h-3 w-5 rounded opacity-60" style={{ background: dark ? "#ece6ef" : "#1f1626" }} />
                  </div>
                  <div className="px-2.5 py-2 text-xs font-medium">{p.name}</div>
                </button>
              );
            })}
          </div>
        </section>
        <section className="card space-y-4 p-5" aria-labelledby="fx-h">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="fx-h" className="font-semibold">3D &amp; motion</h2>
              <p className="mt-0.5 text-xs text-fg/55">Depth, tilt, shadows and page turns. Tries each change live in the preview.</p>
            </div>
            <label className="flex shrink-0 items-center gap-2 text-sm"><span>3D effects</span>
              <input type="checkbox" role="switch" className="h-5 w-5 accent-[var(--color-accent)]" checked={draft.fx.enabled} onChange={(e) => setFx({ enabled: e.target.checked })} aria-label="3D effects" /></label>
          </div>
          {reduced && <p role="note" className="rounded-lg border border-border bg-fg/5 p-2.5 text-xs text-fg/70">Your device asks for reduced motion, so 3D effects and animations stay off here whatever you choose. Page turns are instant.</p>}
          <div className={draft.fx.enabled ? "space-y-4" : "pointer-events-none space-y-4 opacity-45"} aria-disabled={!draft.fx.enabled}>
            <Slider label="Animation intensity" value={draft.fx.intensity} min={0} max={100} unit="%" onChange={(v) => setFx({ intensity: v })} />
            <Slider label="Album tilt" value={draft.fx.tilt} min={0} max={20} unit="°" onChange={(v) => setFx({ tilt: v })} />
            <Slider label="Perspective (lower = more dramatic)" value={draft.fx.perspective} min={600} max={2400} unit="px" onChange={(v) => setFx({ perspective: v })} />
            <Slider label="Shadow intensity" value={draft.fx.shadow} min={0} max={100} unit="%" onChange={(v) => setFx({ shadow: v })} />
            <Slider label="Background depth" value={draft.fx.depth} min={0} max={100} unit="%" onChange={(v) => setFx({ depth: v })} />
            <Seg label="Hover animation" value={draft.fx.hover} onChange={(v) => setFx({ hover: v })} options={[["tilt", "Tilt"], ["lift", "Lift"], ["float", "Float"], ["none", "None"]]} />
          </div>
          <Seg label="Page-turn animation" value={draft.fx.pageTurn} onChange={(v) => setFx({ pageTurn: v })} options={[["realistic", "Realistic"], ["soft", "Soft"], ["instant", "Instant"]]} />
          <Slider label="Transition speed" value={draft.fx.speed} min={50} max={200} unit="%" onChange={(v) => setFx({ speed: v })} />
          <button type="button" className="text-xs text-accent underline" onClick={() => setFx(DEFAULT_FX)}>Reset 3D &amp; motion</button>
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-semibold">Theme &amp; colours</h2>
          <Seg label="Mode" value={draft.mode} onChange={(v) => set({ mode: v, ...(v !== draft.mode ? { bg: null, surface: null, text: null } : {}) })} options={[["dark", "Dark"], ["light", "Light"], ["auto", "Match device"]]} />
          <Color label="Primary / buttons" value={draft.primary} onChange={(v) => set({ primary: v })} />
          <Color label="Accent / links" value={draft.accent ?? computeVars(draft, resolvedDark ? "dark" : "light")["--color-accent"]} auto={!draft.accent} onChange={(v) => set({ accent: v })} onAuto={() => set({ accent: null })} />
          <Color label="Page background" value={draft.bg ?? (resolvedDark ? "#0f0f10" : "#f6f3f8")} auto={!draft.bg} onChange={(v) => set({ bg: v })} onAuto={() => set({ bg: null })} />
          <Color label="Card surface" value={draft.surface ?? (resolvedDark ? "#17141b" : "#ffffff")} auto={!draft.surface} onChange={(v) => set({ surface: v })} onAuto={() => set({ surface: null })} />
          <Color label="Text colour" value={draft.text ?? (resolvedDark ? "#ece6ef" : "#1f1626")} auto={!draft.text} onChange={(v) => set({ text: v })} onAuto={() => set({ text: null })} />
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-semibold">Typography</h2>
          <Seg label="Body font" value={draft.font} onChange={(v) => set({ font: v })} options={(Object.keys(FONTS) as (keyof typeof FONTS)[]).map((k) => [k, FONTS[k].name])} />
          <Seg label="Headings" value={draft.headingFont} onChange={(v) => set({ headingFont: v })} options={(Object.keys(HEADINGS) as (keyof typeof HEADINGS)[]).map((k) => [k, HEADINGS[k].name])} />
          <Slider label="Font size" value={draft.fontSize} min={13} max={20} unit="px" onChange={(v) => set({ fontSize: v })} />
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-semibold">Buttons, cards &amp; shape</h2>
          <Seg label="Button style" value={draft.button} onChange={(v) => set({ button: v })} options={[["gradient", "Gradient"], ["solid", "Solid"], ["outline", "Outline"], ["soft", "Soft"]]} />
          <Seg label="Button shape" value={draft.buttonShape} onChange={(v) => set({ buttonShape: v })} options={[["square", "Square"], ["rounded", "Rounded"], ["pill", "Pill"]]} />
          <Seg label="Card style" value={draft.card} onChange={(v) => set({ card: v })} options={[["bordered", "Bordered"], ["elevated", "Elevated"], ["glass", "Glass"]]} />
          <Seg label="Shadows" value={draft.shadow} onChange={(v) => set({ shadow: v })} options={[["none", "None"], ["soft", "Soft"], ["medium", "Medium"], ["strong", "Strong"]]} />
          <Slider label="Corner radius" value={draft.radius} min={0} max={28} unit="px" onChange={(v) => set({ radius: v })} />
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-semibold">Header &amp; layout</h2>
          <Seg label="Header style" value={draft.header} onChange={(v) => set({ header: v })} options={[["glass", "Glass"], ["solid", "Solid"], ["transparent", "Transparent"]]} />
          <label className="flex min-h-11 items-center justify-between gap-3 text-sm"><span>Sticky header</span><input type="checkbox" className="h-5 w-5 accent-[var(--color-accent)]" checked={draft.stickyHeader} onChange={(e) => set({ stickyHeader: e.target.checked })} /></label>
          <Seg label="Page width" value={draft.width} onChange={(v) => set({ width: v })} options={[["narrow", "Narrow"], ["normal", "Normal"], ["wide", "Wide"]]} />
          <Seg label="Spacing" value={draft.spacing} onChange={(v) => set({ spacing: v })} options={[["compact", "Compact"], ["comfortable", "Comfortable"], ["spacious", "Spacious"]]} />
        </section>

        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">My themes</h2>
          <div className="flex gap-2">
            <input className="field" placeholder="Name this look…" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveTheme(); }} aria-label="Theme name" />
            <button type="button" className="btn-ghost shrink-0" onClick={saveTheme} disabled={!name.trim()}>Store</button>
          </div>
          {themes.length === 0 ? <p className="text-sm text-fg/55">Store your current look to switch between themes later.</p> : (
            <ul className="divide-y divide-border">
              {themes.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-2">
                  <span className="h-8 w-8 shrink-0 rounded-full border border-border" style={{ background: `linear-gradient(135deg, ${t.appearance.bg ?? (t.appearance.mode === "light" ? "#f6f3f8" : "#0f0f10")} 50%, ${t.appearance.primary} 50%)` }} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{t.name}</span>
                  <button type="button" className="btn-ghost !min-h-9" onClick={() => { replace(t.appearance); flash(`Applied “${t.name}” — press Save to keep it`); }}>Apply</button>
                  <button type="button" className="btn-ghost btn-danger !min-h-9" aria-label={`Delete ${t.name}`} onClick={() => deleteTheme(t.id)}>✕</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="lg:sticky lg:top-24">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Live preview</h2><span className="text-xs text-fg/50">{dirty ? "Unsaved changes" : "Saved"}</span></div>
        <Preview fx={draft.fx} />
        <p className="mt-3 text-xs text-fg/50">The album viewer keeps its own per-album theme and is not affected by these settings.</p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur pb-safe">
        <div className="container-app grid grid-cols-3 items-center gap-2 !px-0 sm:flex sm:flex-wrap">
          <span role="status" className="col-span-3 min-w-0 truncate text-sm text-fg/65 sm:col-span-1 sm:flex-1">{msg || (dirty ? "You have unsaved changes" : "All changes saved")}</span>
          <button type="button" className="btn-ghost !px-2 sm:!px-4" onClick={reset}><span className="sm:hidden">Reset</span><span className="hidden sm:inline">Reset to default</span></button>
          <button type="button" className="btn-ghost !px-2 sm:!px-4" onClick={discard} disabled={!dirty}>Discard</button>
          <button type="button" className="btn-primary min-h-10 px-3 text-sm sm:px-6" onClick={save} disabled={!dirty}><span className="sm:hidden">Save</span><span className="hidden sm:inline">Save changes</span></button>
        </div>
      </div>
      <div className="h-16 lg:col-span-2" aria-hidden />
    </div>
  );
}
