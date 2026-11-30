// ============================================================
// MERIDIAN LISTENING STATION 07 — Deterministic DSP-Backed Carrier Signal Model
// Couples dial MHz, BFO fine kHz vernier, IF bandwidth selectivity,
// modulation mode, & RF/AF gain directly through runReceiverDSP (24 kHz baseband I/Q
// + 256-pt Radix-2 FFT + AGC + CRC-16/CCITT integrity verification).
// ============================================================

import { runReceiverDSP } from './dspEngine';
import type {
  DifficultyMode,
  IFBandwidth,
  ModulationMode,
  ReceiverPhase,
  SignalTelemetry,
} from '@/types/meridian';

export const BAND_MIN_MHZ = 17.4;
export const BAND_MAX_MHZ = 19.8;
export const FINE_MIN_KHZ = -5;
export const FINE_MAX_KHZ = 5;
export const DEFAULT_TUNER_MHZ = 17.75;
export const LOCK_TOLERANCE_MHZ = 0.045;
export const NEAR_LOCK_TOLERANCE_MHZ = 0.16;

export function clampTunerMHz(mhz: number): number {
  const clamped = Math.max(BAND_MIN_MHZ, Math.min(BAND_MAX_MHZ, mhz));
  return Math.round(clamped * 1000) / 1000;
}

export function clampFineKHz(khz: number): number {
  const clamped = Math.max(FINE_MIN_KHZ, Math.min(FINE_MAX_KHZ, khz));
  return Math.round(clamped * 10) / 10;
}

export interface SignalComputeOptions {
  fineOffsetKHz?: number;
  mode?: ModulationMode;
  targetMode?: Exclude<ModulationMode, 'AM'>;
  bandwidth?: IFBandwidth;
  difficulty?: DifficultyMode;
  interferenceOffsetMHz?: number;
  afGain?: number;
  seedHash?: string;
  payloadText?: string;
  frameTick?: number;
}

function hashSeedInt(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * Derive complete receiver telemetry from live baseband DSP pipeline.
 */
export function computeSignalTelemetry(
  tunerMHz: number,
  targetMHz: number,
  phase: ReceiverPhase,
  gainLevel = 0.78,
  opts: SignalComputeOptions = {}
): SignalTelemetry {
  const fineKHz = clampFineKHz(opts.fineOffsetKHz ?? 0);
  const effectiveMHz = Math.round((tunerMHz + fineKHz * 0.001) * 10000) / 10000;
  const deltaMHz = Math.abs(effectiveMHz - targetMHz);
  const freqErrorKHz = Math.round((effectiveMHz - targetMHz) * 10000) / 10;
  const bandSpan = BAND_MAX_MHZ - BAND_MIN_MHZ;
  const peakNorm = (targetMHz - BAND_MIN_MHZ) / bandSpan;

  const interfDelta = opts.interferenceOffsetMHz ?? 0.115;
  const interfMHz = clampTunerMHz(targetMHz + interfDelta);
  const interferenceBinNorm = Math.max(
    0.04,
    Math.min(0.96, (interfMHz - BAND_MIN_MHZ) / bandSpan)
  );

  const mode = opts.mode ?? 'USB';
  const targetMode = opts.targetMode ?? 'USB';
  const bandwidth = opts.bandwidth ?? 'MED_2_4KHZ';
  const difficulty = opts.difficulty ?? 'STANDARD';
  const forceUnlocked = phase === 'TRANSMISSION_COMPLETE' || phase === 'SECRET_REVEALED';

  const baseSeed = hashSeedInt(opts.seedHash ?? `MRO-07-${targetMHz.toFixed(3)}`);
  const frameSeed = (baseSeed + (opts.frameTick ?? 0) * 104729) >>> 0;
  const payloadText = opts.payloadText ?? `MRO-07|${targetMHz.toFixed(3)}|${targetMode}`;

  const dsp = runReceiverDSP({
    freqErrorKHz,
    interfererRelKHz: interfDelta * 1000,
    mode,
    targetMode,
    bandwidth,
    difficulty,
    rfGain: gainLevel,
    afGain: opts.afGain ?? 0.72,
    frameSeed,
    payloadText,
    forceUnlocked,
  });

  const isLocked =
    deltaMHz <= LOCK_TOLERANCE_MHZ ||
    phase === 'LOCKED' ||
    phase === 'FRAGMENT_RECOVERED' ||
    forceUnlocked;

  const lampState: SignalTelemetry['lampState'] = isLocked
    ? 'PHOSPHOR_LOCK'
    : deltaMHz <= NEAR_LOCK_TOLERANCE_MHZ
    ? 'WARM_DRIFT'
    : 'RED_STANDBY';

  const unlockedStages = forceUnlocked
    ? 5
    : phase === 'FRAGMENT_RECOVERED'
    ? 3
    : isLocked && dsp.receptionQuality >= 68
    ? 3
    : isLocked
    ? 2
    : deltaMHz <= NEAR_LOCK_TOLERANCE_MHZ
    ? 1
    : 0;

  const stageIndex: 1 | 2 | 3 =
    phase === 'FRAGMENT_RECOVERED' ||
    forceUnlocked ||
    (isLocked && dsp.receptionQuality >= 68 && !dsp.isOverloaded)
      ? 3
      : isLocked || deltaMHz <= NEAR_LOCK_TOLERANCE_MHZ
      ? 2
      : 1;

  return {
    tunerMHz: clampTunerMHz(tunerMHz),
    fineOffsetKHz: fineKHz,
    effectiveMHz,
    targetMHz,
    deltaMHz: Math.round(deltaMHz * 1000) / 1000,
    freqErrorKHz,
    signalStrength: dsp.carrierStrength,
    snrDb: dsp.measuredSnrDb,
    noiseFloor: dsp.noiseFloorNorm,
    legibility: dsp.receptionQuality / 100,
    receptionQuality: dsp.receptionQuality,
    sMeterAngleDeg: -42 + dsp.carrierStrength * 84,
    lampState,
    unlockedStages,
    stageIndex,
    peakBinNorm: Math.max(0.05, Math.min(0.95, peakNorm)),
    interferenceBinNorm,
    agcGainLinear: dsp.agcGainLinear,
    isOverloaded: dsp.isOverloaded,
    clippingRatio: dsp.clippingRatio,
    crcHex: dsp.crcHex,
    crcValid: dsp.crcValid,
    preFilterSpectrumNorm: dsp.preFilterSpectrumNorm,
    postFilterSpectrumNorm: dsp.postFilterSpectrumNorm,
    demodScopeSamples: dsp.demodScopeSamples,
    stageRms: dsp.stageRms,
  };
}

/** Mask text smoothly according to real-time carrier legibility [0..1] for stage previews. */
export function corruptSignalText(clearText: string, legibility: number, seedHash: string): string {
  if (legibility >= 0.9) return clearText;
  const chars = Array.from(clearText);
  let h = 0x811c9dc5;
  for (let i = 0; i < seedHash.length; i++) {
    h ^= seedHash.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const maskGlyphs = ['·', '░', '▒', '~', '—'];
  return chars
    .map((ch, idx) => {
      if (ch === ' ' || ch === '\n') return ch;
      const roll = ((h ^ (idx * 2654435761)) >>> 0) % 100;
      if (roll < legibility * 100) return ch;
      return maskGlyphs[(idx + roll) % maskGlyphs.length];
    })
    .join('');
}
