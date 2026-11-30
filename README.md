# MERIDIAN Listening Station 07 — The Last Transmission

> **haX.baby 404 Hackathon · FILE 04-A — Haunted ("The Last Transmission")**  
> **Trilingual UI:** English (`EN`), Tamil (`தமிழ்`), and Hindi (`हिन्दी`)

## Repository Contents

- [`meridian/`](./meridian) — Complete runnable Next.js 16 App Router application ([detailed setup & routes](./meridian/README.md))
- [`docs/QA_REPORT.md`](./docs/QA_REPORT.md) — Verified containment, test, accessibility, and Impeccable CLI DOM audit report
- [`docs/FACT_VERIFICATION_REGISTER.md`](./docs/FACT_VERIFICATION_REGISTER.md) — Scientific claims register (NOAA NCEI IGRF-14 Degree-10, BGS HAD/LER, ISGI `Kp`, Shue 1998 magnetopause, Boris pusher, RDF & DSP assumptions)
- [`docs/ASSET_CREDITS.md`](./docs/ASSET_CREDITS.md) — Blender 5.2 R-07A hardware, custom SVG graphics pack, fonts, Natural Earth `110m`, and library licenses (`GSAP`, `Lenis`, `Framer Motion`, `shadcn/ui`, attributed `React Bits`)
- [`docs/AI_DISCLOSURE.md`](./docs/AI_DISCLOSURE.md) — AI assistance disclosure
- [`docs/demo-script-60s.md`](./docs/demo-script-60s.md) — 60-second walkthrough script for judges

## Quick Start

```bash
cd meridian
npm ci
npm run dev
```

Open `http://localhost:3000` for the homepage or visit any nonexistent path (for example `http://localhost:3000/archive/field-data/sector-404`) for the live HTTP `404` Listening Station receiver console.

## Build & Verify Production Bundle

```bash
cd meridian
npx tsc --noEmit
npm run lint
npm test
npm run build
npm run start
```

When deploying to Vercel from this repository, set the **Root Directory** to `meridian`.
