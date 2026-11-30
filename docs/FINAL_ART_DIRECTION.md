# Final Art Direction & Screen Composition Specification — Project MERIDIAN (`FILE 04-A`)

**Selected World:** `FILE 04-A — Haunted: The Last Transmission`  
**Institutional Identity:** MERIDIAN Coastal Signal & Geomagnetic Listening Station 07 (Southwest England, `51.40°N, 2.10°W` · Est. `1979`, Stand-Down `1994`, Fictional).

---

## 1. Non-Negotiable Palette & Materiality

| Token | Hex | Contrast vs `#12090c` | Material / Component Usage |
|---|---|---|---|
| **Blackout cabinet** | `#12090c` | Backdrop | Crinkled powder-coated receiver cabinet, deep page backdrop |
| **Station lettering** | `#f1e6d6` | `14.9:1` (AAA) | Primary bone-white typography, engraved frequency glass markings |
| **Recording ink** | `#ff5c61` | `6.3:1` (AA) | `RECORD` LED, worn notch arrow, HTTP 404 markers, clipping warnings, `p⁺` protons |
| **Tuning phosphor** | `#9dff7a` | `15.1:1` (AAA) | Carrier lock indicator, Home CTA, post-IF crystal spectrum trace, `e⁻` electrons |
| **Secondary bone** | `#d4c3b3` / `#e0d1bf` | `10.8:1+` (AAA) | Axis legends, sub-labels, field journal excerpts |
| **Hardware hairline** | `#4b3238` | `1.8:1` | Structural borders & bezels ONLY (never body text) |

- **No amber DOS fallback (`FILE 04-C`), no neon blur halos, no purple/cyan gradients, no magnetic tape reels as hero.**
- **Typography:** `Space Grotesk` (institutional headers), `Share Tech Mono` (dial readouts/coordinates), `Noto Sans Tamil` (தமிழ்), `Noto Sans Devanagari` (हिन्दी), capped `<= 72ch` prose width.

---

## 2. Homepage Composition (`/` · Desktop `1440px` & Mobile `360px`)

- **Masthead (`SiteNav`):** Single sticky top bar with `MERIDIAN`, routes (`Home`, `Observatory`, `Archive`, `Research`, `Field Notes`), global **`SOUND: OFF/ON`** toggle with localized helper text (`Sound is off until enabled`), and **`EN | தமிழ் | हिन्दी`** selector — both sound and locale remain visible in first paint at `1440×900` AND `360×800` (never hidden inside hamburger drawer).
- **1440px Desktop Hero:** Deliberate 12-column `items-start` grid:
  - **Left Column (`col-span-6`):** Station status badge, bold `MERIDIAN LISTENING STATION 07` headline, grounded story lead, dual CTAs (`SEARCH SIGNAL ARCHIVE →`, `MAGNETOSPHERE LAB`), and a compact 3-datum Station Watch Telemetry footer strip aligning left/right column weights cleanly.
  - **Right Column (`col-span-6`):** `GeoGlobe` `mode="preview"` (`h-[410px]` desktop / `h-[340px]` mobile portrait-balanced square frame, `showInspector={false}`), camera framed cleanly on Earth (`50–65%` viewport height centered), Natural Earth `110m` coastlines, epoch dipole shells, and clean `OPEN MAGNETOSPHERE LAB →` footer.
- **Lower Homepage Sections:** 4 NOAA IGRF-14 metrics (`47,811 nT` / `48,034 nT`), Featured Observation, 3 Station Field Dispatches, Unlisted Frequency 404 launchpad, `SiteFooter`.
- **360px Mobile Stack:** Compact single-row nav with visible `SOUND: OFF` pill (`top < 60px`), legible hero typography, zero horizontal overflow, full-width square/portrait globe stage with touch controls.

---

## 3. HTTP 404 Experience Composition (`/any-unlisted-path`)

- **First Screen Header (Immediate at `t = 0`, Zero CLS):**
  - Left: `RED_STANDBY` / `PHOSPHOR_LOCK` indicator, `MERIDIAN LISTENING STATION 07 · THE LAST TRANSMISSION`, plain `"HTTP 404 · STATION OFF AIR — Page not found..."` explanation.
  - Right: Visible shared `SoundToggleButton` (`Sound is off until enabled`), `LocaleSwitcher`, sanitized `PATH` chip, **`FIND CARRIER`** quick-assist affordance OR immediate deck proximity, and high-contrast **`← RETURN HOME (/)`** button usable with zero history in a fresh tab.
- **Restrained 850ms Carrier Acquisition Reveal:**
  - Non-blocking, zero-CLS inside the receiver viewport glass (`pointer-events: none` sweep beam + subtle standby badge with crisp `Skip` control cleanly inside the upper bay status row). Bypasses instantly under `prefers-reduced-motion: reduce`.
- **Three WAI-ARIA Tabs (`ArrowLeft` / `ArrowRight` / `Home` / `End`):**
  1. `SIGNAL TUNING` — Hero `R-07A` 3D chassis (`FRONT` / `SIDE` / `REAR` / `FOCUS BAY` presets, zero edge clipping), unified controls, 6-stage `FOLLOW THE SIGNAL` RF Digital Twin (`← PREV / NEXT →` + live FFT & waveform visuals), live FFT waterfall + 5-stage decode timeline.
  2. `RECEIVER ANATOMY` — Sticky full-height 3D chassis starting assembled at scroll top and smoothly exploding all `10` physical subassemblies inside unclipped frame bounds through mid and full scroll, reversing smoothly upward, paired with interactive stage rail, `ISOLATE PART`, keyboard controls, and 4 technical specs per stage.
  3. `FINAL TRANSMISSION` — Full Radix-2 FFT waterfall, 5-stage intercept timeline, Night-Watch Operator Log, verified `CRC-16/CCITT` Station Dossier, hidden `L-07` sub-carrier cadence + accessible reveal, route suggestion (`It knows the way back`), and permanent `← RETURN HOME (/)`.
