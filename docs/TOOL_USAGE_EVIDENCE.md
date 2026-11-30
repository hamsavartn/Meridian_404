# Tool, MCP & Skill Usage Evidence Ledger — Project MERIDIAN (`V3`)

**Audit Window:** 2026-11-30 IST  
**Purpose:** Ground truth log recording actual live MCP calls, web/CLI queries, and installed skills read and applied (strictly separating live tool responses from mid-session harness cancellations).

---

## 1. Live Antigravity MCP Calls Executed

| MCP Server | Tool Called | Parameters / Purpose | Actual Result Observed | Timestamp (IST) |
|---|---|---|---|---|
| `context7` | `resolve-library-id` | Resolved `GSAP`, `Lenis`, `shadcn/ui` | Returned authoritative IDs: `/greensock/react`, `/websites/gsap`, `/darkroomengineering/lenis`, `/shadcn-ui/ui`, `/websites/ui_shadcn`. | `15:05–15:06` |
| `motion` | `search-motion-docs` | `platform: "react"`, `searchTerm: "AnimatePresence useReducedMotion"` | Returned live Motion codex result (`MotionScore S`, Radix controlled state pattern, `motion/react` vs `framer-motion` notes). | `15:05–15:06` |
| `sequential-thinking` | `sequentialthinking` | `thoughtNumber: 1` (GSAP ScrollTrigger vs Lenis single-RAF vs Framer Motion ownership) | Returned `{ thoughtNumber: 1, totalThoughts: 3, nextThoughtNeeded: true }` locking architecture before package install. | `15:05–15:06` |
| `firecrawl` | `firecrawl_scrape` | Live scrape of `https://hax.baby/hack404/problem` (`maxAge: 0`) | Returned `statusCode: 200` full brief (`steps/2807/output.txt`) verifying FILE 04-A tokens (`#12090c`, `#f1e6d6`, `#ff5c61`, `#9dff7a`), rubric (`30/20/20/15/15`), and `17:17 IST` cutoff. | `15:05–15:06` |
| `firecrawl` | `firecrawl_search` | Query: `GSAP ScrollTrigger Lenis React 19 single RAF integration` | Returned 5 references confirming `gsap.ticker.add((t) => lenis.raf(t * 1000))` + `gsap.ticker.lagSmoothing(0)`. | `15:05–15:06` |
| `next-devtools` | `nextjs_index` | Attached to running Next.js `16.4.6` server on `port: 3000` | Returned `{ success: true, count: 1, toolCount: 9 }` (`get_routes`, `get_compilation_issues`, `get_errors`, `get_logs`, `get_page_metadata`, `compile_route`, etc.). | `15:05–15:06` |
| `chrome-devtools`, `playwright`, `github`, `context7 (query-docs)` | `list_pages`, `browser_navigate`, `search_repositories`, `query-docs` | Batch 2 live calls queued at `15:11 IST` | Interrupted by IDE runtime server restart during V3; subsequently **re-verified live** in the Haunted Addendum pass cleanly (`context7 query-docs`, `motion search-motion-docs`, `sequentialthinking`, `shadcn get_project_registries`, `chrome-devtools` navigation/evaluate/console checks, `playwright` live navigation, `next-devtools` `get_compilation_issues`/`get_errors`). **`github` MCP returned `Authentication Failed: Bad credentials`** (documented honestly). | `15:11–18:20` |

---

## 2. Live CLI & Web Tool Verification

- **`npx shadcn@latest` (`4.23.1`):** Verified `shadcn mcp --help` and fetched real Tailwind v4 registry schemas for `@shadcn/tabs` & `@shadcn/slider` (`radix-ui` unified import pattern). Added official `shadcn` MCP entry to `.agents/mcp_config.json`.
- **`impeccable` CLI (`impeccable.cmd --help`):** Confirmed operational locally (`IMPECCABLE_EXIT=0`, exposes `detect [file-or-dir-or-url]`, `context`, `taste`, `foundations`).
- **`npx vercel whoami`:** Confirmed `Logged out.` (`VERCEL_EXIT=1`) — recorded honestly as auth-blocked for live hosting until user runs `vercel login`.
- **`search_web`:** Verified `DavidHDev/react-bits` license (`MIT + Commons Clause License Condition v1.0`, `Copyright (c) 2026 David Haz`) and GSAP `@gsap/react` (`useGSAP`) + `lenis/react` (`ReactLenis root autoRaf={false}`) + `gsap.ticker` single-RAF cleanup snippet.

---

## 3. Workspace Skills Read & Applied (`>= 26` Audited)

| Skill Name | Read In Session | Key Concrete Application to MERIDIAN |
|---|---|---|
| `impeccable` (`SKILL.md`, `craft-floor.md`, `audit.md`, `critique.md`) | Yes (`14:52`, `14:56`) | Caught 4-card Home KPI cookie-cutter pattern, green accent left-bars on `/research`, bare black canvas containers, and browser scrollbar/selection/tabular-nums polish targets; prepares `impeccable detect` verification. |
| `vercel-react-best-practices` + `vercel-composition-patterns` | Yes (`14:53`) | Enforcing primitive effect dependencies (fixing `SignalWaterfall` RAF wipe bug cleanly with `stateRef`), React 19 clean ref forwarding, dynamic WebGL lazy boundaries. |
| `web-design-guidelines` (`SKILL.md`, `command.md`) | Yes (`14:53`, `14:56`) | Enforces explicit `width`/`height` on new `public/graphics/` SVGs, `focus-visible`, `tabular-nums`, keyboard slider/dial alternatives, and `color-scheme: dark`. |
| `animate` (`SKILL.md`, `react.md`) + `css-spring` + `docs` | Yes (`14:53`, `14:56`) | Guided keeping `framer-motion@14.14.0` consistently for UI transitions & Radix `asChild` integration while keeping Motion off 3D GSAP transforms. |
| `next-bundle-optimizer` + `next-dev-loop` | Yes (`14:53`) | Highlighted `.next` isolation pitfall (`-p 3099` vs dev port `3000`) during build + E2E runs and dynamic Three.js chunking. |
| `playwright-cli` + `deploy-to-vercel` + `retrieving-developer-knowledge` | Yes (`14:53–14:54`) | Guided Playwright session hygiene and read-only `vercel whoami` state verification. |
| All 14 `meridian-*` project skills | Yes (`14:52–14:53`) | Audited line-by-line; remediated 7 stale `FILE 04-C` / tape-spool skills + `webgl-3d-engineer.md` to match `FILE 04-A` R-07A & GSAP/Lenis standards cleanly. |
