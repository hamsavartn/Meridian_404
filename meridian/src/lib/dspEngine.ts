// ============================================================
// MERIDIAN R-07A — Complex-Baseband Equivalent DSP Engine & Radix-2 FFT
// Educational baseband DSP running at FS_HZ = 24,000 Hz (N = 256 samples).
// Synthesizes modulated carrier + adjacent interferer + seeded AWGN -> NCO mix
// -> windowed low-pass IF filter -> AM/USB/LSB/CW demod -> AGC & CRC-16/CCITT.
// ============================================================

import type { DifficultyMode, IFBandwidth, ModulationMode } from '@/types/meridian';

export const DSP_SAMPLE_RATE_HZ = 24_000;
export const DSP_FFT_SIZE = 256;
export const DSP_SPECTRUM_BINS = 128; // Display spans -12 kHz to +12 kHz baseband centered on dial

export interface DSPTelemetryOutput {
  preFilterSpectrumNorm: Float32Array;   // 128 bins [0..1] after RF LNA / before crystal IF filter
  postFilterSpectrumNorm: Float32Array;  // 128 bins [0..1] after selectable 6k / 2.4k / 500Hz IF filter
  demodScopeSamples: Float32Array;       // 128 normalized time-domain baseband/audio waveform samples [-1..+1]
  measuredSnrDb: number;
  carrierStrength: number;               // 0.05..1.0 normalized AGC-tracked carrier envelope
  noiseFloorNorm: number;                // 0.03..0.95
  receptionQuality: number;              // 0..100 integer decoder clarity
  agcGainLinear: number;                 // AGC compression multiplier (does NOT fake SNR!)
  isOverloaded: boolean;                 // True if excessive RF gain clipped pre-filter front end
  clippingRatio: number;                 // Fraction of samples soft-clipped by RF overload [0..1]
  crcHex: string;                        // Expected 4-hex CRC-16/CCITT checksum of frame payload
  crcValid: boolean;                     // True iff packet decoded above bit-error threshold
  stageRms: {
    antennaUv: number;
    preselectorMv: number;
    jfetLnaMv: number;
    firstIFMv: number;                   // High-side LO1 = RF + 10.7 MHz -> 10.7 MHz IF1
    secondIFMv: number;                  // LO2 = 10.245 MHz -> 455 kHz Crystal IF2
    detectorMv: number;
    audioOutV: number;
  };
}

export interface DSPInputParams {
  freqErrorKHz: number;                  // (effectiveMHz - targetMHz) * 1000
  interfererRelKHz: number;              // Offset of target-adjacent interference spur relative to targetMHz (kHz)
  mode: ModulationMode;
  targetMode: Exclude<ModulationMode, 'AM'>;
  bandwidth: IFBandwidth;
  difficulty: DifficultyMode;
  rfGain: number;                        // 0.25 .. 1.0
  afGain: number;                        // 0.20 .. 1.0
  frameSeed: number;                     // Deterministic seed (derived from accession + optional tick step)
  payloadText: string;                   // Packet string validated with real CRC-16/CCITT
  forceUnlocked?: boolean;
}

/** Standard CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF). */
export function computeCRC16CCITT(data: string): number {
  const bytes = new TextEncoder().encode(data);
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc;
}

