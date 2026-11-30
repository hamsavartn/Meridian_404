# Project MERIDIAN — FILE 04-A World Pivot Specification

**Pivot Date:** 2026-11-29  
**Previous Target:** FILE 04-C — Old Computer ("Insert Disk 404")  
**Final Target:** **FILE 04-A — Haunted ("The Last Transmission")**

---

## 1. Architecture Audit: Reuse vs. Retheme vs. Replace

| Module / Component | Disposition | Decision Rationale |
|---|---|---|
| `src/app/not-found.tsx` | **Reuse** | Direct Next.js App Router 404 boundary without route-level `<Suspense>` guarantees immediate `HTTP 404` headers before transmission. |
| `src/app/archive/[slug]/page.tsx`, `src/app/field-notes/[slug]/page.tsx` | **Reuse + Retheme** | Preserve `dynamicParams = false` + `notFound()` real HTTP 404 containment; retheme to `#12090c` palette and fix scientific/IGRF facts. |
| `src/hooks/useReducedMotion.ts`, `src/hooks/useWebGLSupport.ts` | **Reuse** | React 19 `useSyncExternalStore` capability hooks are world-agnostic and race-free. |
| `src/lib/routeSuggestions.ts` | **Upgrade** | Keep strict HTTP 200 route whitelist; replace substring score with URL tokenizer, edit-distance typo matching, weighted ranking, and confidence metadata. |
| `src/lib/urlParser.ts` | **Adapt** | Preserve 10-hex (40-bit) URL fingerprint, HTML/XSS sanitization, `TextEncoder`, and `en-US` formatting; reframe record output as **intercepted carrier metadata + target receiver frequency (17.4–19.8 MHz)** instead of 1992 computer file spool metadata. |
| `src/components/meridian/AudioEngine.ts` | **Retheme (Keep Lifecycle)** | Preserve strict default-muted state, synchronous gesture `AudioContext` init, visibility mute, and verified teardown on route navigation; replace computer disk/beep audio with quiet receiver static, 60 Hz cabinet transformer hum, mechanical relay click, tuning static modulation, and soft carrier-lock tone. |
| `TapeTransport3D.tsx`, `TapeMachine.tsx`, `SectorMap.tsx`, `CRTDisplay.tsx`, `CalibrationDial.tsx`, `RecoveredRecord.tsx` | **Replace** | Retired Old Computer tape-deck/sector-map UI; replaced with **RadioReceiver3D.tsx** (hero 3D analog shortwave communications receiver), **ReceiverBay.tsx**, **SignalWaterfall.tsx** (live Canvas time-frequency waterfall), **TransmissionTimeline.tsx**, and **LastBroadcastTranscript.tsx**. |
| `src/hooks/useRecoveryState.ts` -> `useReceiverState.ts` | **Replace State Machine** | Single deterministic receiver state machine (`IDLE_STATIC`, `CARRIER_DETECTED`, `SWEEPING`, `NEAR_LOCK`, `LOCKED`, `FRAGMENT_RECOVERED`, `TRANSMISSION_COMPLETE`, `SECRET_REVEALED`) with tracked timer cancellation on Reset/Unmount. |
| `GlobeScene.tsx`, `GeoGlobe.tsx` + new `magnetospherePhysics.ts` | **Replace Physics & Visuals** | Replaced decorative static arcs with an **Idealized Magnetosphere Laboratory** (Natural Earth 110m coastlines, footpoint-terminated dipole shells, RK4 Lorentz test particles, dynamic dayside magnetopause + solar wind stream, field probes, and physics unit tests). |
| `globals.css`, `layout.tsx`, `SiteNav.tsx`, `SiteFooter.tsx`, `/`, `/observatory`, `/archive`, `/research`, `/field-notes` | **Retheme + Audit** | Enforce exact FILE 04-A palette (`#12090c` Blackout cabinet, `#f1e6d6` Bone-white lettering, `#ff5c61` Recording ink, `#9dff7a` Tuning phosphor) and apply every geographic/geomagnetic correction in `docs/source-register.md`. |
| `tests/unit.test.ts`, `tests/meridian.spec.ts`, `tests/visual.spec.ts` | **Preserve + Expand** | Retain all HTTP 404/200, Axe-core WCAG 2.1 AA, audio unmount, reset race, keyboard, reduced-motion, and mobile 360px tests; add Lorentz physics invariants, URL tokenizer typo checks, receiver signal-coupling tests, and production route checklist. |

## 2. Preserved Official Constraints

1. Genuine HTTP `404` on arbitrary shallow, nested, fuzz, and uncataloged `[slug]` paths (verified `GET` and `HEAD`), zero redirects to `/404`.
2. Genuine HTTP `200` on homepage, all observatory routes, and static CSS/JS/font/favicon assets.
3. Unconditional visible **Home** escape (`← RETURN HOME (/)`) immediately upon landing without solving the puzzle.
4. Original FILE 04-A creation: `17.400 – 19.800 MHz` shortwave listening band at Station 07 (avoiding `40.4 MHz`, lunar weather, lighthouse, or railway clichés).
5. Silent audio by default with visible mute switch, full keyboard navigation, `prefers-reduced-motion` support, and complete AI/asset disclosure.
