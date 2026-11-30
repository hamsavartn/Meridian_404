# MERIDIAN — Haunted Atmosphere Gap Audit (`Phase A`)

**Audit Date:** 2026-11-30 17:28 IST  
**Server Audited:** Next.js `16.4.6` App Router (`http://127.0.0.1:3000/archive/field-data/sector-404`, returning `HTTP 404 Not Found`)  
**Browser Evidence Inspected:**  
- Live Chrome DevTools MCP (`list_pages`, `evaluate_script`, `list_console_messages`)  
- Live Playwright MCP captures at `1440×900` (`meridian/tests/artifacts/phase-a-before-1440.png`) and `360×800` (`meridian/tests/artifacts/phase-a-before-360.png`)  
- Next.js DevTools MCP (`nextjs_index`, `get_routes`, `get_errors`)

---

## 1. Haunted / Uncanny Elements Already Present (Code & Rendered Page)

- **Official `FILE 04-A` Palette & Typography:** `#12090c` blackout cabinet, `#f1e6d6` bone lettering, `#ff5c61` recording ink, `#9dff7a` tuning phosphor, rendered cleanly with `Space Grotesk`, `Share Tech Mono`, `Noto Sans Tamil`, and `Noto Sans Devanagari`.
- **Restrained Copy & Deterministic Station Dossiers (`urlParser.ts`):** Every missing pathname deterministically resolves to a fictional accession (`MRO-404-XXXXXXXXXX`), worn notch frequency (`18.120–19.480 MHz`), night-watch log with sanitized requested path, operator margin note, and hidden Morse cadence (`L-07 // Watching in quiet. The road home is open at /.`).
- **3D Solid-State Receiver & 10-Stage Cutaway (`RadioReceiver3D.tsx`, `ReceiverAnatomyTab.tsx`):** Procedural Blender 5.2 R-07A hardware model with backlit dial texture, moving needle, S-meter deflection, flywheels, LED materials, and GSAP `ScrollTrigger` 10-stage explosion + Lenis smooth scroll.
- **DSP-Accurate Waterfall & Digital Twin (`SignalWaterfall.tsx`, `dspEngine.ts`, `SignalChainTwin.tsx`):** Continuous scrolling 256-pt Radix-2 FFT spectrogram, time-domain scope, 31-tap IF filter selectivity, clipping overload alerts, and `CRC-16/CCITT`.
- **Silent-by-Default Global Web Audio (`StationAudioContext.tsx`, `AudioEngine.ts`):** Starts uninitialized (`disposed`), visible `SOUND: OFF` toggle in both global nav and 404 header, synthesized 60 Hz hum, shortwave noise floor, heterodyne carrier tone, relay/detent/lock cues, and immediate mute on toggle or tab hidden.

---

## 2. What Exists Only as Static Assets or Copy (Not Yet Live Atmospheric Systems)

- **Flat Blackout Room Container:** `MeridianStation.tsx` wraps the console on a flat `#12090c` viewport background with zero interior room framing, observation window aperture, receding fog, or foreground parallax desk/cable/logbook depth (`docHeight: 2470`, plain dark cards).
- **Trapped Background SVG:** `station-07-atmosphere.svg` (`naturalWidth: 1440`) is placed solely inside the `268px` height receiver stage at static CSS `opacity: 0.28` (`ReceiverHeroBay.tsx:442`), invisible at full room scale and lacking moving cloud/mist layers, active beacon sweep, glass raindrops, lamp reflection flare, or illuminated dust motes.
- **Headless Fallback Clarity (`phase-a-before-1440.png`):** When WebGL context is unavailable (`ReceiverSchematicSVG`), the 2D view displays functional gauges (`S-METER`, `LOCK LED`, scale) against static `#12090c`, with zero atmospheric window mist or glass reflection depth.
- **Minimalist Arrival Sweep:** Current arrival (`MeridianStation.tsx:125`, `ReceiverHeroBay.tsx:500`) runs a 1.15s fade strip (`CARRIER ACQUISITION · SWEEPING STANDBY R-07A DIAL...`) rather than a multi-beat composed dark-room → REC lamp wake → dial glass scan → backlight glow → needle settle arrival sequence.
- **Copy-Only Uncanny References:** Margin notes mention quiet intervals, midnight phantom frequencies, and standby power-down, yet **zero live uncanny behaviors** appear in the UI (`second needle`, `phantom carrier`, `absent operator reflection`, `recorder that remembers`, or canonical repeated `02:17:04 UTC` station anomaly).
- **Static Generic Dashboard Stack:** Below the hero bay, `MeridianStation.tsx` stacks `SignalChainTwin` → `SignalWaterfall` + `TransmissionTimeline` → prompt box; there is **no six-chapter continuous scrolling narrative** with pacing contrasts or calm `Chapter 6` exit zone.

