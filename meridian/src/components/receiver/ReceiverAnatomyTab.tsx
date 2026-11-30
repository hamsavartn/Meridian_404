'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { RECEIVER_SUBASSEMBLIES } from '@/lib/anatomySpecs';
import { useLocale, formatTemplate } from '@/contexts/LocaleContext';
import { useWebGLSupport } from '@/hooks/useWebGLSupport';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { ReceiverState } from '@/types/meridian';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

const RadioReceiver3D = dynamic(() => import('../three/RadioReceiver3D'), {
  ssr: false,
  loading: () => (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#0c0508] text-bone-lettering font-mono text-xs p-4">
      <img
        src="/graphics/receiver-r07a-fallback.svg"
        alt="MERIDIAN R-07A Solid-State Receiver Blueprint"
        width={900}
        height={520}
        className="w-full h-full object-contain opacity-45"
      />
      <span className="absolute bottom-3 px-2.5 py-1 bg-[#12090c]/90 border border-cabinet-ridge rounded-[2px] text-xs">
        LOADING R-07A 3D CUTAWAY...
      </span>
    </div>
  ),
});

class AnatomyWebGLErrorBoundary extends React.Component<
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

function AnatomySchematicSVG({
  activeIdx,
  onSelectIdx,
}: {
  activeIdx: number;
  onSelectIdx: (idx: number) => void;
}) {
  const { dict } = useLocale();
  const blocks = dict.notFound.anatomy.parts;

  return (
    <svg
      viewBox="0 0 800 440"
      className="w-full h-full block bg-[#0c0508]"
      role="img"
      aria-label={dict.notFound.anatomy.introTitle}
    >
      <rect width="800" height="440" fill="#0c0508" />
      <text x="24" y="34" fill="#f1e6d6" fontFamily="monospace" fontSize="14" fontWeight="bold">
        MERIDIAN R-07A · 10 SOLID-STATE STAGES (EXPLODED SCHEMATIC)
      </text>
      {blocks.map((part, idx) => {
        const col = idx % 5;
        const row = Math.floor(idx / 5);
        const x = 32 + col * 148;
        const y = 70 + row * 165;
        const isSel = idx === activeIdx;
        return (
          <g
            key={part.id}
            role="button"
            tabIndex={0}
            aria-label={`${part.stageNumber}. ${part.name}`}
            onClick={() => onSelectIdx(idx)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectIdx(idx);
              }
            }}
            style={{ cursor: 'pointer' }}
          >
            <rect
              x={x}
              y={y}
              width="136"
              height="128"
              rx="3"
              fill={isSel ? '#162b1a' : '#1b0e13'}
              stroke={isSel ? '#9dff7a' : '#4b3238'}
              strokeWidth={isSel ? 2.5 : 1.5}
            />
            <text
              x={x + 12}
              y={y + 24}
              fill={isSel ? '#9dff7a' : '#ff5c61'}
              fontFamily="monospace"
              fontSize="12"
              fontWeight="bold"
            >
              STAGE {part.stageNumber}/10
            </text>
            <text
              x={x + 12}
              y={y + 48}
              fill="#f1e6d6"
              fontFamily="monospace"
              fontSize="12"
              fontWeight="bold"
            >
              {part.name.slice(0, 14)}
            </text>
            <text
              x={x + 12}
              y={y + 72}
              fill="#d4c3b3"
              fontFamily="monospace"
              fontSize="11"
            >
              {part.subsystemRole.slice(0, 15)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

interface ReceiverAnatomyTabProps {
  state: ReceiverState;
  reducedMotion: boolean;
  focusedPartId?: string | null;
  onRelayClick: () => void;
}

export function ReceiverAnatomyTab({
  state,
  reducedMotion,
  focusedPartId = null,
  onRelayClick,
}: ReceiverAnatomyTabProps) {
  const { dict } = useLocale();
  const webglSupported = useWebGLSupport();
  const anatomy = dict.notFound.anatomy;

  const initialIdx = focusedPartId
    ? Math.max(0, RECEIVER_SUBASSEMBLIES.findIndex((s) => s.id === focusedPartId))
    : 0;
  const initialSpec = RECEIVER_SUBASSEMBLIES[initialIdx];

  const [viewMode, setViewMode] = useState<'3D' | '2D'>('3D');
  const [activeIdx, setActiveIdx] = useState<number>(initialIdx);
  const [isolatedPartId, setIsolatedPartId] = useState<string | null>(null);
  const [isReassembled, setIsReassembled] = useState<boolean>(false);
  const [manualOverride, setManualOverride] = useState<boolean>(Boolean(focusedPartId));
  const [cameraPreset, setCameraPreset] = useState<'RESET' | 'DETAIL' | 'FRONT'>('DETAIL');
  const [resetTrigger, setResetTrigger] = useState<number>(0);
  const [explodePct, setExplodePct] = useState<number>(() =>
    focusedPartId ? Math.round(((initialSpec.tStart + initialSpec.tEnd) / 2) * 100) : 0,
  );

  const initialProgress = focusedPartId ? (initialSpec.tStart + initialSpec.tEnd) / 2 : 0;
  const explodeProgressRef = useRef<number>(initialProgress);
  const gsapProxyRef = useRef<{ progress: number }>({
    progress: initialProgress,
  });

  const sectionRootRef = useRef<HTMLElement | null>(null);
  const stickyViewportRef = useRef<HTMLDivElement | null>(null);
  const stagesContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressBarFillRef = useRef<HTMLDivElement | null>(null);
  const manualOverrideRef = useRef<boolean>(manualOverride);
  const activeIdxRef = useRef<number>(activeIdx);

  useEffect(() => {
    manualOverrideRef.current = manualOverride;
  }, [manualOverride]);

  useEffect(() => {
    activeIdxRef.current = activeIdx;
  }, [activeIdx]);

  const handleModelReady = useCallback(() => {
    if (typeof window !== 'undefined') {
      ScrollTrigger.refresh();
    }
  }, []);

  // Authoritative GSAP + ScrollTrigger timeline driving all 10 exploded R-07A assemblies
  useGSAP(
    () => {
      if (reducedMotion || !stagesContainerRef.current) return;

      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: '(min-width: 1024px)',
          isMobile: '(max-width: 1023px)',
        },
        (context) => {
          const isDesktop = Boolean(context.conditions?.isDesktop);
          const triggerEl = stagesContainerRef.current;
          const pinEl = stickyViewportRef.current;
          if (!triggerEl) return;

          const tl = gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: triggerEl,
              start: isDesktop ? 'top top+=84' : 'top center',
              end: isDesktop
                ? () => {
                    const triggerH = triggerEl.offsetHeight || 2000;
                    const pinH = pinEl?.offsetHeight || 520;
                    return `+=${Math.max(360, triggerH - pinH - 120)}`;
                  }
                : 'bottom bottom-=100',
              scrub: 0.45,
              pin: isDesktop && pinEl ? pinEl : false,
              pinSpacing: false,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const progress = Math.max(0, Math.min(1, self.progress));
                if (manualOverrideRef.current && progress < 0.03) return;
                if (manualOverrideRef.current && Math.abs(progress - gsapProxyRef.current.progress) >= 0.05) {
                  setManualOverride(false);
                  setIsReassembled(false);
                }

                gsapProxyRef.current.progress = progress;
                explodeProgressRef.current = progress;

                if (progressBarFillRef.current) {
                  progressBarFillRef.current.style.transform = `scaleX(${progress})`;
                }

                const rounded = Math.round(progress * 100);
                setExplodePct((prev) => (Math.abs(prev - rounded) >= 2 || rounded === 0 || rounded === 100 ? rounded : prev));

                const nextIdx = Math.min(
                  RECEIVER_SUBASSEMBLIES.length - 1,
                  Math.max(0, Math.floor(progress * RECEIVER_SUBASSEMBLIES.length)),
                );
                if (nextIdx !== activeIdxRef.current) {
                  setActiveIdx(nextIdx);
                }
              },
            },
          });

          RECEIVER_SUBASSEMBLIES.forEach((part, idx) => {
            tl.addLabel(part.id, idx / Math.max(1, RECEIVER_SUBASSEMBLIES.length - 1));
          });

          tl.to(gsapProxyRef.current, { progress: 1, duration: 1 }, 0);
        },
      );

      return () => {
        mm.revert();
      };
    },
    { scope: sectionRootRef, dependencies: [reducedMotion] },
  );

  const selectStage = (idx: number, shouldScrollCard = true) => {
    const bounded = Math.max(0, Math.min(RECEIVER_SUBASSEMBLIES.length - 1, idx));
    onRelayClick();
    setManualOverride(true);
    setIsReassembled(false);
    setActiveIdx(bounded);
    const spec = RECEIVER_SUBASSEMBLIES[bounded];
    const targetProgress = (spec.tStart + spec.tEnd) / 2;

    if (reducedMotion) {
      gsapProxyRef.current.progress = targetProgress;
      explodeProgressRef.current = targetProgress;
      setExplodePct(Math.round(targetProgress * 100));
      if (progressBarFillRef.current) {
        progressBarFillRef.current.style.transform = `scaleX(${targetProgress})`;
      }
    } else {
      gsap.killTweensOf(gsapProxyRef.current);
      gsap.to(gsapProxyRef.current, {
        progress: targetProgress,
        duration: 0.45,
        ease: 'power2.out',
        onUpdate: () => {
          explodeProgressRef.current = gsapProxyRef.current.progress;
          if (progressBarFillRef.current) {
            progressBarFillRef.current.style.transform = `scaleX(${gsapProxyRef.current.progress})`;
          }
        },
        onComplete: () => {
          setExplodePct(Math.round(targetProgress * 100));
        },
      });
    }

    setCameraPreset('DETAIL');
    setResetTrigger((c) => c + 1);

    if (shouldScrollCard && cardRefs.current[bounded]) {
      cardRefs.current[bounded]?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  };

  const handleReassemble = () => {
    onRelayClick();
    setManualOverride(true);
    setIsReassembled(true);
    setIsolatedPartId(null);
    setActiveIdx(0);

    if (reducedMotion) {
      gsapProxyRef.current.progress = 0;
      explodeProgressRef.current = 0;
      setExplodePct(0);
      if (progressBarFillRef.current) {
        progressBarFillRef.current.style.transform = 'scaleX(0)';
      }
    } else {
      gsap.killTweensOf(gsapProxyRef.current);
      gsap.to(gsapProxyRef.current, {
        progress: 0,
        duration: 0.6,
        ease: 'power3.out',
        onUpdate: () => {
          explodeProgressRef.current = gsapProxyRef.current.progress;
          if (progressBarFillRef.current) {
            progressBarFillRef.current.style.transform = `scaleX(${gsapProxyRef.current.progress})`;
          }
        },
        onComplete: () => {
          setExplodePct(0);
        },
      });
    }

    setCameraPreset('FRONT');
    setResetTrigger((c) => c + 1);
  };

  useEffect(() => {
    if (isReassembled) {
      explodeProgressRef.current = 0;
    } else if (reducedMotion) {
      const spec = RECEIVER_SUBASSEMBLIES[activeIdx];
      const staticVal = (spec.tStart + spec.tEnd) / 2;
      explodeProgressRef.current = staticVal;
      if (progressBarFillRef.current) {
        progressBarFillRef.current.style.transform = `scaleX(${staticVal})`;
      }
    }
  }, [activeIdx, isReassembled, reducedMotion]);

  useEffect(() => {
    if (!focusedPartId) return;
    const foundIdx = RECEIVER_SUBASSEMBLIES.findIndex((s) => s.id === focusedPartId);
    if (foundIdx >= 0 && cardRefs.current[foundIdx]) {
      cardRefs.current[foundIdx]?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  }, [focusedPartId, reducedMotion]);

  const activePart = anatomy.parts[activeIdx];
  const activeSpec = RECEIVER_SUBASSEMBLIES[activeIdx];
  // Under reduced motion allow viewing static 3D exploded assemblies via DemandInvalidator
  const show3D = viewMode === '3D' && webglSupported;

  const staticExplodeVal = isReassembled
    ? 0
    : manualOverride || reducedMotion
      ? (activeSpec.tStart + activeSpec.tEnd) / 2
      : undefined;

  const displayedExplodePct = isReassembled
    ? 0
    : reducedMotion
      ? Math.round(((activeSpec.tStart + activeSpec.tEnd) / 2) * 100)
      : explodePct;

  return (
    <section ref={sectionRootRef} aria-label={anatomy.introTitle} className="space-y-5">
      {/* Anatomy Section Intro Header */}
      <div className="p-4 sm:p-5 bg-cabinet-surface border-2 border-cabinet-ridge rounded-sm space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold font-sans text-bone-lettering uppercase">
            {anatomy.introTitle}
          </h2>
          <div className="flex items-center gap-2">
            <span
              data-testid="gsap-anatomy-progress"
              className="text-xs font-bold text-bone-muted px-2 py-1 bg-[#0c0508] border border-cabinet-ridge rounded-[2px]"
            >
              EXPLODE {displayedExplodePct}%
            </span>
            <span className="text-xs font-bold text-tuning-phosphor px-2.5 py-1 bg-[#122616] border border-tuning-phosphor/60 rounded-[2px]">
              {formatTemplate(anatomy.stageOf, { current: activePart.stageNumber, total: 10 })}
            </span>
          </div>
        </div>

        {/* Live GSAP ScrollTrigger scrub progress bar */}
        <div className="h-1.5 w-full bg-[#0c0508] border border-cabinet-ridge/70 overflow-hidden rounded-[1px]">
          <div
            ref={progressBarFillRef}
            className="h-full w-full origin-left bg-tuning-phosphor transition-none"
            style={{ transform: `scaleX(${displayedExplodePct / 100})` }}
          />
        </div>

        <p className="text-xs sm:text-sm text-bone-muted leading-relaxed max-w-[74ch]">
          {anatomy.introLead}
        </p>
        <div className="text-xs text-recording-ink font-bold tracking-wider uppercase pt-0.5">
          {anatomy.scrollCue}
        </div>

        {/* 10-Stage Interactive Subsystem Progress Rail */}
        <nav aria-label={anatomy.progressRailLabel} className="pt-2 border-t border-cabinet-ridge/50">
          <div className="text-xs font-bold uppercase tracking-wider text-bone-muted mb-1.5">
            {anatomy.progressRailLabel}
          </div>
          <ol className="flex flex-wrap gap-1.5">
            {anatomy.parts.map((part, idx) => {
              const active = idx === activeIdx && !isReassembled;
              const visited = idx < activeIdx && !isReassembled;
              return (
                <li key={part.id}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => selectStage(idx, true)}
                        aria-current={active ? 'step' : undefined}
                        className={`min-h-[38px] px-2.5 py-1 rounded-[2px] border text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
                          active
                            ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                            : visited
                              ? 'bg-[#18221b] border-tuning-phosphor/50 text-bone-lettering'
                              : 'bg-[#0c0508] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
                        }`}
                      >
                        {String(part.stageNumber).padStart(2, '0')}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {part.stageNumber}. {part.name}
                    </TooltipContent>
                  </Tooltip>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {/* Main Split Staging: Left GSAP-Pinned Desktop / Sticky Mobile 3D Viewport + Right Scroll Chapters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div
          ref={stickyViewportRef}
          className="lg:col-span-6 sticky top-2 lg:static z-30 bg-[#0c0508] border-2 border-cabinet-ridge rounded-sm shadow-inset-panel overflow-hidden"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#14090d] border-b border-cabinet-ridge/70 text-xs">
            <span className="font-bold text-bone-lettering truncate max-w-[60%]">
              {activePart.stageNumber}. {activePart.name}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode('3D')}
                disabled={!webglSupported}
                aria-pressed={show3D}
                className={`min-h-[36px] px-2.5 py-1 text-xs font-bold rounded-[2px] border ${
                  show3D
                    ? 'bg-bone-lettering text-cabinet-blackout border-bone-lettering'
                    : 'bg-[#170b10] text-bone-muted border-cabinet-ridge disabled:opacity-40'
                }`}
              >
                {dict.notFound.receiver.view3D}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('2D')}
                aria-pressed={!show3D}
                className={`min-h-[36px] px-2.5 py-1 text-xs font-bold rounded-[2px] border ${
                  !show3D
                    ? 'bg-bone-lettering text-cabinet-blackout border-bone-lettering'
                    : 'bg-[#170b10] text-bone-muted border-cabinet-ridge'
                }`}
              >
                {dict.notFound.receiver.viewSchematic}
              </button>
            </div>
          </div>

          <div className="w-full h-[240px] sm:h-[320px] lg:h-[460px] relative bg-[#0c0508]">
            {/* Subtle radial bench spotlight + stage leader callout plaque */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(241,230,214,0.06) 0%, rgba(18,9,12,0.12) 55%, rgba(12,5,8,0.85) 100%)',
              }}
              aria-hidden="true"
            />
            {show3D ? (
              <AnatomyWebGLErrorBoundary
                fallback={<AnatomySchematicSVG activeIdx={activeIdx} onSelectIdx={(i) => selectStage(i, false)} />}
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
                  isVisible={true}
                  resetTrigger={resetTrigger}
                  cameraPreset={cameraPreset}
                  explodeProgressRef={explodeProgressRef}
                  staticExplodeProgress={staticExplodeVal}
                  selectedPartId={activePart.id}
                  isolatedPartId={isolatedPartId}
                  onModelReady={handleModelReady}
                  onSelectPart={(partId) => {
                    const foundIdx = RECEIVER_SUBASSEMBLIES.findIndex((s) => s.id === partId);
                    if (foundIdx >= 0) selectStage(foundIdx, true);
                  }}
                />
              </AnatomyWebGLErrorBoundary>
            ) : (
              <AnatomySchematicSVG activeIdx={activeIdx} onSelectIdx={(i) => selectStage(i, false)} />
            )}

            {/* Dynamic Callout Reticle Overlay */}
            <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2 text-xs">
              <span className="px-2 py-0.5 bg-[#0c0508]/90 border border-cabinet-ridge rounded-[2px] text-tuning-phosphor truncate">
                {activeSpec.id} · {activePart.subsystemRole}
              </span>
              <span className="px-2 py-0.5 bg-[#0c0508]/90 border border-cabinet-ridge rounded-[2px] text-bone-muted shrink-0">
                {isolatedPartId ? anatomy.btnIsolate : `${explodePct}%`}
              </span>
            </div>
          </div>

          {/* Sticky Inspector Controls */}
          <div className="p-3 bg-[#14090d] border-t border-cabinet-ridge/70 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => selectStage(activeIdx - 1, true)}
              disabled={activeIdx === 0}
              className="min-h-[44px] px-3 py-1.5 rounded-[2px] border border-cabinet-ridge bg-[#1b0e13] text-xs font-bold text-bone-lettering hover:border-bone-lettering disabled:opacity-40"
            >
              ← {anatomy.btnPrev}
            </button>
            <button
              type="button"
              onClick={() => selectStage(activeIdx + 1, true)}
              disabled={activeIdx === anatomy.parts.length - 1}
              className="min-h-[44px] px-3 py-1.5 rounded-[2px] border border-cabinet-ridge bg-[#1b0e13] text-xs font-bold text-bone-lettering hover:border-bone-lettering disabled:opacity-40"
            >
              {anatomy.btnNext} →
            </button>
            <button
              type="button"
              onClick={() => {
                onRelayClick();
                setIsolatedPartId((prev) => (prev === activePart.id ? null : activePart.id));
              }}
              aria-pressed={isolatedPartId === activePart.id}
              className={`min-h-[44px] px-3 py-1.5 rounded-[2px] border text-xs font-bold ${
                isolatedPartId === activePart.id
                  ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                  : 'bg-[#1f1016] border-recording-ink text-bone-lettering hover:bg-recording-ink/20'
              }`}
            >
              {isolatedPartId === activePart.id ? anatomy.btnContext : anatomy.btnIsolate}
            </button>
            <button
              type="button"
              onClick={handleReassemble}
              className="min-h-[44px] px-3 py-1.5 rounded-[2px] border border-cabinet-ridge bg-[#170b10] text-xs font-bold text-bone-muted hover:text-bone-lettering hover:border-bone-lettering ml-auto"
            >
              {anatomy.btnReassemble}
            </button>
          </div>
        </div>

        {/* Scroll-Driven 10-Stage Subassembly Chapters */}
        <div ref={stagesContainerRef} className="lg:col-span-6 space-y-5">
          {anatomy.parts.map((part, idx) => {
            const isSelected = idx === activeIdx && !isReassembled;
            const isIsolated = isolatedPartId === part.id;
            return (
              <div
                key={part.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className={`p-4 sm:p-5 rounded-sm border transition-colors space-y-3 ${
                  isSelected
                    ? 'bg-[#152218]/65 border-tuning-phosphor shadow-phosphor-glow'
                    : 'bg-cabinet-surface border-cabinet-ridge'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-cabinet-ridge/60 pb-2.5">
                  <button
                    type="button"
                    onClick={() => selectStage(idx, false)}
                    className="text-left group focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
                  >
                    <div className="text-xs font-bold text-recording-ink uppercase tracking-wider">
                      {formatTemplate(anatomy.stageOf, { current: part.stageNumber, total: 10 })}
                    </div>
                    <h3
                      className={`text-sm sm:text-base font-bold font-sans mt-0.5 ${
                        isSelected
                          ? 'text-tuning-phosphor'
                          : 'text-bone-lettering group-hover:text-tuning-phosphor'
                      }`}
                    >
                      {part.name}
                    </h3>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      selectStage(idx, false);
                      setIsolatedPartId((prev) => (prev === part.id ? null : part.id));
                    }}
                    aria-pressed={isIsolated}
                    className={`min-h-[38px] px-2.5 py-1 text-xs font-bold rounded-[2px] border ${
                      isIsolated
                        ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                        : 'bg-[#14090d] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
                    }`}
                  >
                    {isIsolated ? anatomy.btnContext : anatomy.btnIsolate}
                  </button>
                </div>

                <div className="text-xs font-bold text-bone-lettering uppercase tracking-wider">
                  {part.subsystemRole}
                </div>

                <p className="text-xs sm:text-sm text-bone-muted leading-relaxed">{part.explanation}</p>

                <dl className="pt-2 border-t border-cabinet-ridge/40 grid grid-cols-1 gap-1.5 text-xs">
                  <div>
                    <dt className="inline font-bold text-bone-muted uppercase">
                      {anatomy.signalPathLabel}:{' '}
                    </dt>
                    <dd className="inline text-tuning-phosphor">{part.signalPath}</dd>
                  </div>
                  <div>
                    <dt className="inline font-bold text-bone-muted uppercase">{anatomy.ioLabel}: </dt>
                    <dd className="inline text-bone-lettering">{part.inOut}</dd>
                  </div>
                  <div>
                    <dt className="inline font-bold text-bone-muted uppercase">
                      {anatomy.materialLabel}:{' '}
                    </dt>
                    <dd className="inline text-bone-muted">{part.materialSpec}</dd>
                  </div>
                  <div>
                    <dt className="inline font-bold text-bone-muted uppercase">
                      {anatomy.principleLabel}:{' '}
                    </dt>
                    <dd className="inline text-dial-warm">{part.principle}</dd>
                  </div>
                  <div>
                    <dt className="inline font-bold text-bone-muted uppercase">
                      {anatomy.electricalLabel}:{' '}
                    </dt>
                    <dd className="inline text-bone-lettering">{part.electricalSpec}</dd>
                  </div>
                  <div>
                    <dt className="inline font-bold text-recording-ink uppercase">
                      {anatomy.failureLabel}:{' '}
                    </dt>
                    <dd className="inline text-bone-muted">{part.failureMode}</dd>
                  </div>
                  <div>
                    <dt className="inline font-bold text-tuning-phosphor uppercase">
                      {anatomy.benchCheckLabel}:{' '}
                    </dt>
                    <dd className="inline text-bone-lettering">{part.benchCheck}</dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
      </div>

      {/* Accessible Text List Summary for Screen Readers */}
      <div className="sr-only">
        <h3>{anatomy.accessibleListHeading}</h3>
        <ol>
          {anatomy.parts.map((p) => (
            <li key={p.id}>
              {p.name} — {p.subsystemRole}: {p.explanation} ({p.signalPath})
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
