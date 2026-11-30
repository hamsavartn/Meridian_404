'use client';

import React, { useRef, useEffect } from 'react';
import { BAND_MIN_MHZ, BAND_MAX_MHZ } from '@/lib/signalModel';
import { useLocale } from '@/contexts/LocaleContext';
import type { IFBandwidth, SignalTelemetry } from '@/types/meridian';

interface SignalWaterfallProps {
  telemetry: SignalTelemetry;
  bandwidth: IFBandwidth;
  reducedMotion: boolean;
  phantomTraceActive?: boolean;
  phantomLabel?: string;
}

export function SignalWaterfall({
  telemetry,
  bandwidth,
  reducedMotion,
  phantomTraceActive = false,
  phantomLabel,
}: SignalWaterfallProps) {
  const { dict } = useLocale();
  const scopeRef = useRef<HTMLCanvasElement | null>(null);
  const waterfallRef = useRef<HTMLCanvasElement | null>(null);

  const stateRef = useRef({ telemetry, bandwidth, phantomTraceActive });
  useEffect(() => {
    stateRef.current = { telemetry, bandwidth, phantomTraceActive };
  }, [telemetry, bandwidth, phantomTraceActive]);

  const drawStaticRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const scope = scopeRef.current;
    const fall = waterfallRef.current;
    if (!scope || !fall) return;
    const sCtx = scope.getContext('2d');
    const wCtx = fall.getContext('2d');
    if (!sCtx || !wCtx) return;

    wCtx.fillStyle = '#090406';
    wCtx.fillRect(0, 0, fall.width, fall.height);
    sCtx.fillStyle = '#090406';
    sCtx.fillRect(0, 0, scope.width, scope.height);

    let rafId = 0;
    let tick = 0;

    // Render authentic 128-bin complex Radix-2 FFT post-IF spectrum row (-12 kHz to +12 kHz baseband)
    const drawWaterfallRow = (cur: SignalTelemetry, rowJitter: number) => {
      const w = fall.width;
      const h = fall.height;

      if (!reducedMotion) {
        wCtx.drawImage(fall, 0, 0, w, h - 2, 0, 2, w, h - 2);
      }

      const binsArr = cur.postFilterSpectrumNorm;
      const bins = binsArr ? binsArr.length : 128;
      const binW = w / bins;
      const centerDistThreshold = 14;

      const renderLine = (yPos: number, jitterPhase: number) => {
        for (let b = 0; b < bins; b++) {
          const val = binsArr ? binsArr[b] : Math.max(0.04, cur.noiseFloor * 0.4);
          const subtleMotionNoise = reducedMotion
            ? 0
            : Math.sin(b * 3.7 + jitterPhase * 2.1) * 0.025 * cur.noiseFloor;
          const intensity = Math.max(0.02, Math.min(1, val + subtleMotionNoise));
          const isCenterPassband = Math.abs(b - bins / 2) <= centerDistThreshold;

          if (intensity > 0.36 && cur.lampState === 'PHOSPHOR_LOCK' && isCenterPassband) {
            wCtx.fillStyle = `rgba(157, 255, 122, ${0.42 + intensity * 0.58})`;
          } else if (intensity > 0.32) {
            wCtx.fillStyle = `rgba(255, 92, 97, ${0.26 + intensity * 0.72})`;
          } else {
            const c = Math.round(intensity * 110);
            wCtx.fillStyle = `rgb(${Math.min(241, 22 + c)}, ${9 + Math.round(c * 0.42)}, ${14 + Math.round(c * 0.38)})`;
          }
          wCtx.fillRect(b * binW, yPos, Math.ceil(binW), 2);
        }
      };

      if (reducedMotion) {
        for (let y = 0; y < h; y += 2) {
          renderLine(y, y * 0.15);
          if (stateRef.current.phantomTraceActive) {
            // Story-only secondary phantom echo ridge (~2.4 kHz offset; strictly non-DSP)
            const ghostBin = Math.floor(bins * 0.6 + Math.sin(y * 0.04) * 2.5);
            wCtx.fillStyle = 'rgba(255, 92, 97, 0.28)';
            wCtx.fillRect(ghostBin * binW, y, Math.max(3, Math.ceil(binW * 1.4)), 2);
          }
        }
      } else {
        renderLine(0, rowJitter);
        if (stateRef.current.phantomTraceActive) {
          const ghostBin = Math.floor(bins * 0.6 + Math.sin(rowJitter * 0.65) * 3.0);
          wCtx.fillStyle = 'rgba(255, 92, 97, 0.34)';
          wCtx.fillRect(ghostBin * binW, 0, Math.max(3, Math.ceil(binW * 1.4)), 2);
        }
      }
    };

    // Render authentic time-domain demodulated AF waveform from runReceiverDSP
    const drawScope = (cur: SignalTelemetry) => {
      const w = scope.width;
      const h = scope.height;
      const mid = h / 2;

      sCtx.fillStyle = reducedMotion ? '#090406' : 'rgba(9, 4, 6, 0.55)';
      sCtx.fillRect(0, 0, w, h);

      // Oscilloscope graticule
      sCtx.strokeStyle = 'rgba(75, 50, 56, 0.35)';
      sCtx.lineWidth = 1;
      for (let gx = 0; gx <= w; gx += w / 8) {
        sCtx.beginPath();
        sCtx.moveTo(gx, 0);
        sCtx.lineTo(gx, h);
        sCtx.stroke();
      }
      sCtx.beginPath();
      sCtx.moveTo(0, mid);
      sCtx.lineTo(w, mid);
      sCtx.stroke();

      const locked = cur.lampState === 'PHOSPHOR_LOCK';
      sCtx.strokeStyle = cur.isOverloaded
        ? '#ff5c61'
        : locked
        ? '#9dff7a'
        : cur.lampState === 'WARM_DRIFT'
        ? '#f1e6d6'
        : '#ff5c61';
      sCtx.lineWidth = locked ? 2.2 : 1.7;

      const samples = cur.demodScopeSamples;
      const count = samples ? samples.length : 128;
      const amplitudePx = h * 0.4;

      sCtx.beginPath();
      for (let i = 0; i < count; i++) {
        const x = (i / (count - 1)) * w;
        const val = samples ? samples[i] : 0;
        const y = mid - val * amplitudePx;
        if (i === 0) sCtx.moveTo(x, y);
        else sCtx.lineTo(x, y);
      }
      sCtx.stroke();
    };

    drawStaticRef.current = () => {
      const { telemetry: cur } = stateRef.current;
      drawScope(cur);
      drawWaterfallRow(cur, 0);
    };

    const frame = () => {
      tick += 0.08;
      const { telemetry: cur } = stateRef.current;
      drawScope(cur);
      drawWaterfallRow(cur, tick);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(frame);
      }
    };

    frame();
    return () => {
      drawStaticRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Under reduced motion only, update static snapshot when DSP controls change
  useEffect(() => {
    if (reducedMotion && drawStaticRef.current) {
      drawStaticRef.current();
    }
  }, [
    reducedMotion,
    telemetry.tunerMHz,
    telemetry.fineOffsetKHz,
    telemetry.lampState,
    telemetry.signalStrength,
    telemetry.postFilterSpectrumNorm,
    telemetry.demodScopeSamples,
    bandwidth,
  ]);

  const dialFracPct =
    ((telemetry.tunerMHz - BAND_MIN_MHZ) / (BAND_MAX_MHZ - BAND_MIN_MHZ)) * 100;

  return (
    <section
      aria-label={dict.notFound.waterfall.title}
      className="pt-4 border-t-2 border-cabinet-ridge space-y-3 h-full flex flex-col justify-between"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cabinet-ridge/60 pb-2 text-xs">
        <span className="font-bold text-bone-lettering uppercase tracking-wider">
          {dict.notFound.waterfall.title}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {phantomTraceActive && phantomLabel && (
            <span data-testid="phantom-trace-badge" className="text-recording-ink font-bold">
              {phantomLabel}
            </span>
          )}
          <span className="text-bone-muted">
            {dict.notFound.waterfall.carrierRidge}:{' '}
            <strong className="text-tuning-phosphor">{telemetry.targetMHz.toFixed(3)} MHz</strong>
          </span>
        </div>
      </div>

      {/* Time-Domain Demodulated IF/AF Oscilloscope */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs text-bone-muted">
          <span>{dict.notFound.waterfall.scopeLabel}</span>
          <span>
            {dict.notFound.waterfall.noiseFloor}: {Math.round(telemetry.noiseFloor * 100)}%
          </span>
        </div>
        <canvas
          ref={scopeRef}
          width={560}
          height={90}
          className="w-full h-[88px] block bg-[#090406] border border-cabinet-ridge/70 rounded-[2px]"
          aria-label={`${dict.notFound.waterfall.scopeLabel} (${Math.round(telemetry.signalStrength * 100)}%)`}
        />
      </div>

      {/* Scrolling 256-pt Radix-2 FFT Baseband Waterfall (±12 kHz centered on Tuned Dial) */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs text-bone-muted">
          <span>{dict.notFound.waterfall.spectrogramLabel}</span>
          <span>
            {dict.notFound.waterfall.tunerMarker}: {telemetry.effectiveMHz.toFixed(3)} MHz
          </span>
        </div>
        <div className="relative bg-[#090406] border border-cabinet-ridge/70 rounded-[2px] overflow-hidden">
          <canvas
            ref={waterfallRef}
            width={560}
            height={148}
            className="w-full h-[148px] block"
            aria-label={`${dict.notFound.waterfall.spectrogramLabel} (${telemetry.targetMHz.toFixed(3)} MHz)`}
          />
          <div
            className="absolute top-0 bottom-0 left-1/2 -ml-px w-0.5 bg-bone-lettering/85 pointer-events-none"
            aria-hidden="true"
          />
        </div>
        <div className="flex justify-between text-xs text-bone-muted">
          <span>-12 kHz</span>
          <span>0 kHz ({telemetry.effectiveMHz.toFixed(3)} MHz)</span>
          <span>+12 kHz</span>
        </div>
        {/* Band Dial Position Mini Locator Rail */}
        <div className="space-y-1 pt-1 border-t border-cabinet-ridge/40">
          <div className="relative h-2 bg-[#090406] border border-cabinet-ridge/60 rounded-[1px]">
            <div
              className="absolute top-0 bottom-0 w-1.5 -ml-0.5 bg-tuning-phosphor"
              style={{ left: `${Math.max(0, Math.min(100, dialFracPct))}%` }}
              aria-hidden="true"
            />
          </div>
          <div className="flex justify-between text-xs text-bone-muted">
            <span>{BAND_MIN_MHZ.toFixed(1)} MHz</span>
            <span>{((BAND_MIN_MHZ + BAND_MAX_MHZ) / 2).toFixed(1)} MHz</span>
            <span>{BAND_MAX_MHZ.toFixed(1)} MHz</span>
          </div>
        </div>
      </div>
    </section>
  );
}
