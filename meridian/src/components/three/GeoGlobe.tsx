'use client';

import React, { useState, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  OBSERVATORY_MARKERS,
  type GlobeCameraPreset,
  type MagnetosphereTelemetrySample,
} from './GlobeScene';
import { useWebGLSupport } from '@/hooks/useWebGLSupport';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useLocale } from '@/contexts/LocaleContext';
import type { HistoricalEpoch } from '@/lib/magnetospherePhysics';

const GlobeScene = dynamic(() => import('./GlobeScene'), {
  ssr: false,
  loading: () => <GlobeFallback caption="IGRF-14 + RK4 + BORIS PUSHER (LOADING)" />,
});

class WebGLErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function GlobeFallback({ caption }: { caption: string }) {
  return (
    <div className="w-full h-full flex items-center justify-center bg-[#0b0507]">
      <svg
        viewBox="0 0 420 340"
        className="w-full h-full"
        aria-label={caption}
        role="img"
      >
        <rect width="420" height="340" fill="#0b0507" />
        {/* Shue et al. (1998) Empirical Magnetopause Bow Profile */}
        <path
          d="M 380 28 C 195 28 195 312 380 312"
          fill="none"
          stroke="#9dff7a"
          strokeWidth="1.2"
          strokeDasharray="4 4"
          opacity="0.65"
        />
        <circle cx="210" cy="170" r="95" fill="#180d12" stroke="#4b3238" strokeWidth="1.5" />
        {/* Exact footpoint-terminated IGRF-14 RK4 field arcs */}
        <path d="M 155 112 C 70 80 70 260 155 228" fill="none" stroke="#f1e6d6" strokeWidth="1" opacity="0.65" />
        <path d="M 265 112 C 350 80 350 260 265 228" fill="none" stroke="#f1e6d6" strokeWidth="1" opacity="0.65" />
        <circle cx="212" cy="126" r="4.5" fill="#ff5c61" />
        <text x="224" y="128" fill="#f1e6d6" fontSize="11" fontFamily="monospace">
          MRO-07 · 51.40°N, 2.10°W
        </text>
        <text x="16" y="324" fill="#d4c3b3" fontSize="11" fontFamily="monospace">
          {caption}
        </text>
      </svg>
    </div>
  );
}

interface GeoGlobeProps {
  className?: string;
  reducedMotion?: boolean;
  showInspector?: boolean;
  compact?: boolean;
  mode?: 'preview' | 'lab';
}

