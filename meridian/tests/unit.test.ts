import test from 'node:test';
import assert from 'node:assert/strict';

import { getSuggestion, KNOWN_ROUTES } from '../src/lib/routeSuggestions';
import { buildTransmissionRecord } from '../src/lib/urlParser';
import {
  BAND_MIN_MHZ,
  BAND_MAX_MHZ,
  clampTunerMHz,
  computeSignalTelemetry,
  corruptSignalText,
} from '../src/lib/signalModel';
import { createInitialReceiverState, receiverReducer } from '../src/hooks/useReceiverState';
import {
  EARTH_RADIUS_NORM,
  ELECTRON_MASS_NORM,
  PROTON_MASS_NORM,
  dipoleOrthonormalBasis,
  sampleAuroralOvalRings,
  spawnTrappedParticle,
  vecCross,
  vecDot,
  vecMag,
  evaluateIGRF14FieldAtVec3,
  evaluateIGRF14Surface,
  traceIGRFFieldLineRK4,
  shue1998Parameters,
  sampleShueMagnetopause,
  stepBorisLorentz,
  computeParticleDiagnostics,
  createParticleEnsemble,
  type TestParticle,
} from '../src/lib/magnetospherePhysics';
import {
  DSP_FFT_SIZE,
  DSP_SAMPLE_RATE_HZ,
  computeCRC16CCITT,
  runReceiverDSP,
  verifyPayloadIntegrity,
} from '../src/lib/dspEngine';
import { IGRF_14_METADATA } from '../src/data/igrf14-1994';
import {
  CANONICAL_IMPOSSIBLE_WATCH_TIME,
  CANONICAL_STATIONS,
  STATION_CANONICAL_METRICS,
} from '../src/data/station-constants';
import { RECEIVER_SUBASSEMBLIES } from '../src/lib/anatomySpecs';
import { DICTIONARIES } from '../src/locales';
import { ARCHIVE_RECORDS } from '../src/data/archive-records';
import { FIELD_NOTES } from '../src/data/field-notes';
import { OBSERVATORY_TIMELINE } from '../src/data/observatory-timeline';

test('getSuggestion maps tokens & typos strictly to verified HTTP 200 routes', () => {
  const archive = getSuggestion('archive/field-data/sector-404');
  assert.equal(archive.href, '/archive');
  assert.equal(archive.confidence, 'HIGH');
  assert.ok(archive.matchedTokens.includes('archive'));
  assert.match(archive.reason, /\/archive/);

  const typoArchive = getSuggestion('achive/records');
  assert.equal(typoArchive.href, '/archive');
  assert.equal(typoArchive.confidence, 'MEDIUM');
  assert.ok(typoArchive.matchedTokens.some((t) => t.includes('archive')));

  assert.equal(getSuggestion('research/geomagnetism').href, '/research');
  assert.equal(getSuggestion('observatory/station-info').href, '/observatory');
  assert.equal(getSuggestion('field-notes/operator-log').href, '/field-notes');

  const fallback = getSuggestion('totally-unrecognized-xyz');
  assert.equal(fallback.href, '/');
  assert.equal(fallback.confidence, 'FALLBACK');
  assert.equal(getSuggestion('').href, '/');

  const validHrefs = new Set(KNOWN_ROUTES.map((r) => r.href));
  for (const probe of ['', 'foo', 'archive/x', 'science/earth', 'operator/memo', 'magnetosphere/kp']) {
    assert.ok(validHrefs.has(getSuggestion(probe).href));
  }
});

test('buildTransmissionRecord produces deterministic 10-hex accessions, safe slugs, valid band MHz & 1979-1994 epochs', () => {
  const recA = buildTransmissionRecord('/meridian/<script>alert(1)</script>');
  const recB = buildTransmissionRecord('/meridian/<script>alert(1)</script>');
  assert.equal(recA.accession, recB.accession);
  assert.match(recA.accession, /^MRO-404-[0-9A-F]{10}$/);
  assert.ok(!recA.decodedSlug.includes('<'));
  assert.ok(recA.targetMHz >= BAND_MIN_MHZ && recA.targetMHz <= BAND_MAX_MHZ);
  assert.ok(['USB', 'LSB', 'CW'].includes(recA.targetMode));
  assert.ok([0, 1, 2].includes(recA.seedVariant));
  assert.equal(recA.secretCadence, '· — · ·   |   — — —   |   · · — — —');
  assert.match(recA.secretDecoded, /L-07 \/\/ Watching in quiet/);

  const malformed = buildTransmissionRecord('/broken/%E0%A4%A/geomagnetic-probe-λ');
  assert.match(malformed.accession, /^MRO-404-[0-9A-F]{10}$/);

  const seenAccessions = new Set<string>();
  const seenYears = new Set<number>();
  for (let i = 0; i < 2000; i++) {
    const rec = buildTransmissionRecord(`/sector-probe/${i}/spool-${i % 97}`);
    seenAccessions.add(rec.accession);
    const yr = Number(rec.watchEpoch.slice(0, 4));
    assert.ok(yr >= 1979 && yr <= 1994, `Unexpected year ${yr}`);
    seenYears.add(yr);
    assert.ok(rec.targetMHz >= 18.12 && rec.targetMHz <= 19.485);
  }
  assert.equal(seenAccessions.size, 2000, 'Expected zero collisions across 2000 distinct paths');
  assert.ok(seenYears.has(1979), 'Inclusive lower boundary year 1979 should be generated');
  assert.ok(seenYears.has(1994), 'Inclusive upper boundary year 1994 should be generated');
});

