'use client';

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { MotionConfig } from 'framer-motion';
import { useReceiverState } from '@/hooks/useReceiverState';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { computeSignalTelemetry } from '@/lib/signalModel';
import { useLocale, formatTemplate } from '@/contexts/LocaleContext';
import { useStationAudio } from '@/contexts/StationAudioContext';
import type { AudioChapterId } from '@/components/meridian/AudioEngine';
import { LocaleSwitcher } from '@/components/nav/LocaleSwitcher';
import { SoundToggleButton } from '@/components/nav/SoundToggleButton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RECEIVER_SUBASSEMBLIES } from '@/lib/anatomySpecs';
import { ReceiverHeroBay } from './ReceiverHeroBay';
import { HauntedEnvironmentLayer } from '@/components/haunted/HauntedEnvironmentLayer';
import { SignalChainTwin } from './SignalChainTwin';
import { SignalWaterfall } from './SignalWaterfall';
import { TransmissionTimeline } from './TransmissionTimeline';
import { LastBroadcastTranscript } from './LastBroadcastTranscript';
import { ReceiverAnatomyTab } from './ReceiverAnatomyTab';
import type { ReceiverTabId } from '@/types/meridian';

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

function HauntedListeningStationInner({ pathname }: { pathname: string }) {
  const { dict } = useLocale();
  const reducedMotion = useReducedMotion();
  const { state, dispatch, triggerFindCarrier, isLocked } = useReceiverState(
    pathname,
    reducedMotion
  );
  const {
    isAudioEnabled: soundEnabled,
    setScene,
    setAfGainLevel,
    setChapterContext,
    updateReceiverTelemetry,
    playRelayClick,
    playTuningTick,
    playLockTone,
    playRecoveryConfirm,
  } = useStationAudio();

  const [focusedAnatomyPartId, setFocusedAnatomyPartId] = useState<string | null>(null);
  const [visibleChapter, setVisibleChapter] = useState<AudioChapterId>(1);
  const prevPhaseRef = useRef(state.phase);

  const telemetry = useMemo(
    () =>
      computeSignalTelemetry(state.tunerMHz, state.record.targetMHz, state.phase, state.gainLevel, {
        fineOffsetKHz: state.fineOffsetKHz,
        mode: state.mode,
        targetMode: state.record.targetMode,
        bandwidth: state.bandwidth,
        difficulty: state.difficulty,
        interferenceOffsetMHz: state.record.interferenceOffsetMHz,
        afGain: state.afGainLevel,
        seedHash: state.record.accession,
        payloadText: `${state.record.accession}|${state.record.requestedPath}|${state.record.targetMHz.toFixed(3)}`,
      }),
    [
      state.tunerMHz,
      state.record.targetMHz,
      state.record.targetMode,
      state.record.interferenceOffsetMHz,
      state.record.accession,
      state.record.requestedPath,
      state.phase,
      state.gainLevel,
      state.afGainLevel,
      state.fineOffsetKHz,
      state.mode,
      state.bandwidth,
      state.difficulty,
    ]
  );

  // Synchronize global StationAudioContext with active 404 receiver scene & DSP telemetry
  useEffect(() => {
    setScene('receiver');
  }, [setScene]);

  // Passive chapter observer evolving dark-ambient score across Chapters 1..6 & Phantom Trace (zero scroll capture / zero voice autoplay)
  useEffect(() => {
    if (state.activeTab === 'anatomy') {
      setChapterContext(4, state.phantomTraceUnlocked);
      return;
    }
    if (state.activeTab === 'transmission') {
      setChapterContext(5, state.phantomTraceUnlocked);
      return;
    }
    setChapterContext(visibleChapter, state.phantomTraceUnlocked);
  }, [state.activeTab, state.phantomTraceUnlocked, visibleChapter, setChapterContext]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || state.activeTab !== 'tuning') return;
    const mapId = (id: string | null): AudioChapterId => {
      if (id?.startsWith('chapter-2')) return 2;
      if (id?.startsWith('chapter-3')) return 3;
      if (id?.startsWith('chapter-4')) return 4;
      if (id?.startsWith('chapter-5')) return 5;
      if (id?.startsWith('chapter-6')) return 6;
      return 1;
    };
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisibleChapter(mapId(entry.target.getAttribute('data-testid')));
          }
        }
      },
      { threshold: 0.35 }
    );
    document.querySelectorAll('[data-testid^="chapter-"]').forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [state.activeTab]);

  useEffect(() => {
    setAfGainLevel(state.afGainLevel);
  }, [setAfGainLevel, state.afGainLevel]);

  useEffect(() => {
    updateReceiverTelemetry(
      telemetry.signalStrength,
      telemetry.noiseFloor,
      telemetry.deltaMHz,
      state.afGainLevel
    );
  }, [
    updateReceiverTelemetry,
    telemetry.signalStrength,
    telemetry.noiseFloor,
    telemetry.deltaMHz,
    state.afGainLevel,
  ]);

  useEffect(() => {
    const prev = prevPhaseRef.current;
    if (soundEnabled) {
      if (state.phase === 'LOCKED' && prev !== 'LOCKED') {
        playLockTone();
      } else if (
        state.phase === 'TRANSMISSION_COMPLETE' &&
        prev !== 'TRANSMISSION_COMPLETE'
      ) {
        playRecoveryConfirm();
      }
    }
    prevPhaseRef.current = state.phase;
  }, [state.phase, soundEnabled, playLockTone, playRecoveryConfirm]);

  // Bounded 1.45s Composed Haunted Carrier Acquisition Choreography (non-blocking; reduced-motion bypasses)
  useEffect(() => {
    if (state.arrivalComplete) return;
    if (reducedMotion) {
      dispatch({ type: 'COMPLETE_ARRIVAL' });
      return;
    }
    const timer = setTimeout(() => {
      dispatch({ type: 'COMPLETE_ARRIVAL' });
    }, 1450);
    return () => clearTimeout(timer);
  }, [state.arrivalComplete, reducedMotion, dispatch]);

  // Pre-recovery uncanny beat: after settling cleanly from arrival (2.6s), unprompted REC anomaly wakes once softly
  useEffect(() => {
    if (!state.arrivalComplete || state.recorderAnomalyTriggered) return;
    const timer = setTimeout(() => {
      dispatch({ type: 'TRIGGER_RECORDER_ANOMALY' });
    }, 2600);
    return () => clearTimeout(timer);
  }, [state.arrivalComplete, state.recorderAnomalyTriggered, dispatch]);

  const triggerFindCarrierWithCue = () => {
    playRelayClick();
    triggerFindCarrier();
  };

  const handleTuneWithTick = (nextMHz: number) => {
    playTuningTick();
    dispatch({ type: 'TUNE_MHZ', value: nextMHz });
  };

  const tabs: Array<{ id: ReceiverTabId; label: string }> = [
    { id: 'tuning', label: dict.notFound.tabs.tuning },
    { id: 'anatomy', label: dict.notFound.tabs.anatomy },
    { id: 'transmission', label: dict.notFound.tabs.transmission },
  ];

  const isDecoded = state.phase === 'TRANSMISSION_COMPLETE' || state.phase === 'SECRET_REVEALED';
  const showArrivalStrip = !state.arrivalComplete && !reducedMotion;
  const haunted = dict.notFound.haunted;
  const chapters = haunted.chapters;

  return (
    <MotionConfig reducedMotion="user">
      {/* overflow-x-clip preserves sticky & GSAP scroll pinning over full-bleed bunker environment */}
      <div className="relative min-h-screen bg-cabinet-blackout text-bone-lettering font-mono flex flex-col items-center p-2.5 sm:p-4 lg:p-4 overflow-x-clip">
        <HauntedEnvironmentLayer
          lampState={telemetry.lampState}
          arriving={showArrivalStrip}
          recorderAnomalyActive={state.recorderAnomalyTriggered}
          reflectionState={state.reflectionState}
          reducedMotion={reducedMotion}
          reflectionAriaLabel={haunted.reflectionAria}
        />
        <div className="relative z-10 w-full max-w-6xl space-y-3">
          {/* 1. Immediate Un-gated Header: Station 07 Emblem + HTTP 404 Explanation + Global Audio + Locale + Home */}
          <header className="p-3 sm:p-3.5 bg-cabinet-surface border-2 border-cabinet-ridge rounded-sm flex flex-wrap items-center justify-between gap-3 shadow-inset-panel">
            <div className="flex items-start sm:items-center gap-3">
              <div className="relative shrink-0 mt-0.5 sm:mt-0">
                <img
                  src="/graphics/station-07-insignia.svg"
                  alt=""
                  width={36}
                  height={36}
                  aria-hidden="true"
                  className="w-9 h-9 rounded-[2px] border border-cabinet-ridge"
                />
                <span
                  className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border border-cabinet-blackout ${
                    telemetry.lampState === 'PHOSPHOR_LOCK'
                      ? 'bg-tuning-phosphor shadow-phosphor-glow'
                      : 'bg-recording-ink'
                  }`}
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-0.5">
                <h1 className="text-sm sm:text-base font-bold font-sans tracking-wider uppercase text-bone-lettering">
                  {dict.notFound.pageTitle}
                </h1>
                <p className="text-xs text-bone-muted max-w-[66ch]">
                  <span className="text-recording-ink font-bold">{dict.notFound.statusBadge}</span>{' '}
                  — {dict.notFound.plainExplanation}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SoundToggleButton showHelper />
              <LocaleSwitcher />
              <span
                className="text-xs text-bone-lettering bg-cabinet-recessed px-3 py-1.5 rounded-[2px] border border-cabinet-ridge max-w-[220px] truncate"
                title={state.record.requestedPath}
              >
                {dict.notFound.requestedPathLabel}: {state.record.requestedPath}
              </span>
              <Link
                href="/"
                className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-[2px] bg-[#122616] border-2 border-tuning-phosphor text-tuning-phosphor font-bold text-xs uppercase hover:bg-[#19361f] shadow-phosphor-glow transition-all focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
              >
                {dict.notFound.returnHome}
              </Link>
            </div>
          </header>

          {/* 2 & 3. Shadcn Radix WAI-ARIA Tabs + Active Panels */}
          <Tabs
            value={state.activeTab}
            onValueChange={(nextTab) => {
              playRelayClick();
              dispatch({ type: 'SET_TAB', tab: nextTab as ReceiverTabId });
            }}
            className="space-y-3"
          >
            <TabsList
              aria-label={dict.notFound.pageTitle}
              className="w-full flex flex-wrap h-auto justify-start p-1.5 border border-cabinet-ridge bg-[#0c0508]"
            >
              {tabs.map((tab) => (
                <TabsTrigger
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  value={tab.id}
                  aria-controls={`panel-${tab.id}`}
                  className="flex-1 sm:flex-none"
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <main className="space-y-4" role="main">
              <TabsContent id="panel-tuning" value="tuning" className="space-y-8">
                {/* Main Hero Receiver Console */}
                <ReceiverHeroBay
                  state={state}
                  telemetry={telemetry}
                  isLocked={isLocked}
                  reducedMotion={reducedMotion}
                  arriving={showArrivalStrip}
                  dispatch={dispatch}
                  onFindCarrier={triggerFindCarrierWithCue}
                  onSkipArrival={() => {
                    playRelayClick();
                    dispatch({ type: 'COMPLETE_ARRIVAL' });
                  }}
                  onTuneWithTick={handleTuneWithTick}
                  onRelayClick={playRelayClick}
                />

                {/* CHAPTER 1 — THE LISTENING ROOM (Watch Log, Impossible Timestamp, Unprompted REC & Reflection Inspection) */}
                <section
                  data-testid="chapter-1-listening-room"
                  aria-label={chapters.ch1Badge}
                  className="pt-4 border-t-2 border-cabinet-ridge space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold tracking-widest text-recording-ink uppercase">
                      {chapters.ch1Badge}
                    </span>
                    <span className="text-xs text-bone-muted">
                      {haunted.watchTimeAnomalyLabel}:{' '}
                      <strong className="text-bone-lettering">{haunted.watchTimeValue}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-7 space-y-2.5">
                      <h2 className="text-lg sm:text-xl font-bold font-sans text-bone-lettering text-balance">
                        {chapters.ch1Title}
                      </h2>
                      <p className="text-sm text-dial-warm leading-relaxed max-w-[64ch] text-pretty">
                        {chapters.ch1Body}
                      </p>
                      <div className="text-xs text-bone-muted">{haunted.roomKicker}</div>
                    </div>

                    <div className="lg:col-span-5 space-y-3 border-l-0 lg:border-l lg:border-cabinet-ridge/70 lg:pl-6">
                      {state.recorderAnomalyTriggered && (
                        <div
                          data-testid="recorder-anomaly-note"
                          className="pb-3 border-b border-recording-ink/50 space-y-1 text-xs"
                        >
                          <div className="font-bold text-recording-ink uppercase">
                            {haunted.recorderAnomalyTitle}
                          </div>
                          <p className="text-dial-warm leading-relaxed">{haunted.recorderAnomalyBody}</p>
                        </div>
                      )}

                      <div className="space-y-2">
                        <button
                          type="button"
                          data-testid="operator-reflection-toggle"
                          onClick={() => {
                            playRelayClick();
                            dispatch({
                              type: 'SET_REFLECTION_STATE',
                              state: state.reflectionState === 'examined' ? 'hidden' : 'examined',
                            });
                          }}
                          aria-pressed={state.reflectionState !== 'hidden'}
                          className="min-h-[44px] px-3.5 py-2 rounded-[2px] border border-cabinet-ridge bg-[#170b10] text-xs font-bold text-bone-muted hover:text-bone-lettering hover:border-bone-lettering focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
                        >
                          {state.reflectionState === 'examined'
                            ? haunted.reflectionToggleHide
                            : haunted.reflectionToggleShow}
                        </button>
                        {state.reflectionState !== 'hidden' && (
                          <p className="text-xs text-bone-muted leading-relaxed">
                            {haunted.reflectionGlimpseHint}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                {/* CHAPTER 2 — CARRIER SEARCH (Spectrogram Waterfall + Optional Phantom Echo + Pure Physical DSP Chain) */}
                <section
                  data-testid="chapter-2-carrier-search"
                  aria-label={chapters.ch2Badge}
                  className="pt-5 border-t-2 border-cabinet-ridge space-y-4"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold tracking-widest text-tuning-phosphor uppercase">
                      {chapters.ch2Badge}
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold font-sans text-bone-lettering">
                      {chapters.ch2Title}
                    </h2>
                    <p className="text-sm text-dial-warm leading-relaxed max-w-[64ch]">
                      {chapters.ch2Body}
                    </p>
                  </div>

                  <SignalWaterfall
                    telemetry={telemetry}
                    bandwidth={state.bandwidth}
                    reducedMotion={reducedMotion}
                    phantomTraceActive={state.phantomTraceUnlocked}
                    phantomLabel={haunted.phantomLegend}
                  />

                  <SignalChainTwin
                    telemetry={telemetry}
                    mode={state.mode}
                    bandwidth={state.bandwidth}
                    onInspectPart={(partId) => {
                      const matched = RECEIVER_SUBASSEMBLIES.some((s) => s.id === partId);
                      if (matched) {
                        playRelayClick();
                        setFocusedAnatomyPartId(partId);
                        dispatch({ type: 'SET_TAB', tab: 'anatomy' });
                      }
                    }}
                  />
                </section>

                {/* CHAPTER 3 — THE QUIET BETWEEN SIGNALS (Deliberate Sparse Pacing Interlude) */}
                <section
                  data-testid="chapter-3-quiet"
                  aria-label={chapters.ch3Badge}
                  className="py-10 sm:py-14 px-4 sm:px-8 border-y border-cabinet-ridge/60 bg-[#090406]/80 text-center space-y-4"
                >
                  <div className="text-xs font-bold tracking-widest text-recording-ink uppercase">
                    {chapters.ch3Badge}
                  </div>
                  <h2 className="text-base sm:text-lg font-bold font-sans text-bone-lettering">
                    {chapters.ch3Title}
                  </h2>
                  <blockquote className="max-w-xl mx-auto text-sm sm:text-base text-dial-warm leading-relaxed italic text-pretty">
                    {chapters.ch3Quote}
                  </blockquote>
                  <p className="max-w-lg mx-auto text-xs text-bone-muted leading-relaxed">
                    {chapters.ch3Note}
                  </p>
                </section>

                {/* CHAPTER 4 — THE RECEIVER REMEMBERS (Links into 10-Stage GSAP ScrollTrigger Exploded Anatomy) */}
                <section
                  data-testid="chapter-4-receiver-remembers"
                  aria-label={chapters.ch4Badge}
                  className="pt-4 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 max-w-2xl">
                      <div className="text-xs font-bold tracking-widest text-tuning-phosphor uppercase">
                        {chapters.ch4Badge}
                      </div>
                      <h2 className="text-lg sm:text-xl font-bold font-sans text-bone-lettering">
                        {chapters.ch4Title}
                      </h2>
                      <p className="text-sm text-dial-warm leading-relaxed max-w-[64ch]">{chapters.ch4Body}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playRelayClick();
                        setFocusedAnatomyPartId(RECEIVER_SUBASSEMBLIES[0].id);
                        dispatch({ type: 'SET_TAB', tab: 'anatomy' });
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-[2px] border border-tuning-phosphor bg-[#122616] text-xs font-bold text-tuning-phosphor hover:bg-[#19361f] shrink-0 focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
                    >
                      {chapters.ch4OpenAnatomyBtn}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {dict.notFound.anatomy.parts.map((part) => (
                      <button
                        key={part.id}
                        type="button"
                        onClick={() => {
                          playRelayClick();
                          setFocusedAnatomyPartId(part.id);
                          dispatch({ type: 'SET_TAB', tab: 'anatomy' });
                        }}
                        className="p-3 rounded-[2px] border border-cabinet-ridge/80 bg-[#0e0609]/90 hover:border-tuning-phosphor text-left space-y-1 transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
                      >
                        <div className="text-xs font-bold text-recording-ink">
                          {String(part.stageNumber).padStart(2, '0')} / 10
                        </div>
                        <div className="text-xs font-bold text-bone-lettering line-clamp-2">
                          {part.name}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>

                {/* CHAPTER 5 — THE LAST TRANSMISSION (5-Stage Timeline + Progressive Decrypted Transcript) */}
                <section
                  data-testid="chapter-5-transmission"
                  aria-label={chapters.ch5Badge}
                  className="pt-5 border-t-2 border-cabinet-ridge space-y-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-bold tracking-widest text-recording-ink uppercase">
                      {chapters.ch5Badge}
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold font-sans text-bone-lettering">
                      {chapters.ch5Title}
                    </h2>
                    <p className="text-sm text-dial-warm leading-relaxed max-w-[64ch]">
                      {chapters.ch5Body}
                    </p>
                  </div>

                  <TransmissionTimeline
                    record={state.record}
                    telemetry={telemetry}
                    phase={state.phase}
                  />

                  <LastBroadcastTranscript
                    record={state.record}
                    phase={state.phase}
                    telemetry={telemetry}
                    secretRevealed={state.secretRevealed}
                    reducedMotion={reducedMotion}
                    onRevealSecret={() => {
                      playRelayClick();
                      dispatch({ type: 'REVEAL_SECRET' });
                    }}
                    onReplay={() => {
                      playRelayClick();
                      dispatch({ type: 'REPLAY_FRAGMENT' });
                    }}
                  />
                </section>

                {/* CHAPTER 6 — A WAY BACK (Calmer Sanctuary Clearance Band with Clear Verified Routes) */}
                <section
                  data-testid="chapter-6-way-back"
                  aria-label={chapters.ch6Badge}
                  className="p-5 sm:p-7 rounded-sm border border-bone-muted/40 bg-[#1a0d12]/90 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cabinet-ridge/60 pb-3">
                    <span className="text-xs font-bold tracking-widest text-tuning-phosphor uppercase">
                      {chapters.ch6Badge}
                    </span>
                    <span className="text-xs text-bone-muted">
                      {dict.notFound.requestedPathLabel}: {state.record.requestedPath}
                    </span>
                  </div>

                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="space-y-2 max-w-2xl">
                      <h2 className="text-lg sm:text-xl font-bold font-sans text-bone-lettering">
                        {chapters.ch6Title}
                      </h2>
                      <p className="text-sm text-dial-warm leading-relaxed max-w-[64ch]">{chapters.ch6Body}</p>
                      <div className="text-xs text-bone-muted">
                        {chapters.ch6SuggestedPrefix}:{' '}
                        <Link
                          href={state.record.suggestion.href}
                          className="text-tuning-phosphor font-bold hover:underline"
                        >
                          {state.record.suggestion.label} ({state.record.suggestion.href}) →
                        </Link>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <Link
                        href="/archive"
                        className="min-h-[44px] inline-flex items-center px-3.5 py-2 rounded-[2px] border border-cabinet-ridge bg-[#0e0609] text-bone-lettering text-xs font-bold hover:border-bone-lettering"
                      >
                        {dict.nav.archive}
                      </Link>
                      <Link
                        href="/research"
                        className="min-h-[44px] inline-flex items-center px-3.5 py-2 rounded-[2px] border border-cabinet-ridge bg-[#0e0609] text-bone-lettering text-xs font-bold hover:border-bone-lettering"
                      >
                        {dict.nav.research}
                      </Link>
                      <Link
                        href="/"
                        className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-[2px] bg-[#122616] border-2 border-tuning-phosphor text-tuning-phosphor text-xs font-bold hover:bg-[#19361f] shadow-phosphor-glow"
                      >
                        {dict.notFound.returnHome}
                      </Link>
                    </div>
                  </div>
                </section>
              </TabsContent>

              <TabsContent id="panel-anatomy" value="anatomy">
                <ReceiverAnatomyTab
                  key={focusedAnatomyPartId ?? 'default-anatomy'}
                  state={state}
                  reducedMotion={reducedMotion}
                  focusedPartId={focusedAnatomyPartId}
                  onRelayClick={playRelayClick}
                />
              </TabsContent>

              <TabsContent id="panel-transmission" value="transmission" className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  <div className="lg:col-span-6">
                    <SignalWaterfall
                      telemetry={telemetry}
                      bandwidth={state.bandwidth}
                      reducedMotion={reducedMotion}
                      phantomTraceActive={state.phantomTraceUnlocked}
                      phantomLabel={haunted.phantomLegend}
                    />
                  </div>
                  <div className="lg:col-span-6">
                    <TransmissionTimeline
                      record={state.record}
                      telemetry={telemetry}
                      phase={state.phase}
                    />
                  </div>
                </div>

                <LastBroadcastTranscript
                  record={state.record}
                  phase={state.phase}
                  telemetry={telemetry}
                  secretRevealed={state.secretRevealed}
                  reducedMotion={reducedMotion}
                  onRevealSecret={() => {
                    playRelayClick();
                    dispatch({ type: 'REVEAL_SECRET' });
                  }}
                  onReplay={() => {
                    playRelayClick();
                    dispatch({ type: 'REPLAY_FRAGMENT' });
                  }}
                />
              </TabsContent>
            </main>
          </Tabs>

          {/* Screen-reader live state announcements */}
          <div className="sr-only" aria-live="polite" aria-atomic="true">
            {state.phase === 'IDLE_STATIC' &&
              formatTemplate(dict.notFound.sr.idle, {
                PATH: state.record.requestedPath,
                MHZ: state.record.targetMHz.toFixed(3),
              })}
            {state.phase === 'SWEEPING' && dict.notFound.sr.sweeping}
            {state.phase === 'NEAR_LOCK' &&
              formatTemplate(dict.notFound.sr.nearLock, {
                MHZ: state.record.targetMHz.toFixed(3),
              })}
            {state.phase === 'LOCKED' &&
              formatTemplate(dict.notFound.sr.locked, {
                MHZ: telemetry.effectiveMHz.toFixed(3),
              })}
            {state.phase === 'FRAGMENT_RECOVERED' && dict.notFound.sr.decoding}
            {isDecoded &&
              formatTemplate(dict.notFound.sr.complete, {
                PATH: state.record.requestedPath,
                ROUTE: state.record.suggestion.label,
              })}
          </div>

          <footer className="pt-2 border-t border-cabinet-ridge/60 flex flex-wrap items-center justify-between gap-2 text-xs text-bone-muted">
            <span>{dict.footer.stationTitle} · FILE 04-A</span>
            <span>{dict.notFound.simDisclaimer}</span>
          </footer>
        </div>
      </div>
    </MotionConfig>
  );
}

export function MeridianStation() {
  const rawPathname = usePathname() || '/unlisted-frequency';
  const isHydrated = useSyncExternalStore(emptySubscribe, getClientHydrated, getServerHydrated);
  const effectivePath = isHydrated ? rawPathname : '/unlisted-frequency';

  return <HauntedListeningStationInner key={effectivePath} pathname={effectivePath} />;
}
