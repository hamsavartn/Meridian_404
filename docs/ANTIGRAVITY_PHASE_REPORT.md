# Project MERIDIAN — Antigravity Phase 0 Baseline & Defect Report

**Recorded:** 2026-11-30 12:58 IST  
**Workspace Root:** `c:\Users\ASUS\Desktop\Hackathons\Error_404` (`meridian/` Next.js `16.4.6` App Router application)  
**Git State:** Branch `main`, commit `7979f3f` (clean working tree prior to baseline screenshots)  
**Running Dev Process Detected:** PID `24508` (`next dev` on port `3000`, untouched; all isolated production probes executed cleanly on port `3099`).

---

## 1. Baseline Build & Test Outputs (Exit Codes Measured Directly)

| Check Command | Exit Code | Measured Output |
|---|---|---|
| `npx tsc --noEmit` | `0` | Zero TypeScript errors |
| `npm run lint` (`eslint`) | `0` | Zero lint errors, zero warnings |
| `npm test` (`node tests/run-unit.mjs`) | `0` | `16 / 16` tests passed (`2475ms`, zero skipped) |
| `npm run build` (`next build`) | `0` | Compiled & generated `20 / 20` static/SSG pages cleanly |

---

## 2. Direct HTTP Status Measurements (`next start -p 3099`, `redirect: 'manual'`)

| Path | `GET` | `HEAD` | Verdict |
|---|---|---|---|
| `/`, `/observatory`, `/archive`, `/research`, `/field-notes`, `/archive/anomaly-1992-03`, `/field-notes/night-watch-march-1992` | `200` | `200` | PASS |
| `/models/meridian-receiver-07a.glb`, `/favicon.ico` | `200` | `200` | PASS |
| `/meridian-baseline-missing` | `404` | `404` | PASS |
| `/deep/listening/post/does-not-exist` | `404` | `404` | PASS |
| `/archive/not-a-real-record`, `/field-notes/not-a-real-note` | `404` | `404` | PASS |
| Public Cloud Origin (Vercel) | — | — | **BLOCKED (`logged out` on host CLI)** |

---

## 3. Blender GLB & 3D Scene Inventory (`meridian-receiver-07a.glb`)

- **GLB Graph Totals:** `183` nodes, `171` meshes/primitives, `18` PBR materials (`SteelBlackoutCrinkle`, `AnodizedFaceplate`, `BrassShieldTin`, `DialGlassPlate`, `BoneStationLettering`, `TuningPhosphorGlow`, `RecordingInkLED`, `CopperInductorWinding`, `FR4SolderMaskGreen`, `CeramicDiskCap`, `PCBGoldTrace`, `FerriteCoreDark`, etc.). Zero vacuum tubes; `0` external image blobs.
- **Named Subassemblies Matched to `anatomySpecs.ts`:** All `10` groups present (`asm_01_outer_housing` [`28`], `asm_02_faceplate_dial` [`69`], `asm_03_tuning_mechanism` [`12`], `asm_04_antenna_preselector` [`7`], `asm_05_rf_frontend` [`9`], `asm_06_mixer_lo` [`5`], `asm_07_if_filters` [`13`], `asm_08_detector_bfo_agc` [`8`], `asm_09_audio_speaker` [`5`], `asm_10_power_supply_harness` [`7`]).
- **Dynamic Linked Nodes (`dyn_*`):** `dyn_scale_pointer`, `dyn_s_meter_needle`, `dyn_main_flywheel`, `dyn_fine_vernier_knob`, `dyn_var_cap_rotor`, `dyn_record_led`, `dyn_lock_led`.
- **Browser Canvas Metrics Measured:**
  - Home (`1440×900`): Canvas `542 × 430` at `(737, 114)`, H1 at `top: 175`, zero overflow (`1440 / 1440`).
  - Home (`360×800`): Canvas `326 × 390` at `(17, 645)`, `SOUND: OFF` visible in first viewport (`top: 9..47`, `107 × 38`), zero overflow (`360 / 360`).
  - Research (`1440×900`): Canvas `1118 × 520` at `(161, 500)`, zero overflow.
  - 404 (`1440×900` / `360×800`): Top header `SOUND: OFF` visible on first screen (`top: 106` desktop / `top: 156` mobile), Hero 3D Canvas `1148 × 430` / `336 × 290`, Anatomy `scrollTo` advances cleanly `Stage 1 of 10` → `Stage 6 of 10` → `Stage 10 of 10` and returns cleanly to `Stage 1 of 10`.

---

## 4. Confirmed Visual, UX & Engineering Defects to Remediate in Phases 1–16

