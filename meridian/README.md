# MERIDIAN Listening Station 07

> **AI Disclosure:** [`docs/AI_DISCLOSURE.md`](../docs/AI_DISCLOSURE.md) · **License:** [`LICENSE` (MIT)](../LICENSE) · **Assets:** [`docs/ASSET_CREDITS.md`](../docs/ASSET_CREDITS.md)  
> **haX.baby 404 Hackathon · Transmission #002**  
> **World:** FILE 04-A — Haunted ("The Last Transmission": `#12090c`, `#f1e6d6`, `#ff5c61`, `#9dff7a`)  
> **Languages:** Trilingual UI — **English (`EN`)**, **Tamil (`தமிழ்`)**, **Hindi (`हिन्दी`)**

**MERIDIAN Listening Station 07** is a fictional geomagnetic & shortwave listening observatory microsite pairing a Blender-authored 3D solid-state communications receiver HTTP 404 experience with an authentic **NOAA NCEI IGRF-14 Degree-10**, **RK4 Field-Line**, **Shue (1998) Magnetopause**, and **Adaptive Boris Pusher** Magnetosphere Physics Laboratory.

When a visitor requests any unindexed URL—shallow, nested, fuzz-encoded, or unknown dynamic `[slug]`—Next.js App Router returns a **genuine HTTP 404** document presenting the three-tab **Listening Station 07 Console**:
1. **`SIGNAL TUNING`** — Subterranean `HauntedEnvironmentLayer` bunker aperture & procedural mist/beacon/dust canvas paired with Blender `5.2.2` solid-state **R-07A** receiver (`17.400 – 19.800 MHz`), `Box3` pinhole sizing (`RESET`/`FRONT`/`SIDE`/`REAR`/`FOCUS BAY`), coarse flywheel (`820ms` red after-image needle near worn notch) + fine kHz vernier, `USB`/`LSB`/`CW`/`AM` demodulation, `6 kHz`/`2.4 kHz`/`500 Hz` crystal IF filter selectivity, **Crossed-Loop RDF Null Bearing**, `ASSISTED`/`STANDARD`/`EXPERT` difficulty, AGC & clipping alerts, `CRC-16/CCITT` frame checks, 6-stage **RF Digital Twin (`SignalChainTwin`)**, 6-chapter continuous scrolling investigation, silent-by-default global Web Audio synthesis + `[▶ PLAY TRANSMISSION]`, and immediate `← RETURN HOME (/)`.
2. **`RECEIVER ANATOMY`** — Sticky 3D viewport driven cleanly by **GSAP `ScrollTrigger` (`@gsap/react`)** layered onto single-RAF **Lenis** smooth scroll (`SmoothScrollProvider`), interactive 10-stage progress rail (`shadcn/ui` `Tooltip`), and accessible stage controls through all **10 internal solid-state subassemblies** (`ENGINEERING PRINCIPLE`, `DESIGN PARAMETER (MODELLED)`, `FAULT SIGNATURE`, `LAB INSPECTION`, `ISOLATE PART`, `REASSEMBLE RECEIVER`, keyboard-accessible SVG fallback), cross-linked directly from the Digital Twin stages.
3. **`FINAL TRANSMISSION`** — Continuous flow Radix-2 FFT waterfall spectrogram & time-domain demodulator oscilloscope (`SignalWaterfall`), interactive 5-stage intercept timeline, **React Bits `DecryptedText`** broadcast reveal, operator night-watch log, deterministic accession dossier (`MRO-404-XXXXXXXXXX` with `CRC-16/CCITT` verified status), hidden sub-carrier Morse pattern, and explainable verified route recovery.

---

## Routes & Architecture

- `/` — Station Homepage (unified **NOAA IGRF-14 Degree-10** `1979` & `1994` metrics, Near-Earth 3D Magnetosphere Preview with direct Lab link, featured observation, field dispatches)
- `/observatory` — Listening Station 07 timeline (`1979–1994`), subterranean vault schematic (`StationDiagram`), instrumentation (`Solid-State R-07A`), personnel
- `/archive` & `/archive/[slug]` — Searchable observation catalog (`export const dynamicParams = false` + `notFound()` → HTTP `404` on uncataloged slugs)
- `/research` — Full **Magnetosphere Physics Laboratory** (`NOAA IGRF-14 Degree-10` spherical harmonics at Epoch `1994.0` / `1979.0`, `RK4` geomagnetic field-line tracing, physical `10–30 R_E` `Shue et al. 1998` magnetopause boundaries, epoch-aligned auroral ovals, **Adaptive Boris Pusher** $\mathbf{E}=0$ `e⁻`/`p⁺` trajectories with true `m_e/m_p = 1/1836.15`, clickable Earth vector probe & inspected particle readout) + variometer comparison plot
- `/field-notes` & `/field-notes/[slug]` — Night-watch operator logs (`dynamicParams = false` + `notFound()` → HTTP `404` on unknown slugs)
- `/*` (unmatched) — `src/app/not-found.tsx` rendering `<MeridianStation />` with **genuine HTTP 404** on `GET` & `HEAD`

---

## Local Setup & Verification

```bash
cd meridian
npm install
npm run dev       # Development server on http://localhost:3000
```

### Production Build, Physics/DSP/Localization Tests & E2E QA
```bash
npx tsc --noEmit  # Full TypeScript validation
npm run lint      # ESLint (0 errors)
npm test          # 21 unit, physics, DSP/FFT/CRC-16, Haunted decoupling, Section 6A & trilingual parity tests
npm run build     # Next.js 16 production build
```

```bash
# Terminal 1:
npm run start -- -p 3099

# Terminal 2:
npx playwright test --reporter=list
```

---

## Compliance & Disclosures

- **HTTP 404 Containment:** Served via Next.js App Router `src/app/not-found.tsx` and explicit `notFound()` boundaries with `export const dynamicParams = false`; zero soft-404 redirects to `/404`.
- **Trilingual Support (`EN` / `தமிழ்` / `हिन्दी`):** Full static translations loaded via `LocaleProvider` with self-hosted SIL OFL 1.1 `Noto Sans Tamil` & `Noto Sans Devanagari` fonts (`next/font/local`), automatic `<html lang>` synchronization, WAI-ARIA `tablist` navigation, and `aria-live` announcements.
- **Silent by Default (Global Shared Synthesizer):** Single `StationAudioProvider` starts `'disposed'` with zero pre-gesture `AudioContext`, exposes a single global WCAG 2.5.3 `SoundToggleButton` with localized helper text (`"Sound is off until enabled"`) in `SiteNav` and the `404` console header, transitions cleanly between station routes, and mutes immediately without auto-resuming on `document.hidden`.
- **Scientific Grounding & Disclosures:** See [`../docs/FACT_VERIFICATION_REGISTER.md`](../docs/FACT_VERIFICATION_REGISTER.md), [`../docs/AI_DISCLOSURE.md`](../docs/AI_DISCLOSURE.md), [`../docs/ASSET_CREDITS.md`](../docs/ASSET_CREDITS.md), and [`../docs/QA_REPORT.md`](../docs/QA_REPORT.md).
