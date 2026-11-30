# Design Inspiration & Comparative Analysis — Project MERIDIAN

**Researched:** 2026-11-30 IST  
**Target World:** FILE 04-A — Haunted ("The Last Transmission": `#12090c`, `#f1e6d6`, `#ff5c61`, `#9dff7a`)  
**Rule:** Inspiration informs materiality, motion pacing, and hierarchy. Zero visual or narrative cloning.

---

## 20+ Inspected References & Takeaways

### A. Tactile Instrumentation, Dials & Physical Mechanics
1. **Any Given Moment (Hoverstat.es feature)** — https://www.hoverstat.es/features/any-given-moment/ (https://www.anygivenmoment.co/)  
   - *Pattern:* Circular mechanical dial navigation with stepped tick feedback.  
   - *Relevant to MERIDIAN:* Directly inspires our `ReceiverHeroBay` vernier flywheel scale—rotating a physical detent mechanism rather than dragging a generic HTML slider.  
   - *Do NOT copy:* Luxury fashion photography layout.
2. **Record Player Simulation (Codrops Creative Hub)** — https://tympanus.net/codrops/hub/all/  
   - *Pattern:* Coupled physical platter rotation, tonearm geometry, and synthesized audio feedback.  
   - *Relevant to MERIDIAN:* Coupling tuning dial pointer + analog S-meter needle + Web Audio carrier lock telemetry so mechanical motion communicates real DSP state.  
   - *Do NOT copy:* Vinyl/turntable aesthetics.
3. **Three.js Oscilloscope (Waveform & Lissajous)** — https://threejsdemos.com/demos/audio/waveform  
   - *Pattern:* Zero-crossing triggered phosphor waveform with persistence trail and subtle bloom over dark calibration graticule.  
   - *Relevant to MERIDIAN:* Elevating `SignalWaterfall.tsx` from synthetic strokes to 256-pt Radix-2 FFT waterfall traces + real time-domain demodulator persistence.  
   - *Do NOT copy:* Standalone music-visualizer framing without diagnostic context.
4. **XK Studio (Hoverstat.es feature)** — https://www.hoverstat.es/features/xk-studio/ (https://xk.studio/)  
   - *Pattern:* Timeline navigation baked directly into live playtime readouts.  
   - *Relevant to MERIDIAN:* Binding 5-stage transmission decode percentages directly to S-meter needle movement and carrier strength.  
   - *Do NOT copy:* Full-bleed commercial video reel presentation.
5. **Lafour (Hoverstat.es feature)** — https://www.hoverstat.es/features/lafour/ (https://lafour.com/)  
   - *Pattern:* Micro-timestamps and timeline tracks baked authentically into the UI chrome.  
   - *Relevant to MERIDIAN:* System clock (`1994-03-12 02:41:07 UTC`), accession IDs, and tape index markers embedded in machine bezels.  
   - *Do NOT copy:* Editorial fashion slideshow layout.

### B. Archival Structures, Scientific Systems & Museum Exhibits
6. **Simon Denny Portfolio (Hoverstat.es feature)** — https://www.hoverstat.es/features/simon-denny/ (https://simondenny.net/)  
   - *Pattern:* Node-based multi-column archival list view and investigative exhibit structure.  
   - *Relevant to MERIDIAN:* Informing `/archive` and `/observatory` multi-column specification tables and cross-referenced accession links.  
   - *Do NOT copy:* Light exhibition gallery white-cube palette.
7. **Andrew Trousdale (Hoverstat.es feature)** — https://www.hoverstat.es/features/andrew-trousdale/ (https://andrewtrousdale.com/)  
   - *Pattern:* Hybrid node-and-text archival explorer uncovering hidden cross-connections.  
   - *Relevant to MERIDIAN:* Connecting broken-route recovery records, field notes, and archive entries into one coherent narrative graph.  
   - *Do NOT copy:* Floating white-space graph canvas.
8. **Lowell Observatory Public Astronomical Research Center** — https://firstmonday.org/ojs/index.php/fm/article/view/1051/971  
   - *Pattern:* Institutional scientific telemetry portal connecting physical observatory instruments to public observation catalogs.  
   - *Relevant to MERIDIAN:* Authenticating the institutional tone of MERIDIAN's `/observatory` and `/research` routes (station coordinates, instrument calibration history).  
   - *Do NOT copy:* Academic PDF/journal column layout.
9. **Science Explorer (SciXplorer)** — https://scixplorer.org/  
   - *Pattern:* Structured scientific catalog filtering across dates, categories, and instrument classifications.  
   - *Relevant to MERIDIAN:* Search + multi-facet classification/year filtering in `/archive`.  
   - *Do NOT copy:* Generic light-mode search portal styling.
10. **Tiger Dingsun (Hoverstat.es feature)** — https://www.hoverstat.es/features/tiger-dingsun/ (https://tiger.exposed/)  
    - *Pattern:* Transitioning from scattered archival fragments into an orderly, legible index.  
    - *Relevant to MERIDIAN:* The core narrative arc of Layer 1 (scattered broken path) -> Layer 3 (structured reconstructed geomagnetic log).  
    - *Do NOT copy:* Bright pastel pop-art visual collage.

### C. WebGL, Shaders, CRT Materiality & 3D Simulations
11. **Brice Deguigne '26 3D Portfolio (Codrops)** — https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/  
    - *Pattern:* Simulation-built 3D scene combining baked-style lighting feel, wireframe structural reveals, and restrained environmental atmosphere.  
    - *Relevant to MERIDIAN:* Combining procedural Three.js hardware + wireframe dipole field lines with warm amber key lighting.  
    - *Do NOT copy:* Particle rain or developer portfolio copy.
