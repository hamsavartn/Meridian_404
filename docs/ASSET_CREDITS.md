# Asset & Open-Source Credits — Project MERIDIAN

All 3D hardware assemblies (`meridian-receiver-07a.blend` & `meridian-receiver-07a.glb`), custom technical & atmospheric SVG illustrations (`public/graphics/*.svg`), backlit receiver dial/meter canvas textures, HTML5 Canvas oscilloscope/waterfall visualizers, and synthesized Web Audio sound effects in Project MERIDIAN are **original procedural creations** generated cleanly using Blender 5.2.2 LTS Python modeling and TypeScript/SVG authoring.

## Original SVG Graphics Pack (`meridian/public/graphics/`, CC0 / Project-Original)

- `public/graphics/station-07-insignia.svg` — Station 07 geometric crosshair & compass crest (`#12090c`, `#f1e6d6`, `#ff5c61`, `#9dff7a`).
- `public/graphics/station-07-atmosphere.svg` — Southwest England inland limestone ridge, rhombic HF truss antenna, crossed-loop DF array & dusk bunker watch-bay atmosphere.
- `public/graphics/listening-room-depth.svg` — Multi-plane subterranean observation aperture, Wiltshire limestone ridge silhouettes, distant mast truss, desk clipboard log & headphone cable paired with procedural `HauntedEnvironmentLayer` mist/beacon/reflection rendering.
- `public/graphics/r07a-dial-plate.svg` — Calibrated `17.400 – 19.800 MHz` shortwave frequency rail plate with worn smooth carrier-notch polish halo, glass specular bevel & hairline ticks.
- `public/graphics/receiver-r07a-fallback.svg` — Accessible vector elevation schematic displayed prior to GLB hydration or under WebGL/reduced-motion fallbacks.
- `public/graphics/rf-superhet-schematic.svg` — R-07A dual-conversion superheterodyne signal path (`10.7 MHz` IF1 → `455 kHz` IF2 → `CRC-16/CCITT` & RDF loop triangulation) displayed in `/observatory`.

## Original Haunted Score & Shortwave Intercept Audio Assets (`meridian/public/audio/`, MIT / CC0)

- `public/audio/meridian-nocturne-score.ogg` (`meridian/assets-src/compose_haunted_audio.py`) — Original 48-second seamless circularly crossfaded stereo dark-ambient composition (`D2` tonal centre, shifting unresolved `Dsus2/Dm9` overtones, subtle brown-filtered tape bed, and the recurring 4-note remembered Station 07 bell motif `D4–A4–F4–E4`, mastered with `ffmpeg`; MIT / CC0 project-original), paired with procedural chapter-reactive harmonic Web Audio evolution across Chapters 1–6 inside `AudioEngine.ts`.
- `public/audio/transmission-watch-01.ogg`, `transmission-watch-02.ogg`, `transmission-watch-03.ogg` (`meridian/assets-src/compose_haunted_audio.py`) — 100% self-authored MIT / CC0 procedural SSB shortwave carrier & International Morse station telemetry intercepts (`MRO 0217`, `L 07`, `HOME`, 310–2900 Hz bandpass + chamber echo), paired with complete localized night-watch transcripts across `EN`, `தமிழ்`, and `हिन्दी` (`locales/*.ts`). Zero third-party or OS-restricted TTS audio recordings are bundled.

## License & Redistribution Audit Matrix

Every file committed in this repository and every runtime dependency allows lawful redistribution under documented open or explicitly permissive terms:

