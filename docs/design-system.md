# Design System Specification — FILE 04-A Haunted ("The Last Transmission")

## 1. Color Tokens & Verified Contrast
| Token | Hex | Contrast vs `#12090c` | Permitted Usage |
|---|---|---|---|
| `cabinet-blackout` | `#12090c` | — | Official blackout receiver cabinet backdrop |
| `cabinet-surface` | `#1b0e13` | — | Instrument bay panels & archival surface cards |
| `cabinet-recessed` | `#0c0508` / `#090406` | — | Recessed meters, canvas viewports & FFT waterfall interior |
| `bone-lettering` | `#f1e6d6` | `~14.9:1` (AAA) | Official station lettering, dial scale & primary prose |
| `dial-warm` | `#e0d1bf` | `~12.4:1` (AAA) | Secondary narrative copy & margin excerpts |
| `bone-muted` | `#d4c3b3` | `~10.8:1` (AAA) | Metadata labels, axis annotations & timestamps |
| `tuning-phosphor` | `#9dff7a` | `~15.1:1` (AAA) | Carrier lock indicators, Home CTA, post-IF trace & `e⁻` glyphs |
| `recording-ink` | `#ff5c61` | `~6.3:1` (AA) | Recording LEDs, worn notch, overload warnings, HTTP 404 badges & `p⁺` glyphs |
| `cabinet-ridge` | `#4b3238` | `~1.8:1` | **Hardware borders, dividers & hairline rules ONLY (never for text)** |

## 2. Typography
- **Headings / Masthead:** `Space Grotesk` (`500`, `700`), uppercase institutional tracking.
- **Telemetry / Scales / Readouts:** `Share Tech Mono` (`400`, `700`), tabular monospace readouts.
- **Line Measure:** Narrative & log prose constrained via `max-w-[72ch]` (`<= 72ch`).

## 3. Accessibility & Interaction Rules
- Minimum `44px` height on all primary buttons, navigation links, and mobile targets (`36px+` secondary toggles).
- Distinct `:focus-visible` `2px` `#9dff7a` (`tuning-phosphor`) ring on every interactive control.
- Zero ambient neon `box-shadow` glow (`[dark-glow]` clean dark shadows only).
- WAI-ARIA `tablist` roving `tabIndex`, `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation across `SIGNAL TUNING`, `RECEIVER ANATOMY`, and `FINAL TRANSMISSION`.
- `prefers-reduced-motion: reduce` stops decorative animation loops, bypasses arrival sweeps cleanly, and resolves carrier decode immediately.
