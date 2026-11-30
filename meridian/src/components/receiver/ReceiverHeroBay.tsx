'use client';

import React, { useState, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  BAND_MIN_MHZ,
  BAND_MAX_MHZ,
  FINE_MIN_KHZ,
  FINE_MAX_KHZ,
  type computeSignalTelemetry,
} from '@/lib/signalModel';
import { useLocale } from '@/contexts/LocaleContext';
import { useWebGLSupport } from '@/hooks/useWebGLSupport';
import { Slider } from '@/components/ui/slider';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type {
  CameraPresetId,
  IFBandwidth,
  ModulationMode,
  ReceiverAction,
  ReceiverState,
} from '@/types/meridian';

interface ReceiverHeroBayProps {
  state: ReceiverState;
  telemetry: ReturnType<typeof computeSignalTelemetry>;
  isLocked: boolean;
  reducedMotion: boolean;
  arriving?: boolean;
  dispatch: React.Dispatch<ReceiverAction>;
  onFindCarrier: () => void;
  onSkipArrival: () => void;
  onTuneWithTick: (nextMHz: number) => void;
  onRelayClick: () => void;
}

function ReceiverSchematicSVG({
  tunerMHz,
  targetMHz,
  telemetry,
  titleLabel,
  notchWord,
}: {
  tunerMHz: number;
  targetMHz: number;
  telemetry: ReturnType<typeof computeSignalTelemetry>;
  titleLabel: string;
  notchWord: string;
}) {
  const frac = (tunerMHz - BAND_MIN_MHZ) / (BAND_MAX_MHZ - BAND_MIN_MHZ);
  const targetFrac = (targetMHz - BAND_MIN_MHZ) / (BAND_MAX_MHZ - BAND_MIN_MHZ);
  const needleX = 190 + frac * 520;
  const notchX = 190 + targetFrac * 520;
  const isLocked = telemetry.lampState === 'PHOSPHOR_LOCK';

  return (
    <svg
      viewBox="0 0 900 340"
      className="w-full h-full block"
      role="img"
      aria-label={titleLabel}
    >
      <rect width="900" height="340" fill="#12090c" />
      <rect
        x="24"
        y="20"
        width="852"
        height="300"
        rx="4"
        fill="#1b0e13"
        stroke="#4b3238"
        strokeWidth="2"
      />

      {/* Top Solid-State JFET & Crystal Filter Shield Cans (Zero Vacuum Tubes) */}
      {[
        { x: 110, tag: 'JFET LNA' },
        { x: 205, tag: 'PLL LO' },
        { x: 300, tag: '455 IF' },
      ].map((mod) => (
        <g key={mod.tag} transform={`translate(${mod.x}, 42)`}>
          <rect
            x="-36"
            y="0"
            width="72"
            height="34"
            rx="2"
            fill="#281814"
            stroke="#c49a6c"
            strokeWidth="1.4"
          />
          <text
            x="0"
            y="21"
            textAnchor="middle"
            fill="#f1e6d6"
            fontFamily="monospace"
            fontSize="11"
            fontWeight="bold"
          >
            {mod.tag}
          </text>
        </g>
      ))}
      <text x="580" y="64" fill="#d4c3b3" fontFamily="monospace" fontSize="13">
        {titleLabel}
      </text>

      {/* Main Frequency Dial Bar */}
      <rect
        x="160"
        y="108"
        width="580"
        height="118"
        rx="3"
        fill="#29151b"
        stroke="#8f6c66"
        strokeWidth="2"
      />
      <line x1="190" y1="170" x2="710" y2="170" stroke="#f1e6d6" strokeWidth="2" />

      {Array.from({ length: 13 }).map((_, i) => {
        const x = 190 + (i / 12) * 520;
        const mhz = (BAND_MIN_MHZ + (i / 12) * (BAND_MAX_MHZ - BAND_MIN_MHZ)).toFixed(1);
        return (
          <g key={i}>
            <line x1={x} y1="148" x2={x} y2="174" stroke="#f1e6d6" strokeWidth="1.5" />
            <text x={x} y="198" textAnchor="middle" fill="#f1e6d6" fontFamily="monospace" fontSize="12">
              {mhz}
            </text>
          </g>
        );
      })}

      {/* Worn notch marker */}
      <circle cx={notchX} cy="166" r="18" fill="#9dff7a" opacity="0.16" />
      <path
        d={`M ${notchX - 6} 126 L ${notchX} 136 L ${notchX + 6} 126`}
        fill="none"
        stroke="#ff5c61"
        strokeWidth="2"
      />
      <text x={notchX} y="121" textAnchor="middle" fill="#ff5c61" fontFamily="monospace" fontSize="11">
        {notchWord}
      </text>

      {/* Moving needle */}
      <line
        x1={needleX}
        y1="120"
        x2={needleX}
        y2="210"
        stroke={isLocked ? '#9dff7a' : '#ff5c61'}
        strokeWidth="3"
      />

      {/* S-Meter Dial (left) & Lock LED Indicator (right) */}
      <circle cx="88" cy="168" r="46" fill="#f1e6d6" stroke="#4b3238" strokeWidth="3" />
      <line
        x1="88"
        y1="194"
        x2={88 + Math.sin((telemetry.sMeterAngleDeg * Math.PI) / 180) * 38}
        y2={194 - Math.cos((telemetry.sMeterAngleDeg * Math.PI) / 180) * 38}
        stroke="#c42b33"
        strokeWidth="2.5"
      />
      <text x="88" y="242" textAnchor="middle" fill="#d4c3b3" fontFamily="monospace" fontSize="12">
        S-METER
      </text>

      <circle
        cx="808"
        cy="168"
        r="34"
        fill="#142916"
        stroke={isLocked ? '#9dff7a' : '#4b3238'}
        strokeWidth="3"
      />
      <circle
        cx="808"
        cy="168"
        r={8 + telemetry.signalStrength * 18}
        fill={isLocked ? '#9dff7a' : '#ff5c61'}
        opacity={0.35 + telemetry.signalStrength * 0.65}
      />
      <text x="808" y="230" textAnchor="middle" fill="#d4c3b3" fontFamily="monospace" fontSize="12">
        LOCK LED
      </text>

      <text
        x="450"
        y="286"
        textAnchor="middle"
        fill="#f1e6d6"
        fontFamily="monospace"
        fontSize="14"
        fontWeight="bold"
      >
        {tunerMHz.toFixed(3)} MHz · SNR:{' '}
        {telemetry.snrDb >= 0 ? `+${telemetry.snrDb.toFixed(1)}` : telemetry.snrDb.toFixed(1)} dB ·{' '}
        {telemetry.receptionQuality}%
      </text>
    </svg>
  );
}

