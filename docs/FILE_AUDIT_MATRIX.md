# File Audit Matrix — Project MERIDIAN (`FILE 04-A`)

**Audit Date:** 2026-11-30 IST  
**Baseline Git HEAD:** `b865b84` (dirty worktree: `M docs/task-ledger.md`)  
**Line Counts & Review Coverage:** Authored files under `meridian/src/**`, `meridian/tests/**`, `meridian/assets-src/**`, `meridian/*`, `.agents/**`, and `docs/**`. *(Binary `.glb`/`.blend`/`.ico`/`.lock` inspected by size/metadata only, never claimed read line-by-line.)*

| File | Lines | Reviewed | Findings | Disposition |
|---|---:|---|---|---|
| `meridian/package.json` | 36 | Yes | Has Next 16.4.6, React 19.3.0, Three 0.187, R3F 9.8.2, Drei 10.7.9, Framer Motion 14.14. Missing `gsap`, `@gsap/react`, `lenis`, `clsx`/`tailwind-merge`/`lucide-react`/Radix primitives for shadcn. | **Fix** (install needed V3 frameworks) |
| `meridian/next.config.ts` | 24 | Yes | Configures `cacheComponents: true`? Wait: verified clean HTTP 404 with Turbopack; `images.unoptimized` safe. | **Reuse** |
| `meridian/tsconfig.json` | 34 | Yes | Strict TypeScript config with `@/* -> ./src/*`. | **Reuse** |
| `meridian/vercel.json` | 4 | Yes | Empty `{}` — zero rewrite interception of `not-found.tsx`. | **Reuse** |
| `meridian/eslint.config.mjs` | 16 | Yes | Flat ESLint 9 Next core-web-vitals + TS config. | **Reuse** |
| `meridian/playwright.config.ts` | 20 | Yes | Configured for Playwright suite + artifact folder. | **Reuse + Check Port** |
| `.agents/mcp_config.json` | 36 | Yes | Lists `context7`, `sequential-thinking`, `filesystem`; missing official `shadcn` workspace stdio entry. | **Fix** (add `shadcn` MCP) |
| `meridian/assets-src/build_receiver.py` | 306 | Yes | Authored `R-07A` solid-state 10-group `asm_01`–`asm_10` + 7 `dyn_*` Blender script (`blender` CLI not installed on PATH). | **Reuse** (reference spec) |
| `meridian/assets-src/igrf14coeffs.txt` | 199 | Yes | Authentic IAGA IGRF-14 table (pre-2000 epochs degrees `n <= 10`, matching 1979.0/1994.0 `N_max=10`). | **Reuse** |
| `meridian/public/models/meridian-receiver-07a.glb` | Binary (`941,704 B`) | Metadata + WebGL | Compiled Blender GLB with 10 subassemblies (`asm_01`–`asm_10`); frame scale in hero needs `Box3` zoom calibration. | **Reuse + Frame in R3F** |
| `meridian/assets-src/meridian-receiver-07a.blend` | Binary (`181,530 B`) | Metadata | Source Blender project archived cleanly (`blender` CLI absent on host). | **Reuse** |
| `meridian/src/app/layout.tsx` | 75 | Yes | Loads `Space_Grotesk` & `Share_Tech_Mono`, mounts `LocaleProvider` & `StationAudioProvider`, missing global `SmoothScrollProvider` (Lenis + GSAP). | **Fix** (wire Lenis provider + theme refinements) |
| `meridian/src/app/globals.css` | 69 | Yes | Enforces `#12090c` / `#f1e6d6` / `#ff5c61` / `#9dff7a` tokens & focus ring; needs Lenis recommended base styles + Tailwind v4 shadcn CSS tokens. | **Fix** |
| `meridian/src/app/page.tsx` | 5 | Yes | Server page wrapping `HomeView`. | **Reuse** |
| `meridian/src/app/not-found.tsx` | 9 | Yes | True Next.js App Router HTTP 404 root boundary returning `<MeridianStation />`. | **Reuse** (preserve boundary) |
| `meridian/src/app/observatory/page.tsx` | 9 | Yes | Wraps `ObservatoryView`. | **Reuse** |
| `meridian/src/app/research/page.tsx` | 10 | Yes | Wraps `ResearchView`. | **Reuse** |
| `meridian/src/app/archive/page.tsx` | 10 | Yes | Wraps `ArchiveView`. | **Reuse** |
| `meridian/src/app/archive/[slug]/page.tsx` | 153 | Yes | Sets `dynamicParams = false`, `notFound()`, renders **hardcoded English** metadata labels & cross-links. | **Fix** (full trilingual localization) |
| `meridian/src/app/field-notes/page.tsx` | 9 | Yes | Wraps `FieldNotesView`. | **Reuse** |
| `meridian/src/app/field-notes/[slug]/page.tsx` | 123 | Yes | Sets `dynamicParams = false`, `notFound()`, renders **hardcoded English** operator/archive labels. | **Fix** (full trilingual localization) |
| `meridian/src/types/meridian.ts` | 139 | Yes | Clean shared contracts; inspect/extend if adding RDF loop bearing field to telemetry/state. | **Reuse / Extend** |
| `meridian/src/hooks/useReceiverState.ts` | 429 | Yes | Solid deterministic state machine & cleanup; contains dead `isAudioEnabled` + `TOGGLE_AUDIO` action; check arrival/RDF action needs. | **Fix** (remove dead audio state, support V3 arrival/RDF) |
| `meridian/src/hooks/useReducedMotion.ts` | 22 | Yes | Clean `useSyncExternalStore` hook. | **Reuse** |
| `meridian/src/hooks/useWebGLSupport.ts` | 26 | Yes | Clean WebGL capability probe. | **Reuse** |
| `meridian/src/contexts/LocaleContext.tsx` | 94 | Yes | Syncs EN/TA/HI dictionary, `localStorage`, and `<html lang>` cleanly with hydration safety. | **Reuse** |
| `meridian/src/contexts/StationAudioContext.tsx` | 191 | Yes | Single shared `AudioContext`, zero pre-gesture audio, immediate mute & `document.hidden` teardown. | **Reuse** |
| `meridian/src/components/meridian/AudioEngine.ts` | 251 | Yes | Native Web Audio synthesizer (`<= 0.16` master gain) with 60 Hz hum, static, relay, detent, lock, chime. | **Reuse / Polish** |
| `meridian/src/components/nav/SiteNav.tsx` | 128 | Yes | Sticky nav with brand badge, links, `SoundToggleButton`, `LocaleSwitcher`; can pair custom station insignia SVG. | **Fix** (insignia graphic + polish) |
| `meridian/src/components/nav/SoundToggleButton.tsx` | 55 | Yes | Compact muted-by-default toggle (`aria-pressed`); refine visual state indicator when unmuted (`SOUND ON`). | **Fix** |
| `meridian/src/components/nav/LocaleSwitcher.tsx` | 46 | Yes | Accessible EN / தமிழ் / हिन्दी buttons; enhance visual clarity & `min-h-[44px]` touch fit. | **Fix** |
| `meridian/src/components/nav/SiteFooter.tsx` | 68 | Yes | Footer with trilingual station notice and simulation disclaimer. | **Reuse** |
| `meridian/src/components/receiver/MeridianStation.tsx` | 402 | Yes | Top 404 shell, header audio/locale/Home controls, WAI-ARIA tabs, SSR error context, live region. Upgrade tabs to shadcn Tabs semantics + arrival polish. | **Fix** |
| `meridian/src/components/receiver/ReceiverHeroBay.tsx` | 908 | Yes | 404 hero bay, frequency dial, S-meter, flywheel, steppers, FIR filters, RF/AF sliders, presets, arrival bar. Refactor sliders/switches to shadcn primitives, integrate bespoke dial/backdrop graphics, enhance arrival sequence & RDF option. | **Fix / Upgrade** |
| `meridian/src/components/receiver/ReceiverAnatomyTab.tsx` | 517 | Yes | 10-stage exploded view + `ISOLATE PART`/`NEXT`/`PREV`/`REASSEMBLE`; **currently uses raw scroll listener instead of GSAP ScrollTrigger**. | **Replace Scroll Logic w/ GSAP ScrollTrigger + `useGSAP`** |
| `meridian/src/components/receiver/SignalChainTwin.tsx` | 225 | Yes | Interactive 6-stage DSP signal-chain inspection + 3D jump + pre/post FFT mini-plot. | **Reuse / Polish** |
| `meridian/src/components/receiver/SignalWaterfall.tsx` | 211 | Yes | **BUG (`lines 146-155`):** changing telemetry cancels RAF & clears waterfall to black `#090406`. Refactor to `stateRef` scrolling persistence + resize observer. | **Fix (P0 Bug)** |
| `meridian/src/components/receiver/TransmissionTimeline.tsx` | 171 | Yes | 5-stage intercept timeline coupled to DSP progress & click selection. | **Reuse / Polish** |
| `meridian/src/components/receiver/LastBroadcastTranscript.tsx` | 184 | Yes | Recovered dossier, EN/TA/HI message fragments, secret Morse carrier pattern (`L-07`), suggested route CTA; refine Motion reveal. | **Fix / Polish** |
| `meridian/src/components/three/RadioReceiver3D.tsx` | 610 | Yes | GLB loader + named `asm_*` & `dyn_*` animation; needs `Box3` responsive framing for 55–70% hero fill + designed static SVG loading thumbnail + GSAP progress linkage. | **Fix / Upgrade** |
| `meridian/src/components/three/GeoGlobe.tsx` | 546 | Yes | Preview wrapper is too small (`lg:h-[395px]`); needs larger responsive `420–560px` container on `/` and full control parity. | **Fix / Upgrade** |
| `meridian/src/components/three/GlobeScene.tsx` | 706 | Yes | Dynamic IGRF-14 + Natural Earth `110m` + Shue (1998) + adaptive Boris 3D scene; audit camera framing & lighting. | **Fix (Camera Fit)** |
| `meridian/src/components/views/HomeView.tsx` | 208 | Yes | Rebalance 2-column 1440px hero with enlarged Globe, integrate station atmosphere graphic & restrained React Bits visual polish. | **Fix / Redesign** |
| `meridian/src/components/views/ObservatoryView.tsx` | 154 | Yes | Facility timeline + instruments + personnel; **hardcoded English arrays** must move to locales + integrate bespoke SVG graphics. | **Fix** |
| `meridian/src/components/views/ResearchView.tsx` | 115 | Yes | Magnetosphere Lab host + tracks + BGS comparisons; **hardcoded English research blocks** must move to locales. | **Fix** |
| `meridian/src/components/views/ArchiveView.tsx` | 29 | Yes | Clean Archive wrapper. | **Reuse** |
| `meridian/src/components/views/FieldNotesView.tsx` | 29 | Yes | Clean Field Notes wrapper. | **Reuse** |
| `meridian/src/components/archive/ArchiveSearch.tsx` | 193 | Yes | Search & filters; `<option>` values & empty-state strings are hardcoded English. | **Fix** |
| `meridian/src/components/archive/FieldNotesFilter.tsx` | 77 | Yes | Category filter buttons are hardcoded English. | **Fix** |
| `meridian/src/components/charts/TelemetryChart.tsx` | 156 | Yes | Variometer chart lines & captions are **hardcoded English**. | **Fix** |
| `meridian/src/components/instruments/StationDiagram.tsx` | 69 | Yes | SVG technical diagram labels are **hardcoded English**. | **Fix** |
| `meridian/src/data/archive-records.ts` | 138 | Yes | Archive records & metrics; verify localization compatibility for record summaries/details or keep structured keys. | **Audit / Extend** |
| `meridian/src/data/field-notes.ts` | 88 | Yes | Night-watch logs coherent with R-07A & Station 07. | **Audit / Extend** |
| `meridian/src/data/observatory-timeline.ts` | 60 | Yes | 1979–1994 timeline events aligned with story bible. | **Audit / Extend** |
| `meridian/src/data/station-constants.ts` | 153 | Yes | IGRF-14 canonical values verified; **fix `"coastal/inland"` geography label at `line 56`**. | **Fix** |
| `meridian/src/data/igrf14-1994.ts` | 15 | Yes | Degree-10 NOAA IGRF-14 spherical harmonic coefficients for 1979/1994. | **Reuse** |
| `meridian/src/data/natural-earth-coastlines.ts` | 3 (53.9 KB) | Partial (bytes 0–46080) | Public domain `110m` Natural Earth coastline polylines. | **Reuse** |
| `meridian/src/lib/anatomySpecs.ts` | 113 | Yes | 10 subassembly IDs & camera presets matching GLB `asm_*` nodes. | **Reuse** |
| `meridian/src/lib/dspEngine.ts` | 382 | Yes | Real `24 kHz` complex-baseband synthesis, FIR crystal IF filters, AGC, 256-pt Radix-2 FFT, CRC-16. | **Reuse / Extend (RDF)** |
| `meridian/src/lib/magnetospherePhysics.ts` | 577 | Yes | Authentic NOAA IGRF-14 harmonics, RK4 field tracing, Shue (1998) magnetopause, energy-conserving Boris pusher. | **Reuse** |
| `meridian/src/lib/routeSuggestions.ts` | 148 | Yes | Allowlist route matcher; **strip leftover `'spool'` / `'tape'` hint keywords (`line 29`)**. | **Fix** |
| `meridian/src/lib/signalModel.ts` | 169 | Yes | Deterministic signal coupling to DSP engine. | **Reuse / Extend** |
| `meridian/src/lib/urlParser.ts` | 143 | Yes | Safe FNV-1a URL hash -> deterministic carrier frequency (`17.4–19.8 MHz`) + XSS sanitization. | **Reuse** |
| `meridian/src/locales/{types,en,ta,hi,index}.ts` | 363 + 545×3 + 34 | Yes | Complete 404 UI translations, **missing** keys for `[slug]` pages, charts, diagrams, observatory/research/filters, and contains `"Coastal..."` geographical contradiction at `line 27`. | **Fix** |
| `meridian/tests/unit.test.ts` & `tests/run-unit.mjs` | 508 + 63 | Yes | 16 unit assertions covering URL parser, DSP/FFT, physics invariants, audio, route suggestions, locale parity. Expand for new locale keys & RDF/waterfall checks. | **Reuse + Expand** |
| `meridian/tests/meridian.spec.ts` & `tests/visual.spec.ts` | 370 + 103 | Yes | E2E + visual screenshot specs; expand for Lenis `PageUp`/`PageDown`, GSAP 10-stage scrub, 3-language desktop/mobile, & all 10 V3 screenshots. | **Reuse + Expand** |
| `.agents/skills/meridian-*/SKILL.md` (14 skills) | ~400 | Yes | `creative-direction`, `3d-asset-production`, `threejs`, `accessibility`, `http-404`, `release`, `web-research` reflect `FILE 04-A`; **`motion`, `audio`, `scientific-data-viz`, `performance`, `archive`, `adversarial`, `shader-vfx` still contain stale `FILE 04-C` tape/sector/amber wording**. | **Fix** (update stale skill texts to `FILE 04-A`) |
| `.agents/agents/*.md` (10 agents) | ~115 | Yes | `motion-vfx-engineer` & others match `FILE 04-A`; **`webgl-3d-engineer.md` description (`line 3`) still says `"3D Tape Transport"`**. | **Fix** (`webgl-3d-engineer.md`) |
| `.agents/skills/{impeccable,animate,css-spring,next-bundle-optimizer,next-dev-loop,playwright-cli,vercel-*,web-design-guidelines,deploy-to-vercel}/SKILL.md` | ~1800+ | Yes (SKILL.md) | Installed local reference skills ready to apply (`impeccable` CLI script inspected). | **Reuse + Apply** |
| `docs/*` (registers, PRD, story bible, tool decisions, QA) | ~600 | Yes | Clear documentation foundation; `TOOL_DECISIONS.md` needs V3 reversal (GSAP/Lenis/shadcn/React Bits); add `TOOL_USAGE_EVIDENCE.md`; update fact/credit/AI/QA/task/demo docs in final phases. | **Update** |
