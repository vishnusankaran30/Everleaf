import Link from "next/link";
import { AppHeader } from "@/components/shell/AppHeader";
import { AppLogo } from "@/components/shell/AppLogo";
import { DEMO_PHOTOS } from "@/lib/seed-data";
import { LinkedBook } from "@/components/fx/AlbumBook";
import { Parallax } from "@/components/fx/Parallax";
import { Reveal } from "@/components/fx/Reveal";
import { Tilt } from "@/components/fx/Tilt";

const SHELF = [
  { n: 1, title: "Papa turns three", sub: "June 2022 – June 2025", color: "#42275a" },
  { n: 3, title: "Summer in Lisbon", sub: "Family trip", color: "#1f4f5a" },
  { n: 5, title: "Our little garden", sub: "Spring 2025", color: "#3d5a3a" },
];

const features = [
  ["📖", "Real page-curl", "Hard leather covers, soft paper pages and a physical flip with live shadows."],
  ["📱", "Mobile first", "A full-screen, app-like viewer: swipe, drag a corner or tap a thumbnail."],
  ["🎨", "Make it yours", "Cover colours, paper, frames, layouts and handwriting — previewed live as you edit."],
  ["⬇️", "Download anything", "Single photos, the full ZIP, or a print-ready PDF of the whole book."],
  ["🆓", "Free forever", "Runs on Vercel, Neon and Cloudinary free tiers. No card, no pausing."],
  ["🔒", "Private by design", "Originals stay private; downloads use short-lived signed links."],
];

const showcase = DEMO_PHOTOS.slice(0, 6);

