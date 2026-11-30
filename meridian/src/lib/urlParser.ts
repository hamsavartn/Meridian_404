// ============================================================
// MERIDIAN LISTENING STATION 07 — URL → Haunted Transmission Builder
// Local deterministic transformation with safe input sanitization.
// ============================================================

import type { ModulationMode, TransmissionFragment, TransmissionRecord } from '@/types/meridian';
import { getSuggestion } from './routeSuggestions';

/** Deterministic 10-char hex fingerprint (40-bit dual-pass FNV-1a) from input string. */
function slugFingerprint(input: string): string {
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193) >>> 0;
  }
  let h2 = 0x9e3779b1;
  for (let i = input.length - 1; i >= 0; i--) {
    h2 ^= input.charCodeAt(i);
    h2 = Math.imul(h2, 0x01000193) >>> 0;
  }
  const partA = h1.toString(16).toUpperCase().padStart(8, '0');
  const partB = (h2 & 0xff).toString(16).toUpperCase().padStart(2, '0');
  return `${partA}${partB}`;
}

/** Deterministic pseudo-random float in half-open interval [min, max). */
function seededFloat(seed: string, salt: string, min: number, max: number): number {
  const full = seed + salt;
  let h = 0;
  for (let i = 0; i < full.length; i++) {
    h = (Math.imul(31, h) + full.charCodeAt(i)) >>> 0;
  }
  return min + ((h % 10000) / 10000) * (max - min);
}

/** Deterministic inclusive integer in [min, max]. */
function seededInclusiveInt(seed: string, salt: string, min: number, max: number): number {
  const span = max - min + 1;
  return min + Math.floor(seededFloat(seed, salt, 0, span));
}

function slugToLabel(raw: string): string {
  return (
    raw
      .replace(/[/_-]/g, ' ')
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Unlisted Carrier'
  );
}

const OPERATORS = [
  'C. Lorne (Night Watch)',
  'R. Vashti (HF Desk)',
  'M. Okafor (Field Receiver)',
  'J. Whitmore (Last Shift)',
  'T. Nkosi (ELF Listener)',
  'S. Halvorsen (Coil Rigging)',
];

const BROADCAST_CORES = [
  `Station 07 signed off manual watch years ago, yet the ridge coils still catch what never reached the index. The destination "/{PATH}" left no catalog entry here — only a quiet carrier holding steady in the dark.`,
  `If you are hearing this, the tuning needle stayed patient through the static. Whatever rested at "/{PATH}" has moved along the dial, or dissolved before consolidation. Follow the lit marker home whenever you are ready.`,
  `Watch log closing. Every real measurement we preserved was carried out before power-down; "/{PATH}" was only a whisper in the night static. Leave a lantern by the gate and return to the working index.`,
];

const OPERATOR_MARGIN_NOTES = [
  `Red ink note along log margin: "Do not chase phantom frequencies past midnight. The home beacon on / stays lit regardless of whether the watchman locks the carrier."`,
  `Hand-penciled postscript inside receiver cabinet door: "Coils warmed, static calm. If the page you crossed the moors for is gone, Station 07's active logs still answer cleanly."`,
  `Margin observation: "Notice how quiet the band gets just 0.03 MHz before lock. The signal doesn't fight the static — it waits inside it."`,
];

const TARGET_MODES: readonly Exclude<ModulationMode, 'AM'>[] = ['USB', 'CW', 'LSB'];

const SECRET_CADENCE = '· — · ·   |   — — —   |   · · — — —';
const SECRET_DECODED =
  'Sub-carrier station ID: "L-07 // Watching in quiet. The road home is open at /."';

