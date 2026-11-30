// ============================================================
// MERIDIAN LISTENING STATION 07 — Field Notes & Night Watch Logs
// ============================================================

export interface FieldNote {
  slug: string;
  title: string;
  date: string;
  author: string;
  type: 'OBSERVATION' | 'MAINTENANCE' | 'EXPEDITION' | 'ANOMALY_LOG';
  excerpt: string;
  content: string;
  relatedArchive?: string;
}

export const FIELD_NOTES: FieldNote[] = [
  {
    slug: 'night-watch-march-1992',
    title: 'Night Watch Incident Log: Silent Carrier & 14.2 Hz Ring',
    date: '1992-03-14 03:05 UTC',
    author: 'C. Lorne (Senior Night Observer)',
    type: 'ANOMALY_LOG',
    excerpt: 'At 02:41 the monitoring carrier fell quiet across the whole dial. Only a faint transient bell-like ring lingered on the HF speaker.',
    content: `02:40 — Cabinet transformer hum was steady at 60 Hz. I was logging thermal stability inside the limestone vault when the analog S-meter needle swung abruptly off scale.

02:41 — Background atmospheric hiss vanished into dead stillness, followed by a single dry 14.2 Hz impulse picked up cleanly by the subterranean loop — outside any solar Pc1–Pc5 band.

02:44 — Returned to the main receiver bay. The red recording lamp fluttered as carrier strength dropped to a bare threshold. Yet a surviving 18 MHz beacon pulse refused to fade completely.

02:55 — Logged the anomaly under MRO-ARC-1992-03B and confirmed local K = 1 quietness via Hartland (HAD) and Lerwick (LER).`,
    relatedArchive: 'anomaly-1992-03',
  },
  {
    slug: 'borehole-three-resonance',
    title: 'Subsurface Sondes & Bedrock Acoustic Coupling',
    date: '1987-08-25 17:40 UTC',
    author: 'M. Okafor (Geophysical Field Tech)',
    type: 'EXPEDITION',
    excerpt: 'Lowering induction probes to 240 meters revealed subtle mechanical tremor correlated with Pc3 pulsation activity.',
    content: `We lowered the tri-axial probe down Borehole #3 this afternoon (host rock temperature steady at 11.4°C).

Whenever magnetospheric Pc3 wave activity peaked around 25–40 mHz, the sensitive acoustic hydrophone registered a faint hairline hum rising through the granite fracture zone.

We checked surface traffic 8 miles east, yet timing tracked solar-wind dynamic pressure shifts cleanly.`,
    relatedArchive: 'declination-shift-1987',
  },
  {
    slug: 'tape-library-preservation',
    title: 'Superheterodyne Receiver Vernier & Glass Dial Calibration Note',
    date: '1991-06-20 10:15 UTC',
    author: 'S. Halvorsen (Chief Maintenance Engineer)',
    type: 'MAINTENANCE',
    excerpt: 'Operator note on air-variable tuning capacitor hysteresis and locating weak carriers near the worn dial notch.',
    content: `To all night watch operators:

The main communications receiver tuning wheel exhibits mild mechanical backlash if swept hurriedly past a weak signal.

If an expected station frequency returns nothing but hiss, sweep slowly through the 17.4–19.8 MHz band and let the S-meter needle settle. You will feel the worn brass index mark just as the phosphor cat's-eye indicator closes into green lock.`,
    relatedArchive: 'coil-array-maintenance-1991',
  },
  {
    slug: 'the-storm-of-89',
    title: 'Personal Account: The Night the Skyway Blacked Out',
    date: '1989-03-14 06:00 UTC',
    author: 'R. Vashti (HF Desk Operator)',
    type: 'OBSERVATION',
    excerpt: 'Eyewitness watch entry from March 1989 when planetary Kp reached 9 and auroral absorption muted shortwave paths.',
    content: `None of us slept between the 13th and 14th of March. By dusk the HF desk was listening through crackling auroral static while telegraph relays chattered across the floor.

At 18:22 UTC the planetary Kp storm peaked cleanly at Kp = 9. Outside the listening concrete bunker, the northern horizon pulsed deep crimson between wet cloud breaks.

In the quiet moments before mains outage, faint station beacons still answered back from across the dark.`,
    relatedArchive: 'solar-storm-1989',
  },
  {
    slug: 'founding-memorandum-1979',
    title: 'Station 07 Siting Memorandum & Limestone Vault Charter',
    date: '1979-10-01 09:00 UTC',
    author: 'Dr. Arthur Birkenfeld',
    type: 'OBSERVATION',
    excerpt: 'Founding memorandum explaining selection of the quiet southwest England limestone ridge site (fictional 51.40° N, 2.10° W).',
    content: `Memorandum to the Observatory Committee:

Site 7 (~34 km east of Bristol, fictional reference 51.40° N, 2.10° W) has been selected for its low industrial RF noise and passive limestone thermal buffering (~9°C subterranean cellar).

Our baseline vector calibration completed cleanly against NOAA IGRF-14 (Epoch 1979.0): H = 18,905 nT, Z = 43,915 nT, yielding F = 47,811 nT, inclination I = 66.71°, and declination D = -7.11°. Alongside real British Geological Survey partners at Hartland (HAD) and Lerwick (LER), Station 07 will maintain a quiet long-term listening post.`,
    relatedArchive: 'station-07-baseline',
  },
  {
    slug: 'final-log-station-closing',
    title: 'Final Watch Entry: The Receiver Left on Standby',
    date: '1994-03-12 02:17:04 UTC',
    author: 'J. Whitmore (Last Shift Operator)',
    type: 'ANOMALY_LOG',
    excerpt: 'Closing entry before decommissioning in March 1994: console clock froze at 02:17:04 UTC while one standby carrier stayed warm.',
    content: `Final watch log, Station 07.

02:17:04 UTC — Automated telemetry arrives next week. We powered down the heavy recorders tonight, closed the steel shutters, and packed the charts away. The bay wall clock stopped on 02:17:04 just as the relays released.

Before locking the outer door, I left the primary 17.4–19.8 MHz listening receiver warm in standby. If anyone dials into a path that no longer exists, the station still remembers one final broadcast — and keeps the doorway home clearly lit.`,
    relatedArchive: 'anomaly-1992-03',
  },
];