| Asset / Dependency | License | Allows Open-Source GitHub Redistribution? | Conditions / Provenance |
|---|---|---|---|
| `meridian/src/**`, `tests/**`, `assets-src/*.py` | **MIT License** ([`../LICENSE`](../LICENSE)) | **Yes** | Copyright & MIT permission notice preserved in root `LICENSE`. |
| `public/graphics/*.svg` (`6` original SVGs) | **CC0 1.0 / MIT** | **Yes** | Original SVG graphics authored for MERIDIAN (`Listening Station 07`). |
| `public/models/meridian-receiver-07a.glb` & `assets-src/meridian-receiver-07a.blend` | **CC0 1.0 / MIT** | **Yes** | Authored via Blender Python (`build_receiver.py`) and compressed with `@gltf-transform/cli` (`meshopt`, preserving all `asm_*` & `dyn_*` subassemblies). |
| `public/audio/*.ogg` (`meridian-nocturne-score.ogg`, `transmission-watch-01..03.ogg`) | **CC0 1.0 / MIT** | **Yes** | 100% procedurally generated from original Python stdlib waveforms (`compose_haunted_audio.py`) + `ffmpeg` filtering; zero copyrighted or OS-restricted TTS samples. |
| NOAA IGRF-14, Natural Earth `ne_110m_coastline`, Shue (1998), BGS HAD/LER, ISGI/USGS | **Public Domain / Scientific Reference** | **Yes** | Scientific coordinates and geomagnetic coefficients carry provenance citations (`FACT_VERIFICATION_REGISTER.md`). |
| Space Grotesk, Share Tech Mono, Noto Sans Tamil, Noto Sans Devanagari (`src/app/fonts/*.woff2`) | **SIL OFL 1.1** | **Yes** | Self-hosted via `next/font/local` (`src/app/fonts/*.woff2`) for offline reproducible builds; SIL Open Font License 1.1 explicitly permits bundling and redistribution. |
| Next.js, React, Tailwind CSS, Three.js, R3F, Drei, Lenis, Framer Motion, Radix, Lucide, Meshoptimizer (`meshopt_decoder.module.js`), Playwright | **MIT / ISC / Apache-2.0** | **Yes** | Standard permissive open-source licenses installed via npm (`package.json`, `package-lock.json`). |
| `@axe-core/playwright` | **MPL-2.0** | **Yes** | Dev-only accessibility test runner (`package.json` `devDependencies`). |
| `React Bits — DecryptedText` pattern (`src/components/fx/DecryptedText.tsx`) | **MIT + Commons Clause v1.0** | **Yes (non-commercial / attributed)** | Source includes explicit `Copyright (c) 2026 David Haz` + `MIT + Commons Clause v1.0` header; non-commercial open-source redistribution with attribution is allowed (commercial product resale of the library alone is prohibited by Commons Clause). |
| `GSAP` (`gsap@3.15.1`) & `@gsap/react` (`2.1.2`) | **GSAP Standard "No Charge" License** / **MIT** | **Yes (via npm; free non-paid sites)** | Installed dynamically via `npm ci` (`node_modules/` gitignored); Standard "No Charge" license permits use in open-source, free, non-paid hackathon websites (`https://gsap.com/standard-license`); `@gsap/react` is MIT. |

## Geographic & Scientific Reference Data

- **NOAA NCEI IGRF-14 (`igrf14coeffs.txt`, Public Domain):** 14th Generation International Geomagnetic Reference Field (`https://www.ngdc.noaa.gov/IAGA/vmod/coeffs/igrf14coeffs.txt`), parsed cleanly via `meridian/assets-src/parse_igrf.py` into `meridian/src/data/igrf14-1994.ts` (`N_max = 10`, Epochs `1979.0` & `1994.0`).
- **Shue et al. (1998) Empirical Magnetopause Model:** *Magnetopause location under extreme solar wind conditions*, J. Geophys. Res. 103(A8), 17691–17700 (`r0`, `alpha` parameterized from dynamic solar-wind pressure `P_sw` and IMF `Bz`).
- **CODATA Electron-to-Proton Mass Ratio & Birdsall-Langdon Boris Pusher:** Dimensionless normalized Boris integration adopting authentic `m_e / m_p = 1 / 1836.152673` with adaptive cyclotron subcycling (`<= 0.25 rad/substep`).
- **Complex-Baseband DSP & Radix-2 FFT Implementation (`src/lib/dspEngine.ts`):** Original TypeScript DSP implementation running `FS = 24,000 Hz`, 256-pt Radix-2 Cooley-Tukey FFT, 31-tap Hamming-windowed sinc FIR crystal IF selectivity kernels, AGC loop, and standard `CRC-16/CCITT-FALSE` (`0x1021`).
- **Natural Earth (`ne_110m_coastline.geojson`, Public Domain):** 110m cultural/physical coastline polylines (`https://www.naturalearthdata.com/about/terms-of-use/`), exported into `meridian/src/data/natural-earth-coastlines.ts` (`132` polylines, `3,603` geographic vertices) for Earth landmass coastlines inside `GlobeScene`.
- **British Geological Survey (BGS) Observatory Records:** Real-world coordinates and commission epochs for **Hartland (`HAD`)** (`https://geomag.bgs.ac.uk/operations/hartland.html`) and **Lerwick (`LER`)** (`https://geomag.bgs.ac.uk/operations/lerwick.html`).
- **ISGI Kp-Index & USGS Pulsation Classification:** `Kp` 13-station planetary index (`https://isgi.unistra.fr/indices_kp.php`) and `Pc1–Pc5` micropulsation classifications (`https://pubs.usgs.gov/of/2013/1166/pdf/OF13-1166.pdf`).