export default function Home() {
  return (
    <div className="min-h-dvh">
      <AppHeader current="home" />

      <main>
        <section className="relative overflow-hidden">
          <Parallax depth={0.6} className="pointer-events-none absolute inset-0" ><span className="glow -left-24 top-10 h-72 w-72" aria-hidden /></Parallax>
          <Parallax depth={1} className="pointer-events-none absolute inset-0"><span className="glow -right-24 top-40 h-80 w-80 !opacity-20" aria-hidden /></Parallax>
          <div className="container-app section-y relative grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="text-center lg:text-left">
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-accent">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Digital flipbook albums
              </p>
              <h1 className="text-[2.7rem] font-semibold leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl">
                Your memories, <span className="gradient-text">bound forever.</span>
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-base text-fg/65 sm:text-lg lg:mx-0">
                Turn your photos into a beautiful, realistic book anyone can flip through — or browse as a big, bold gallery — on any phone, tablet or screen.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
                <Link href="/album/papa-turns-three" className="btn-primary min-h-12 px-8">See the demo album</Link>
                <Link href="/admin" className="btn-ghost !min-h-12 px-8">Create yours</Link>
              </div>
            </div>

            <div className="relative mx-auto h-[400px] w-full max-w-[540px] sm:h-[470px]">
              <Parallax depth={0.55} pointer className="absolute left-0 top-[6%] z-[1] w-[40%]">
                <figure className="rounded-md bg-white p-2 pb-8 shadow-2xl" style={{ transform: "rotate(-7deg)" }} aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/api/demo/3" alt="" className="aspect-[4/3] w-full rounded-sm object-cover" />
                  <figcaption className="absolute inset-x-0 bottom-1.5 text-center font-hand text-base text-[#3b3340]">{DEMO_PHOTOS[2].caption}</figcaption>
                </figure>
              </Parallax>
              <Parallax depth={0.8} pointer className="absolute right-0 top-0 z-[1] w-[38%]">
                <figure className="rounded-md bg-white p-2 pb-8 shadow-2xl" style={{ transform: "rotate(6deg)" }} aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/api/demo/4" alt="" className="aspect-[4/3] w-full rounded-sm object-cover" />
                  <figcaption className="absolute inset-x-0 bottom-1.5 text-center font-hand text-base text-[#3b3340]">{DEMO_PHOTOS[3].caption}</figcaption>
                </figure>
              </Parallax>
              <div className="absolute inset-0 z-[2] grid place-items-center">
                <LinkedBook href="/album/papa-turns-three" label="Open the demo album" className="book-idle" width={200} title="Papa turns three" subtitle="June 2022 – June 2025" cover="/api/demo/1" color="#42275a" />
              </div>
              <Parallax depth={-0.35} pointer className="absolute bottom-[2%] right-[6%] z-[3] w-[34%]">
                <figure className="rounded-md bg-white p-2 pb-8 shadow-2xl" style={{ transform: "rotate(-3deg)" }} aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/api/demo/5" alt="" className="aspect-[4/3] w-full rounded-sm object-cover" />
                  <figcaption className="absolute inset-x-0 bottom-1.5 text-center font-hand text-base text-[#3b3340]">{DEMO_PHOTOS[4].caption}</figcaption>
                </figure>
              </Parallax>
            </div>
          </div>
        </section>

        <section className="container-app section-y !pb-4">
          <Reveal className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Your albums</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Albums that feel like real books</h2>
            <p className="mt-3 text-fg/60">Hardcover covers you can tilt, and a cover that swings open when you pick one up.</p>
          </Reveal>
          <div className="grid items-end justify-items-center gap-10 sm:grid-cols-3">
            {SHELF.map((b, i) => (
              <Reveal key={b.n} delay={i * 110}>
                <LinkedBook shelf href="/album/papa-turns-three" label={`Open ${b.title} (sample)`} width={168} title={b.title} subtitle={b.sub} cover={`/api/demo/${b.n}`} color={b.color} />
              </Reveal>
            ))}
          </div>
        </section>

        <section className="container-app section-y !pt-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Gallery view</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Big photos. No squinting.</h2>
            </div>
            <Link href="/album/papa-turns-three" className="nav-link">Open the demo →</Link>
          </div>
          <div className="columns-2 gap-3 sm:columns-3 sm:gap-4">
            {showcase.map((p, i) => (
              <Reveal key={i} delay={(i % 3) * 80} className="mb-3 break-inside-avoid sm:mb-4"><Tilt scale={0.5} style={{ borderRadius: "var(--r-card)" }}>
              <Link href="/album/papa-turns-three" className="group relative block overflow-hidden" style={{ borderRadius: "var(--r-card)", boxShadow: "var(--shadow-card)", aspectRatio: `${p.width} / ${p.height}` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/demo/${i + 1}`} alt={p.caption} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3 text-sm font-medium text-white opacity-0 transition group-hover:opacity-100">{p.caption}</span>
              </Link>
              </Tilt></Reveal>
            ))}
          </div>
        </section>

        <section id="features" className="container-app section-y">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Features</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Everything a photo album should be</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(([icon, t, d], i) => (
              <Reveal key={t} delay={(i % 3) * 90}><Tilt scale={0.4} className="h-full"><div className="card h-full p-6">
                <span className="mb-4 flex h-11 w-11 items-center justify-center text-xl" style={{ borderRadius: "var(--r-btn)", background: "color-mix(in srgb, var(--color-accent) 16%, transparent)" }} aria-hidden>{icon}</span>
                <h3 className="mb-2 font-semibold">{t}</h3>
                <p className="text-sm leading-relaxed text-fg/60">{d}</p>
              </div></Tilt></Reveal>
            ))}
          </div>
        </section>

        <section className="container-app pb-24">
          <div className="card relative overflow-hidden px-6 py-12 text-center sm:py-16">
            <span className="glow left-1/2 top-0 h-56 w-56 -translate-x-1/2 -translate-y-1/2" aria-hidden />
            <h2 className="relative text-3xl font-semibold tracking-tight sm:text-4xl">Ready to bind your memories?</h2>
            <p className="relative mx-auto mt-3 max-w-md text-fg/60">Create your first album in minutes. Free, private and beautiful on every screen.</p>
            <div className="relative mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/admin" className="btn-primary min-h-12 px-8">Open the app</Link>
              <Link href="/appearance" className="btn-ghost !min-h-12 px-8">Customize the look</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-10 text-center text-sm text-fg/50">
        <div className="mb-3 flex justify-center opacity-80"><AppLogo size={26} /></div>
        <p>Everleaf — Your memories, bound forever.</p>
      </footer>
    </div>
  );
}