test('signalModel couples tuner delta, IF selectivity filter, modulation mode & fine vernier cleanly', () => {
  assert.equal(clampTunerMHz(15.0), BAND_MIN_MHZ);
  assert.equal(clampTunerMHz(22.0), BAND_MAX_MHZ);

  const far = computeSignalTelemetry(17.5, 19.1, 'IDLE_STATIC', 0.78);
  const near = computeSignalTelemetry(19.01, 19.1, 'NEAR_LOCK', 0.78);
  const lockWide = computeSignalTelemetry(19.1, 19.1, 'LOCKED', 0.78, {
    mode: 'AM',
    targetMode: 'USB',
    bandwidth: 'WIDE_6KHZ',
    difficulty: 'EXPERT',
    interferenceOffsetMHz: 0.06,
  });
  const lockNarrowMatched = computeSignalTelemetry(19.1, 19.1, 'LOCKED', 0.78, {
    mode: 'USB',
    targetMode: 'USB',
    bandwidth: 'NARROW_500HZ',
    difficulty: 'EXPERT',
    interferenceOffsetMHz: 0.06,
  });

  assert.equal(far.lampState, 'RED_STANDBY');
  assert.equal(near.lampState, 'WARM_DRIFT');
  assert.equal(lockNarrowMatched.lampState, 'PHOSPHOR_LOCK');
  assert.ok(
    far.signalStrength < near.signalStrength && near.signalStrength < lockNarrowMatched.signalStrength,
    `Expected signalStrength order far(${far.signalStrength}) < near(${near.signalStrength}) < lock(${lockNarrowMatched.signalStrength})`
  );
  assert.ok(
    far.snrDb < near.snrDb && near.snrDb < lockNarrowMatched.snrDb,
    `Expected SNR order far(${far.snrDb}) < near(${near.snrDb}) < lock(${lockNarrowMatched.snrDb})`
  );
  assert.ok(lockNarrowMatched.snrDb > lockWide.snrDb, 'Narrow crystal IF + matched SSB/CW must beat Wide AM');
  assert.ok(lockNarrowMatched.receptionQuality > lockWide.receptionQuality);

  const sample = 'Station 07 automatic beacon pulsing';
  assert.equal(corruptSignalText(sample, 0.95, 'MRO-404-01'), sample);
  const degraded = corruptSignalText(sample, 0.1, 'MRO-404-01');
  assert.equal(degraded.length, sample.length);
  assert.notEqual(degraded, sample);
});

test('receiverReducer guards transitions after RESET and completes 3-stage game with badges', () => {
  const initial = createInitialReceiverState('/archive/field-data/sector-404');
  assert.equal(initial.phase, 'IDLE_STATIC');
  assert.equal(initial.activeTab, 'tuning');

  let state = receiverReducer(initial, { type: 'FIND_CARRIER' });
  assert.equal(state.phase, 'SWEEPING');

  state = receiverReducer(state, { type: 'RESET' });
  assert.equal(state.phase, 'IDLE_STATIC');

  state = receiverReducer(state, { type: 'STEP_SWEEP', tunerMHz: state.record.targetMHz, progress: 80 });
  state = receiverReducer(state, { type: 'SETTLE_SWEEP', tunerMHz: state.record.targetMHz });
  state = receiverReducer(state, { type: 'START_DECODE' });
  state = receiverReducer(state, { type: 'TICK_DECODE', progress: 100 });
  state = receiverReducer(state, { type: 'REVEAL_SECRET' });
  assert.equal(state.phase, 'IDLE_STATIC');

  // Expert mode + manual lock + narrow IF filter + decode + secret beacon
  let flow = receiverReducer(initial, { type: 'SET_DIFFICULTY', difficulty: 'EXPERT' });
  assert.equal(flow.mode, 'AM');
  assert.equal(flow.bandwidth, 'WIDE_6KHZ');
  flow = receiverReducer(flow, { type: 'TUNE_MHZ', value: initial.record.targetMHz });
  flow = receiverReducer(flow, { type: 'SET_FINE_KHZ', value: 0 });
  assert.equal(flow.phase, 'LOCKED');
  flow = receiverReducer(flow, { type: 'SET_MODE', mode: flow.record.targetMode });
  flow = receiverReducer(flow, { type: 'SET_BANDWIDTH', bandwidth: 'NARROW_500HZ' });
  assert.ok(flow.achievements.includes('CLEAN_FILTER'));
  flow = receiverReducer(flow, { type: 'START_DECODE' });
  assert.equal(flow.phase, 'FRAGMENT_RECOVERED');
  flow = receiverReducer(flow, { type: 'TICK_DECODE', progress: 100 });
  assert.equal(flow.phase, 'TRANSMISSION_COMPLETE');
  assert.ok(flow.achievements.includes('FULL_DECODE'));
  assert.ok(flow.achievements.includes('EXPERT_TUNER'));
  flow = receiverReducer(flow, { type: 'REVEAL_SECRET' });
  assert.equal(flow.phase, 'SECRET_REVEALED');
  assert.ok(flow.achievements.includes('HIDDEN_BEACON'));
});

