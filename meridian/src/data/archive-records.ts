// ============================================================
// MERIDIAN LISTENING STATION 07 — Archive Record Dataset
// Fictional scientific observations grounded in BGS/ISGI/IGRF/USGS conventions
// ============================================================

export interface ArchiveRecordContent {
  slug: string;
  accession: string;
  title: string;
  date: string;
  year: number;
  category: 'GEOMAGNETIC_ANOMALY' | 'BASELINE' | 'MAINTENANCE' | 'FIELD_OBSERVATION' | 'SOLAR_EVENT';
  classification: 'UNRESTRICTED' | 'RESTRICTED' | 'ARCHIVED';
  technicianName: string;
  summary: string;
  fieldStrength: string;
  anomalyIndex: string;
  declination: string;
  inclination: string;
  fullText: string;
  relatedSlugs: string[];
}

export const ARCHIVE_RECORDS: ArchiveRecordContent[] = [
  {
    slug: 'anomaly-1992-03',
    accession: 'MRO-ARC-1992-03B',
    title: 'Anomalous Field Declination & ELF Transient: March 1992',
    date: '1992-03-14 02:41:07 UTC',
    year: 1992,
    category: 'GEOMAGNETIC_ANOMALY',
    classification: 'RESTRICTED',
    technicianName: 'C. Lorne',
    fieldStrength: '47,862 nT (sim. 1992 anomaly)',
    anomalyIndex: '7.4',
    declination: '-5.22°',
    inclination: '66.69°',
    summary: 'Station 07 induction receiver logged a 4.2-second horizontal drop and 14.2 Hz ELF coil transient during planetary quiet (Kp = 1+).',
    fullText: `At 02:41:07 UTC on 14 March 1992, the three-axis fluxgate receiver at Listening Station 07 (fictional coordinate 51.40° N, 2.10° W) departed sharply from the secular reference baseline (~48,005 nT interpolated toward the NOAA IGRF-14 Epoch 1994.0 benchmark F = 48,034 nT). Simulated total field F dipped to 47,862 nT before returning to quiet trend.

Simultaneously, the high-gain ELF induction coil channel isolated coherent sinusoidal bursts centered at 14.2 Hz for 4.2 seconds. Note on taxonomy: standard IAGA/USGS magnetospheric micropulsations occupy Pc1–Pc5 (2 mHz to 5 Hz); this fictional 14.2 Hz event sits cleanly above all natural Pc pulsation bands.

Regional queries to British Geological Survey observatories confirmed quiet conditions: Hartland Magnetic Observatory (HAD, 50.995° N, 4.484° W) and Lerwick Magnetic Observatory (LER, 60.138° N, 1.183° W) both registered local K = 1 quietness, consistent with the 3-hour ISGI planetary index Kp = 1+.

Observer C. Lorne wrote: "Every solar and storm indicator was flat. The carrier vanished into clean static except for one dry, 4.2-second chime rising out of the bedrock coil loop."`,
    relatedSlugs: ['station-07-baseline', 'coil-array-maintenance-1991', 'solar-storm-1989'],
  },
  {
    slug: 'station-07-baseline',
    accession: 'MRO-ARC-1979-01A',
    title: 'Station 07 Commissioning Baseline Vector: Autumn 1979',
    date: '1979-10-04 11:15:00 UTC',
    year: 1979,
    category: 'BASELINE',
    classification: 'UNRESTRICTED',
    technicianName: 'Dr. Arthur Birkenfeld',
    fieldStrength: '47,811 nT (1979 IGRF-14)',
    anomalyIndex: '1.0',
    declination: '-7.11°',
    inclination: '66.71°',
    summary: 'Inaugural geomagnetic baseline anchored to NOAA IGRF-14 Epoch 1979.0 spherical harmonics (H, Z, F, I, D) for Station 07.',
    fullText: `Listening Station 07 (fictional site in southwest England, ~34 km east of Bristol) entered continuous service in October 1979 inside a subterranean non-magnetic limestone vault.

Evaluated with the official NOAA NCEI IGRF-14 Degree-10 coefficients for Epoch 1979.0: Horizontal intensity H = 18,904.9 nT (~18,905 nT); Vertical downward intensity Z = 43,914.9 nT (~43,915 nT); Total field magnitude F = 47,811.2 nT (~47,811 nT); Inclination I = 66.71° downward; Declination D = -7.11° (westward), progressing secularly to the Epoch 1994.0 stand-down benchmark F = 48,033.8 nT (~48,034 nT), H = 19,014.3 nT, D = -4.99°, I = 66.68°.

Signal receivers and archived cassette reels were housed inside annealed nickel-iron alloy enclosures built for low external stray pickup during deep-night carrier listening shifts.

Signed by Dr. Birkenfeld: "A quiet listening vault takes patience. If these receivers ever go dark, let the baseline vector remain legible for whoever tunes back in."`,
    relatedSlugs: ['field-calibration-1979', 'anomaly-1992-03'],
  },
  {
    slug: 'solar-storm-1989',
    accession: 'MRO-ARC-1989-07D',
    title: 'Extreme Geomagnetic Storm Watch: March 1989',
    date: '1989-03-13 18:22:40 UTC',
    year: 1989,
    category: 'SOLAR_EVENT',
    classification: 'UNRESTRICTED',
    technicianName: 'R. Vashti',
    fieldStrength: '49,890 nT ± 4.5 (disturbed)',
    anomalyIndex: '9.8',
    declination: '-6.45°',
    inclination: '68.90°',
    summary: 'Severe coronal mass ejection event reaching planetary index Kp = 9, overloading shortwave carriers and magnetometer recorders.',
    fullText: `On 13 March 1989, a severe geomagnetic storm compressed the dayside magnetosphere and drove the planetary Kp index (3-hour ISGI global mean) to Kp = 9.

Rapid auroral electrojet currents induced telluric voltage surges across regional ground lines. Total field magnitude at Station 07 swung across a 1,400 nT simulated excursion envelope while Pc3–Pc5 ULF pulsations (2–100 mHz) saturated chart amplifiers.

HF listening desk operator R. Vashti logged: "Shortwave carriers across the Atlantic faded into roaring auroral absorption. Only brief 18 MHz skywave fragments punched through before mains relay cutout engaged emergency battery power."`,
    relatedSlugs: ['anomaly-1992-03', 'declination-shift-1987'],
  },
  {
    slug: 'declination-shift-1987',
    accession: 'MRO-ARC-1987-11C',
    title: 'Persistent Crustal Declination Bias: 1987 Survey',
    date: '1987-08-22 09:14:18 UTC',
    year: 1987,
    category: 'FIELD_OBSERVATION',
    classification: 'UNRESTRICTED',
    technicianName: 'M. Okafor',
    fieldStrength: '48,150 nT ± 1.1 (1987 epoch)',
    anomalyIndex: '4.2',
    declination: '-4.12°',
    inclination: '66.01°',
    summary: 'Three borehole vector probes detected a localized crustal declination bias attributed to mineralized pyrrhotite at depth.',
    fullText: `During the 1987 regional field survey, tri-axial probes were lowered into three 240-meter boreholes encircling fictional Station 07.

Whereas main-field IGRF interpolation projected roughly -3.42° declination for epoch 1987.6, all three local probes recorded -4.12° consistently through quiet and disturbed days alike, pointing to an endogenous crustal magnetization offset rather than external ionospheric currents.

Technician Okafor noted: "The basement rock bends local field vectors like a faint lens, twisting every horizontal reference compass in the listening hut by nearly half a degree."`,
    relatedSlugs: ['station-07-baseline', 'anomaly-1992-03'],
  },
  {
    slug: 'coil-array-maintenance-1991',
    accession: 'MRO-ARC-1991-05E',
    title: 'Induction Array & Superheterodyne Receiver Service: 1991',
    date: '1991-06-19 14:02:55 UTC',
    year: 1991,
    category: 'MAINTENANCE',
    classification: 'ARCHIVED',
    technicianName: 'S. Halvorsen',
    fieldStrength: '47,988 nT (1991 IGRF-14)',
    anomalyIndex: '1.2',
    declination: '-5.41°',
    inclination: '66.69°',
    summary: 'Quinquennial refurbishment of the R-07A solid-state receiver air-variable capacitor, JFET front-end, crystal IF bank, and Helmholtz array.',
    fullText: `Scheduled overhaul of Listening Station 07 R-07A solid-state receiver hardware. The main HF communications chassis received precision low-noise JFET replacements, cleaned air-variable capacitor stator plates, aligned 10.7 MHz / 455 kHz crystal ladder filters, and a freshly engraved glass frequency scale across 17.400–19.800 MHz.

The Helmholtz nulling coils showed less than 0.02% thermal drift coefficient across the 5°C–25°C test range. IF selectivity peaked cleanly within ±0.045 MHz around weak carrier transmissions.

Engineer Halvorsen noted: "Left a small brass notch mark on the tuning drum near the quiet watch channel so night operators could feel lock point in low candlelight."`,
    relatedSlugs: ['field-calibration-1979', 'anomaly-1992-03'],
  },
  {
    slug: 'field-calibration-1979',
    accession: 'MRO-ARC-1979-09A',
    title: 'Primary Receiver & Induction Coil Transfer Calibration: 1979',
    date: '1979-09-12 16:30:00 UTC',
    year: 1979,
    category: 'MAINTENANCE',
    classification: 'UNRESTRICTED',
    technicianName: 'Dr. Arthur Birkenfeld',
    fieldStrength: '47,811 nT (1979 IGRF-14)',
    anomalyIndex: '1.0',
    declination: '-7.11°',
    inclination: '66.71°',
    summary: 'Pre-commissioning verification of Station 07 coils and receiver reference standards against internal transfer loops.',
    fullText: `Pre-commissioning verification completed at Station 07 using the station's internal Helmholtz house transfer coil reference (fictional story standard). Inter-instrument discrepancy remained within 0.12 nT over a 48-hour isothermal quietness run.

Receiver frequency calibration markers were stamped across the 17.4–19.8 MHz watch dial prior to October 1979 commissioning.`,
    relatedSlugs: ['station-07-baseline', 'coil-array-maintenance-1991'],
  },
];
