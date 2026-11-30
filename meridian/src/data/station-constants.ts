// ============================================================
// MERIDIAN LISTENING STATION 07 — Single Canonical Constants Source
// Prevents any cross-page drift between Homepage, Globe, Observatory,
// Research Lab, Archive, and Field Notes.
// ============================================================

import { IGRF_14_METADATA } from './igrf14-1994';

export const CANONICAL_IMPOSSIBLE_WATCH_TIME = '02:17:04 UTC';

export interface CanonicalStationSpec {
  id: string;
  code: string;
  name: string;
  classification: 'FICTIONAL STATION' | 'REAL BGS STATION' | 'SIMULATED FOOTPOINT';
  latDeg: number;
  lonDeg: number;
  elevationM: number;
  commissionYear: number;
  standDownYear: number | null;
  epochUsed: number;
  igrf14Model: {
    xNorthNT: number;
    yEastNT: number;
    zDownNT: number;
    hHorizNT: number;
    fTotalNT: number;
    declinationDeg: number;
    inclinationDeg: number;
  };
  narrativeReadingNote: string;
  sourceAttribution: string;
  archiveSlug: string;
}

/** Canonical coordinates & IGRF-14 degree-10 computed elements (verified via NOAA igrf14coeffs.txt). */
export const CANONICAL_STATIONS: readonly CanonicalStationSpec[] = [
  {
    id: 'station-07',
    code: 'MRO-07 (FICTIONAL)',
    name: 'MERIDIAN Listening Station 07',
    classification: 'FICTIONAL STATION',
    latDeg: 51.4,
    lonDeg: -2.1,
    elevationM: 112,
    commissionYear: 1979,
    standDownYear: 1994,
    epochUsed: 1994.0,
    igrf14Model: {
      xNorthNT: 18942.4,
      yEastNT: -1652.3,
      zDownNT: 44110.1,
      hHorizNT: 19014.3,
      fTotalNT: 48033.8,
      declinationDeg: -4.99,
      inclinationDeg: 66.68,
    },
    narrativeReadingNote: 'Fictional southwest England inland limestone ridge listening post (~34 km east of Bristol); simulated March 1992 14.2 Hz ELF anomalous induction trace recorded alongside IGRF-14 historical baseline.',
    sourceAttribution: 'Fictional station metadata; main field computed from NOAA IGRF-14 (1994.0, N_max = 10)',
    archiveSlug: 'anomaly-1992-03',
  },
  {
    id: 'hartland',
    code: 'HAD (BGS)',
    name: 'Hartland Magnetic Observatory',
    classification: 'REAL BGS STATION',
    latDeg: 50.995,
    lonDeg: -4.484, // 355.516 deg E
    elevationM: 95,
    commissionYear: 1957,
    standDownYear: null,
    epochUsed: 1994.0,
    igrf14Model: {
      xNorthNT: 19131.5,
      yEastNT: -1984.5,
      zDownNT: 43892.0,
      hHorizNT: 19234.2,
      fTotalNT: 47921.5,
      declinationDeg: -5.92,
      inclinationDeg: 66.34,
    },
    narrativeReadingNote: 'Official British Geological Survey (BGS) / INTERMAGNET reference station operating continuously since 1957.',
    sourceAttribution: 'BGS Hartland (https://geomag.bgs.ac.uk/operations/hartland.html) + IGRF-14 (1994.0)',
    archiveSlug: 'station-07-baseline',
  },
  {
    id: 'lerwick',
    code: 'LER (BGS)',
    name: 'Lerwick Magnetic Observatory',
    classification: 'REAL BGS STATION',
    latDeg: 60.138,
    lonDeg: -1.183, // 358.817 deg E
    elevationM: 85,
    commissionYear: 1922,
    standDownYear: null,
    epochUsed: 1994.0,
    igrf14Model: {
      xNorthNT: 14698.8,
      yEastNT: -1746.6,
      zDownNT: 47955.6,
      hHorizNT: 14802.2,
      fTotalNT: 50188.0,
      declinationDeg: -6.78,
      inclinationDeg: 72.85,
    },
    narrativeReadingNote: 'Official BGS / INTERMAGNET observatory in Shetland operating magnetic measurements since 1922.',
    sourceAttribution: 'BGS Lerwick (https://geomag.bgs.ac.uk/operations/lerwick.html) + IGRF-14 (1994.0)',
    archiveSlug: 'solar-storm-1989',
  },
  {
    id: 'spb-mod',
    code: 'SPB-MOD (SIMULATED)',
    name: 'High-Arctic Conjugate Model Point',
    classification: 'SIMULATED FOOTPOINT',
    latDeg: 78.2,
    lonDeg: 15.6,
    elevationM: 0,
    commissionYear: 1994,
    standDownYear: null,
    epochUsed: 1994.0,
    igrf14Model: {
      xNorthNT: 7941.2,
      yEastNT: 215.4,
      zDownNT: 53118.6,
      hHorizNT: 7944.1,
      fTotalNT: 53709.3,
      declinationDeg: 1.55,
      inclinationDeg: 81.5,
    },
    narrativeReadingNote: 'Simulated high-latitude model conjugate footpoint near Svalbard — NOT an official BGS or INTERMAGNET station.',
    sourceAttribution: 'Simulated model point; spherical-harmonic main field evaluated via NOAA IGRF-14 (1994.0)',
    archiveSlug: 'declination-shift-1987',
  },
];

export const STATION_CANONICAL_METRICS = {
  stationCode: 'MRO-07',
  coordinatesLabel: '51.40°N, 2.10°W',
  operatingSpan: '1979 – 1994',
  listeningBandLabel: '17.400 – 19.800 MHz',
  epoch1979IGRF14: {
    epoch: 1979.0,
    fTotalNT: 47811.2,
    hHorizNT: 18904.9,
    zDownNT: 43914.9,
    decDeg: -7.11,
    incDeg: 66.71,
  },
  epoch1994IGRF14: {
    epoch: 1994.0,
    fTotalNT: 48033.8,
    hHorizNT: 19014.3,
    zDownNT: 44110.1,
    decDeg: -4.99,
    incDeg: 66.68,
  },
  igrfModelSummary: `${IGRF_14_METADATA.modelName} (N_max=${IGRF_14_METADATA.maxDegree} @ ${IGRF_14_METADATA.epoch.toFixed(1)})`,
  anomaly1992Note: 'Simulated 14.2 Hz local ELF coil induction event (explicitly outside Pc1–Pc5 2 mHz–5 Hz bands)',
} as const;