test('observatory timeline, archive records, field notes & NOAA IGRF-14 canonical metrics match identically', () => {
  const archiveBySlug = new Map(ARCHIVE_RECORDS.map((r) => [r.slug, r]));
  const noteBySlug = new Map(FIELD_NOTES.map((n) => [n.slug, n]));

  for (const event of OBSERVATORY_TIMELINE) {
    if (event.href.startsWith('/archive/')) {
      const slug = event.href.replace('/archive/', '');
      const rec = archiveBySlug.get(slug);
      assert.ok(rec, `Missing archive record for timeline link ${event.href}`);
      assert.equal(String(rec.year), event.year);
    } else if (event.href.startsWith('/field-notes/')) {
      const slug = event.href.replace('/field-notes/', '');
      const note = noteBySlug.get(slug);
      assert.ok(note, `Missing field note for timeline link ${event.href}`);
      assert.ok(note.date.startsWith(event.year));
    } else {
      assert.fail(`Unexpected timeline href ${event.href}`);
    }
  }

  for (const rec of ARCHIVE_RECORDS) {
    for (const rel of rec.relatedSlugs) {
      assert.ok(archiveBySlug.has(rel), `Broken relatedSlug ${rel} on archive record ${rec.slug}`);
    }
  }
  for (const note of FIELD_NOTES) {
    if (note.relatedArchive) {
      assert.ok(archiveBySlug.has(note.relatedArchive), `Broken relatedArchive ${note.relatedArchive}`);
    }
  }

  // Canonical NOAA IGRF-14 Epoch 1979.0 & 1994.0 checks at Station 07 (51.40 N, -2.10 E)
  const igrf79 = evaluateIGRF14Surface(51.4, -2.1, 1979);
  assert.ok(Math.abs(igrf79.fTotalNT - STATION_CANONICAL_METRICS.epoch1979IGRF14.fTotalNT) < 1.0);
  assert.ok(Math.abs(igrf79.hHorizNT - STATION_CANONICAL_METRICS.epoch1979IGRF14.hHorizNT) < 1.0);
  assert.ok(Math.abs(igrf79.zDownNT - STATION_CANONICAL_METRICS.epoch1979IGRF14.zDownNT) < 1.0);

  const igrf94 = evaluateIGRF14Surface(51.4, -2.1, 1994);
  assert.ok(Math.abs(igrf94.fTotalNT - STATION_CANONICAL_METRICS.epoch1994IGRF14.fTotalNT) < 1.0);
  assert.ok(Math.abs(igrf94.decDeg - STATION_CANONICAL_METRICS.epoch1994IGRF14.decDeg) < 0.05);
  assert.ok(Math.abs(igrf94.incDeg - STATION_CANONICAL_METRICS.epoch1994IGRF14.incDeg) < 0.05);
});

// ============================================================
// NOAA IGRF-14 Degree-10, RK4 Field Tracer, Shue (1998) & Boris Pusher Tests
// ============================================================

test('Magnetosphere Physics 1: NOAA IGRF-14 Degree-10 matches Station 07, Hartland HAD & Lerwick LER benchmarks', () => {
  assert.equal(IGRF_14_METADATA.maxDegree, 10);

  const station07 = CANONICAL_STATIONS.find((s) => s.id === 'station-07')!;
  const res07 = evaluateIGRF14Surface(station07.latDeg, station07.lonDeg, 1994);
  assert.ok(Math.abs(res07.fTotalNT - 48033.8) < 0.5, `Station 07 F=${res07.fTotalNT}`);
  assert.ok(Math.abs(res07.incDeg - 66.68) < 0.05, `Station 07 I=${res07.incDeg}`);

  const had = CANONICAL_STATIONS.find((s) => s.id === 'hartland')!;
  const resHad = evaluateIGRF14Surface(had.latDeg, had.lonDeg, 1994);
  assert.ok(Math.abs(resHad.fTotalNT - 47921.5) < 0.5, `HAD F=${resHad.fTotalNT}`);
  assert.ok(Math.abs(resHad.incDeg - 66.34) < 0.05);

  const ler = CANONICAL_STATIONS.find((s) => s.id === 'lerwick')!;
  const resLer = evaluateIGRF14Surface(ler.latDeg, ler.lonDeg, 1994);
  assert.ok(Math.abs(resLer.fTotalNT - 50188.0) < 0.5, `LER F=${resLer.fTotalNT}`);
  assert.ok(Math.abs(resLer.incDeg - 72.85) < 0.05);
});

