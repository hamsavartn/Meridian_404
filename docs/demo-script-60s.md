# MERIDIAN — 60-Second Hackathon Demo Script (`FILE 04-A`)

**Format:** Screen capture / live judge walkthrough (`1440×900` recommended)

- **[0:00 – 0:12] Institutional Grounding & Magnetosphere Lab (`/`)**  
  Show the MERIDIAN Listening Station 07 homepage in the official blackout burgundy palette (`#12090c`, `#f1e6d6`, `#ff5c61`, `#9dff7a`), pointing out the live **EN / தமிழ் / हिन्दी** trilingual selector in the navbar, the NOAA IGRF-14 Degree-10 metrics strip (`1979: 47,811 nT`, `1994: 48,034 nT`), and the compact 3D Magnetosphere Globe with Natural Earth `110m` coastlines.
- **[0:12 – 0:22] Genuine HTTP 404 Entry & Live Trilingual Switch (`/archive/field-data/sector-404`)**  
  Navigate directly to `/archive/field-data/sector-404` (`GET` & `HEAD` return genuine `HTTP 404` with zero redirect). Point out the un-gated `"HTTP 404 · STATION OFF AIR"` banner, requested path badge, immediate `← RETURN HOME (/)` button, and click **`தமிழ்`** then **`हिन्दी`** then **`EN`** to demonstrate instant script switching without losing HTTP 404 state.
- **[0:22 – 0:38] Tactile 3D R-07A Solid-State Tuning & Signal Cleanup (`SIGNAL TUNING` Tab)**  
  Click `REAR` / `FOCUS BAY` / `FRONT` presets to inspect the Blender-authored **R-07A solid-state shortwave receiver**. Optionally toggle `SOUND: OFF` in the header to enable Web Audio static/carrier heterodyne cues, select `NARROW 500 Hz` crystal IF filter to suppress adjacent interference in the continuous Radix-2 FFT waterfall, optionally align `[ALIGN LOOP NULL]` (`±3° FIX`), sweep/step across the worn dial notch until the S-meter swings right (`CARRIER LOCKED`), and click `[DECODE BROADCAST]`.
- **[0:38 – 0:50] 10-Stage Scroll-Driven Exploded Receiver Anatomy (`RECEIVER ANATOMY` Tab)**  
  Open the **`RECEIVER ANATOMY`** tab. Smooth-scroll via Lenis or step through stages 1–10 (`NEXT COMPONENT` / `ISOLATE PART` / `REASSEMBLE RECEIVER`) as **GSAP `ScrollTrigger`** lifts the blackout steel cover, slides the brushed faceplate forward, and separates JFET RF shield cans, air-variable capacitor vanes, PLL mixer toroids, `455 kHz` crystal filters, BFO/AGC PCB, Class-AB speaker amp, and mains transformer in pinned 3D cutaway.
- **[0:50 – 1:00] Final Transmission & NOAA IGRF-14 Physics Lab (`FINAL TRANSMISSION` + `/research`)**  
  Inspect the 5-stage intercept timeline and reveal the hidden beacon pattern (`"L-07 // Watching in quiet. The road home is open at /."`), hop to `/research` to adjust `P_sw`, IMF `Bz`, `RK4 FIELD LINES`, `SHUE MAGNETOPAUSE`, and inspect clicked Boris particles (`e⁻`/`p⁺`) or Earth surface `B⃗`, then click `← RETURN HOME (/)` (confirming audio teardown).
