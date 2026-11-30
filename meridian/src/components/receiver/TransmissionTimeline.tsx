'use client';

import React, { useState } from 'react';
import { useLocale, formatTemplate } from '@/contexts/LocaleContext';
import type { ReceiverPhase, SignalTelemetry, TransmissionRecord } from '@/types/meridian';

interface TransmissionTimelineProps {
  record: TransmissionRecord;
  telemetry: SignalTelemetry;
  phase: ReceiverPhase;
}

/** Word-level Unicode-safe noise mask so Tamil/Hindi combining marks never break mid-grapheme. */
function maskSignalWords(text: string, legibility: number, seed: string): string {
  if (legibility >= 0.88) return text;
  const words = text.split(' ');
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return words
    .map((word, idx) => {
      const roll = ((h ^ (idx * 2654435761)) >>> 0) % 100;
      if (roll < legibility * 100) return word;
      return '░'.repeat(Math.max(3, Math.min(8, word.length)));
    })
    .join(' ');
}

export function TransmissionTimeline({ record, telemetry, phase }: TransmissionTimelineProps) {
  const { dict } = useLocale();
  const [selectedStage, setSelectedStage] = useState<number>(4);

  const tx = dict.notFound.transmission;
  const tl = dict.notFound.timeline;

  const isFullyDecoded = phase === 'TRANSMISSION_COMPLETE' || phase === 'SECRET_REVEALED';

  const templateVars = {
    MHZ: record.targetMHz.toFixed(3),
    PATH: record.requestedPath.replace(/^\/+/, '') || 'index',
    LABEL: record.suggestion.label,
    FLUX: record.simulatedFlux,
    ACCESSION: record.accession,
  };

  const stages = [
    {
      num: 1,
      offsetLabel: '+00.0s',
      title: tx.fragmentsByStage.stage1Title,
      confidence: tl.stage1Confidence,
      clearText: formatTemplate(tx.stageTemplates.s1, templateVars),
      threshold: 0.25,
    },
    {
      num: 2,
      offsetLabel: '+01.8s',
      title: tx.fragmentsByStage.stage2Title,
      confidence: tl.stage2Confidence,
      clearText: formatTemplate(tx.stageTemplates.s2, templateVars),
      threshold: 0.45,
    },
    {
      num: 3,
      offsetLabel: '+03.4s',
      title: tx.fragmentsByStage.stage3Title,
      confidence: tl.stage3Confidence,
      clearText: formatTemplate(tx.stageTemplates.s3, templateVars),
      threshold: 0.65,
    },
    {
      num: 4,
      offsetLabel: '+05.1s',
      title: tx.fragmentsByStage.stage4Title,
      confidence: tl.stage4Confidence,
      clearText: formatTemplate(tx.stageTemplates.s4, templateVars),
      threshold: 0.82,
    },
    {
      num: 5,
      offsetLabel: '+07.2s',
      title: tx.fragmentsByStage.stage5Title,
      confidence: tl.stage5Confidence,
      clearText: formatTemplate(tx.narrativeCores[record.seedVariant], templateVars),
      threshold: 0.92,
    },
  ];

  return (
    <section
      aria-label={tl.title}
      className="pt-4 border-t-2 border-cabinet-ridge space-y-3 h-full flex flex-col justify-between"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cabinet-ridge/60 pb-2 text-xs">
        <span className="font-bold text-bone-lettering uppercase tracking-wider">{tl.title}</span>
        <span className="text-bone-muted">
          {tl.legibility}:{' '}
          <strong className="text-tuning-phosphor">{telemetry.receptionQuality}%</strong>
        </span>
      </div>

      {/* Interactive 5-Stage Scrub Strip */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={tl.title}>
        {stages.map((st, idx) => {
          const isUnlocked =
            isFullyDecoded ||
            telemetry.unlockedStages >= st.num ||
            telemetry.legibility >= st.threshold;
          const active = selectedStage === idx;
          return (
            <button
              key={st.num}
              type="button"
              onClick={() => setSelectedStage(idx)}
              aria-pressed={active}
              className={`min-h-[38px] px-2.5 py-1 text-xs rounded-[2px] border font-bold transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
                active
                  ? isUnlocked
                    ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                    : 'bg-[#2a151b] border-bone-lettering text-bone-lettering'
                  : 'bg-[#0e0609] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
              }`}
            >
              {st.num}. {st.offsetLabel}
            </button>
          );
        })}
      </div>

      <div className="space-y-2.5 flex-1">
        {stages.map((st, idx) => {
          const isUnlocked =
            isFullyDecoded ||
            telemetry.unlockedStages >= st.num ||
            telemetry.legibility >= st.threshold;

          const stageLegibility = isUnlocked
            ? 1
            : Math.max(0.12, telemetry.legibility - idx * 0.14);

          const renderedText = isUnlocked
            ? st.clearText
            : maskSignalWords(st.clearText, stageLegibility, `${record.accession}-${st.num}`);

          const isHighlighted = selectedStage === idx;

          return (
            <div
              key={st.num}
              onClick={() => setSelectedStage(idx)}
              className={`p-3 rounded-[2px] border transition-colors space-y-1 cursor-pointer ${
                isUnlocked
                  ? isHighlighted
                    ? 'bg-[#122616]/80 border-tuning-phosphor'
                    : 'bg-[#122015]/50 border-tuning-phosphor/60'
                  : isHighlighted
                  ? 'bg-[#180c10] border-bone-muted'
                  : 'bg-[#0e0609] border-cabinet-ridge/70'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-recording-ink">{st.title}</span>
                <span
                  className={
                    isUnlocked ? 'text-tuning-phosphor font-bold' : 'text-bone-muted font-bold'
                  }
                >
                  {st.confidence}
                </span>
              </div>

              <p
                className={`text-xs sm:text-sm leading-relaxed font-mono text-pretty max-w-[66ch] ${
                  isUnlocked ? 'text-bone-lettering' : 'text-bone-muted/85'
                }`}
              >
                {renderedText}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