test('Magnetosphere Physics 2: Polar surface IGRF-14 field exceeds Greenwich equator (~2x) & decays asymptotically as 1/r^3', () => {
  const bPole = evaluateIGRF14Surface(89.5, 0, 1994);
  const bEq = evaluateIGRF14Surface(0, 0, 1994);
  assert.ok(bPole.fTotalNT / bEq.fTotalNT > 1.75, 'Polar |B| must strongly exceed Greenwich equatorial |B|');

  const outer1 = evaluateIGRF14FieldAtVec3({ x: 3.0, y: 0, z: 0 }, 1994);
  const outer2 = evaluateIGRF14FieldAtVec3({ x: 6.0, y: 0, z: 0 }, 1994);
  const ratio = outer2.fTotalNT / outer1.fTotalNT;
  assert.ok(Math.abs(ratio - 0.125) < 0.02, `Expected asymptotic ~1/8 r^-3 scaling, got ${ratio}`);
});

test('Magnetosphere Physics 3: RK4 field-line tracer arches across magnetosphere and returns to conjugate Earth surface footpoint', () => {
  const traced = traceIGRFFieldLineRK4(45, 0, 1994, 0.06, 260, EARTH_RADIUS_NORM);
  assert.ok(traced.points.length > 20);
  assert.ok(traced.maxRadiusRe > 1.4, `Expected apex > 1.4 R_E, got ${traced.maxRadiusRe}`);
  assert.ok(Math.abs(vecMag(traced.footpointStart) - EARTH_RADIUS_NORM) < 0.01);
  assert.ok(Math.abs(vecMag(traced.footpointEnd) - EARTH_RADIUS_NORM) < 1e-6);

  // Mid-arch tangent aligns strictly with evaluated IGRF-14 B(r)
  const midIdx = Math.floor(traced.points.length / 2);
  const pPrev = traced.points[midIdx - 1];
  const pCurr = traced.points[midIdx];
  const pNext = traced.points[midIdx + 1];
  const tangent = { x: pNext.x - pPrev.x, y: pNext.y - pPrev.y, z: pNext.z - pPrev.z };
  const bRes = evaluateIGRF14FieldAtVec3(pCurr, 1994);
  const bVec = { x: bRes.bxNT, y: bRes.byNT, z: bRes.bzNT };
  const crossNorm = vecMag(vecCross(tangent, bVec)) / (vecMag(tangent) * vecMag(bVec));
  assert.ok(crossNorm < 0.05, `Expected tangent || B(r), got crossNorm=${crossNorm}`);
});

test('Magnetosphere Physics 4: Shue et al. (1998) magnetopause shrinks under solar wind pressure and southward IMF Bz', () => {
  const pressures = [0.5, 1.5, 2.0, 5.0, 12.0];
  const r0s = pressures.map((p) => shue1998Parameters(p, -4).r0Re);
  for (let i = 1; i < r0s.length; i++) {
    assert.ok(r0s[i] < r0s[i - 1], `Expected monotonic compression with pressure`);
  }

  const bzNorth = shue1998Parameters(2.0, 5);
  const bzSouth = shue1998Parameters(2.0, -8);
  assert.ok(bzSouth.r0Re < bzNorth.r0Re, 'Southward IMF Bz must erode dayside standoff r0');

  const profile = sampleShueMagnetopause(4.0, -4, 40);
  const subsolar = profile.pts[20];
  assert.ok(Math.abs(subsolar.x - profile.params.displayStandOffRe) < 1e-9);
});

test('Magnetosphere Physics 5: Boris pusher conserves speed under E=0 to < 1e-11 over 400 steps', () => {
  const ensemble = createParticleEnsemble(8, 'all', 60, 19940314, 1994);
  for (const particle of ensemble) {
    const p: TestParticle = {
      ...particle,
      pos: { ...particle.pos },
      vel: { ...particle.vel },
      trail: [],
    };
    for (let step = 0; step < 400; step++) {
      const next = stepBorisLorentz(p.pos, p.vel, p.charge, p.mass, 0.025, 1994);
      p.pos = next.pos;
      p.vel = next.vel;
      assert.ok(Number.isFinite(p.pos.x) && Number.isFinite(p.pos.y) && Number.isFinite(p.pos.z));
      assert.ok(Number.isFinite(p.vel.x) && Number.isFinite(p.vel.y) && Number.isFinite(p.vel.z));
    }
    const diag = computeParticleDiagnostics(p, 1994);
    assert.ok(
      diag.speedErrorRatio < 1e-11,
      `Expected Boris E=0 exact speed conservation < 1e-11, got ${diag.speedErrorRatio}`
    );
  }
});