export function GeoGlobe({
  className = '',
  reducedMotion: reducedMotionProp,
  showInspector = true,
  compact = false,
  mode,
}: GeoGlobeProps) {
  const { dict } = useLocale();
  const webglSupported = useWebGLSupport();
  const osReducedMotion = useReducedMotion();
  const reducedMotion = reducedMotionProp ?? osReducedMotion;

  const resolvedMode: 'preview' | 'lab' = mode ?? (compact ? 'preview' : 'lab');
  const isPreview = resolvedMode === 'preview';
  const effectiveShowInspector = showInspector && !isPreview;

  const [selectedId, setSelectedId] = useState<string>('station-07');
  const [paused, setPaused] = useState<boolean>(false);
  const [isInView, setIsInView] = useState<boolean>(true);

  const [earthRotating, setEarthRotating] = useState<boolean>(true);
  const [showFieldLines, setShowFieldLines] = useState<boolean>(true);
  const [showTrails, setShowTrails] = useState<boolean>(true);
  const [showMagnetopause, setShowMagnetopause] = useState<boolean>(true);
  const [simSpeed, setSimSpeed] = useState<number>(1.0);
  const [epoch, setEpoch] = useState<HistoricalEpoch>(1994);
  const [viewPreset, setViewPreset] = useState<GlobeCameraPreset>(isPreview ? 'default' : 'global');

  const [solarWindPressure, setSolarWindPressure] = useState<number>(2.0);
  const [imfBzNT, setImfBzNT] = useState<number>(-4);
  const [speciesFilter, setSpeciesFilter] = useState<'all' | 'electron' | 'proton'>('all');
  const [pitchAngleDeg, setPitchAngleDeg] = useState<number>(58);
  const [particleCount, setParticleCount] = useState<number>(compact ? 24 : 48);
  const [probeMode, setProbeMode] = useState<'equator' | 'polar' | 'station' | 'surface'>('station');
  const [customSurfacePoint, setCustomSurfacePoint] = useState<{ lat: number; lon: number } | null>(null);
  const [inspectedParticleIdx, setInspectedParticleIdx] = useState<number | null>(null);
  const [resetCamCount, setResetCamCount] = useState<number>(0);

  const [liveSample, setLiveSample] = useState<MagnetosphereTelemetrySample>({
    probeBNT: 48034,
    probeVectorNt: { bx: 18942, by: -1652, bz: 44110 },
    shueParams: { r0Re: 10.65, alpha: 0.59, displayStandOffRe: 10.65 },
    diag: null,
    selectedParticleId: 0,
    selectedParticleSpecies: 'electron',
  });

  const rootRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting), {
      threshold: 0.05,
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const selected = OBSERVATORY_MARKERS.find((m) => m.id === selectedId) ?? OBSERVATORY_MARKERS[0];

  return (
    <div
      ref={rootRef}
      className={`relative flex flex-col overflow-hidden rounded-sm border border-cabinet-ridge bg-[#0b0507] ${className}`}
    >
      {/* Top Instrument Bezel Header (Keeps WebGL Viewport Clear of Overlaid Chrome) */}
      <div className="border-b border-cabinet-ridge/80 bg-[#0e0609] px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-20">
        <span className="font-mono text-xs font-bold text-bone-lettering">
          {dict.globe.modelBanner} ({epoch}.0)
        </span>
        {webglSupported && !reducedMotion && (
          <div className="flex flex-wrap items-center gap-1.5">
            {!isPreview && (
              <>
                {(
                  [
                    ['near-earth', dict.globe.viewNearEarth],
                    ['global', dict.globe.viewGlobal],
                    ['equatorial', dict.globe.viewEquatorial],
                    ['polar', dict.globe.viewPolar],
                    ['tail', dict.globe.viewTail],
                  ] as const
                ).map(([presetKey, label]) => (
                  <button
                    key={presetKey}
                    type="button"
                    onClick={() => setViewPreset(presetKey)}
                    aria-pressed={viewPreset === presetKey}
                    className={`min-h-[36px] font-mono text-xs px-2 py-1 rounded-[2px] border focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
                      viewPreset === presetKey
                        ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor font-bold'
                        : 'bg-[#0c0508] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setViewPreset(isPreview ? 'default' : 'global');
                setResetCamCount((c) => c + 1);
              }}
              className="min-h-[36px] font-mono text-xs px-2.5 py-1 rounded-[2px] bg-[#0c0508] border border-cabinet-ridge text-bone-muted hover:text-bone-lettering focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
            >
              {dict.globe.resetView}
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="min-h-[36px] font-mono text-xs px-2.5 py-1 rounded-[2px] bg-[#0c0508] border border-cabinet-ridge text-bone-lettering hover:border-tuning-phosphor focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
              aria-pressed={paused}
            >
              {paused ? dict.globe.resumeLab : dict.globe.pauseLab}
            </button>
          </div>
        )}
      </div>

      {/* Interactive 3D Magnetosphere Viewport (~465px hero stage on 1440px, unobstructed) */}
      <div
        className={`relative w-full overflow-hidden ${
          isPreview ? 'h-[350px] sm:h-[405px] lg:h-[465px]' : 'h-[450px] md:h-[540px]'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(157,255,122,0.06) 0%, rgba(255,92,97,0.035) 38%, rgba(11,5,7,0.92) 78%)',
          }}
        />
        <div className="absolute inset-0 w-full h-full">
          {webglSupported && !reducedMotion ? (
            <WebGLErrorBoundary fallback={<GlobeFallback caption={dict.globe.staticFallbackCaption} />}>
              <GlobeScene
                selectedId={selectedId}
                onSelectMarker={setSelectedId}
                paused={paused || reducedMotion || !isInView}
                earthRotating={earthRotating}
                showFieldLines={showFieldLines}
                showTrails={showTrails}
                showMagnetopause={showMagnetopause}
                simSpeed={simSpeed}
                epoch={epoch}
                viewMode={resolvedMode}
                viewPreset={viewPreset}
                solarWindPressure={solarWindPressure}
                imfBzNT={imfBzNT}
                speciesFilter={speciesFilter}
                pitchAngleDeg={pitchAngleDeg}
                particleCount={particleCount}
                probeMode={probeMode}
                customSurfacePoint={customSurfacePoint}
                inspectedParticleIdx={inspectedParticleIdx ?? undefined}
                onSelectParticle={(idx) => setInspectedParticleIdx(idx)}
                onProbeSelect={(lat, lon) => {
                  setCustomSurfacePoint({ lat, lon });
                  setProbeMode('surface');
                }}
                resetTrigger={resetCamCount}
                onTelemetrySample={setLiveSample}
              />
            </WebGLErrorBoundary>
          ) : (
            <GlobeFallback caption={dict.globe.staticFallbackCaption} />
          )}
        </div>
      </div>

      {/* Clean Legend & Model Standoff Bar */}
      <div className="border-t border-cabinet-ridge/60 bg-[#0d0508] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-bone-muted z-20">
        <span>
          {isPreview ? dict.globe.particlesLegend : `${dict.globe.particlesLegend} · ${dict.globe.axesLegend}`}
        </span>
        {!isPreview && (
          <span>
            {dict.globe.standoffLabel}: {liveSample.shueParams.r0Re.toFixed(2)} R_E (α={liveSample.shueParams.alpha.toFixed(2)})
          </span>
        )}
      </div>

      {/* Preview Mode Compact Footer Strip (Home Hero) */}
      {isPreview && (
        <div className="border-t border-cabinet-ridge bg-cabinet-surface px-3.5 py-2.5 font-mono text-xs flex flex-wrap items-center justify-between gap-2 z-20">
          <span className="text-bone-muted">{dict.globe.previewCaption}</span>
          <Link
            href="/research"
            className="min-h-[40px] inline-flex items-center px-3 py-1.5 rounded-[2px] border border-cabinet-ridge bg-[#12090c] text-tuning-phosphor font-bold hover:border-tuning-phosphor transition-colors"
          >
            {dict.globe.openLabCta}
          </Link>
        </div>
      )}

      {/* Physics & Station Inspector Controls */}
      {effectiveShowInspector && (
        <div className="border-t border-cabinet-ridge bg-cabinet-surface p-3.5 font-mono text-xs space-y-3 z-20">
          <div className="px-2.5 py-1.5 rounded-[2px] border border-cabinet-ridge/60 bg-[#0d0609] text-bone-muted flex flex-wrap items-center justify-between gap-2">
            <span>{dict.globe.scaleDisclaimer}</span>
            <span className="text-dial-warm">{dict.globe.streamlinesNote}</span>
          </div>
          {/* Magnetosphere Parameter Strip */}
          {!compact && (
            <div className="space-y-3 pb-3 border-b border-cabinet-ridge/50">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <label className="space-y-1 block">
                  <span className="flex justify-between text-xs text-bone-muted">
                    <span>{dict.globe.pressureLabel}</span>
                    <strong className="text-bone-lettering">{solarWindPressure.toFixed(1)} nPa</strong>
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={12}
                    step={0.5}
                    value={solarWindPressure}
                    onChange={(e) => setSolarWindPressure(parseFloat(e.target.value))}
                    aria-label={dict.globe.pressureLabel}
                    className="w-full accent-[#ff5c61]"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="flex justify-between text-xs text-bone-muted">
                    <span>{dict.globe.pitchLabel}</span>
                    <strong className="text-bone-lettering">{pitchAngleDeg}°</strong>
                  </span>
                  <input
                    type="range"
                    min={20}
                    max={85}
                    step={5}
                    value={pitchAngleDeg}
                    onChange={(e) => setPitchAngleDeg(parseInt(e.target.value, 10))}
                    aria-label={dict.globe.pitchLabel}
                    className="w-full accent-[#9dff7a]"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="flex justify-between text-xs text-bone-muted">
                    <span>{dict.globe.countLabel}</span>
                    <strong className="text-bone-lettering">{particleCount}</strong>
                  </span>
                  <input
                    type="range"
                    min={12}
                    max={80}
                    step={4}
                    value={particleCount}
                    onChange={(e) => setParticleCount(parseInt(e.target.value, 10))}
                    aria-label={dict.globe.countLabel}
                    className="w-full accent-[#9dff7a]"
                  />
                </label>

                <div className="space-y-1">
                  <div className="text-xs text-bone-muted">{dict.globe.speedLabel} & EPOCH</div>
                  <div className="flex flex-wrap gap-1">
                    {[0.5, 1, 2].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setSimSpeed(spd)}
                        aria-pressed={simSpeed === spd}
                        className={`px-2 py-1 text-xs rounded-[2px] border min-h-[36px] ${
                          simSpeed === spd
                            ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor font-bold'
                            : 'bg-[#12090c] text-bone-muted border-cabinet-ridge'
                        }`}
                      >
                        {spd}×
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setEpoch((ep) => (ep === 1994 ? 1979 : 1994))}
                      aria-pressed={epoch === 1979}
                      className="px-2 py-1 text-xs rounded-[2px] border border-cabinet-ridge bg-[#12090c] text-bone-lettering hover:border-tuning-phosphor min-h-[36px]"
                    >
                      IGRF {epoch}
                    </button>
                  </div>
                </div>
              </div>

              {/* Layer Visibility & Species Controls */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-1">
                <div className="space-y-1">
                  <div className="text-xs text-bone-muted">{dict.globe.speciesLabel}</div>
                  <div className="flex flex-wrap gap-1">
                    {(['all', 'electron', 'proton'] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeciesFilter(sp)}
                        aria-pressed={speciesFilter === sp}
                        className={`px-2.5 py-1 text-xs rounded-[2px] border min-h-[36px] ${
                          speciesFilter === sp
                            ? 'bg-bone-lettering text-cabinet-blackout border-bone-lettering font-bold'
                            : 'bg-[#12090c] text-bone-muted border-cabinet-ridge'
                        }`}
                      >
                        {sp === 'all'
                          ? dict.globe.speciesAll
                          : sp === 'electron'
                          ? dict.globe.speciesElectron
                          : dict.globe.speciesProton}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-xs text-bone-muted">{dict.globe.imfAndProbe}</div>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => setImfBzNT((b) => (b < 0 ? 5 : -4))}
                      aria-pressed={imfBzNT < 0}
                      className={`px-2 py-1 text-xs rounded-[2px] border min-h-[36px] font-bold ${
                        imfBzNT < 0
                          ? 'bg-[#2a1216] border-recording-ink text-recording-ink'
                          : 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                      }`}
                    >
                      Bz {imfBzNT > 0 ? `+${imfBzNT}` : imfBzNT} nT
                    </button>
                    {(['equator', 'polar', 'station'] as const).map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setProbeMode(pm)}
                        aria-pressed={probeMode === pm}
                        className={`px-2 py-1 text-xs rounded-[2px] border min-h-[36px] uppercase ${
                          probeMode === pm
                            ? 'border-tuning-phosphor text-tuning-phosphor bg-[#122616]'
                            : 'border-cabinet-ridge text-bone-muted bg-[#12090c]'
                        }`}
                      >
                        {pm === 'equator' ? 'EQ' : pm === 'polar' ? 'POL' : 'MRO-07'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-xs text-bone-muted">{dict.globe.togglesLabel}</div>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => setShowFieldLines((v) => !v)}
                      aria-pressed={showFieldLines}
                      className={`px-2 py-1 text-xs rounded-[2px] border min-h-[36px] ${
                        showFieldLines
                          ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                          : 'bg-[#12090c] border-cabinet-ridge text-bone-muted'
                      }`}
                    >
                      {dict.globe.toggleFieldLines}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTrails((v) => !v)}
                      aria-pressed={showTrails}
                      className={`px-2 py-1 text-xs rounded-[2px] border min-h-[36px] ${
                        showTrails
                          ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                          : 'bg-[#12090c] border-cabinet-ridge text-bone-muted'
                      }`}
                    >
                      {dict.globe.toggleTrails}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMagnetopause((v) => !v)}
                      aria-pressed={showMagnetopause}
                      className={`px-2 py-1 text-xs rounded-[2px] border min-h-[36px] ${
                        showMagnetopause
                          ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                          : 'bg-[#12090c] border-cabinet-ridge text-bone-muted'
                      }`}
                    >
                      {dict.globe.toggleMagnetopause}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEarthRotating((v) => !v)}
                      aria-pressed={earthRotating}
                      className={`px-2 py-1 text-xs rounded-[2px] border min-h-[36px] ${
                        earthRotating
                          ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                          : 'bg-[#12090c] border-cabinet-ridge text-bone-muted'
                      }`}
                    >
                      {dict.globe.toggleRotation}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Field & Boris Particle Diagnostics Row */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-bone-muted pb-2 border-b border-cabinet-ridge/40">
            <span>
              {dict.globe.probeLabel} (
              {probeMode === 'surface' && customSurfacePoint
                ? `${customSurfacePoint.lat.toFixed(1)}°, ${customSurfacePoint.lon.toFixed(1)}°`
                : probeMode.toUpperCase()}
              ):{' '}
              <strong className="text-tuning-phosphor">
                {Math.round(liveSample.probeBNT).toLocaleString('en-US')} nT
              </strong>
            </span>
            <span>
              B⃗:{' '}
              <strong className="text-bone-lettering">
                ({liveSample.probeVectorNt.bx.toLocaleString('en-US')},{' '}
                {liveSample.probeVectorNt.by.toLocaleString('en-US')},{' '}
                {liveSample.probeVectorNt.bz.toLocaleString('en-US')}) nT
              </strong>
            </span>
            {liveSample.diag && (
              <>
                <span>
                  {dict.globe.selectedParticleLabel} #{liveSample.selectedParticleId} (
                  {liveSample.selectedParticleSpecies === 'electron' ? 'e⁻' : 'p⁺'}):
                </span>
                <span>
                  |B|: <strong className="text-tuning-phosphor">{liveSample.diag.bMagnitudeNT.toFixed(0)} nT</strong>
                </span>
                <span>
                  Ω_c: <strong className="text-bone-lettering">{liveSample.diag.gyroFrequency.toFixed(2)}</strong>
                </span>
                <span>
                  r_L: <strong className="text-bone-lettering">{liveSample.diag.larmorRadius.toFixed(3)} R_E</strong>
                </span>
                <span>
                  α: <strong className="text-bone-lettering">{liveSample.diag.pitchAngleDeg.toFixed(1)}°</strong>
                </span>
              </>
            )}
          </div>

          {!compact && (
            <div className="text-xs text-bone-muted">
              {dict.globe.clickEarthHint}
            </div>
          )}

          {/* Observatory & Simulated Footpoint Selector */}
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Select geomagnetic observatory or model point"
          >
            {OBSERVATORY_MARKERS.map((marker) => {
              const active = marker.id === selectedId;
              return (
                <button
                  key={marker.id}
                  type="button"
                  onClick={() => setSelectedId(marker.id)}
                  className={`px-2.5 py-1 text-xs rounded-[2px] border transition-colors min-h-[40px] focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
                    active
                      ? 'bg-[#2a151b] border-bone-lettering text-bone-lettering font-bold'
                      : 'bg-[#12090c] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
                  }`}
                >
                  {marker.code}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
            <div className="space-y-0.5">
              <div className="text-bone-lettering font-bold">
                {selected.name} ({selected.lat.toFixed(2)}°N, {Math.abs(selected.lon).toFixed(2)}°
                {selected.lon < 0 ? 'W' : 'E'})
              </div>
              <div className="text-bone-muted text-xs">
                <span className="text-tuning-phosphor font-bold">{selected.classification}</span> ·{' '}
                {selected.fieldStrength} · {selected.epochNote}
              </div>
            </div>
            <Link
              href={selected.href}
              className="min-h-[36px] inline-flex items-center text-tuning-phosphor text-xs font-bold hover:underline whitespace-nowrap"
            >
              {dict.globe.recordLink}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
