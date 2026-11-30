# Agent Assignments & File Ownership Matrix (`FILE 04-A`)

| Role | Custom Agent File | Owned Paths | Verification Responsibility |
|---|---|---|---|
| **Project Orchestrator** | `.agents/agents/project-orchestrator.md` | `docs/task-ledger.md`, `docs/architecture.md`, `meridian/package.json` | Build, lint, integration gates |
| **Creative Director** | `.agents/agents/creative-director.md` | `docs/design-system.md`, `docs/research/design-inspiration.md` | `FILE 04-A` palette fidelity, visual critique |
| **Microsite Frontend Engineer** | `.agents/agents/microsite-frontend-engineer.md` | `src/app/page.tsx`, `src/app/observatory/`, `src/app/research/`, `src/components/nav/`, `src/components/views/`, `src/app/globals.css`, `src/app/layout.tsx` | Responsive layouts, navigation integrity |
| **Archive & Content Engineer** | `.agents/agents/archive-content-engineer.md` | `src/data/*`, `src/lib/*`, `src/locales/*`, `src/components/archive/*`, `src/app/archive/*`, `src/app/field-notes/*` | Trilingual EN/TA/HI parity, search, filters, slug 404 boundaries |
| **3D / WebGL Engineer** | `.agents/agents/webgl-3d-engineer.md` | `src/components/three/*`, `src/components/instruments/*`, `meridian/assets-src/*` | Blender GLB hierarchy, R3F DPR caps, ErrorBoundary, SVG fallbacks |
| **Motion & VFX Engineer** | `.agents/agents/motion-vfx-engineer.md` | `SignalWaterfall.tsx`, `SignalChainTwin.tsx`, `ReceiverAnatomyTab.tsx`, `LastBroadcastTranscript.tsx`, `TelemetryChart.tsx` | FFT trace accuracy, 850ms arrival choreography, reduced motion |
| **Sound Engineer** | `.agents/agents/sound-engineer.md` | `src/contexts/StationAudioContext.tsx`, `src/components/meridian/AudioEngine.ts`, `src/components/nav/SoundToggleButton.tsx` | Silent default, shared context, tab-hidden suspension |
| **HTTP 404 Infrastructure** | `.agents/agents/http-404-infrastructure-engineer.md` | `src/app/not-found.tsx`, `next.config.ts`, `vercel.json` | GET / HEAD HTTP 404 verification |
| **A11y & Performance** | `.agents/agents/a11y-performance-engineer.md` | `src/hooks/*`, `MeridianStation.tsx`, `ReceiverHeroBay.tsx` | WCAG 2.1 AA, WAI-ARIA `tablist` nav, 360px layout |
| **Red-Team Judge** | `.agents/agents/red-team-judge.md` | `docs/QA_REPORT.md` | Official `haX.baby` rubric scoring & containment audit |