test('Magnetosphere Physics 6: Reversing charge flips Boris Lorentz gyration handedness & seeds remain deterministic', () => {
  const pos0 = { x: 2.0, y: 0.0, z: 0.0 };
  const vel0 = { x: 0.0, y: 0.0, z: 0.35 };
  // Outside Earth equator (+x), real IGRF-14 B points northward (+y), so v(+z) x B(+y) = -x for +q
  const posRes = stepBorisLorentz(pos0, vel0, +1.0, 1.0, 0.06, 1994);
  const negRes = stepBorisLorentz(pos0, vel0, -1.0, 1.0, 0.06, 1994);
  assert.ok(posRes.vel.x < 0 && negRes.vel.x > 0, 'Expected opposite q*(v x B) deflection under northward IGRF-14 B');

  const a = createParticleEnsemble(24, 'all', 58, 19940314, 1994);
  const b = createParticleEnsemble(24, 'all', 58, 19940314, 1994);
  assert.deepEqual(a, b);
});

// ============================================================
// Trilingual (EN / தமிழ் / हिन्दी) Dictionary & Anatomy Alignment Tests
// ============================================================

function collectLeafStrings(obj: unknown, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  if (typeof obj === 'string') {
    out.set(prefix, obj);
  } else if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      for (const [k, v] of collectLeafStrings(item, `${prefix}[${idx}]`)) out.set(k, v);
    });
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      const nextKey = prefix ? `${prefix}.${k}` : k;
      for (const [lk, lv] of collectLeafStrings(v, nextKey)) out.set(lk, lv);
    }
  }
  return out;
}

test('Trilingual completeness: EN, தமிழ் & हिन्दी share 100% matching leaf keys, placeholders, and 10 solid-state anatomy IDs', () => {
  const enLeaves = collectLeafStrings(DICTIONARIES.en);
  const taLeaves = collectLeafStrings(DICTIONARIES.ta);
  const hiLeaves = collectLeafStrings(DICTIONARIES.hi);

  assert.equal(taLeaves.size, enLeaves.size, 'Tamil dictionary key count mismatch');
  assert.equal(hiLeaves.size, enLeaves.size, 'Hindi dictionary key count mismatch');

  const placeholderRe = /\{[A-Za-z0-9_]+\}/g;
  for (const [key, enVal] of enLeaves.entries()) {
    const taVal = taLeaves.get(key);
    const hiVal = hiLeaves.get(key);
    assert.ok(taVal && taVal.trim().length > 0, `Empty or missing Tamil key: ${key}`);
    assert.ok(hiVal && hiVal.trim().length > 0, `Empty or missing Hindi key: ${key}`);

    const enTokens = (enVal.match(placeholderRe) ?? []).sort();
    const taTokens = (taVal.match(placeholderRe) ?? []).sort();
    const hiTokens = (hiVal.match(placeholderRe) ?? []).sort();
    assert.deepEqual(taTokens, enTokens, `Placeholder mismatch in Tamil for ${key}`);
    assert.deepEqual(hiTokens, enTokens, `Placeholder mismatch in Hindi for ${key}`);
  }

  // Native Unicode script presence verification
  assert.match(DICTIONARIES.ta.notFound.pageTitle, /[\u0B80-\u0BFF]/);
  assert.match(DICTIONARIES.hi.notFound.pageTitle, /[\u0900-\u097F]/);

  // All 10 solid-state subassembly IDs strictly match Blender glTF hierarchy
  const expectedIds = RECEIVER_SUBASSEMBLIES.map((s) => s.id);
  const expectedSignalChainParts = [
    'asm_04_antenna_preselector',
    'asm_05_rf_frontend',
    'asm_06_mixer_lo',
    'asm_07_if_filters',
    'asm_08_detector_bfo_agc',
    'asm_09_audio_speaker',
  ];
  for (const loc of ['en', 'ta', 'hi'] as const) {
    assert.deepEqual(
      DICTIONARIES[loc].notFound.anatomy.parts.map((p) => p.id),
      expectedIds,
      `Anatomy subassembly IDs mismatch for locale ${loc}`
    );
    assert.deepEqual(
      DICTIONARIES[loc].notFound.signalChain.stages.map((st) => st.partId),
      expectedSignalChainParts,
      `Signal chain part mapping mismatch for locale ${loc}`
    );
  }
});

// ============================================================
// Additional Magnetosphere Physics & Complex-Baseband DSP Suite
// ============================================================

test('Magnetosphere Physics 7: Epoch-dependent dipole orthonormal basis & auroral oval plane alignment (< 1e-9)', () => {
  const b79 = dipoleOrthonormalBasis(1979);
  const b94 = dipoleOrthonormalBasis(1994);

  for (const basis of [b79, b94]) {
    assert.ok(Math.abs(vecMag(basis.axis) - 1) < 1e-12);
    assert.ok(Math.abs(vecMag(basis.u1) - 1) < 1e-12);
    assert.ok(Math.abs(vecMag(basis.u2) - 1) < 1e-12);
    assert.ok(Math.abs(vecDot(basis.axis, basis.u1)) < 1e-12);
    assert.ok(Math.abs(vecDot(basis.axis, basis.u2)) < 1e-12);
    assert.ok(Math.abs(vecDot(basis.u1, basis.u2)) < 1e-12);
  }

  // Secular variation shifts geomagnetic pole slightly between 1979 and 1994
  const axisDiff = vecMag({
    x: b94.axis.x - b79.axis.x,
    y: b94.axis.y - b79.axis.y,
    z: b94.axis.z - b79.axis.z,
  });
  assert.ok(axisDiff > 1e-4, `Expected secular dipole shift 1979->1994, got ${axisDiff}`);

  // All points on northern ring lie perpendicular to epoch's dipole axis at constant projection
  for (const epoch of [1979, 1994] as const) {
    const basis = dipoleOrthonormalBasis(epoch);
    const [north, south] = sampleAuroralOvalRings(epoch, 2.4, 48);
    assert.equal(north.length, 49);
    assert.equal(south.length, 49);
    const proj0 = vecDot(north[0], basis.axis);
    for (const pt of north) {
      assert.ok(Math.abs(vecDot(pt, basis.axis) - proj0) < 1e-9);
    }
    const projS = vecDot(south[0], basis.axis);
    assert.ok(Math.abs(projS + proj0) < 1e-9, 'North & South oval rings must mirror symmetrically');
  }
});

