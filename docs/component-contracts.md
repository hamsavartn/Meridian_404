# Shared Component Contracts — Project MERIDIAN (`FILE 04-A`)

1. **Core Types (`src/types/meridian.ts`):**
   - `ReceiverPhase`: `'IDLE_STATIC' | 'CARRIER_DETECTED' | 'SWEEPING' | 'NEAR_LOCK' | 'LOCKED' | 'FRAGMENT_RECOVERED' | 'TRANSMISSION_COMPLETE' | 'SECRET_REVEALED'`
   - `DifficultyMode`: `'ASSISTED' | 'STANDARD' | 'EXPERT'`
   - `TransmissionRecord`: deterministic `MRO-404-XXXXXXXXXX` accession, sanitized `decodedSlug`, target frequency inside `17.400–19.800 MHz`, `targetMode`, operator notes, `secretCadence` / `secretDecoded`, and verified real-route `suggestion`.
2. **State Machine (`src/hooks/useReceiverState.ts`):**
   - `useReceiverState(pathname: string, reducedMotion?: boolean)` returns `{ state, dispatch, triggerFindCarrier, isLocked }`.
   - Complex-baseband DSP telemetry (`src/lib/dspEngine.ts` + `src/lib/signalModel.ts`): runs `FS = 24 kHz`, 256-pt Radix-2 FFT + Hamming window, FIR IF selectivity filters (`6 kHz` / `2.4 kHz` / `500 Hz`), AGC loop, RF overload soft-clipping, and `CRC-16/CCITT` (`0x1021`) verification.
3. **3D Components (`src/components/three/`):**
   - `GeoGlobe`: lazy-loads `GlobeScene` client-side only (`ssr: false`) inside `WebGLErrorBoundary` with SVG `GlobeFallback`, supporting `mode="preview"` (Home near-Earth inset) and `mode="lab"` (physical `10–30 R_E` NOAA IGRF-14 + Shue 1998 + Boris Lab).
   - `RadioReceiver3D`: loads Blender-authored `/models/meridian-receiver-07a.glb` with 10 named `asm_*` groups, `7` dynamic `dyn_*` parts, camera presets, scroll/stage explode controls, and SVG schematic fallbacks inside `ReceiverHeroBay` and `ReceiverAnatomyTab`.
4. **Global Shared Audio Controller (`src/contexts/StationAudioContext.tsx` & `src/components/meridian/AudioEngine.ts`):**
   - `StationAudioProvider` mounts once in root `layout.tsx`, starting `'disposed'` with zero pre-gesture `AudioContext`.
   - Exposed across header (`SoundToggleButton`) and 404 receiver deck (`ReceiverHeroBay`), adapting smoothly between `'home'` standby and `'receiver'` telemetry, and muting immediately without auto-resuming on `document.hidden`.