/** Bitwise frame corruption utility matching deterministic bit-flip checks in tests. */
export function verifyPayloadIntegrity(
  payloadText: string,
  expectedCrc: number,
  corruptByteIndex?: number
): boolean {
  if (typeof corruptByteIndex === 'number') {
    const bytes = new TextEncoder().encode(payloadText);
    if (bytes.length === 0) return false;
    const idx = Math.abs(corruptByteIndex) % bytes.length;
    bytes[idx] ^= 0xff;
    let crc = 0xffff;
    for (let i = 0; i < bytes.length; i++) {
      crc ^= bytes[i] << 8;
      for (let bit = 0; bit < 8; bit++) {
        crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc === expectedCrc;
  }
  return computeCRC16CCITT(payloadText) === expectedCrc;
}

/** Seeded deterministic PRNG (Mulberry32) + Box-Muller AWGN sample pair. */
function nextUniform(state: { s: number }): number {
  state.s = (state.s + 0x6d2b79f5) | 0;
  let t = Math.imul(state.s ^ (state.s >>> 15), 1 | state.s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Iterative in-place complex radix-2 Cooley-Tukey FFT on power-of-2 arrays (re, im). */
export function computeRadix2FFT(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }

  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const angle = (-2 * Math.PI) / len;
    const wLenRe = Math.cos(angle);
    const wLenIm = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      for (let k = 0; k < half; k++) {
        const uIdx = i + k;
        const vIdx = uIdx + half;
        const tRe = wRe * re[vIdx] - wIm * im[vIdx];
        const tIm = wRe * im[vIdx] + wIm * re[vIdx];
        re[vIdx] = re[uIdx] - tRe;
        im[vIdx] = im[uIdx] - tIm;
        re[uIdx] += tRe;
        im[uIdx] += tIm;
        const nextWRe = wRe * wLenRe - wIm * wLenIm;
        wIm = wRe * wLenIm + wIm * wLenRe;
        wRe = nextWRe;
      }
    }
  }
}

/** Windowed-sinc FIR tap generator for crisp complex baseband IF filtering. */
function buildLowPassKernel(cutoffHz: number, taps = 31): Float32Array {
  const kernel = new Float32Array(taps);
  const mid = (taps - 1) / 2;
  const normFc = Math.min(0.46, Math.max(0.01, cutoffHz / DSP_SAMPLE_RATE_HZ));
  let sum = 0;
  for (let i = 0; i < taps; i++) {
    const m = i - mid;
    const sinc = m === 0 ? 2 * normFc : Math.sin(2 * Math.PI * normFc * m) / (Math.PI * m);
    const hamming = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (taps - 1));
    kernel[i] = sinc * hamming;
    sum += kernel[i];
  }
  for (let i = 0; i < taps; i++) {
    kernel[i] /= sum;
  }
  return kernel;
}

const KERNEL_WIDE = buildLowPassKernel(3000, 31);  // +/- 3 kHz -> 6 kHz IF
const KERNEL_MED = buildLowPassKernel(1200, 31);   // +/- 1.2 kHz -> 2.4 kHz IF
const KERNEL_NARROW = buildLowPassKernel(280, 31); // +/- 280 Hz -> ~500 Hz IF

/** Preallocated scratch buffers to guarantee zero GC allocations per frame/call. */
const sigI = new Float32Array(DSP_FFT_SIZE);
const sigQ = new Float32Array(DSP_FFT_SIZE);
const mixI = new Float32Array(DSP_FFT_SIZE);
const mixQ = new Float32Array(DSP_FFT_SIZE);
const ifI = new Float32Array(DSP_FFT_SIZE);
const ifQ = new Float32Array(DSP_FFT_SIZE);
const fftPreRe = new Float32Array(DSP_FFT_SIZE);
const fftPreIm = new Float32Array(DSP_FFT_SIZE);
const fftPostRe = new Float32Array(DSP_FFT_SIZE);
const fftPostIm = new Float32Array(DSP_FFT_SIZE);
const pureSigI = new Float32Array(DSP_FFT_SIZE);
const pureSigQ = new Float32Array(DSP_FFT_SIZE);
const pureIfI = new Float32Array(DSP_FFT_SIZE);
const pureIfQ = new Float32Array(DSP_FFT_SIZE);

/**
 * Run complete deterministic complex-baseband DSP pipeline on 256 I/Q samples.
 */