test('Magnetosphere Physics 8: Authentic m_e / m_p mass ratio & adaptive Boris gyro-subcycling', () => {
  assert.ok(Math.abs(PROTON_MASS_NORM - 1.0) < 1e-12);
  assert.ok(Math.abs(ELECTRON_MASS_NORM - 1 / 1836.152673) < 1e-12);

  const pos0 = { x: 2.2, y: 0, z: 0 };
  const velE = { x: 0, y: 0, z: 1.5 };
  const velP = { x: 0, y: 0, z: 0.14 };

  const diagE = computeParticleDiagnostics(
    { id: 0, species: 'electron', charge: -1, mass: ELECTRON_MASS_NORM, pos: pos0, vel: velE, initialSpeed: 1.5, trail: [] },
    1994
  );
  const diagP = computeParticleDiagnostics(
    { id: 1, species: 'proton', charge: +1, mass: PROTON_MASS_NORM, pos: pos0, vel: velP, initialSpeed: 0.14, trail: [] },
    1994
  );
  assert.ok(diagE.gyroFrequency / diagP.gyroFrequency > 1500, 'Expected electron gyrofrequency >> proton');

  // Verify adaptive subcycling triggers multiple substeps cleanly for electron
  const steppedE = stepBorisLorentz(pos0, velE, -1, ELECTRON_MASS_NORM, 0.025, 1994);
  assert.ok(steppedE.substepsUsed >= 4, `Expected adaptive gyro subcycling (>= 4), got ${steppedE.substepsUsed}`);
  assert.ok(Math.abs(vecMag(steppedE.vel) - 1.5) < 1e-11);
});

test('Magnetosphere Physics 9: RK4 refinement convergence, bounded UI parameter sweep & field-solar-wind decoupling', () => {
  const coarse = traceIGRFFieldLineRK4(45, 0, 1994, 0.12, 160, EARTH_RADIUS_NORM);
  const fine = traceIGRFFieldLineRK4(45, 0, 1994, 0.03, 520, EARTH_RADIUS_NORM);
  assert.ok(
    Math.abs(coarse.maxRadiusRe - fine.maxRadiusRe) < 0.08,
    `Expected RK4 apex convergence, coarse=${coarse.maxRadiusRe}, fine=${fine.maxRadiusRe}`
  );

  // Changing P_sw / Bz alters Shue r0Re without altering internal NOAA IGRF-14 field evaluation
  const surfaceBefore = evaluateIGRF14Surface(51.4, -2.1, 1994);
  const pswVals = [0.5, 2.0, 6.0, 12.0];
  const bzVals = [-15, -4, 0, 10];
  for (const psw of pswVals) {
    for (const bz of bzVals) {
      const shue = shue1998Parameters(psw, bz);
      assert.ok(Number.isFinite(shue.r0Re) && shue.r0Re > 3.5 && shue.r0Re < 20);
      assert.ok(Number.isFinite(shue.alpha) && shue.alpha > 0.2 && shue.alpha < 1.2);
    }
  }
  const surfaceAfter = evaluateIGRF14Surface(51.4, -2.1, 1994);
  assert.deepEqual(surfaceAfter, surfaceBefore);

  // Deterministic spawnTrappedParticle produces finite initial trapped radius & exact seed repeatability
  const p1 = spawnTrappedParticle(3, 'electron', 58, { s: 424242 }, 1994);
  const p2 = spawnTrappedParticle(3, 'electron', 58, { s: 424242 }, 1994);
  assert.deepEqual(p1, p2);
  assert.ok(vecMag(p1.pos) > 1.0 && vecMag(p1.pos) < 3.0);
});