/** Build a deterministic Haunted Last Transmission record from any missing URL pathname. */
export function buildTransmissionRecord(pathname: string): TransmissionRecord {
  let safe = pathname;
  try {
    safe = decodeURIComponent(pathname);
  } catch {
    /* keep raw malformed escape string safely */
  }
  safe = safe.replace(/^\/+/, '').slice(0, 200);

  const fingerprint = slugFingerprint(safe);
  const accession = `MRO-404-${fingerprint}`;
  const seed = safe || 'quiet-static';

  // Original shortwave band [18.120 .. 19.480 MHz] quantized to 5 kHz steps (distinct from sample 40.4 MHz)
  const stepIndex = seededInclusiveInt(seed, 'freq-step', 0, 272);
  const targetMHz = Math.round((18.12 + stepIndex * 0.005) * 1000) / 1000;
  const targetMode = TARGET_MODES[seededInclusiveInt(seed, 'mode', 0, TARGET_MODES.length - 1)];
  const interferenceOffsetMHz =
    seededInclusiveInt(seed, 'interf-dir', 0, 1) === 0 ? 0.115 : -0.115;

  const year = seededInclusiveInt(seed, 'yr', 1979, 1994);
  const month = String(seededInclusiveInt(seed, 'mo', 1, 12)).padStart(2, '0');
  const day = String(seededInclusiveInt(seed, 'dy', 1, 28)).padStart(2, '0');
  const hh = String(seededInclusiveInt(seed, 'hh', 0, 23)).padStart(2, '0');
  const mm = String(seededInclusiveInt(seed, 'mn', 0, 59)).padStart(2, '0');
  const ss = String(seededInclusiveInt(seed, 'ss', 0, 59)).padStart(2, '0');
  const watchEpoch = `${year}-${month}-${day} ${hh}:${mm}:${ss} UTC`;

  const opIdx = seededInclusiveInt(seed, 'op', 0, OPERATORS.length - 1);
  const seedVariant = seededInclusiveInt(seed, 'msg', 0, BROADCAST_CORES.length - 1) as 0 | 1 | 2;
  const simField = Math.round(seededFloat(seed, 'fnt', 47850, 49200));
  const decodedSlug = slugToLabel(safe);
  const safeDisplayPath = safe || 'unlisted-frequency';

  const fragments: [TransmissionFragment, TransmissionFragment, TransmissionFragment] = [
    {
      id: 'stage-1',
      offsetLabel: 'T+00:04s',
      snrLabel: '+4.2 dB MARGINAL',
      confidenceLabel: 'PARTIAL CARRIER',
      noisyText: `...st~t~on 07... ~~nsigned off... car~ier ${targetMHz.toFixed(3)}...`,
      clearText: `Station 07 automatic beacon pulsing on ${targetMHz.toFixed(3)} MHz — unindexed path detected.`,
    },
    {
      id: 'stage-2',
      offsetLabel: 'T+00:19s',
      snrLabel: '+14.8 dB SYNCHRONIZING',
      confidenceLabel: 'FRAGMENT INTERCEPT',
      noisyText: `...log ${decodedSlug} ~ot cata~~ged... field ~ ${simField.toLocaleString('en-US')} nT...`,
      clearText: `Requested record "${decodedSlug}" was never cataloged in the active directory (simulated watch ${simField.toLocaleString('en-US')} nT).`,
    },
    {
      id: 'stage-3',
      offsetLabel: 'T+00:41s',
      snrLabel: '+26.4 dB PHOSPHOR LOCK',
      confidenceLabel: 'FINAL BROADCAST VERIFIED',
      noisyText: `...route ~~me ~till open... use / ...`,
      clearText: BROADCAST_CORES[seedVariant].replace(/\{PATH\}/g, safeDisplayPath),
    },
  ];

  return {
    accession,
    requestedPath: `/${safe}`,
    decodedSlug,
    targetMHz,
    targetMode,
    seedVariant,
    interferenceOffsetMHz,
    bandLabel: '17.400 – 19.800 MHz SHORTWAVE (SIMULATED)',
    watchEpoch,
    operatorName: OPERATORS[opIdx],
    simulatedFlux: `${simField.toLocaleString('en-US')} nT (simulated watch)`,
    fragments,
    finalMessage: BROADCAST_CORES[seedVariant].replace(/\{PATH\}/g, safeDisplayPath),
    operatorNote: OPERATOR_MARGIN_NOTES[seedVariant],
    secretCadence: SECRET_CADENCE,
    secretDecoded: SECRET_DECODED,
    suggestion: getSuggestion(safe),
  };
}