1. **Defect P0-A (`RadioReceiver3D.tsx` `SIDE` & `REAR` Camera Framing):** Visual capture `rx-side-1440.png` shows the receiver clipped off the right edge of the canvas (`camera x = 5.4, z = 1.8` aims asymmetrically with target `[0, 0.05, 0]`). `rx-rear-1440.png` shows dark rear SO-239/heatsink silhouette needing cleaner rear fill lighting.
2. **Defect P0-B (`RadioReceiver3D.tsx` Exploded `DETAIL` Anatomy Framing):** `anatomy-scroll-start-1440.png` clips Stage 1 casing top/left, and `anatomy-scroll-end-1440.png` clips outer Stage 10 exploded parts (`asm_01` / `asm_10`) at the viewport boundary. Camera pullback + center target damping needed for full unclipped overview during scroll-driven separation.
3. **Defect P0-C (`ReceiverHeroBay.tsx` Confusing Button Label & Duplicate Audio Action):** When `!isLocked`, the disabled decode button displays `WORN NOTCH` instead of `[DECODE BROADCAST]`. Also `useReceiverState` still holds a legacy `isAudioEnabled` boolean toggled beside `StationAudioContext`, and top-header `SoundToggleButton` lacks a localized `"Sound is off until enabled"` helper tooltip across EN/TA/HI (Phase 2 #12).
4. **Defect P1-A (`MeridianStation.tsx` Arrival CLS & Missing Sweep Visual):** The temporary `showArrivalStrip` banner above the tabs causes a ~38px vertical layout shift (`CLS`) when auto-dismissing at `850ms`, and the 404 hero glass dial lacks an actual subtle sweep line crossing the receiver glass + `FIND CARRIER` primary quick-action availability in the upper viewport.
5. **Defect P1-B (`HomeView.tsx` Left/Right Hero Balance):** Left column copy + CTA buttons finish noticeably higher than the `430px` preview card + `52px` footer below; adding a compact station watch telemetry line under the hero buttons and refining spacing creates deliberate left/right visual equilibrium.
6. **Defect P1-C (`SignalChainTwin.tsx` Digital Twin Stepper & Waveform Mode):** Lacks explicit `← PREV STAGE` / `NEXT STAGE →` stepper controls and only renders FFT spectrum sparklines rather than pairing Stage 5–6 (`Demodulator`, `Audio AF & CRC`) with live time-domain demodulated AF waveforms alongside Stage 1–4 Pre/Post FFT spectra.
7. **Defect P1-D (Documentation & Test Coverage):** Missing `docs/FINAL_ART_DIRECTION.md` (Phase 1 contract), and automated Playwright suite needs camera preset bounds + actual scroll-driven `scrollTo` anatomy reversal assertions + Phase 14 complete named screenshot set.

---

## 5. Phases 1–17 Remediation & Final Verification Sign-Off

**Verified Date:** 2026-11-30 13:36 IST (`task-2550` on compiled `next start -H 127.0.0.1 -p 3099`)

| Defect / Phase Scope | Remediation Applied | Verification Result |
|---|---|---|
| **P0-A (`RadioReceiver3D.tsx` `SIDE`/`REAR`)** | Widened `SIDE` camera (`6.85 * aspectFactor`, `y=1.38`, `z=2.25`), moved `REAR` pullback (`-6.1 * aspectFactor`), and boosted rear `directionalLight` (`2.6`/`2.2`) + rear `pointLight` (`1.65`) | **RESOLVED** — Visually verified in `rx-side-1440.png` & `rx-rear-1440.png` (unclipped chassis, crisp SO-239/BNC & heatsink fins). |
| **P0-B (`RadioReceiver3D.tsx` `DETAIL` & `ReceiverAnatomyTab.tsx`)** | Added `explodeScale = 1 + explodeVal * 0.62`, extended `OrbitControls maxDistance={15}`, muted outer housing green wash on `Stage 1`, and fixed `setIsReassembled(false)` when scrolling | **RESOLVED** — Visually verified in `anatomy-assembled.png`, `anatomy-mid-explode.png`, `anatomy-full-explode.png`, `anatomy-mobile.png`; Playwright tests scroll progression & reversal `Stage 1 -> Stage 10 -> Stage 1`. |
| **P0-C (`SoundToggleButton.tsx`, `MeridianStation.tsx`, `ReceiverHeroBay.tsx`)** | Added `audio.soundHelper` (`Sound is off until enabled` / TA / HI) to `SoundToggleButton`, removed duplicate deck toggle (`AUDIO:`), and replaced `rx.notchLabel` (`WORN NOTCH`) on disabled Decode button with `rx.btnDecode` | **RESOLVED** — Playwright asserts `AUDIO:` count `0`, header toggle `'disposed' -> active -> 'muted'`, tab-visibility suspend, and localized helper text. |
| **P1-A (`MeridianStation.tsx`, `ReceiverHeroBay.tsx`, `RadioReceiver3D.tsx`)** | Moved arrival banner inside fixed-height receiver bay (`arriving` sweep overlay + dial pulse, `0` CLS) and elevated Primary Action Strip above secondary filters so `[FIND CARRIER]` sits above `900px` | **RESOLVED** — Verified in `404-arrival-1440.png`, `404-idle-1440.png`, and Playwright `findCarrierBox` `<= 900px` assertion. |
| **P1-B (`HomeView.tsx`, `GeoGlobe.tsx`, `GlobeScene.tsx`)** | Balanced Home hero left column with 3-metric watch strip (`STATION 07 / IGRF-14 REF / WATCH BAND`) and refined preview Earth zoom `[0.46, 0.82, 2.72]` | **RESOLVED** — Visually verified in `home-1440.png`, `home-360.png`, `globe-home-preview.png`; Playwright alignment `delta < 14px`. |
| **P1-C (`SignalChainTwin.tsx`)** | Added `←` / `→` stage stepper buttons + baseband `demodScopeSamples` SVG waveform switching on `det`/`crc` stages | **RESOLVED** — Verified by Playwright (`Next signal stage` -> `USB AF` / `TIME-DOMAIN IF CARRIER WAVEFORM` -> `Previous signal stage`). |
| **P1-D (Art Direction, Phase 14 Suite & Docs)** | Locked `docs/FINAL_ART_DIRECTION.md`, captured complete Phase 14 named visual suite (`tests/visual.spec.ts`), updated docs & final release archive | **RESOLVED (`8/8` Playwright, `16/16` Unit/Physics/DSP, `tsc 0`, `eslint 0`, `next build 20/20`)** — Cloud origin deploy remains **OPEN** on Vercel auth (`F-01`). |
