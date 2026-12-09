# Everleaf — *Your memories, bound forever.*

A realistic **digital flipbook photo album**: hard leather covers, soft paper pages, a real page-curl with dynamic shadows, an app-like mobile viewer, a full admin panel, and photo / ZIP / PDF downloads.
**Runs 100 % free** — Vercel Hobby + Neon Postgres (free) + Cloudinary (free). No credit card, nothing that pauses on inactivity.

> Screenshots: `docs/screenshot-viewer-desktop.png` · `docs/screenshot-viewer-mobile.png` · `docs/screenshot-admin.png` · `docs/screenshot-theme-preview.png` *(placeholders — drop yours in `docs/`)*

---

## Portfolio summary

**What it is.** A full-stack web app for turning photos into shareable, flip-through books. The public viewer feels like a physical album; the admin panel is a small CRM for creating, theming and publishing albums.

**Highlights**

- Realistic page-curl (StPageFlip): hard covers, soft pages, drag-a-corner / swipe / click-edge / arrow keys, dynamic shadows, spine shadow, paper texture, framed & slightly rotated photos with captions and handwritten notes.
- Mobile-first: single-page full-screen viewer (<768 px portrait) → automatic two-page spread in landscape / tablet / desktop, safe-area aware, 44 px tap targets, thumbnail strip, bottom-sheet menus, `navigator.share({ files })` to "Save to Photos".
- Per-album theming (cover colour presets + custom, paper, frame, caption font, toggles) with a **live preview of the real viewer** at Desktop / Mobile / Landscape sizes.
- Downloads: single original, numbered ZIP (streamed), print-ready PDF (A4 / 8×8", 150 or 300 DPI, built in chunks) — with optional password, watermark, format switches, counters and rate-limiting.
- Private originals (Cloudinary *authenticated* assets), signed direct-to-Cloudinary uploads, 5-minute download tokens.
- Zero paid services; hash-only admin password in an env var; signed HTTP-only session cookie.

**Tech stack** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · StPageFlip (`page-flip`) · Drizzle ORM · Neon Postgres · Cloudinary · pdf-lib · jose + bcryptjs · Vercel Hobby.

---

## Folder structure

```
src/
  app/
    page.tsx                      Landing page
    album/[slug]/                 Public viewer (+ opengraph-image.tsx)
    admin/login, admin/(panel)/   Admin (login, albums dashboard, album editor)
    api/admin/*                   Auth, albums, photos, signing, usage, music (all admin-guarded)
    api/download/*                photo | file | zip | zip/stream | pdf (public, gated + rate-limited)
    api/view                      Server-side view counter
    api/demo/[n]                  Generated placeholder photos for the demo album
  components/
    Logo.tsx                      Reusable SVG logo (size, variant, theme)
    viewer/                       AlbumViewer (flip engine + responsive chrome), BookPages, DownloadMenu
    admin/                        Sidebar, AlbumCards, AlbumEditor + tabs, LivePreview, UsageWidget
  db/schema.ts, db/index.ts       Drizzle schema + lazy Neon client
  lib/                            theme, brand, images (Cloudinary presets), download/pdf/zip, auth, rate-limit …
drizzle/                          Generated SQL migrations
scripts/                          migrate, seed, hash-password, generate-icons
```

---

## Run it locally

```bash
npm install
npm run dev            # http://localhost:3000
```

With **no environment variables** the app runs in *demo mode*: `/album/papa-turns-three` is served from code with generated placeholder photos, and downloads (photo / ZIP / PDF) work against them. The admin panel needs the database (below).

### Full local setup (database + admin)

1. `cp .env.example .env.local` and fill it in (see the free-setup guide below).
2. Generate your admin hash: `npm run hash-password -- "your strong password"` and copy the **`.env.local` form** (the script prints both; `$` characters must be escaped as `\$` locally).
3. `npm run db:migrate` — creates the tables in Neon.
4. `npm run db:seed` — creates the demo album **"Papa turns three"** (placeholder images, published).
5. `npm run dev` → `/admin` → sign in.

Other scripts: `npm run db:generate` (new migration after schema changes) · `npm run icons` (regenerate favicon / Apple / PWA icons from the SVG source in `src/lib/brand.ts`) · `npm run typecheck`.

---

## Free deployment guide

### 1. GitHub
Create an empty repo and push this project (`git init && git add -A && git commit -m "Everleaf" && git remote add origin … && git push -u origin main`). `.env.local` is git-ignored.

### 2. Neon (Postgres) — free, no card
1. Sign up at **neon.tech** → *Create project* (any region).
2. Dashboard → **Connect** → choose the **pooled** connection string.
3. Copy it → **`DATABASE_URL`**.
4. Locally run `npm run db:migrate && npm run db:seed` once (it applies to the Neon DB because `DATABASE_URL` is in `.env.local`).

> Neon's free tier scales to zero and wakes automatically on the next request (a short cold start — it never gets "paused" for good like some providers).

### 3. Cloudinary — free plan, no card
1. Sign up at **cloudinary.com**.
2. Dashboard → **Settings → API Keys** (or the dashboard home *Product Environment Credentials*).
3. Copy: **Cloud name** → `CLOUDINARY_CLOUD_NAME`, **API Key** → `CLOUDINARY_API_KEY`, **API Secret** → `CLOUDINARY_API_SECRET`.
4. Nothing else to configure: uploads are *signed* and delivered as `authenticated` assets, so no upload preset or public-delivery setting is needed.

Free-plan budget: 25 credits/month (1 credit ≈ 1 GB bandwidth ≈ 1 GB storage ≈ 1000 transformations). Everleaf keeps this low by storing only originals, using a tiny fixed set of transformations (`web` w_2000, `thumb` w_300, `og`), and showing a **usage widget with an 80 % warning** on the admin dashboard.

### 4. Admin password + session secret
```bash
npm run hash-password -- "your strong password"     # → ADMIN_PASSWORD_HASH
openssl rand -base64 32                               # → SESSION_SECRET  (any random 32+ chars)
```

### 5. Vercel Hobby — free
1. **vercel.com → Add New → Project →** import the GitHub repo (framework: Next.js, defaults are fine).
2. **Environment Variables** — add all of these (Production, Preview, Development):

| Variable | Where it comes from |
|---|---|
| `DATABASE_URL` | Neon → Connect → pooled connection string |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary → API Keys → Cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary → API Keys |
| `CLOUDINARY_API_SECRET` | Cloudinary → API Keys |
| `ADMIN_PASSWORD_HASH` | `npm run hash-password` — in Vercel paste the **plain** form (no `\` before `$`) |
| `SESSION_SECRET` | `openssl rand -base64 32` |
| `NEXT_PUBLIC_SITE_URL` *(optional)* | `https://your-app.vercel.app` (used for absolute share/OG URLs) |

3. **Deploy.** Every push to `main` auto-deploys.
4. Open `https://your-app.vercel.app/admin`, sign in, upload photos, publish, and share `/album/<slug>`.

---

## Feature notes & how requirements are met

**Viewer** — `components/viewer/AlbumViewer.tsx` measures its own container (ResizeObserver) and rebuilds the flip engine on resize / rotation while preserving the current page. Pages are rendered by React into a hidden stash and cloned into StPageFlip; photo `src` is assigned lazily for the window *current-1 … current+3* (so the next two pages are always preloaded) with shimmer skeletons and `aspect-ratio` reserved from stored width/height (no layout shift). Cover/closing/back text, theme and photos all come from the database — nothing is hard-coded.

**Responsive** — single page: width < 768 px *and* portrait · mobile landscape (height < 500 px): two-page spread, compact bar, thumbnail strip hidden · tablet/desktop: spread scaled to fit. Safe-area insets are respected. Test matrix: 360, 390, 430, 768, 1024, 1280, 1920 px + landscape.

**Downloads**
- *Single photo* — `POST /api/download/photo` → 5-minute token → `GET /api/download/file` redirects to a signed Cloudinary URL (JPG, q_100, EXIF-rotated, optional watermark overlay). Filename `{album-slug}-{page}-{caption-slug}.jpg`.
- *ZIP* — `POST /api/download/zip` → streamed `GET /api/download/zip/stream`. **Design note:** Cloudinary's archive API can't produce the requested numbered filenames (`01-first-day-home.jpg`), so the ZIP is streamed by a tiny STORE-only writer (`lib/zip-stream.ts`): constant memory, no compression, essentially no CPU; the client shows progress and an estimated size.
- *PDF* — built **server-side with pdf-lib in chunks** (`front`, N × `photos`, `back`; 3 photos/chunk at 300 DPI, 6 at 150 DPI) so each request stays far below Vercel's time and body-size limits; the browser merges the parts and shows progress. Fonts are the PDF standard fonts (Times/Helvetica) since custom TTF embedding would bloat the function.
- *Mobile* — `navigator.share({ files })` via a "Save" toast action (needs a fresh tap on iOS), falling back to a normal download. Friendly errors with **Retry**.
- *Controls* (Downloads tab) — on/off, allowed formats, optional password (bcrypt), watermark text + position, per-album download counter.
- *Security* — downloads are only ever served when enabled for that format; rate-limited per IP (Postgres-backed fixed window, works across serverless instances).

**Security model** — public routes read only `is_published` albums; every write goes through `/api/admin/*`, which verifies the signed session cookie (and same-origin on mutations). Counters (views, downloads) are updated server-side only. Originals are `authenticated` Cloudinary assets; the browser only ever receives signed URLs generated by the server.

**Branding** — the logo is one SVG source (`src/lib/brand.ts` + `components/Logo.tsx`); `npm run icons` generates favicon (16/32/48 + .ico), Apple touch icon (180) and PWA icons (192, 512, maskable). Default cover is the plum vertical gradient with an outlined leaf emblem; the back cover shows the Everleaf icon and "Made with Everleaf"; share previews use `album/[slug]/opengraph-image.tsx` (1200×630).

---

## Known limits (free tier)

- Cloudinary free: 25 credits/month and ~10 MB per image upload (very large originals are rejected with a clear error in the upload list).
- PDF/ZIP exports of big albums create derived images / bandwidth on Cloudinary — keep an eye on the usage widget.
- Neon's free tier has a short cold start after idle periods.

## Customization (two independent levels)

- **Album customization** — Admin → album → *Theme & preview*: title/description, layout (Flipbook, Grid, Masonry, Story), photo size, spacing, columns, tile radius, background colour, cover image (any album photo), cover colour/accent, paper, frame, caption font. Stored in the album's `theme` JSON (no migration), previewed live. Any album link also accepts `?view=grid|masonry|story|flipbook`.
- **Global appearance** — `/appearance` (linked from the header and the admin sidebar): mode (dark/light/auto), colours, fonts, font size, radius, shadows, button/card/header styles, page width, spacing, presets and your own saved themes. Stored in the browser (localStorage), applied before first paint, and never applied to public album pages.

## 3D & motion

Appearance → **3D & motion** controls realistic depth across the app: hardcover album cards that tilt and swing open, scroll reveals, parallax, a zoomable lightbox, page transitions and the flipbook's page-turn style. Options: 3D on/off, animation intensity, tilt, perspective, shadow, background depth, hover style (tilt / lift / float / none), page turn (realistic / soft / instant) and transition speed, all previewed live.

- Pure CSS 3D + small hooks in `src/components/fx/` (no extra dependencies). Settings live in `src/lib/fx.ts` and are cached separately, so they also apply on public album pages; album *colours* stay independent.
- Respects `prefers-reduced-motion` (effects off, instant page turns). Tilt is mouse-only; touch devices get the static book.