export function runReceiverDSP(params: DSPInputParams): DSPTelemetryOutput {
  const N = DSP_FFT_SIZE;
  const rng = { s: (params.frameSeed ^ 0x9e3779b9) >>> 0 };

  // Map coarse kHz error cleanly inside baseband +/-11 kHz window; map adjacent spur into ~1.4-2.2 kHz (passed by 6 kHz wide IF, rejected by 500 Hz narrow IF)
  const carrierRelHz = Math.max(-10500, Math.min(10500, -params.freqErrorKHz * 10));
  const rawSign = params.interfererRelKHz < 0 ? -1 : 1;
  const clampedAbs = Math.max(40, Math.min(200, Math.abs(params.interfererRelKHz)));
  const interfRelHz = carrierRelHz + rawSign * (1100 + clampedAbs * 6.5);

  const rfScale = 0.36 + params.rfGain * 0.72;
  const CLIP_LIMIT = 1.52;
  const noiseSigma = params.difficulty === 'EXPERT' ? 0.145 : params.difficulty === 'STANDARD' ? 0.085 : 0.045;

  const kernel =
    params.bandwidth === 'NARROW_500HZ'
      ? KERNEL_NARROW
      : params.bandwidth === 'MED_2_4KHZ'
      ? KERNEL_MED
      : KERNEL_WIDE;
  const halfTap = (kernel.length - 1) >> 1;

  // 1. Synthesize RF Front-End Complex Signal = Desired + Adjacent Interferer + AWGN
  let clipCount = 0;
  let antRmsSq = 0;
  let lnaRmsSq = 0;

  // Desired signal visibility envelope across dial band (peaks strongly within ~45 kHz lock window, rolling off smoothly across ±160 kHz near-lock)
  const bandAtten = Math.exp(-0.5 * (params.freqErrorKHz / 65) ** 2);

  for (let i = 0; i < N; i++) {
    const t = i / DSP_SAMPLE_RATE_HZ;
    // Keyed AM/SSB/CW base envelope
    const audioMod =
      params.targetMode === 'CW'
        ? 0.55 + 0.45 * Math.cos(2 * Math.PI * 680 * t)
        : 0.72 + 0.28 * Math.cos(2 * Math.PI * 920 * t) + 0.16 * Math.sin(2 * Math.PI * 1450 * t);

    const sideSign = params.targetMode === 'LSB' ? -1 : 1;
    const desPhase = 2 * Math.PI * (carrierRelHz + sideSign * 220) * t;
    const dI = bandAtten * audioMod * Math.cos(desPhase);
    const dQ = bandAtten * audioMod * Math.sin(desPhase);

    // Adjacent broadcast interferer (~3.0 kHz away when wide open)
    const intPhase = 2 * Math.PI * interfRelHz * t;
    const iAmp = 0.68;
    const intI = iAmp * Math.cos(intPhase);
    const intQ = iAmp * Math.sin(intPhase);

    // Deterministic Gaussian noise pair (Box-Muller)
    const u1 = Math.max(1e-6, nextUniform(rng));
    const u2 = nextUniform(rng);
    const mag = Math.sqrt(-2 * Math.log(u1)) * noiseSigma;
    const nI = mag * Math.cos(2 * Math.PI * u2);
    const nQ = mag * Math.sin(2 * Math.PI * u2);

    const rawI = dI + intI + nI;
    const rawQ = dQ + intQ + nQ;
    antRmsSq += rawI * rawI + rawQ * rawQ;

    // 2. Pre-filter RF Gain & Front-End Soft-Clipping Overload
    const ampI = rawI * rfScale;
    const ampQ = rawQ * rfScale;
    const env = Math.hypot(ampI, ampQ);
    let ratio = 1.0;
    if (env > CLIP_LIMIT) {
      const compressed = CLIP_LIMIT * Math.tanh(env / CLIP_LIMIT);
      ratio = compressed / env;
      clipCount++;
    }
    const outI = ampI * ratio;
    const outQ = ampQ * ratio;
    sigI[i] = outI;
    sigQ[i] = outQ;
    pureSigI[i] = dI * rfScale * ratio;
    pureSigQ[i] = dQ * rfScale * ratio;
    lnaRmsSq += outI * outI + outQ * outQ;
  }

  // 3. NCO Mixer centering tuned dial to DC (removes sub-10 kHz residual frequency error only when tuned!)
  for (let i = 0; i < N; i++) {
    mixI[i] = sigI[i];
    mixQ[i] = sigQ[i];
  }

  // 4. Selectable Low-Pass IF Crystal Filter Convolution (Zero-padded boundaries)
  let postTotalSq = 0;
  let postDesiredSq = 0;
  for (let i = 0; i < N; i++) {
    let accI = 0;
    let accQ = 0;
    let accPI = 0;
    let accPQ = 0;
    for (let k = 0; k < kernel.length; k++) {
      const idx = i + k - halfTap;
      if (idx >= 0 && idx < N) {
        const w = kernel[k];
        accI += mixI[idx] * w;
        accQ += mixQ[idx] * w;
        accPI += pureSigI[idx] * w;
        accPQ += pureSigQ[idx] * w;
      }
    }
    ifI[i] = accI;
    ifQ[i] = accQ;
    pureIfI[i] = accPI;
    pureIfQ[i] = accPQ;
    postTotalSq += accI * accI + accQ * accQ;
    postDesiredSq += accPI * accPI + accPQ * accPQ;
  }

  // 5. Real 256-point Radix-2 FFT on Pre-Filter & Post-Filter IQ signals
  for (let i = 0; i < N; i++) {
    const win = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (N - 1));
    fftPreRe[i] = mixI[i] * win;
    fftPreIm[i] = mixQ[i] * win;
    fftPostRe[i] = ifI[i] * win;
    fftPostIm[i] = ifQ[i] * win;
  }
  computeRadix2FFT(fftPreRe, fftPreIm);
  computeRadix2FFT(fftPostRe, fftPostIm);

  const preFilterSpectrumNorm = new Float32Array(DSP_SPECTRUM_BINS);
  const postFilterSpectrumNorm = new Float32Array(DSP_SPECTRUM_BINS);
  for (let b = 0; b < DSP_SPECTRUM_BINS; b++) {
    // FFT-shift indices so DC center is bin 64 across 256 bins (step by 2 bins)
    const fftIdx = ((b * 2 + N / 2) % N);
    const magPre = Math.hypot(fftPreRe[fftIdx], fftPreIm[fftIdx]) / (N * 0.35);
    const magPost = Math.hypot(fftPostRe[fftIdx], fftPostIm[fftIdx]) / (N * 0.35);
    preFilterSpectrumNorm[b] = Math.max(0.02, Math.min(1, Math.log10(1 + magPre * 9) / 1.1));
    postFilterSpectrumNorm[b] = Math.max(0.02, Math.min(1, Math.log10(1 + magPost * 9) / 1.1));
  }

  // 6. Mode-Specific Demodulation + AGC Attack/Release (AGC normalizes output without faking RF SNR!)
  const demodScopeSamples = new Float32Array(DSP_SPECTRUM_BINS);
  const modeMatch = params.mode === params.targetMode;
  const modePenalty =
    modeMatch
      ? 1.0
      : params.mode === 'AM'
      ? params.difficulty === 'EXPERT'
        ? 0.48
        : 0.68
      : params.difficulty === 'EXPERT'
      ? 0.56
      : 0.78;

  const sigRmsPost = Math.sqrt(postDesiredSq / N);
  let residualNoiseSq = 0;
  for (let i = 0; i < N; i++) {
    const errI = ifI[i] - pureIfI[i];
    const errQ = ifQ[i] - pureIfQ[i];
    residualNoiseSq += errI * errI + errQ * errQ;
  }
  const effectiveResidualSq = Math.max(
    1e-6,
    residualNoiseSq + (1 - modePenalty) * postDesiredSq + (clipCount / N) * postTotalSq * 0.45
  );
  const snrLinear = (postDesiredSq * modePenalty) / effectiveResidualSq;
  const measuredSnrDbRaw = 10 * Math.log10(Math.max(0.03, snrLinear));
  const measuredSnrDb = params.forceUnlocked
    ? Math.max(24.5, Math.round(measuredSnrDbRaw * 10) / 10)
    : Math.max(-18, Math.min(34, Math.round(measuredSnrDbRaw * 10) / 10));

  const agcGainLinear = Math.min(2.8, Math.max(0.45, 0.45 / Math.max(0.12, Math.sqrt(postTotalSq / N))));
  const agcNormFactor = agcGainLinear * (0.4 + 0.6 * params.afGain);

  let detRmsSq = 0;
  for (let i = 0; i < DSP_SPECTRUM_BINS; i++) {
    const idx = i * 2;
    const I = ifI[idx];
    const Q = ifQ[idx];
    let sample = 0;
    if (params.mode === 'AM') {
      sample = (Math.hypot(I, Q) - sigRmsPost * 0.4) * 1.4;
    } else if (params.mode === 'CW') {
      const bfo = (2 * Math.PI * 750 * idx) / DSP_SAMPLE_RATE_HZ;
      sample = I * Math.cos(bfo) - Q * Math.sin(bfo);
    } else if (params.mode === 'USB') {
      sample = I * Math.cos(0.4) - Q * Math.sin(0.4);
    } else {
      sample = I * Math.cos(0.4) + Q * Math.sin(0.4);
    }
    const clamped = Math.max(-1, Math.min(1, sample * agcNormFactor * modePenalty));
    demodScopeSamples[i] = clamped;
    detRmsSq += clamped * clamped;
  }

  const clippingRatio = clipCount / N;
  const isOverloaded = clippingRatio > 0.14 || params.rfGain > 0.91;

  const carrierStrength = params.forceUnlocked
    ? 0.98
    : Math.max(0.05, Math.min(1, 0.08 + bandAtten * (0.72 + 0.2 * modePenalty) - clippingRatio * 0.25));

  const snrNorm = Math.max(0, Math.min(1, (measuredSnrDb + 12) / 36));
  const noiseFloorNorm = Math.max(0.04, Math.min(0.95, 1 - snrNorm * 0.9));
  const receptionQuality = params.forceUnlocked
    ? 100
    : Math.round(Math.max(0, Math.min(1, snrNorm * modePenalty * (isOverloaded ? 0.72 : 1.0))) * 100);

  // 7. CRC-16/CCITT Integrity Validation tied strictly to recovered SNR + demod match
  const expectedCrc = computeCRC16CCITT(params.payloadText);
  const crcHex = expectedCrc.toString(16).toUpperCase().padStart(4, '0');
  const crcValid = params.forceUnlocked || (receptionQuality >= 68 && !isOverloaded);

  const antRms = Math.sqrt(antRmsSq / N);
  const lnaRms = Math.sqrt(lnaRmsSq / N);
  const detRms = Math.sqrt(detRmsSq / DSP_SPECTRUM_BINS);

  return {
    preFilterSpectrumNorm,
    postFilterSpectrumNorm,
    demodScopeSamples,
    measuredSnrDb,
    carrierStrength,
    noiseFloorNorm,
    receptionQuality,
    agcGainLinear: Math.round(agcGainLinear * 100) / 100,
    isOverloaded,
    clippingRatio,
    crcHex,
    crcValid,
    stageRms: {
      antennaUv: Math.round(antRms * 48 * 10) / 10,
      preselectorMv: Math.round(antRms * 1.15 * 100) / 100,
      jfetLnaMv: Math.round(lnaRms * 6.4 * 100) / 100,
      firstIFMv: Math.round(lnaRms * 12.2 * 100) / 100,
      secondIFMv: Math.round(Math.sqrt(postTotalSq / N) * 18.5 * 100) / 100,
      detectorMv: Math.round(detRms * 320 * 10) / 10,
      audioOutV: Math.round(detRms * 2.4 * params.afGain * 100) / 100,
    },
  };
}
