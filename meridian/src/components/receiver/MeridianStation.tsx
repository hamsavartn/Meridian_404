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
import { LocaleSwitcher } from '@/components/nav/LocaleSwitcher';
import { SoundToggleButton } from '@/components/nav/SoundToggleButton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RECEIVER_SUBASSEMBLIES } from '@/lib/anatomySpecs';
import { ReceiverHeroBay } from './ReceiverHeroBay';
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
    updateReceiverTelemetry,
    playRelayClick,
    playTuningTick,
    playLockTone,
    playRecoveryConfirm,
  } = useStationAudio();

  const [focusedAnatomyPartId, setFocusedAnatomyPartId] = useState<string | null>(null);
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

  // Bounded 1.15s Carrier Acquisition Arrival Choreography (non-blocking; reduced-motion bypasses)
  useEffect(() => {
    if (state.arrivalComplete) return;
    if (reducedMotion) {
      dispatch({ type: 'COMPLETE_ARRIVAL' });
      return;
    }
    const timer = setTimeout(() => {
      dispatch({ type: 'COMPLETE_ARRIVAL' });
    }, 1150);
    return () => clearTimeout(timer);
  }, [state.arrivalComplete, reducedMotion, dispatch]);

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

  return (
    <MotionConfig reducedMotion="user">
      {/* overflow-x-clip preserves sticky & GSAP scroll pinning */}
      <div className="min-h-screen bg-cabinet-blackout text-bone-lettering font-mono flex flex-col items-center p-2.5 sm:p-4 lg:p-4 overflow-x-clip">
        <div className="w-full max-w-6xl space-y-3">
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
                <p className="text-xs text-bone-muted">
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
              <TabsContent id="panel-tuning" value="tuning" className="space-y-4">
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

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  <div className="lg:col-span-6">
                    <SignalWaterfall
                      telemetry={telemetry}
                      bandwidth={state.bandwidth}
                      reducedMotion={reducedMotion}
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

                {isDecoded ? (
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
                ) : (
                  <div className="p-4 bg-cabinet-surface border border-cabinet-ridge rounded-sm flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-bone-muted">
                      {formatTemplate(dict.notFound.transmission.promptLockedMessage, {
                        PATH: state.record.requestedPath,
                        MHZ: state.record.targetMHz.toFixed(3),
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playRelayClick();
                        dispatch({ type: 'SET_TAB', tab: 'transmission' });
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-[2px] border border-recording-ink bg-[#1b0e13] text-xs font-bold text-bone-lettering hover:bg-recording-ink/20 shrink-0"
                    >
                      {dict.notFound.tabs.transmission} →
                    </button>
                  </div>
                )}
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