---

## 3. Dynamically State-Connected Elements Already Working

- `useReceiverState` reducer (`src/hooks/useReceiverState.ts`) drives phase transitions (`IDLE_STATIC` → `CARRIER_DETECTED` → `NEAR_LOCK` → `LOCKED` → `FRAGMENT_RECOVERED` → `TRANSMISSION_COMPLETE` → `SECRET_REVEALED`) deterministically without timer leaks on `RESET`.
- `computeSignalTelemetry` + `runReceiverDSP` drive live S-meter angles, SNR dB, noise floor, IF filtering, LNA clipping, `CRC-16/CCITT` pass/fail, waterfall FFT bins, and scope samples cleanly without frame resets.
- `SmoothScrollProvider` + `ReceiverAnatomyTab` coordinate Lenis + GSAP `ScrollTrigger` (`pin: true` on desktop, reversible `REASSEMBLE`) cleanly via `gsap.ticker`.
- `SoundToggleButton` & `LocaleSwitcher` synchronize `StationAudioContext` and trilingual `EN / தமிழ் / हिन्दी` across `<html lang>` and SSR routes.

---

## 4. Existing Test Coverage & Live Console Check

- **Existing Passing Coverage (`task-3359` / `task-3417`):** `17/17` unit/physics/DSP/trilingual/geography tests (`npm test`), `9/9` Playwright E2E + Axe WCAG 2.1 AA + Lenis/GSAP + visual specs (`meridian.spec.ts`, `visual.spec.ts`), `18/18` `curl.exe` HTTP `200`/`404` checks, and `impeccable detect` (`0` anti-patterns across all 6 tested pages).
- **Phase A Live Console / DOM Audit Findings (`chrome-devtools`):**
  1. Expected genuine `HTTP 404` document load (`http://127.0.0.1:3000/archive/field-data/sector-404`).
  2. Dev-server-only `_next/hmr` WebSocket handshake error on SSR 404 route (absent in production `next start`).
  3. **Minor Accessibility Hygiene Warning:** `A form field element should have an id or name attribute (count: 1)` on an unlabeled range `<input>` inside the receiver bay (to be given explicit `id` + `name`).

---

## 5. Minimal Clean Set of Source Files Needed for Haunted Execution Addendum

To elevate MERIDIAN without breaking HTTP 404 containment, route parity, real DSP accuracy, or test stability:

1. **Original Graphics & Shaders / Depth Assets:**
   - `meridian/public/graphics/listening-room-depth.svg` (new multi-plane dark interior aperture, sill, logbook corner, desk silhouette, headphone lead)
   - `meridian/public/graphics/r07a-dial-plate.svg` (enhanced worn frequency scale abrasion wear markings around target station zone)
   - `meridian/src/components/haunted/HauntedEnvironmentLayer.tsx` (new procedural Canvas + GPU-light CSS ambient haze, mist drift over limestone ridge, slow rhombic beacon sweep, cloud shadow drift, rain condensation glints, dust motes near lamp beam, optional low-opacity abstract `OperatorReflectionSilhouette`, strict reduced-motion static fallback)
