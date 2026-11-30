// ============================================================
// MERIDIAN LISTENING STATION 07 — Operational Chronology
// Aligned cleanly with Archive Records & Field Notes years.
// ============================================================

export interface TimelineEvent {
  year: string;
  title: string;
  desc: string;
  href: string;
}

export const OBSERVATORY_TIMELINE: TimelineEvent[] = [
  {
    year: '1979',
    title: 'Internal Coil & Receiver Calibration',
    desc: 'Pre-commissioning check of the HF watch receiver dial and Helmholtz reference coils against house transfer loops.',
    href: '/archive/field-calibration-1979',
  },
  {
    year: '1979',
    title: 'Commissioning of Listening Station 07',
    desc: 'Limestone listening vault opened in southwest England; NOAA IGRF-14 Epoch 1979.0 reference logged (F = 47,811 nT, I = 66.71°).',
    href: '/archive/station-07-baseline',
  },
  {
    year: '1987',
    title: 'Crustal Declination Survey',
    desc: 'Regional borehole campaign uncovered a localized pyrrhotite remanence offset against projected IGRF main field.',
    href: '/archive/declination-shift-1987',
  },
  {
    year: '1987',
    title: 'Borehole Sonde Acoustic Coupling',
    desc: 'Deep induction probes logged faint rock tremor synchronized with ULF Pc3 geomagnetic pulsations.',
    href: '/field-notes/borehole-three-resonance',
  },
  {
    year: '1989',
    title: 'March 1989 Severe Solar Storm',
    desc: 'Planetary Kp reached 9 during violent magnetosphere compression and auroral blackout across shortwave paths.',
    href: '/archive/solar-storm-1989',
  },
  {
    year: '1991',
    title: 'R-07A Solid-State Receiver Overhaul',
    desc: 'Matched JFET front-end alignment, air-variable capacitor stator cleaning, and crystal IF filter calibration for low-light watch operators.',
    href: '/archive/coil-array-maintenance-1991',
  },
  {
    year: '1992',
    title: '14.2 Hz ELF Coil Transient Event',
    desc: 'Unexplained 4.2-second out-of-band resonance during planetary quiet (Kp = 1+); HAD & LER confirmed local K = 1.',
    href: '/archive/anomaly-1992-03',
  },
  {
    year: '1994',
    title: 'Final Shift Sign-Off',
    desc: 'Last operator J. Whitmore closed the manual log at 02:41 UTC, leaving the listening receiver in standby.',
    href: '/field-notes/final-log-station-closing',
  },
];
