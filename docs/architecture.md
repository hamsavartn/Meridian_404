# Architecture Specification — Project MERIDIAN (`FILE 04-A`)

## 1. Repository Layout
```
Error_404/
├── .github/
│   └── workflows/
│       └── ci.yml              # GitHub Actions CI (tsc, lint, unit tests, offline build, curl HTTP 200/404, Playwright)
├── LICENSE                     # Root MIT License
├── docs/                       # Engineering, disclosure, license matrix, QA & traceability docs
└── meridian/                   # Next.js 16 App Router application
    ├── assets-src/             # Blender builder (build_receiver.py), MIT/CC0 audio synth (compose_haunted_audio.py) & NOAA IGRF parser
    ├── public/
    │   ├── audio/              # 4 MIT/CC0 OGG audio assets (score + 3 shortwave station telemetry intercepts)
    │   ├── graphics/           # 6 original Station 07 SVG illustrations
    │   └── models/             # meridian-receiver-07a.glb (179.77 KB Meshopt compressed; 10 solid-state asm_* groups)
    ├── next.config.ts
    ├── vercel.json
    ├── playwright.config.ts
    ├── tests/                  # 4 test files (run-unit.mjs, unit.test.ts, meridian.spec.ts, visual.spec.ts)
    └── src/
        ├── app/                # App Router pages, fonts/ (self-hosted SIL OFL 1.1 WOFF2) & not-found.tsx (HTTP 404)
        ├── components/
        │   ├── archive/        # Client search & filter UI
        │   ├── charts/         # TelemetryChart interactive SVG plot
        │   ├── instruments/    # StationDiagram SVG schematic
        │   ├── meridian/       # Shared AudioEngine Web Audio synthesizer
        │   ├── nav/            # SiteNav, SoundToggleButton, LocaleSwitcher, SiteFooter
        │   ├── receiver/       # MeridianStation, ReceiverHeroBay, SignalChainTwin, SignalWaterfall, ReceiverAnatomyTab, TransmissionTimeline, LastBroadcastTranscript
        │   ├── three/          # Lazy-loaded Three.js/R3F GeoGlobe/GlobeScene & RadioReceiver3D
        │   └── views/          # HomeView, ObservatoryView, ResearchView, FieldNotesView
        ├── contexts/           # LocaleContext (EN/TA/HI) & StationAudioContext
        ├── data/               # Station constants, IGRF-14 Gauss tables, Natural Earth 110m coastlines, archive-records, field-notes
        ├── hooks/              # useReceiverState, useReducedMotion, useWebGLSupport
        ├── lib/                # urlParser, routeSuggestions, signalModel, dspEngine, magnetospherePhysics, anatomySpecs
        ├── locales/            # Static EN, தமிழ், हिन्दी dictionaries & type contracts
        └── types/              # Shared TypeScript interfaces
```

## 2. Receiver Recovery State Machine
```
[IDLE_STATIC] ─(SWEEP / TUNE / FIND_CARRIER)─▶ [SWEEPING / CARRIER_DETECTED / NEAR_LOCK]
      ▲                                                       │
      │ (RESET)                                      (TUNE <= ±0.045 MHz / LOCK)
      │                                                       ▼
      │                                                   [LOCKED]
      │                                                       │
      └─ [SECRET_REVEALED] ◀─(L-07)─ [TRANSMISSION_COMPLETE] ◀─(START_DECODE)─ [FRAGMENT_RECOVERED]
```

## 3. HTTP 404 Routing Architecture
- `src/app/not-found.tsx` handles every unmatched top-level and nested URL natively via Next.js App Router, emitting **HTTP 404** before streaming.
- Dynamic routes (`/archive/[slug]/page.tsx`, `/field-notes/[slug]/page.tsx`) pre-build known slugs with `generateStaticParams()` and use `dynamicParams = false` + `notFound()` when an unknown slug is requested.
- `vercel.json` contains zero rewrites or wildcard redirects that would mask 404 responses.