const RadioReceiver3D = dynamic(() => import('../three/RadioReceiver3D'), {
  ssr: false,
  loading: () => (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#0c0508] text-bone-lettering font-mono text-xs p-3">
      <img
        src="/graphics/receiver-r07a-fallback.svg"
        alt="MERIDIAN R-07A Receiver Standby Diagram"
        width={900}
        height={520}
        className="w-full h-full object-contain opacity-60"
      />
      <span className="absolute bottom-2 px-2.5 py-1 bg-[#12090c]/90 border border-cabinet-ridge rounded-[2px] text-xs">
        R-07A SOLID-STATE CHASSIS LOADING...
      </span>
    </div>
  ),
});

class ReceiverWebGLErrorBoundary extends React.Component<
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

export function ReceiverHeroBay({
  state,
  telemetry,
  isLocked,
  reducedMotion,
  arriving = false,
  dispatch,
  onFindCarrier,
  onSkipArrival,
  onTuneWithTick,
  onRelayClick,
}: ReceiverHeroBayProps) {
  const { dict } = useLocale();
  const rx = dict.notFound.receiver;
  const webglSupported = useWebGLSupport();

  const [viewMode, setViewMode] = useState<'3D' | '2D'>('3D');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('RESET');
  const [isVisible, setIsVisible] = useState(true);
  const [resetCamCount, setResetCamCount] = useState(0);
  const [secondNeedleMHz, setSecondNeedleMHz] = useState<number | null>(null);
  const secondNeedleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const targetNullAzimuth = React.useMemo(() => {
    const suffix = state.record.accession.slice(-4);
    const parsed = parseInt(suffix, 16);
    return Number.isFinite(parsed) ? parsed % 360 : 215;
  }, [state.record.accession]);
  const [loopAzimuthDeg, setLoopAzimuthDeg] = useState<number>(180);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting), {
      threshold: 0.05,
    });
    obs.observe(el);
    return () => {
      obs.disconnect();
      if (secondNeedleTimerRef.current) clearTimeout(secondNeedleTimerRef.current);
    };
  }, []);

  const triggerTuneWithShadow = (nextMHz: number) => {
    const prevMHz = state.tunerMHz;
    onTuneWithTick(nextMHz);
    if (!reducedMotion && Math.abs(nextMHz - state.record.targetMHz) <= 0.35 && Math.abs(nextMHz - prevMHz) >= 0.01) {
      const lagMHz = Math.max(BAND_MIN_MHZ, Math.min(BAND_MAX_MHZ, nextMHz + (prevMHz < nextMHz ? -0.04 : 0.04)));
      setSecondNeedleMHz(lagMHz);
      if (secondNeedleTimerRef.current) clearTimeout(secondNeedleTimerRef.current);
      secondNeedleTimerRef.current = setTimeout(() => {
        setSecondNeedleMHz(null);
        secondNeedleTimerRef.current = null;
      }, 820);
    }
  };

  const show3D = viewMode === '3D' && webglSupported && !reducedMotion;
  const isBusy = state.phase === 'SWEEPING' || state.phase === 'FRAGMENT_RECOVERED';
  const isDecoded = state.phase === 'TRANSMISSION_COMPLETE' || state.phase === 'SECRET_REVEALED';

  const handleSliderKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.shiftKey ? 0.1 : 0.025;
      triggerTuneWithShadow(state.tunerMHz + step);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const step = e.shiftKey ? 0.1 : 0.025;
      triggerTuneWithShadow(state.tunerMHz - step);
    }
  };

  const trackPct = Math.max(
    0,
    Math.min(100, ((state.tunerMHz - BAND_MIN_MHZ) / (BAND_MAX_MHZ - BAND_MIN_MHZ)) * 100)
  );
  const notchPct = Math.max(
    0,
    Math.min(100, ((state.record.targetMHz - BAND_MIN_MHZ) / (BAND_MAX_MHZ - BAND_MIN_MHZ)) * 100)
  );
  const secondNeedlePct =
    secondNeedleMHz !== null
      ? Math.max(0, Math.min(100, ((secondNeedleMHz - BAND_MIN_MHZ) / (BAND_MAX_MHZ - BAND_MIN_MHZ)) * 100))
      : null;
  const wheelAngleDeg = (trackPct / 100) * 720;
  const wheelDragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const handleWheelPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isBusy) return;
    wheelDragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleWheelPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wheelDragRef.current.active) return;
    const dx = e.clientX - wheelDragRef.current.lastX;
    const dy = wheelDragRef.current.lastY - e.clientY;
    wheelDragRef.current.lastX = e.clientX;
    wheelDragRef.current.lastY = e.clientY;
    const delta = (dx + dy) * 0.004;
    if (Math.abs(delta) > 0.001) {
      onTuneWithTick(state.tunerMHz + delta);
    }
  };

  const handleWheelPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    wheelDragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const stageTitles = [rx.stage1Title, rx.stage2Title, rx.stage3Title];

  const badgeEntries: Array<{ id: ReceiverState['achievements'][number]; label: string }> = [
    { id: 'CARRIER_ACQUIRED', label: rx.badgeCarrier },
    { id: 'CLEAN_FILTER', label: rx.badgeClean },
    { id: 'FULL_DECODE', label: rx.badgeDecoded },
    { id: 'HIDDEN_BEACON', label: rx.badgeBeacon },
    { id: 'EXPERT_TUNER', label: rx.badgeExpert },
  ];

  const triggerCamera = (preset: CameraPresetId) => {
    onRelayClick();
    setCameraPreset(preset);
    setResetCamCount((c) => c + 1);
  };

  return (
    <section
      ref={containerRef}
      aria-label={rx.bayLabel}
      className="bg-cabinet-surface border-2 border-cabinet-ridge rounded-sm shadow-inset-panel overflow-hidden"
    >
      {/* Top Instrument Status + Camera Preset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-[#0c0508] border-b border-cabinet-ridge/70 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-bold text-bone-lettering tracking-wider">{rx.bayLabel}</span>
          <span
            className={`px-2 py-0.5 rounded-[2px] font-bold border text-xs ${
              telemetry.lampState === 'PHOSPHOR_LOCK'
                ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                : telemetry.lampState === 'WARM_DRIFT'
                ? 'bg-[#2c1518] border-bone-lettering text-bone-lettering'
                : 'bg-[#281014] border-recording-ink text-recording-ink'
            }`}
          >
            {telemetry.lampState === 'PHOSPHOR_LOCK'
              ? rx.statusLocked
              : telemetry.lampState === 'WARM_DRIFT'
              ? rx.statusNear
              : rx.statusStatic}
          </span>
          <span className="text-tuning-phosphor font-bold">
            {rx.qualityLabel}: {telemetry.receptionQuality}%
          </span>
          {state.recorderAnomalyTriggered && (
            <span className="px-1.5 py-0.5 rounded-[2px] border border-recording-ink/70 bg-[#260e12] text-recording-ink font-bold">
              REC · {dict.notFound.haunted.watchTimeValue}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {show3D && (
            <>
              {(
                [
                  { id: 'RESET', label: rx.presetReset },
                  { id: 'FRONT', label: rx.presetFront },
                  { id: 'SIDE', label: rx.presetSide },
                  { id: 'REAR', label: rx.presetRear },
                  { id: 'DETAIL', label: rx.presetDetail },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => triggerCamera(preset.id)}
                  className={`min-h-[36px] px-2.5 py-1 text-xs rounded-[2px] border transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
                    cameraPreset === preset.id
                      ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor font-bold'
                      : 'bg-[#170b10] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </>
          )}
          <button
            type="button"
            onClick={() => setViewMode('3D')}
            disabled={!webglSupported || reducedMotion}
            aria-pressed={show3D}
            className={`min-h-[36px] px-2.5 py-1 text-xs font-bold rounded-[2px] border transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
              show3D
                ? 'bg-bone-lettering text-cabinet-blackout border-bone-lettering'
                : 'bg-[#170b10] text-bone-muted border-cabinet-ridge hover:text-bone-lettering disabled:opacity-40'
            }`}
          >
            {rx.view3D}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('2D')}
            aria-pressed={!show3D}
            className={`min-h-[36px] px-2.5 py-1 text-xs font-bold rounded-[2px] border transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
              !show3D
                ? 'bg-bone-lettering text-cabinet-blackout border-bone-lettering'
                : 'bg-[#170b10] text-bone-muted border-cabinet-ridge hover:text-bone-lettering'
            }`}
          >
            {rx.viewSchematic}
          </button>
        </div>
      </div>

      {/* Large Hero Focal Stage */}
      <div className="relative w-full h-[240px] sm:h-[260px] lg:h-[268px] bg-cabinet-recessed overflow-hidden">
        {/* Authentic Haunted Limestone & Antenna Horizon Backdrop */}
        <img
          src="/graphics/station-07-atmosphere.svg"
          alt=""
          width={1440}
          height={760}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-28 select-none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 52%, rgba(241,230,214,0.08) 0%, rgba(18,9,12,0.18) 54%, rgba(12,5,8,0.86) 100%)',
          }}
        />
        {show3D ? (
          <ReceiverWebGLErrorBoundary
            fallback={
              <ReceiverSchematicSVG
                tunerMHz={state.tunerMHz}
                targetMHz={state.record.targetMHz}
                telemetry={telemetry}
                titleLabel={rx.bayLabel}
                notchWord={rx.notchLabel}
              />
            }
          >
            <RadioReceiver3D
              tunerMHz={state.tunerMHz}
              fineOffsetKHz={state.fineOffsetKHz}
              targetMHz={state.record.targetMHz}
              targetMode={state.record.targetMode}
              phase={state.phase}
              gainLevel={state.gainLevel}
              mode={state.mode}
              bandwidth={state.bandwidth}
              difficulty={state.difficulty}
              interferenceOffsetMHz={state.record.interferenceOffsetMHz}
              reducedMotion={reducedMotion}
              arriving={arriving}
              recorderAnomalyActive={state.recorderAnomalyTriggered}
              secondNeedleMHz={secondNeedleMHz}
              isVisible={isVisible}
              resetTrigger={resetCamCount}
              cameraPreset={cameraPreset}
            />
          </ReceiverWebGLErrorBoundary>
        ) : (
          <ReceiverSchematicSVG
            tunerMHz={state.tunerMHz}
            targetMHz={state.record.targetMHz}
            telemetry={telemetry}
            titleLabel={rx.bayLabel}
            notchWord={rx.notchLabel}
          />
        )}

        {/* Zero-CLS Staged Signal-Acquisition Arrival Choreography (0-1.45s, non-blocking) */}
        {arriving && !reducedMotion && (
          <>
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0.72 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 1.25, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 bg-[#070204]"
            />
            <motion.div
              aria-hidden="true"
              initial={{ x: '-30%', opacity: 0 }}
              animate={{ x: '130%', opacity: [0, 0.9, 0.65, 0] }}
              transition={{ duration: 1.2, delay: 0.12, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-y-0 w-28 bg-gradient-to-r from-transparent via-recording-ink/20 to-transparent border-r border-tuning-phosphor/65"
            />
          </>
        )}
        {arriving && (
          <div
            role="status"
            className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2 text-xs"
          >
            <div className="px-2.5 py-1 rounded-[2px] bg-[#140a0e]/92 border border-recording-ink/70 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-recording-ink" aria-hidden="true" />
              <span className="text-recording-ink font-bold uppercase tracking-wider">
                {dict.notFound.arrival.badge}
              </span>
              <span className="hidden sm:inline text-bone-lettering">{dict.notFound.arrival.statusText}</span>
            </div>
            <button
              type="button"
              onClick={onSkipArrival}
              className="pointer-events-auto min-h-[36px] px-2.5 py-1 rounded-[2px] border border-cabinet-ridge bg-[#140a0e]/92 text-bone-muted hover:text-tuning-phosphor hover:border-tuning-phosphor font-bold uppercase focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
            >
              {dict.notFound.arrival.skipBtn}
            </button>
          </div>
        )}
      </div>

      {/* Unobstructed Status & Orbit Strip Below Canvas */}
      <div className="px-3.5 py-1.5 bg-[#0c0508] border-t border-cabinet-ridge/60 flex flex-wrap items-center justify-between gap-2 text-xs text-bone-muted">
        <span>{dict.notFound.simDisclaimer}</span>
        {show3D && <span>{rx.dragHint}</span>}
      </div>

      {/* Tactile 3-Stage Recovery Deck & Instruments */}
      <div className="p-2.5 sm:p-3 bg-[#150a0e] border-t border-cabinet-ridge/80 space-y-2">
        {/* Stage Progression Strip + Standard/Expert Difficulty Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-cabinet-ridge/60">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-bone-muted font-bold uppercase">{rx.stageLabel}:</span>
            {stageTitles.map((label, i) => {
              const stageNum = i + 1;
              const reached = telemetry.stageIndex >= stageNum || isDecoded;
              return (
                <span
                  key={label}
                  className={`px-2 py-1 rounded-[2px] border font-bold ${
                    telemetry.stageIndex === stageNum
                      ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                      : reached
                      ? 'bg-[#19281c] border-tuning-phosphor/50 text-bone-lettering'
                      : 'bg-[#0e0609] border-cabinet-ridge text-bone-muted'
                  }`}
                >
                  {label}
                </span>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['ASSISTED', 'STANDARD', 'EXPERT'] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => {
                  onRelayClick();
                  dispatch({ type: 'SET_DIFFICULTY', difficulty: diff });
                }}
                aria-pressed={state.difficulty === diff}
                className={`min-h-[36px] px-2.5 py-1 text-xs font-bold rounded-[2px] border ${
                  state.difficulty === diff
                    ? diff === 'EXPERT'
                      ? 'bg-[#2a1216] border-recording-ink text-recording-ink'
                      : diff === 'ASSISTED'
                      ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                      : 'bg-bone-lettering text-cabinet-blackout border-bone-lettering'
                    : 'bg-[#170b10] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
                }`}
              >
                {diff === 'ASSISTED'
                  ? rx.difficultyAssisted
                  : diff === 'STANDARD'
                  ? rx.difficultyStandard
                  : rx.difficultyExpert}
              </button>
            ))}
          </div>
        </div>

        {/* Live Telemetry & Frequency Rail */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-bone-muted uppercase font-bold">{rx.freqDialLabel}:</span>
              <span
                className={`text-base sm:text-lg font-bold tracking-wider ${
                  isLocked ? 'text-tuning-phosphor' : 'text-bone-lettering'
                }`}
              >
                {telemetry.effectiveMHz.toFixed(3)} MHz
              </span>
              <span className="text-bone-muted">
                · {rx.notchLabel}:{' '}
                <strong className="text-recording-ink">
                  {state.record.targetMHz.toFixed(3)} MHz
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-bone-muted">
                {rx.freqErrorLabel}:{' '}
                <strong className="text-bone-lettering">
                  {telemetry.freqErrorKHz.toFixed(1)} kHz
                </strong>
              </span>
              <span className="text-bone-muted">
                {rx.snrLabel}:{' '}
                <strong
                  className={telemetry.snrDb >= 15 ? 'text-tuning-phosphor' : 'text-bone-lettering'}
                >
                  {telemetry.snrDb >= 0
                    ? `+${telemetry.snrDb.toFixed(1)}`
                    : telemetry.snrDb.toFixed(1)}{' '}
                  dB
                </strong>
              </span>
              <span className="text-bone-muted">
                {rx.carrierLabel}:{' '}
                <strong className="text-bone-lettering">
                  {Math.round(telemetry.signalStrength * 100)}%
                </strong>
              </span>
              <span className="text-bone-muted">
                {rx.agcLabel}:{' '}
                <strong className="text-bone-lettering">
                  ×{telemetry.agcGainLinear.toFixed(2)}
                </strong>
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-[2px] border font-bold ${
                  telemetry.crcValid
                    ? 'bg-[#122616] border-tuning-phosphor/70 text-tuning-phosphor'
                    : 'bg-[#1b0e13] border-cabinet-ridge text-bone-muted'
                }`}
              >
                {rx.crcLabel}: 0x{telemetry.crcHex}
              </span>
            </div>
          </div>

          {telemetry.isOverloaded && (
            <div
              role="alert"
              className="px-3 py-1.5 rounded-[2px] border border-recording-ink bg-[#281014] text-recording-ink text-xs font-bold"
            >
              {rx.clippingAlert}
            </div>
          )}

          <div className="relative h-9 bg-[#0c0508] border border-cabinet-ridge rounded-[2px] px-2 flex items-center overflow-hidden">
            <img
              src="/graphics/r07a-dial-plate.svg"
              alt=""
              width={960}
              height={160}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-35 select-none"
            />
            {arriving && !reducedMotion && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-tuning-phosphor/20 to-transparent animate-pulse"
              />
            )}
            <div
              className="absolute top-1 bottom-1 w-3 -ml-1.5 bg-tuning-phosphor/25 border border-tuning-phosphor/70 rounded-[1px]"
              style={{ left: `${notchPct}%` }}
              aria-hidden="true"
            />
            {secondNeedlePct !== null && !reducedMotion && (
              <div
                data-testid="second-needle-afterimage"
                aria-hidden="true"
                className="absolute top-0.5 bottom-0.5 w-1 -ml-0.5 bg-recording-ink/55 pointer-events-none transition-all duration-700"
                style={{ left: `${secondNeedlePct}%` }}
              />
            )}
            <div
              className={`absolute top-0 bottom-0 w-1 -ml-0.5 pointer-events-none ${
                isLocked
                  ? 'bg-tuning-phosphor shadow-phosphor-glow'
                  : 'bg-recording-ink shadow-recording-glow'
              }`}
              style={{ left: `${trackPct}%` }}
              aria-hidden="true"
            />
            <input
              id="r07a-tuner-range"
              name="tunerMHz"
              type="range"
              min={BAND_MIN_MHZ}
              max={BAND_MAX_MHZ}
              step={0.005}
              value={state.tunerMHz}
              disabled={isBusy}
              onChange={(e) => triggerTuneWithShadow(parseFloat(e.target.value))}
              onKeyDown={handleSliderKeyDown}
              aria-label={rx.sliderAria}
              aria-valuemin={BAND_MIN_MHZ}
              aria-valuemax={BAND_MAX_MHZ}
              aria-valuenow={state.tunerMHz}
              aria-valuetext={`${state.tunerMHz.toFixed(3)} MHz`}
              className="w-full h-7 opacity-0 cursor-pointer disabled:cursor-not-allowed z-10"
            />
          </div>
          {secondNeedlePct !== null && (
            <div className="text-xs text-recording-ink/90">{dict.notFound.haunted.secondNeedleNote}</div>
          )}

          {/* Flywheel + Frequency Step Buttons + Fine Vernier */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="slider"
                tabIndex={isBusy ? -1 : 0}
                aria-label={rx.flywheelAria}
                aria-valuemin={BAND_MIN_MHZ}
                aria-valuemax={BAND_MAX_MHZ}
                aria-valuenow={state.tunerMHz}
                onPointerDown={handleWheelPointerDown}
                onPointerMove={handleWheelPointerMove}
                onPointerUp={handleWheelPointerUp}
                onPointerCancel={handleWheelPointerUp}
                onKeyDown={handleSliderKeyDown}
                className="w-12 h-12 rounded-full border-2 border-cabinet-ridge bg-[#231217] flex items-center justify-center relative cursor-grab active:cursor-grabbing select-none touch-none focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
              >
                <div
                  className="w-9 h-9 rounded-full border border-bone-muted/60 bg-[#14090d] relative"
                  style={{ transform: `rotate(${wheelAngleDeg}deg)` }}
                  aria-hidden="true"
                >
                  <span className="absolute top-1 left-1/2 -translate-x-1/2 w-1.5 h-2 rounded-full bg-bone-lettering" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={rx.sliderAria}>
                {[
                  { label: '-0.10 MHz', delta: -0.1 },
                  { label: '-0.02 MHz', delta: -0.02 },
                  { label: '+0.02 MHz', delta: 0.02 },
                  { label: '+0.10 MHz', delta: 0.1 },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    disabled={isBusy}
                    onClick={() => triggerTuneWithShadow(state.tunerMHz + btn.delta)}
                    className="min-h-[44px] px-3 py-1.5 rounded-[2px] border border-cabinet-ridge bg-[#1c0f14] text-bone-lettering text-xs font-bold hover:border-bone-lettering disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-bone-muted">
              <span>
                {rx.fineVernierLabel}:{' '}
                <strong className="text-bone-lettering">
                  {state.fineOffsetKHz >= 0
                    ? `+${state.fineOffsetKHz.toFixed(1)}`
                    : state.fineOffsetKHz.toFixed(1)}
                </strong>
              </span>
              <input
                id="r07a-fine-vernier"
                name="fineVernierKHz"
                type="range"
                min={FINE_MIN_KHZ}
                max={FINE_MAX_KHZ}
                step={0.5}
                value={state.fineOffsetKHz}
                disabled={isBusy}
                onChange={(e) =>
                  dispatch({ type: 'SET_FINE_KHZ', value: parseFloat(e.target.value) })
                }
                aria-label={rx.fineVernierLabel}
                className="w-24 accent-[#9dff7a]"
              />
            </label>
          </div>
        </div>

        {/* Receiver Primary Action Strip (Visible First-Screen Above Fold at 1440x900) */}
        <div className="pt-2 border-t border-cabinet-ridge/60 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              onRelayClick();
              dispatch({ type: 'START_SWEEP' });
            }}
            className="min-h-[44px] px-4 py-2 rounded-[2px] font-bold text-xs uppercase bg-[#28151b] border border-recording-ink text-bone-lettering hover:bg-recording-ink/20 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
          >
            {state.phase === 'SWEEPING' ? `${rx.btnSweeping} ${state.sweepProgress}%` : rx.btnSweep}
          </button>

          {(state.phase === 'NEAR_LOCK' || state.phase === 'CARRIER_DETECTED') && (
            <button
              type="button"
              onClick={() => {
                onRelayClick();
                dispatch({ type: 'LOCK_CARRIER' });
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-[2px] font-bold text-xs uppercase bg-[#2c1518] border border-bone-lettering text-bone-lettering hover:border-tuning-phosphor hover:text-tuning-phosphor transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
            >
              {rx.btnLock}
            </button>
          )}

          {isLocked && !isDecoded && (state.bandwidth !== 'NARROW_500HZ' || state.mode !== state.record.targetMode) && (
            <button
              type="button"
              onClick={() => {
                onRelayClick();
                dispatch({ type: 'SET_MODE', mode: state.record.targetMode });
                dispatch({ type: 'SET_BANDWIDTH', bandwidth: 'NARROW_500HZ' });
                dispatch({ type: 'SET_FINE_KHZ', value: 0 });
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-[2px] font-bold text-xs uppercase bg-[#1b0e13] border border-tuning-phosphor text-tuning-phosphor hover:bg-[#122616]"
            >
              {rx.btnCleanSync}
            </button>
          )}

          <button
            type="button"
            disabled={!isLocked || state.phase === 'FRAGMENT_RECOVERED' || isDecoded}
            onClick={() => {
              onRelayClick();
              dispatch({ type: 'START_DECODE' });
            }}
            className={`min-h-[44px] px-4 py-2 rounded-[2px] font-bold text-xs uppercase border transition-all focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
              isLocked && !isDecoded
                ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor hover:bg-[#19361f] shadow-phosphor-glow'
                : 'bg-[#170b10] border-cabinet-ridge/60 text-bone-muted cursor-not-allowed opacity-55'
            }`}
          >
            {state.phase === 'FRAGMENT_RECOVERED'
              ? `${rx.btnDecoding} ${state.decodeProgress}%`
              : rx.btnDecode}
          </button>

          <button
            type="button"
            disabled={isBusy || isDecoded}
            onClick={() => {
              onRelayClick();
              onFindCarrier();
            }}
            className="min-h-[44px] px-4 py-2 rounded-[2px] font-bold text-xs uppercase bg-[#1f1016] border border-bone-muted text-bone-lettering hover:border-bone-lettering disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
          >
            {rx.btnFindCarrier}
          </button>

          <button
            type="button"
            onClick={() => {
              onRelayClick();
              dispatch({ type: 'TOGGLE_HINT' });
            }}
            aria-expanded={state.hintVisible}
            className="min-h-[44px] px-3 py-2 rounded-[2px] text-xs font-bold uppercase bg-[#170b10] border border-cabinet-ridge text-bone-muted hover:text-bone-lettering"
          >
            {rx.btnHint}
          </button>

          <button
            type="button"
            onClick={() => {
              onRelayClick();
              dispatch({ type: 'RESET' });
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-[2px] text-xs font-bold uppercase bg-[#170b10] border border-cabinet-ridge text-bone-muted hover:text-bone-lettering hover:border-bone-lettering focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
          >
            {rx.btnReset}
          </button>

          <Link
            href="/"
            className="sm:ml-auto min-h-[44px] inline-flex items-center justify-center px-4 py-2 rounded-[2px] font-bold text-xs uppercase bg-[#122616] border-2 border-tuning-phosphor text-tuning-phosphor hover:bg-[#19361f] shadow-phosphor-glow transition-all focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
          >
            {dict.notFound.returnHome}
          </Link>
        </div>

        {/* Operator Hint Drawer */}
        {state.hintVisible && (
          <div className="p-3 bg-[#0c0508] border border-recording-ink/60 rounded-[2px] text-xs text-dial-warm">
            <strong className="text-recording-ink mr-2">{rx.hintPrefix}</strong>
            <span>
              {state.record.targetMHz.toFixed(3)} MHz · {rx.modeLabel}: {state.record.targetMode} ·{' '}
              {rx.bwNarrow} · Δf = 0.0 kHz
            </span>
          </div>
        )}

        {/* Stage 2 Controls: Modulation Mode, IF Crystal Filter, RF Gain, AF Gain */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1.5 border-t border-cabinet-ridge/50">
          <div className="space-y-1">
            <div className="text-xs text-bone-muted font-bold">{rx.modeLabel}</div>
            <div className="flex flex-wrap gap-1">
              {(['USB', 'LSB', 'CW', 'AM'] as ModulationMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    onRelayClick();
                    dispatch({ type: 'SET_MODE', mode: m });
                  }}
                  aria-pressed={state.mode === m}
                  className={`min-h-[38px] px-2.5 py-1 text-xs font-bold rounded-[2px] border ${
                    state.mode === m
                      ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                      : 'bg-[#170b10] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-bone-muted font-bold">{rx.bwLabel}</div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'WIDE_6KHZ', label: rx.bwWide },
                  { id: 'MED_2_4KHZ', label: rx.bwMed },
                  { id: 'NARROW_500HZ', label: rx.bwNarrow },
                ] as Array<{ id: IFBandwidth; label: string }>
              ).map((bw) => (
                <button
                  key={bw.id}
                  type="button"
                  onClick={() => {
                    onRelayClick();
                    dispatch({ type: 'SET_BANDWIDTH', bandwidth: bw.id });
                  }}
                  aria-pressed={state.bandwidth === bw.id}
                  className={`min-h-[38px] px-2 py-1 text-xs font-bold rounded-[2px] border ${
                    state.bandwidth === bw.id
                      ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                      : 'bg-[#170b10] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
                  }`}
                >
                  {bw.label}
                </button>
              ))}
            </div>
          </div>

          <label className="space-y-1 block">
            <span className="flex justify-between text-xs text-bone-muted">
              <span className="font-bold">{rx.rfGainLabel}</span>
              <strong className="text-bone-lettering">{Math.round(state.gainLevel * 100)}%</strong>
            </span>
            <input
              id="r07a-rf-gain"
              name="rfGain"
              type="range"
              min={0.25}
              max={1}
              step={0.05}
              value={state.gainLevel}
              onChange={(e) => dispatch({ type: 'SET_GAIN', value: parseFloat(e.target.value) })}
              aria-label={rx.rfGainLabel}
              className="w-full accent-[#ff5c61]"
            />
          </label>

          <label className="space-y-1 block">
            <span className="flex justify-between text-xs text-bone-muted">
              <span className="font-bold">{rx.afGainLabel}</span>
              <strong className="text-bone-lettering">{Math.round(state.afGainLevel * 100)}%</strong>
            </span>
            <input
              id="r07a-af-gain"
              name="afGain"
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={state.afGainLevel}
              onChange={(e) =>
                dispatch({ type: 'SET_AF_GAIN', value: parseFloat(e.target.value) })
              }
              aria-label={rx.afGainLabel}
              className="w-full accent-[#9dff7a]"
            />
          </label>
        </div>

        {/* Optional Radio Direction Finding (Crossed-Loop Null Bearing Simulation) */}
        {(() => {
          const rdf = dict.micrositeUi.rdf;
          const rawDelta = Math.abs(loopAzimuthDeg - targetNullAzimuth);
          const angularError = Math.min(rawDelta, 360 - rawDelta);
          const nullAligned = angularError <= 6;
          const hartlandBearing = (targetNullAzimuth + 28) % 360;
          return (
            <div className="pt-2.5 border-t border-cabinet-ridge/60 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="font-bold text-bone-lettering cursor-help underline decoration-dotted decoration-cabinet-ridge underline-offset-4">
                        {rdf.sectionLabel}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>{rdf.disclaimer}</TooltipContent>
                  </Tooltip>
                  <span
                    className={`px-1.5 py-0.5 rounded-[2px] border text-xs font-bold ${
                      nullAligned
                        ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                        : 'bg-[#1b0e13] border-cabinet-ridge text-bone-muted'
                    }`}
                  >
                    {loopAzimuthDeg}° / Δ {angularError}°
                  </span>
                </div>
                <div className="text-xs text-bone-muted">
                  {rdf.hartlandFixLabel}: {hartlandBearing}° · {rdf.convergenceLabel}:{' '}
                  <strong className={nullAligned ? 'text-tuning-phosphor' : 'text-bone-lettering'}>
                    {nullAligned ? `${targetNullAzimuth}° ±3° FIX` : `${loopAzimuthDeg}°`}
                  </strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[220px] max-w-md">
                <div className="flex-1 min-w-[140px]">
                  <Slider
                    name="rdfBearingDeg"
                    min={0}
                    max={359}
                    step={1}
                    value={[loopAzimuthDeg]}
                    onValueChange={(vals) => {
                      if (typeof vals[0] === 'number') {
                        setLoopAzimuthDeg(vals[0]);
                      }
                    }}
                    aria-label={rdf.nullAzimuthLabel}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onRelayClick();
                    setLoopAzimuthDeg(targetNullAzimuth);
                  }}
                  className="min-h-[38px] px-2.5 py-1 rounded-[2px] border border-cabinet-ridge bg-[#170b10] text-bone-muted hover:text-tuning-phosphor hover:border-tuning-phosphor text-xs font-bold shrink-0"
                >
                  {rdf.btnAutoNull}
                </button>
              </div>
            </div>
          );
        })()}

        {/* Recovery Milestones */}
        <div className="pt-2 border-t border-cabinet-ridge/40 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-bone-muted font-bold uppercase">{rx.achievementsTitle}:</span>
          {badgeEntries.map((b) => {
            const unlocked = state.achievements.includes(b.id);
            return (
              <span
                key={b.id}
                className={`px-2 py-0.5 rounded-[2px] border text-xs ${
                  unlocked
                    ? 'bg-[#122616] border-tuning-phosphor/70 text-tuning-phosphor font-bold'
                    : 'bg-[#0e0609] border-cabinet-ridge/50 text-bone-muted/60'
                }`}
              >
                {unlocked ? '✓ ' : ''}
                {b.label}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