test('DSP & Receiver 12: Radix-2 FFT selectivity, RF clipping alert, CRC-16/CCITT check & deterministic traces', () => {
  assert.equal(DSP_SAMPLE_RATE_HZ, 24000);
  assert.equal(DSP_FFT_SIZE, 256);

  const payload = 'MRO-404|18.425|USB';
  const expectedCrc = computeCRC16CCITT(payload);
  assert.ok(verifyPayloadIntegrity(payload, expectedCrc), 'Unmodified payload must pass CRC-16/CCITT');
  assert.ok(
    !verifyPayloadIntegrity(payload, expectedCrc, 4),
    'Single flipped payload byte must fail CRC-16/CCITT verification'
  );

  const runNarrowA = runReceiverDSP({
    freqErrorKHz: 0,
    interfererRelKHz: 115,
    mode: 'USB',
    targetMode: 'USB',
    bandwidth: 'NARROW_500HZ',
    difficulty: 'STANDARD',
    rfGain: 0.78,
    afGain: 0.72,
    frameSeed: 987654,
    payloadText: payload,
  });

  const runNarrowB = runReceiverDSP({
    freqErrorKHz: 0,
    interfererRelKHz: 115,
    mode: 'USB',
    targetMode: 'USB',
    bandwidth: 'NARROW_500HZ',
    difficulty: 'STANDARD',
    rfGain: 0.78,
    afGain: 0.72,
    frameSeed: 987654,
    payloadText: payload,
  });
  assert.deepEqual(Array.from(runNarrowA.postFilterSpectrumNorm), Array.from(runNarrowB.postFilterSpectrumNorm));
  assert.deepEqual(Array.from(runNarrowA.demodScopeSamples), Array.from(runNarrowB.demodScopeSamples));

  const runWide = runReceiverDSP({
    freqErrorKHz: 0,
    interfererRelKHz: 115,
    mode: 'USB',
    targetMode: 'USB',
    bandwidth: 'WIDE_6KHZ',
    difficulty: 'STANDARD',
    rfGain: 0.78,
    afGain: 0.72,
    frameSeed: 987654,
    payloadText: payload,
  });
  assert.ok(
    runNarrowA.measuredSnrDb > runWide.measuredSnrDb,
    `Narrow 500 Hz IF (${runNarrowA.measuredSnrDb} dB) must reject adjacent spur better than Wide 6 kHz (${runWide.measuredSnrDb} dB)`
  );

  const runOverload = runReceiverDSP({
    freqErrorKHz: 0,
    interfererRelKHz: 115,
    mode: 'USB',
    targetMode: 'USB',
    bandwidth: 'NARROW_500HZ',
    difficulty: 'STANDARD',
    rfGain: 0.99,
    afGain: 0.72,
    frameSeed: 987654,
    payloadText: payload,
  });
  assert.equal(runOverload.isOverloaded, true);
  assert.ok(runOverload.clippingRatio > 0);
  assert.equal(runOverload.crcValid, false, 'Overload clipping must gate CRC packet pass');
});

test('FILE 04-A Geography & Microsite Trilingual Parity: inland 51.40N 2.10W & zero stale FILE 04-C keywords', () => {
  const s07 = CANONICAL_STATIONS.find((s) => s.id === 'station-07');
  assert.ok(s07);
  assert.equal(s07.classification, 'FICTIONAL STATION');
  assert.ok(!/coastal\/inland/i.test(s07.narrativeReadingNote));
  assert.ok(/inland/i.test(s07.narrativeReadingNote));

  for (const loc of ['en', 'ta', 'hi'] as const) {
    const d = DICTIONARIES[loc];
    assert.ok(!/coastal|கடலோர|तटीय/i.test(d.footer.stationDesc), `Unexpected coastal label in ${loc}`);
    assert.ok(d.micrositeUi.rdf.sectionLabel.length > 0);
    assert.ok(d.micrositeUi.slugPages.backToArchive.length > 0);
    assert.ok(d.micrositeUi.telemetryChart.series1989.length > 0);
    assert.ok(d.micrositeUi.observatoryExtras.instruments.length === 3);
    assert.ok(d.micrositeUi.researchExtras.tracks.length === 3);
  }

  assert.match(DICTIONARIES.ta.micrositeUi.slugPages.backToArchive, /[\u0B80-\u0BFF]/);
  assert.match(DICTIONARIES.hi.micrositeUi.slugPages.backToArchive, /[\u0900-\u097F]/);

  const archiveRoute = KNOWN_ROUTES.find((r) => r.href === '/archive');
  assert.ok(archiveRoute);
  assert.ok(!archiveRoute.keywords.includes('spool'));
  assert.ok(!archiveRoute.keywords.includes('tape'));
});

test('Haunted Addendum: Canonical impossible timestamp 02:17:04 UTC matches across URL parser & final watch log', () => {
  assert.equal(CANONICAL_IMPOSSIBLE_WATCH_TIME, '02:17:04 UTC');
  const recA = buildTransmissionRecord('/meridian/phantom-probe-a');
  const recB = buildTransmissionRecord('/archive/lost-tape-sector');
  assert.ok(recA.watchEpoch.includes('02:17:04 UTC'), `Expected 02:17:04 UTC in ${recA.watchEpoch}`);
  assert.ok(recB.watchEpoch.includes('02:17:04 UTC'), `Expected 02:17:04 UTC in ${recB.watchEpoch}`);

  const closingNote = FIELD_NOTES.find((n) => n.slug === 'final-log-station-closing');
  assert.ok(closingNote, 'Missing final-log-station-closing field note');
  assert.equal(closingNote.date, '1994-03-12 02:17:04 UTC');
});

