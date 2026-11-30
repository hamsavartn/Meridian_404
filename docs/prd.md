# Product Requirements Document (PRD) — Project MERIDIAN

**Event:** haX.baby 404 Hackathon · Transmission #002  
**World:** FILE 04-A — Haunted ("The Last Transmission")  
**Deadline:** 2026-11-30 17:17 IST  

## 1. Objective
Deliver a trilingual (`English`, `தமிழ்`, `हिन्दी`) custom 404 experience embedded inside a cohesive fictional institution microsite (**MERIDIAN Listening Station 07 · Southwest England, 51.40°N, 2.10°W, Est. 1979–1994**). Every unindexed shallow or nested path returns genuine **HTTP 404** and opens the **R-07A Solid-State Shortwave Receiver** console across `17.400 – 19.800 MHz` while keeping plain-language explanation, global sound controls (silent by default), and immediate return Home (`/`) un-gated at `t = 0`.

## 2. Core User Flows
1. **Lost Visitor (Immediate Exit):** Immediately reads HTTP 404 status banner, requested path, suggested working route, and clicks `← RETURN HOME (/)` at any time without waiting for 3D or arrival animations.
2. **Shortwave Operator (Manual):** Sweeps or drags the R-07A flywheel (or keyboard slider / steppers) across `17.400 – 19.800 MHz` toward the worn dial notch, narrows the 455 kHz crystal IF filter (`6 kHz` → `2.4 kHz` → `500 Hz`), tunes RF/AF gain without clipping overload, verifies the **RF Digital Twin (`6 stages` + live pre/post 256-pt Radix-2 FFT)** & **`CRC-16/CCITT`** frame check, and decodes the 5-stage intercept transcript + hidden sub-carrier annotation (`L-07`).
3. **Assisted / Express Visitor:** Switches to `ASSISTED` mode or clicks `[FIND CARRIER]` to auto-tune, lock, and recover the broadcast.
4. **Hardware Explorer (`RECEIVER ANATOMY`):** Scrolls through all 10 exploded Blender-authored `R-07A` solid-state subassemblies (engineering principle, modeled design spec, fault signature, lab bench check) or jumps directly from any stage card inside the RF Digital Twin.
5. **Scientific Microsite Visitor:** Explores `/`, `/observatory`, `/archive`, `/field-notes`, and `/research` featuring the interactive **NOAA IGRF-14 Degree-10 + Shue (1998) Magnetopause + Adaptive Boris Pusher 3D Lab** (with separated Near-Earth preview and `10–30 R_E` global domain).

## 3. Non-Negotiable Containment Gates
- Genuine HTTP `404` on shallow (`/meridian-missing-record`) and deeply nested (`/a/b/c/deeply/missing/route`) unknown paths + unknown dynamic slugs (`/archive/does-not-exist`, `/field-notes/does-not-exist`) via `dynamicParams = false`.
- Zero redirects to `/404` returning `200`.
- HTTP `200` for `/`, all valid pages, CSS, JS, fonts, `.glb` assets, and favicon.
- Silent global Web Audio by default with explicit header & console toggles, immediate mute, and tab-visibility suspension.
- Full keyboard accessibility, WCAG AA contrast (`>= 4.5:1`), `360px` mobile layout, and `prefers-reduced-motion: reduce`.