12. **Risograph Grain Light Effect in Three.js (Codrops)** — https://tympanus.net/codrops/2022/03/07/creating-a-risograph-grain-light-effect-in-three-js/  
    - *Pattern:* Physically motivated grain and light response layered over 3D shading.  
    - *Relevant to MERIDIAN:* Subtle phosphor noise and material depth on the CRT bezel and globe surface without hurting legibility.  
    - *Do NOT copy:* Heavy noisy dithering across body copy.
13. **Animated Displaced Sphere with Custom Shader (Codrops)** — https://tympanus.net/codrops/2024/07/09/creating-an-animated-displaced-sphere-with-a-custom-three-js-material/  
    - *Pattern:* Declarative React Three Fiber sphere + lighting + OrbitControls composition.  
    - *Relevant to MERIDIAN:* Structuring `GlobeScene.tsx` cleanly inside R3F `<Canvas dpr={[1, 1.5]}>` with disposal awareness.  
    - *Do NOT copy:* High-subdivision iridescent blob aesthetic.
14. **Dissolve Effect with Shaders & Particles (Codrops)** — https://tympanus.net/codrops/2025/02/17/implementing-a-dissolve-effect-with-shaders-and-particles-in-three-js/  
    - *Pattern:* Threshold-based progressive particle/signal reveal.  
    - *Relevant to MERIDIAN:* Progressive sector-by-sector illumination and fragment reconstruction during `SCANNING` and `RECOVERING`.  
    - *Do NOT copy:* Heavy additive bloom explosions.
15. **Interactive Lines (`webgl_interactive_lines` — Three.js Examples)** — https://threejs.org/examples/  
    - *Pattern:* Raycasted 3D curves and interactive spatial markers.  
    - *Relevant to MERIDIAN:* Interactive geomagnetic dipole arcs and clickable station markers on the 3D globe.  
    - *Do NOT copy:* Unstyled debug wireframe axes.
16. **Dashed Lines (`webgl_lines_dashed` — Three.js Examples)** — https://threejs.org/examples/  
    - *Pattern:* Animated dashed vector trajectories conveying directional flux flow.  
    - *Relevant to MERIDIAN:* Subtle magnetic flux circulation around Earth's tilted dipole axis in `GlobeScene.tsx`.  
    - *Do NOT copy:* Neon rainbow palette.
17. **ASCII Logo in Three.js (Codrops Creative Hub)** — https://tympanus.net/codrops/hub/tag/three-js/  
    - *Pattern:* Bridging classic monospace character art with live 3D WebGL geometry.  
    - *Relevant to MERIDIAN:* Pairing crisp `Share Tech Mono` CRT readouts with 3D hardware depth.  
    - *Do NOT copy:* Full-screen ASCII post-processing filter that hurts readability.
18. **Breaking the Frame: Real-Time Datamosh Effect (Codrops)** — https://tympanus.net/codrops/2026/09/02/breaking-the-frame-building-a-real-time-datamosh-effect-with-three-js/  
    - *Pattern:* Framebuffer history persistence and transient visual interference that snaps back clean upon refresh.  
    - *Relevant to MERIDIAN:* Brief interference only during state anomalies (`SCANNING`/misalignment), snapping decisively clear on signal lock (`SUCCESS`).  
    - *Do NOT copy:* Continuous heavy glitching.

### D. Typography, Editorial Restraint & Motion Feel
19. **Soft Labor (Hoverstat.es feature)** — https://www.hoverstat.es/features/soft-labor/ (https://www.softlabor.biz/)  
    - *Pattern:* Typography shifting from blurred/defocused to razor-sharp upon user engagement.  
    - *Relevant to MERIDIAN:* Metaphor for misaligned tape signal sharpening into a crystal-clear archival record when calibrated.  
    - *Do NOT copy:* Light editorial magazine canvas.
20. **Adrien Quéchon 2026 Website (Awwwards Nominee)** — https://www.awwwards.com/sites/adrien-quechon-2026-website  
    - *Pattern:* Dark-mode WebGL loader choreography transitioning seamlessly into interactive UI without hiding core navigation.  
    - *Relevant to MERIDIAN:* Fast CRT power-on arrival choreography (`<= 1.2s`) where error message and Home escape remain immediately visible and accessible.  
    - *Do NOT copy:* Blocking full-screen preloader curtains.
21. **Oculus II: Immersive 3D Weather Station (FreeFrontend Three.js Showcase)** — https://freefrontend.com/three-js/  
    - *Pattern:* Environmental monitoring station rendered as an atmospheric 3D instrument with telemetry readouts.  
    - *Relevant to MERIDIAN:* Combining an environmental/geophysical 3D instrument with grounded scientific units (`nT`, declination, inclination) while explicitly disclosing simulated data.  
    - *Do NOT copy:* Glassmorphic blue/cyan weather widgets.
22. **Interactive 3D Workspace Diorama (FreeFrontend Three.js Showcase)** — https://freefrontend.com/three-js/  
    - *Pattern:* Self-contained tabletop/bench hardware scene with warm directional contrast and clean OrbitControls bounds.  
    - *Relevant to MERIDIAN:* Framing our optional 3D Tape Transport viewport + physical workstation bezel as one cohesive bench instrument.  
    - *Do NOT copy:* Cozy pastel room lighting.