test('Haunted Addendum: Uncanny states remain strictly decoupled from DSP telemetry and reset cleanly', () => {
  const base = createInitialReceiverState('/haunted-dsp-decouple');
  const readTelemetry = (s: typeof base) =>
    computeSignalTelemetry(s.tunerMHz, s.record.targetMHz, s.phase, s.gainLevel, {
      fineOffsetKHz: s.fineOffsetKHz,
      mode: s.mode,
      targetMode: s.record.targetMode,
      bandwidth: s.bandwidth,
      difficulty: s.difficulty,
      interferenceOffsetMHz: s.record.interferenceOffsetMHz,
      afGain: s.afGainLevel,
      seedHash: s.record.accession,
      payloadText: `${s.record.accession}|${s.record.requestedPath}|${s.record.targetMHz.toFixed(3)}`,
    });

  const baselineTelemetry = readTelemetry(base);

  let next = receiverReducer(base, { type: 'TRIGGER_RECORDER_ANOMALY' });
  next = receiverReducer(next, { type: 'SET_REFLECTION_STATE', state: 'examined' });
  next = receiverReducer(next, { type: 'UNLOCK_PHANTOM_TRACE' });
  assert.equal(next.recorderAnomalyTriggered, true);
  assert.equal(next.reflectionState, 'examined');
  assert.equal(next.phantomTraceUnlocked, true);

  const uncannyTelemetry = readTelemetry(next);
  assert.equal(uncannyTelemetry.snrDb, baselineTelemetry.snrDb);
  assert.equal(uncannyTelemetry.deltaMHz, baselineTelemetry.deltaMHz);
  assert.equal(uncannyTelemetry.crcHex, baselineTelemetry.crcHex);

  const reset = receiverReducer(next, { type: 'RESET' });
  assert.equal(reset.recorderAnomalyTriggered, false);
  assert.equal(reset.reflectionState, 'hidden');
  assert.equal(reset.phantomTraceUnlocked, false);
});

test('Haunted Addendum: 100% Trilingual parity across EN, தமிழ் & हिन्दी for haunted cues & 6 chapters', () => {
  const keys = Object.keys(DICTIONARIES.en.notFound.haunted) as Array<
    keyof typeof DICTIONARIES.en.notFound.haunted
  >;
  const chapterKeys = Object.keys(DICTIONARIES.en.notFound.haunted.chapters) as Array<
    keyof typeof DICTIONARIES.en.notFound.haunted.chapters
  >;

  for (const loc of ['en', 'ta', 'hi'] as const) {
    const haunted = DICTIONARIES[loc].notFound.haunted;
    for (const k of keys) {
      if (k === 'chapters') continue;
      assert.ok(String(haunted[k]).trim().length > 0, `Missing haunted.${k} in ${loc}`);
    }
    for (const ck of chapterKeys) {
      assert.ok(
        haunted.chapters[ck].trim().length > 0,
        `Missing haunted.chapters.${ck} in ${loc}`
      );
    }
  }

  assert.match(DICTIONARIES.ta.notFound.haunted.chapters.ch1Title, /[\u0B80-\u0BFF]/);
  assert.match(DICTIONARIES.hi.notFound.haunted.chapters.ch1Title, /[\u0900-\u097F]/);
});

test('Section 6A Audio & Voice Parity: Mixer labels, fallback notice & 3 transcripts complete across EN, தமிழ் & हिन्दी', () => {
  for (const loc of ['en', 'ta', 'hi'] as const) {
    const a = DICTIONARIES[loc].audio;
    assert.ok(a.mixerBtn.trim().length > 0);
    assert.ok(a.mixerScoreLabel.trim().length > 0);
    assert.ok(a.mixerReceiverLabel.trim().length > 0);
    assert.ok(a.mixerVoiceLabel.trim().length > 0);
    assert.ok(a.mixerDuckingActive.trim().length > 0);
    assert.ok(a.voiceDeckHeading.trim().length > 0);
    assert.ok(a.voiceFallbackNotice.trim().length > 0);
    assert.equal(a.voiceFragments.length, 3);
    assert.deepEqual(
      a.voiceFragments.map((f) => f.id),
      ['watch-01', 'watch-02', 'watch-03']
    );
    for (const frag of a.voiceFragments) {
      assert.ok(frag.label.trim().length > 0);
      assert.ok(frag.transcript.trim().length > 20);
    }
  }

  assert.match(DICTIONARIES.ta.audio.voiceFragments[0].transcript, /[\u0B80-\u0BFF]/);
  assert.match(DICTIONARIES.ta.audio.voiceFallbackNotice, /[\u0B80-\u0BFF]/);
  assert.match(DICTIONARIES.hi.audio.voiceFragments[0].transcript, /[\u0900-\u097F]/);
  assert.match(DICTIONARIES.hi.audio.voiceFallbackNotice, /[\u0900-\u097F]/);
});




