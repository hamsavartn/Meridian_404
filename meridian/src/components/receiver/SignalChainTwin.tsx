'use client';

import React, { useMemo, useState } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import type { IFBandwidth, ModulationMode, SignalTelemetry } from '@/types/meridian';

interface SignalChainTwinProps {
  telemetry: SignalTelemetry;
  mode: ModulationMode;
  bandwidth: IFBandwidth;
  onInspectPart: (partId: string) => void;
}

function buildSparklinePath(bins: Float32Array | undefined, width = 260, height = 64): string {
  if (!bins || bins.length === 0) return `M 0 ${height - 4} L ${width} ${height - 4}`;
  const n = bins.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * width;
    const y = height - 4 - Math.max(0, Math.min(1, bins[i])) * (height - 10);
    d += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

function buildWaveformPath(samples: Float32Array | undefined, width = 260, height = 64): string {
  const mid = height / 2;
  if (!samples || samples.length === 0) return `M 0 ${mid} L ${width} ${mid}`;
  const n = samples.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * width;
    const y = mid - Math.max(-1, Math.min(1, samples[i])) * (height * 0.42);
    d += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

export function SignalChainTwin({
  telemetry,
  mode,
  bandwidth,
  onInspectPart,
}: SignalChainTwinProps) {
  const { dict } = useLocale();
  const sc = dict.notFound.signalChain;
  const rx = dict.notFound.receiver;

  const [selectedIdx, setSelectedIdx] = useState<number>(3); // Default highlight on Crystal IF filter stage

  const stages = sc.stages;
  const activeStage = stages[selectedIdx] ?? stages[0];
  const rms = telemetry.stageRms;
  const isBasebandStage = activeStage.id === 'det' || activeStage.id === 'crc';

  const prePath = useMemo(() => buildSparklinePath(telemetry.preFilterSpectrumNorm), [telemetry.preFilterSpectrumNorm]);
  const postPath = useMemo(() => buildSparklinePath(telemetry.postFilterSpectrumNorm), [telemetry.postFilterSpectrumNorm]);
  const wavePath = useMemo(() => buildWaveformPath(telemetry.demodScopeSamples), [telemetry.demodScopeSamples]);

  const metricForStage = (stageId: string): string => {
    if (!rms) return '—';
    switch (stageId) {
      case 'ant':
        return `${rms.antennaUv.toFixed(1)} μV → ${rms.preselectorMv.toFixed(2)} mV`;
      case 'lna':
        return `${rms.jfetLnaMv.toFixed(2)} mV${telemetry.isOverloaded ? ' · CLIP!' : ''}`;
      case 'mix1':
        return `LO1 ${(telemetry.effectiveMHz + 10.7).toFixed(3)} MHz · ${rms.firstIFMv.toFixed(1)} mV`;
      case 'if2':
        return `${rms.secondIFMv.toFixed(1)} mV · ${
          bandwidth === 'NARROW_500HZ' ? '500 Hz' : bandwidth === 'MED_2_4KHZ' ? '2.4 kHz' : '6 kHz'
        }`;
      case 'det':
        return `${rms.detectorMv.toFixed(1)} mV · AGC ×${telemetry.agcGainLinear.toFixed(2)} (${mode})`;
      case 'crc':
      default:
        return `${rms.audioOutV.toFixed(2)} V · 0x${telemetry.crcHex} (${
          telemetry.crcValid ? 'PASS' : 'FAIL'
        })`;
    }
  };

  return (
    <section
      aria-label={sc.heading}
      className="pt-5 border-t-2 border-cabinet-ridge space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cabinet-ridge/70 pb-3">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-bone-lettering">
            {sc.heading}
          </div>
          <p className="text-xs text-bone-muted max-w-[72ch]">{sc.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            disabled={selectedIdx === 0}
            onClick={() => setSelectedIdx((i) => Math.max(0, i - 1))}
            className="min-h-[36px] px-2.5 py-1 rounded-[2px] border border-cabinet-ridge bg-[#0e0609] text-bone-lettering font-bold disabled:opacity-40 hover:border-tuning-phosphor"
            aria-label="Previous signal stage"
          >
            ←
          </button>
          <button
            type="button"
            disabled={selectedIdx >= stages.length - 1}
            onClick={() => setSelectedIdx((i) => Math.min(stages.length - 1, i + 1))}
            className="min-h-[36px] px-2.5 py-1 rounded-[2px] border border-cabinet-ridge bg-[#0e0609] text-bone-lettering font-bold disabled:opacity-40 hover:border-tuning-phosphor"
            aria-label="Next signal stage"
          >
            →
          </button>
          <span
            className={`px-2 py-1 rounded-[2px] border font-bold ${
              telemetry.crcValid
                ? 'bg-[#122616] border-tuning-phosphor/70 text-tuning-phosphor'
                : 'bg-[#281014] border-recording-ink text-recording-ink'
            }`}
          >
            {rx.crcLabel}: 0x{telemetry.crcHex} · {telemetry.crcValid ? rx.crcPass : rx.crcFail}
          </span>
          {telemetry.isOverloaded && (
            <span className="px-2 py-1 rounded-[2px] border border-recording-ink bg-[#2c1116] text-recording-ink font-bold">
              {rx.clippingAlert}
            </span>
          )}
        </div>
      </div>

      {/* 6-Stage Dual-Conversion Digital Twin Chain */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        {stages.map((st, idx) => {
          const active = idx === selectedIdx;
          const overloadFlag = st.id === 'lna' && telemetry.isOverloaded;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              aria-pressed={active}
              className={`p-3 rounded-[2px] border text-left transition-colors flex flex-col justify-between gap-2 min-h-[104px] focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
                overloadFlag
                  ? 'bg-[#2a1216] border-recording-ink text-bone-lettering'
                  : active
                  ? 'bg-[#152418] border-tuning-phosphor text-bone-lettering'
                  : 'bg-[#0e0609] border-cabinet-ridge text-bone-muted hover:text-bone-lettering hover:border-bone-muted'
              }`}
            >
              <div className="space-y-1">
                <div className="text-xs font-bold text-bone-lettering">{st.title}</div>
                <div className="text-xs text-dial-warm leading-snug">{st.stageTag}</div>
              </div>
              <div
                className={`text-xs font-bold pt-1 border-t border-cabinet-ridge/40 ${
                  overloadFlag
                    ? 'text-recording-ink'
                    : active
                    ? 'text-tuning-phosphor'
                    : 'text-bone-lettering'
                }`}
              >
                {metricForStage(st.id)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Stage Engineering Detail + Pre/Post FFT & Baseband Demodulator Waveform */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch pt-1">
        <div className="lg:col-span-5 p-3.5 bg-[#0c0508] border border-cabinet-ridge rounded-[2px] flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-tuning-phosphor uppercase tracking-wider">
              {sc.freqPlanLabel}: {activeStage.title}
            </div>
            <div className="text-xs font-bold text-bone-lettering">{activeStage.principle}</div>
            <p className="text-xs text-bone-muted leading-relaxed">{activeStage.stageRole}</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-cabinet-ridge/50">
            <span className="text-xs text-bone-muted">{activeStage.stageTag}</span>
            <button
              type="button"
              onClick={() => onInspectPart(activeStage.partId)}
              className="min-h-[40px] px-3 py-1.5 rounded-[2px] border border-tuning-phosphor bg-[#122616] text-xs font-bold text-tuning-phosphor hover:bg-[#19361f] transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor"
            >
              {sc.openAnatomyBtn}
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 bg-[#090406] border border-cabinet-ridge/80 rounded-[2px] space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-recording-ink uppercase">{sc.beforeLabel}</span>
              <span className="text-bone-muted">±12 kHz</span>
            </div>
            <svg
              viewBox="0 0 260 64"
              className="w-full h-16 block bg-[#060204] border border-cabinet-ridge/40 rounded-[1px]"
              role="img"
              aria-label={sc.beforeLabel}
            >
              <line x1="130" y1="0" x2="130" y2="64" stroke="#4b3238" strokeDasharray="3 3" strokeWidth="1" />
              <path d={prePath} fill="none" stroke="#ff5c61" strokeWidth="1.6" />
            </svg>
          </div>

          <div className="p-3 bg-[#090406] border border-cabinet-ridge/80 rounded-[2px] space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-tuning-phosphor uppercase">
                {isBasebandStage ? dict.notFound.waterfall.scopeLabel : sc.afterLabel}
              </span>
              <span className="text-bone-muted">{isBasebandStage ? `${mode} AF` : '±12 kHz'}</span>
            </div>
            <svg
              viewBox="0 0 260 64"
              className="w-full h-16 block bg-[#060204] border border-cabinet-ridge/40 rounded-[1px]"
              role="img"
              aria-label={isBasebandStage ? dict.notFound.waterfall.scopeLabel : sc.afterLabel}
            >
              <line
                x1={isBasebandStage ? '0' : '130'}
                y1={isBasebandStage ? '32' : '0'}
                x2={isBasebandStage ? '260' : '130'}
                y2={isBasebandStage ? '32' : '64'}
                stroke="#4b3238"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <path d={isBasebandStage ? wavePath : postPath} fill="none" stroke="#9dff7a" strokeWidth="1.8" />
            </svg>
          </div>
        </div>
      </div>

      <div className="text-xs text-bone-muted">{sc.dspDisclosure}</div>
    </section>
  );
}
