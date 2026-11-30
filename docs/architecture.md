# Architecture Specification — Project MERIDIAN (`FILE 04-A`)

## 1. Repository Layout
```
Error_404/
├── .agents/
│   ├── agents/                 # Specialized Antigravity agent definitions
│   ├── mcp_config.json         # Workspace MCP servers (no secrets)
│   └── skills/                 # 26 workspace skills (external + meridian-*)
├── docs/                       # Engineering, research, audit, and disclosure docs
└── meridian/                   # Next.js 16 App Router application
    ├── assets-src/             # Blender scripts (build_receiver.py) & NOAA IGRF parser
    ├── public/models/          # meridian-receiver-07a.glb (10 solid-state groups)
    ├── next.config.ts
    ├── vercel.json
    ├── playwright.config.ts
    ├── tests/
    └── src/
        ├── app/                # App Router pages + app/not-found.tsx (HTTP 404)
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
