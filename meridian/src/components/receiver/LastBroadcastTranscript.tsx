'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useLocale, formatTemplate } from '@/contexts/LocaleContext';
import { useStationAudio } from '@/contexts/StationAudioContext';
import { DecryptedText } from '@/components/fx/DecryptedText';
import type { TransmissionFragmentId } from '@/components/meridian/AudioEngine';
import type { ReceiverPhase, SignalTelemetry, TransmissionRecord } from '@/types/meridian';

interface LastBroadcastTranscriptProps {
  record: TransmissionRecord;
  phase: ReceiverPhase;
  telemetry: SignalTelemetry;
  secretRevealed: boolean;
  reducedMotion: boolean;
  onRevealSecret: () => void;
  onReplay: () => void;
}

export function LastBroadcastTranscript({
  record,
  phase,
  telemetry,
  secretRevealed,
  reducedMotion,
  onRevealSecret,
  onReplay,
}: LastBroadcastTranscriptProps) {
  const { dict } = useLocale();
  const {
    isPlayingTransmission,
    activeFragmentId,
    duckingActive,
    playTransmissionPreview,
    stopTransmissionPreview,
    audioSupported,
  } = useStationAudio();
  const [selectedFragmentId, setSelectedFragmentId] = useState<TransmissionFragmentId>('watch-01');
  const tx = dict.notFound.transmission;
  const h = dict.notFound.haunted;
  const audioCopy = dict.audio;
  const fragments = audioCopy.voiceFragments;
  const activeFrag = fragments.find((f) => f.id === selectedFragmentId) ?? fragments[0];
  const isPlayingSelected = isPlayingTransmission && activeFragmentId === activeFrag.id;

  const isComplete =
    phase === 'TRANSMISSION_COMPLETE' ||
    phase === 'SECRET_REVEALED' ||
    telemetry.lampState === 'PHOSPHOR_LOCK';
  const isDecoded = phase === 'TRANSMISSION_COMPLETE' || phase === 'SECRET_REVEALED';

  const templateVars = {
    PATH: record.requestedPath,
    MHZ: record.targetMHz.toFixed(3),
  };

  const narrativeMessage = isDecoded
    ? formatTemplate(tx.narrativeCores[record.seedVariant], {
        PATH: record.requestedPath.replace(/^\/+/, '') || 'index',
      })
    : formatTemplate(tx.promptLockedMessage, templateVars);

  const operatorMargin = tx.operatorMarginNotes[record.seedVariant];

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0.94, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.35 }}
      aria-label={tx.sectionDossier}
      className={`p-5 sm:p-6 rounded-sm border-2 space-y-5 transition-colors ${
        isDecoded
          ? 'bg-[#101812] border-tuning-phosphor shadow-phosphor-glow'
          : 'bg-cabinet-surface border-cabinet-ridge'
      }`}
    >
      {/* Section D: Recovered Dossier Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-cabinet-ridge/70">
        <div className="space-y-0.5">
          <div className="text-xs font-bold uppercase tracking-widest text-recording-ink">
            {isDecoded ? tx.capturedKicker : tx.watchKicker}
          </div>
          <h2 className="text-lg sm:text-xl font-bold font-sans text-bone-lettering">
            {record.decodedSlug} · {record.targetMHz.toFixed(3)} MHz ({record.targetMode})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-bone-muted">
          <span>
            ACCESSION: <strong className="text-tuning-phosphor">{record.accession}</strong>
          </span>
          <span
            className={`px-2 py-0.5 rounded-[2px] border font-bold ${
              telemetry.crcValid
                ? 'bg-[#122616] border-tuning-phosphor/70 text-tuning-phosphor'
                : 'bg-[#281014] border-recording-ink text-recording-ink'
            }`}
          >
            {dict.notFound.receiver.crcLabel}: 0x{telemetry.crcHex} ·{' '}
            {telemetry.crcValid ? dict.notFound.receiver.crcPass : dict.notFound.receiver.crcFail}
          </span>
        </div>
      </div>

      {/* Station Watch Metadata Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs py-2 border-y border-cabinet-ridge/50">
        <div>
          <div className="text-xs text-bone-muted uppercase">{tx.epochLabel}</div>
          <div className="text-bone-lettering font-bold mt-0.5">{record.watchEpoch}</div>
        </div>
        <div>
          <div className="text-xs text-bone-muted uppercase">{tx.operatorLabel}</div>
          <div className="text-bone-lettering font-bold mt-0.5">{record.operatorName}</div>
        </div>
        <div>
          <div className="text-xs text-bone-muted uppercase">{tx.fieldLabel}</div>
          <div className="text-bone-lettering font-bold mt-0.5">{record.simulatedFlux}</div>
        </div>
        <div>
          <div className="text-xs text-bone-muted uppercase">{tx.statusLabel}</div>
          <div
            className={
              isComplete
                ? 'text-tuning-phosphor font-bold mt-0.5'
                : 'text-recording-ink font-bold mt-0.5'
            }
          >
            {isComplete ? tx.statusCoherent : tx.statusWaiting}
          </div>
        </div>
      </div>

      {/* Section C: Operator Transcript & Margin Journal */}
      <div className="space-y-3">
        <div className="text-xs uppercase font-bold tracking-wider text-bone-muted">
          {tx.sectionJournal}
        </div>
        <p className="text-sm sm:text-base text-bone-lettering leading-relaxed max-w-[64ch]">
          <DecryptedText text={narrativeMessage} active={isDecoded} speedMs={24} />
        </p>

        <blockquote className="py-3 border-y border-recording-ink/50 text-xs sm:text-sm text-dial-warm leading-relaxed max-w-[66ch]">
          {operatorMargin}
        </blockquote>
        <div className="text-xs text-bone-muted">{tx.dossierDisclosure}</div>
      </div>

      {/* Section E: Operator Voice Transmissions & Accessible Transcript Deck */}
      <div
        data-testid="operator-voice-deck"
        className="pt-4 border-t border-cabinet-ridge/60 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs uppercase font-bold tracking-wider text-bone-lettering">
            {audioCopy.voiceDeckHeading}
          </div>
          {duckingActive && (
            <span
              data-testid="voice-ducking-badge"
              className="px-2 py-0.5 rounded-[2px] border border-tuning-phosphor/70 bg-[#122616] text-tuning-phosphor text-xs font-bold"
            >
              {audioCopy.mixerDuckingActive}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={audioCopy.voiceDeckHeading}>
          {fragments.map((frag) => {
            const selected = frag.id === activeFrag.id;
            return (
              <button
                key={frag.id}
                type="button"
                data-testid={`voice-fragment-${frag.id}`}
                onClick={() => {
                  setSelectedFragmentId(frag.id);
                  if (isPlayingTransmission) {
                    stopTransmissionPreview();
                  }
                }}
                aria-pressed={selected}
                className={`min-h-[38px] px-3 py-1.5 rounded-[2px] border text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
                  selected
                    ? 'bg-[#1a0d12] border-tuning-phosphor text-tuning-phosphor'
                    : 'bg-[#0e0609] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
                }`}
              >
                {frag.label} ({frag.durationLabel})
              </button>
            );
          })}

          {audioSupported && (
            <button
              type="button"
              data-testid="play-transmission-btn"
              onClick={() => {
                if (isPlayingSelected) {
                  stopTransmissionPreview();
                } else {
                  playTransmissionPreview(activeFrag.id);
                }
              }}
              aria-pressed={isPlayingSelected}
              className={`min-h-[44px] px-3.5 py-2 rounded-[2px] border text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
                isPlayingSelected
                  ? 'bg-[#2a1216] border-recording-ink text-recording-ink'
                  : 'bg-[#170b10] border-bone-muted text-bone-lettering hover:border-tuning-phosphor hover:text-tuning-phosphor'
              }`}
            >
              {isPlayingSelected ? h.stopTransmissionBtn : h.playTransmissionBtn}
            </button>
          )}
        </div>

        <div
          data-testid="voice-transcript-box"
          aria-live="polite"
          className="border-l-2 border-tuning-phosphor/70 pl-3.5 py-1 space-y-1.5"
        >
          <p className="text-xs sm:text-sm text-bone-lettering leading-relaxed max-w-[64ch]">
            &ldquo;{activeFrag.transcript}&rdquo;
          </p>
          <div className="text-xs text-bone-muted max-w-[64ch]">
            {audioCopy.voiceFallbackNotice}
          </div>
        </div>
      </div>

      {/* Section E2: Hidden Sub-Carrier Pattern Discovery */}
      <div className="pt-2 border-t border-cabinet-ridge/60 space-y-2">
        <div className="text-xs uppercase font-bold tracking-wider text-bone-muted">
          {tx.sectionHidden}
        </div>
        {!secretRevealed ? (
          <button
            type="button"
            disabled={!isDecoded}
            onClick={onRevealSecret}
            className="min-h-[44px] px-3 py-1.5 text-xs text-bone-muted hover:text-tuning-phosphor disabled:opacity-45 disabled:cursor-not-allowed border border-cabinet-ridge/60 rounded-[2px] transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
          >
            {isDecoded ? tx.unlockSecretBtn : tx.lockedSecretBtn}
          </button>
        ) : (
          <div className="pt-3 border-t border-tuning-phosphor/60 text-xs space-y-1.5">
            <div className="text-bone-muted font-bold">{tx.secretCadenceHeading}</div>
            <div className="text-recording-ink font-bold tracking-widest">
              {record.secretCadence}
            </div>
            <div className="text-tuning-phosphor font-bold pt-1">
              <DecryptedText text={tx.secretDecodedText} active={secretRevealed} speedMs={22} />
            </div>
          </div>
        )}
      </div>

      {/* Section F: Explainable Recovery Routes & Home Link */}
      <div className="pt-4 border-t border-cabinet-ridge/70 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <div className="text-xs text-bone-muted">
            {tx.suggestedHeading}:{' '}
            <Link
              href={record.suggestion.href}
              className="text-tuning-phosphor font-bold hover:underline"
            >
              {record.suggestion.label} ({record.suggestion.href}) →
            </Link>
          </div>
          <div className="text-xs text-bone-muted">{record.suggestion.reason}</div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isDecoded && (
            <button
              type="button"
              onClick={onReplay}
              className="min-h-[44px] px-3.5 py-2 rounded-[2px] border border-cabinet-ridge bg-[#170b10] text-bone-lettering text-xs font-bold hover:border-bone-lettering focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
            >
              {dict.notFound.receiver.btnReplay}
            </button>
          )}
          <Link
            href="/archive"
            className="min-h-[44px] inline-flex items-center px-3.5 py-2 rounded-[2px] border border-cabinet-ridge bg-[#1b0e13] text-bone-lettering text-xs font-bold hover:border-recording-ink transition-colors"
          >
            {tx.browseArchive}
          </Link>
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-[2px] bg-[#122616] border-2 border-tuning-phosphor text-tuning-phosphor text-xs font-bold hover:bg-[#19361f] shadow-phosphor-glow transition-all"
          >
            {dict.notFound.returnHome}
          </Link>
        </div>
      </div>
    </motion.section>
  );
}