## Fonts & 3D Production Toolchain

- **Space Grotesk** (`src/app/fonts/space-grotesk-latin.woff2`) — Self-hosted via `next/font/local`, SIL Open Font License 1.1 (`https://scripts.sil.org/OFL`)
- **Share Tech Mono** (`src/app/fonts/share-tech-mono-latin.woff2`) — Self-hosted via `next/font/local`, SIL Open Font License 1.1 (`https://scripts.sil.org/OFL`)
- **Noto Sans Tamil** (`src/app/fonts/noto-sans-tamil-script.woff2`) — Self-hosted via `next/font/local`, SIL Open Font License 1.1 (`https://scripts.sil.org/OFL`)
- **Noto Sans Devanagari** (`src/app/fonts/noto-sans-devanagari-script.woff2`) — Self-hosted via `next/font/local`, SIL Open Font License 1.1 (`https://scripts.sil.org/OFL`)
- **Blender 5.2.2 LTS** (GNU GPLv3 authoring tool; exported runtime asset `public/models/meridian-receiver-07a.glb` authored cleanly via script `assets-src/build_receiver.py` with zero external packs or paid assets).

## Open-Source Frameworks, UI Primitives & Animation Libraries

- **Next.js** (MIT License) — `https://github.com/vercel/next.js`
- **React & React DOM** (MIT License) — `https://github.com/facebook/react`
- **Tailwind CSS v4** (MIT License) — `https://github.com/tailwindlabs/tailwindcss`
- **Three.js** (MIT License) — `https://github.com/mrdoob/three.js`
- **React Three Fiber & Drei** (MIT License) — `https://github.com/pmndrs/react-three-fiber`, `https://github.com/pmndrs/drei`
- **GSAP & ScrollTrigger (`gsap@3.15.1`)** (Standard "No Charge" GSAP License — free for free/non-paid hackathon & educational use, `https://gsap.com/community/standard-license/`) and **`@gsap/react` (`2.1.2`)** (MIT License) — drives the 10-stage exploded R-07A anatomy `ScrollTrigger` timeline.
- **Lenis (`lenis`)** (MIT License, `https://github.com/darkroomengineering/lenis`) — global smooth scroll integrated via `SmoothScrollProvider.tsx` into the single GSAP ticker (`autoRaf: false`, `respectReducedMotion: true`).
- **Framer Motion (`framer-motion@14.14.0`)** (MIT License) — `https://github.com/framer/motion` — carrier arrival sweep and UI/transcript transitions inside `<MotionConfig reducedMotion="user">`.
- **shadcn/ui & Radix UI (`radix-ui`, `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`)** (MIT / ISC Licenses — `https://ui.shadcn.com/`, `https://www.radix-ui.com/`) — accessible WAI-ARIA `Tabs`, `Slider`, `Switch`, and `Tooltip` primitives (`src/components/ui/`) customized to FILE 04-A tokens.
- **React Bits — `DecryptedText` Pattern (`src/components/fx/DecryptedText.tsx`)** (MIT + Commons Clause v1.0 License, attributed to **David Haz / React Bits**, `https://github.com/DavidHDev/react-bits`) — adapted strictly to `#12090c`/`#f1e6d6`/`#ff5c61`/`#9dff7a` tokens with full `prefers-reduced-motion` instant completion inside `LastBroadcastTranscript.tsx`.
- **Playwright** (Apache-2.0 License), **`@axe-core/playwright`** (MPL-2.0 License), & **Impeccable CLI** (`4.12.0`, DOM/design QA scanner).

No paid, watermarked, or unlicensed assets are included in this repository.