2. **Uncanny Stateful Events & Arrival Choreography:**
   - `meridian/src/types/meridian.ts` & `meridian/src/hooks/useReceiverState.ts` (deterministic narrative anomaly state: `recorderMemoryLogged`, `secondNeedleActive`, `phantomTraceUnlocked`, `reflectionState`: `'hidden' | 'glimpse' | 'examined'`, canonical `02:17:04 UTC` timestamp constant; completely isolated from `dspEngine.ts`)
   - `meridian/src/components/receiver/ReceiverHeroBay.tsx` (staged 1.45s non-blocking Motion arrival choreography, second ghost red after-image needle on release near notch, REC memory indicator beat, dial-glass ambient light bounce, accessible `id`/`name` attributes on range inputs)
   - `meridian/src/components/three/RadioReceiver3D.tsx` (subtle ambient beacon/cloud rim light response, ghost reflection sheen on dial glass `useFrame`, optional soft second after-image scale pointer marker inside R-07A dial glass)
   - `meridian/src/components/receiver/SignalWaterfall.tsx` (narrative `phantomTrace` translucent secondary drift ridge & whispered trace rendered strictly as an overlay layer decoupled from real FFT bins & `snrDb`)
   - `meridian/src/lib/urlParser.ts` (canonical `02:17:04 UTC` station watch anomaly cross-linked deterministically alongside `1979–1994` archive dates)
3. **Six-Chapter Scroll Narrative & Haunted Audio Extension:**
   - `meridian/src/components/receiver/MeridianStation.tsx` (orchestrates the 6-chapter continuous investigation structure cleanly while keeping interactive tabs `SIGNAL TUNING`, `RECEIVER ANATOMY`, and `FINAL TRANSMISSION`, HTTP 404 copy, and instant `← RETURN HOME (/)` usable at `t=0`)
   - `meridian/src/components/meridian/AudioEngine.ts` & `meridian/src/contexts/StationAudioContext.tsx` & `meridian/src/components/receiver/LastBroadcastTranscript.tsx` (quiet room ventilation modulation + user-initiated `[PLAY TRANSMISSION]` filtered carrier voice cadence with immediate mute and full caption parity)
4. **Trilingual Parity (`EN` / `தமிழ்` / `हिन्दी`), Tests & Documentation:**
   - `meridian/src/locales/{types,en,ta,hi}.ts` (all 6 chapter headings/descriptions, uncanny logbook notes, reflection ARIA descriptions, `[PLAY TRANSMISSION]` controls)
   - `meridian/tests/unit.test.ts`, `meridian/tests/meridian.spec.ts`, `meridian/tests/visual.spec.ts`
   - `docs/{TOOL_USAGE_EVIDENCE.md,ASSET_CREDITS.md,FACT_VERIFICATION_REGISTER.md,QA_REPORT.md,AI_DISCLOSURE.md}`

---

## 6. Section 6A Audit — Original Haunted Score & Operator Voice Gaps

Added during directive verification against Section `6A` (`Original Haunted Music and Voice`) & updated `Phase F`:

- **Original Music Score (`AMBIENCE / SCORE`) Missing:** Current `AudioEngine.ts` synthesizes only 60 Hz transformer hum, ventilation LFO, and band static; it lacks a composed dark-ambient score with sparse tonal centre, shifting unresolved intervals, the recurring 3–4 note Station 07 signal motif, and seamless chapter-reactive evolution (`Chapter 1`–`6` + Phantom trace widening).
- **Operator Spoken Voice Assets Missing:** `[▶ PLAY TRANSMISSION]` currently plays Morse-cadence sine tones rather than an actual filtered, intelligible human voice shortwave transmission with synchronized multi-fragment transcripts and explicit EN-GB fallback disclosure for தமிழ் / हिन्दी.
- **Independent Layer Mixer & Voice Ducking Missing:** Only master mute (`SOUND: OFF` / `ON`) and receiver AF Gain exist; independent controls for `AMBIENCE / SCORE`, `RECEIVER`, and `VOICE`, a master `DynamicsCompressorNode` limiter, and automatic score/static ducking during operator playback still need to be added to `StationAudioContext.tsx`, `AudioEngine.ts`, `StationAudioMixer.tsx`, and `LastBroadcastTranscript.tsx`.
