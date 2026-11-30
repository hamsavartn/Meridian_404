'use client';

import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { NATURAL_EARTH_COASTLINES } from '@/data/natural-earth-coastlines';
import { CANONICAL_STATIONS } from '@/data/station-constants';
import {
  EARTH_RADIUS_NORM,
  computeParticleDiagnostics,
  createParticleEnsemble,
  dipoleMomentVector,
  evaluateIGRF14FieldAtVec3,
  latLonToBodyVec3,
  sampleAuroralOvalRings,
  sampleShueMagnetopause,
  spawnTrappedParticle,
  stepBorisLorentz,
  traceIGRFFieldLineRK4,
  vecMag,
  type HistoricalEpoch,
  type ParticleDiagnostics,
  type ShueMagnetopauseParams,
  type TestParticle,
} from '@/lib/magnetospherePhysics';

export interface ObservatoryMarker {
  id: string;
  name: string;
  code: string;
  classification: 'REAL BGS STATION' | 'FICTIONAL STATION' | 'SIMULATED FOOTPOINT';
  lat: number;
  lon: number;
  fieldStrength: string;
  inclination: string;
  epochNote: string;
  summary: string;
  href: string;
}

export const OBSERVATORY_MARKERS: ObservatoryMarker[] = CANONICAL_STATIONS.map((s) => ({
  id: s.id,
  name: s.name,
  code: s.code,
  classification: s.classification,
  lat: s.latDeg,
  lon: s.lonDeg,
  fieldStrength: `${s.igrf14Model.fTotalNT.toLocaleString('en-US')} nT (IGRF-14 1994.0)`,
  inclination: `D ${s.igrf14Model.declinationDeg.toFixed(2)}° · I ${s.igrf14Model.inclinationDeg.toFixed(2)}°`,
  epochNote: s.sourceAttribution,
  summary: s.narrativeReadingNote,
  href: `/archive/${s.archiveSlug}`,
}));

interface SolarWindGrain {
  x: number;
  y: number;
  z: number;
  speed: number;
}

export interface MagnetosphereTelemetrySample {
  probeBNT: number;
  probeVectorNt: { bx: number; by: number; bz: number };
  shueParams: ShueMagnetopauseParams;
  diag: ParticleDiagnostics | null;
  selectedParticleId: number;
  selectedParticleSpecies: 'electron' | 'proton';
}

export type GlobeCameraPreset = 'default' | 'near-earth' | 'global' | 'equatorial' | 'polar' | 'tail';

export interface MagnetosphereSceneProps {
  selectedId: string;
  onSelectMarker: (id: string) => void;
  paused: boolean;
  earthRotating?: boolean;
  showFieldLines?: boolean;
  showTrails?: boolean;
  showMagnetopause?: boolean;
  simSpeed?: number;
  epoch?: HistoricalEpoch;
  viewMode?: 'preview' | 'lab';
  viewPreset?: GlobeCameraPreset;
  solarWindPressure: number;
  imfBzNT: number;
  speciesFilter: 'all' | 'electron' | 'proton';
  pitchAngleDeg: number;
  particleCount: number;
  probeMode: 'equator' | 'polar' | 'station' | 'surface';
  customSurfacePoint?: { lat: number; lon: number } | null;
  inspectedParticleIdx?: number;
  onSelectParticle?: (idx: number) => void;
  onProbeSelect?: (lat: number, lon: number) => void;
  resetTrigger?: number;
  onTelemetrySample?: (sample: MagnetosphereTelemetrySample) => void;
}

function DemandInvalidator({ deps }: { deps: unknown[] }) {
  const { invalidate } = useThree();
  useEffect(() => {
    invalidate();
  }, [invalidate, deps]);
  return null;
}

function MagnetosphereSystem({
  selectedId,
  onSelectMarker,
  paused,
  earthRotating = true,
  showFieldLines = true,
  showTrails = true,
  showMagnetopause = true,
  simSpeed = 1.0,
  epoch = 1994,
  viewMode = 'lab',
  solarWindPressure,
  imfBzNT,
  speciesFilter,
  pitchAngleDeg,
  particleCount,
  probeMode,
  customSurfacePoint,
  inspectedParticleIdx = 0,
  onSelectParticle,
  onProbeSelect,
  onTelemetrySample,
}: MagnetosphereSceneProps) {
  const earthGroupRef = useRef<THREE.Group>(null);
  const electronMeshRef = useRef<THREE.InstancedMesh>(null);
  const protonMeshRef = useRef<THREE.InstancedMesh>(null);
  const trailSegmentsRef = useRef<THREE.LineSegments>(null);
  const windMeshRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const particlesRef = useRef<TestParticle[]>([]);
  const reinjectSeqRef = useRef<number>(1);
  const diagReportAtRef = useRef(0);

  // Single high-performance BufferGeometry for multi-step Boris particle trails
  const MAX_TRAIL_SEGS = 96 * 8;
  const trailGeometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX_TRAIL_SEGS * 2 * 3);
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setDrawRange(0, 0);
    return geom;
  }, [MAX_TRAIL_SEGS]);

  useEffect(() => {
    return () => {
      trailGeometry.dispose();
    };
  }, [trailGeometry]);

  // Seed Boris particle ensemble whenever parameters change
  useEffect(() => {
    reinjectSeqRef.current = 1;
    particlesRef.current = createParticleEnsemble(
      particleCount,
      speciesFilter,
      pitchAngleDeg,
      19940314,
      epoch
    );
  }, [particleCount, speciesFilter, pitchAngleDeg, epoch]);

  // Illustrative solar wind grains streaming along -X (Sunward +X -> Magnetotail -X) in physical Lab frame
  const windGrainsRef = useRef<SolarWindGrain[]>([]);
  useEffect(() => {
    const grains: SolarWindGrain[] = [];
    for (let i = 0; i < 48; i++) {
      const a = ((i * 73) % 100) / 100;
      const b = ((i * 37) % 100) / 100;
      const c = ((i * 19) % 100) / 100;
      grains.push({
        x: 16.0 - a * 34.0,
        y: (b - 0.5) * 18.0,
        z: (c - 0.5) * 18.0,
        speed: 3.4 + (i % 5) * 0.55,
      });
    }
    windGrainsRef.current = grains;
  }, []);

  // Natural Earth 110m coastlines merged into 1 single LineSegments BufferGeometry
  const coastlineGeometry = useMemo(() => {
    let segCount = 0;
    for (const poly of NATURAL_EARTH_COASTLINES) {
      if (poly.length > 1) segCount += poly.length - 1;
    }
    const positions = new Float32Array(segCount * 6);
    let offset = 0;
    for (const poly of NATURAL_EARTH_COASTLINES) {
      for (let i = 0; i < poly.length - 1; i++) {
        const [lonA, latA] = poly[i];
        const [lonB, latB] = poly[i + 1];
        const a = latLonToBodyVec3(latA, lonA, EARTH_RADIUS_NORM * 1.006);
        const b = latLonToBodyVec3(latB, lonB, EARTH_RADIUS_NORM * 1.006);
        positions[offset++] = a.x;
        positions[offset++] = a.y;
        positions[offset++] = a.z;
        positions[offset++] = b.x;
        positions[offset++] = b.y;
        positions[offset++] = b.z;
      }
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geom;
  }, []);

  useEffect(() => {
    return () => {
      coastlineGeometry.dispose();
    };
  }, [coastlineGeometry]);

  // Genuine RK4 field lines integrated directly in official NOAA IGRF-14 Degree-10 B(r)
  const igrfFieldLines = useMemo(() => {
    const traces: {
      points: [number, number, number][];
      isHighLat: boolean;
      arrowPts: [number, number, number][];
    }[] = [];

    // 8 mid-latitude closed shells + 6 high-latitude outer field lines across longitude sectors
    const lons = [0, 45, 90, 135, 180, -135, -90, -45];
    for (const lon of lons) {
      const inner = traceIGRFFieldLineRK4(-42, lon, epoch, 0.08, 160, EARTH_RADIUS_NORM);
      const midIdx = Math.floor(inner.points.length / 2);
      const pA = inner.points[Math.max(0, midIdx - 1)];
      const pB = inner.points[Math.min(inner.points.length - 1, midIdx + 1)];
      traces.push({
        points: inner.points.map((p) => [p.x, p.y, p.z] as [number, number, number]),
        isHighLat: false,
        arrowPts: [
          [pA.x, pA.y, pA.z],
          [pB.x, pB.y, pB.z],
        ],
      });
    }
    for (const lon of [-120, -60, -2, 60, 120, 180]) {
      const outer = traceIGRFFieldLineRK4(-54, lon, epoch, 0.1, 220, EARTH_RADIUS_NORM);
      const midIdx = Math.floor(outer.points.length / 2);
      const pA = outer.points[Math.max(0, midIdx - 1)];
      const pB = outer.points[Math.min(outer.points.length - 1, midIdx + 1)];
      traces.push({
        points: outer.points.map((p) => [p.x, p.y, p.z] as [number, number, number]),
        isHighLat: true,
        arrowPts: [
          [pA.x, pA.y, pA.z],
          [pB.x, pB.y, pB.z],
        ],
      });
    }
    return traces;
  }, [epoch]);

  // Dipole axis derived directly from IGRF-14 g1^0, g1^1, h1^1 Gauss coefficients
  const dipoleAxis = useMemo(() => dipoleMomentVector(epoch), [epoch]);

  // Shue et al. (1998) Empirical Magnetopause Curves at true physical R_E scale in Lab mode
  const shueData = useMemo(() => {
    const { pts, params } = sampleShueMagnetopause(solarWindPressure, imfBzNT, 64, 'physical');
    return {
      xy: pts.map((p) => [p.x, p.y, 0] as [number, number, number]),
      xz: pts.map((p) => [p.x, 0, p.y] as [number, number, number]),
      params,
    };
  }, [solarWindPressure, imfBzNT]);

  const markerPositions = useMemo(
    () =>
      OBSERVATORY_MARKERS.map((m) => ({
        ...m,
        pos: latLonToBodyVec3(m.lat, m.lon, EARTH_RADIUS_NORM * 1.032),
      })),
    []
  );

  // Auroral zone ovals aligned with true epoch-dependent IGRF-14 dipole pole basis
  const auroralOvals = useMemo(() => {
    const [north, south] = sampleAuroralOvalRings(epoch, 2.4, 48);
    return [
      north.map((p) => [p.x, p.y, p.z] as [number, number, number]),
      south.map((p) => [p.x, p.y, p.z] as [number, number, number]),
    ];
  }, [epoch]);

  const probePos = useMemo(() => {
    if (probeMode === 'surface' && customSurfacePoint) {
      return latLonToBodyVec3(customSurfacePoint.lat, customSurfacePoint.lon, 1.04);
    }
    if (probeMode === 'polar') return latLonToBodyVec3(78.2, 15.6, 1.12);
    if (probeMode === 'station') return latLonToBodyVec3(51.4, -2.1, 1.04);
    return latLonToBodyVec3(0, -15, 1.48);
  }, [probeMode, customSurfacePoint]);

  const probeArrowEndpoints = useMemo(() => {
    const B = evaluateIGRF14FieldAtVec3(probePos, epoch);
    const mag = Math.max(1e-3, Math.hypot(B.bxNT, B.byNT, B.bzNT));
    const scale = 0.34;
    return [
      [probePos.x, probePos.y, probePos.z] as [number, number, number],
      [
        probePos.x + (B.bxNT / mag) * scale,
        probePos.y + (B.byNT / mag) * scale,
        probePos.z + (B.bzNT / mag) * scale,
      ] as [number, number, number],
    ];
  }, [probePos, epoch]);

  const syncInstanceMatrices = () => {
    const particles = particlesRef.current;
    let eIdx = 0;
    let pIdx = 0;
    const eMesh = electronMeshRef.current;
    const pMesh = protonMeshRef.current;
    const posAttr = trailSegmentsRef.current?.geometry.getAttribute('position') as
      | THREE.BufferAttribute
      | undefined;

    let segWriteIdx = 0;
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const isInspected = i === inspectedParticleIdx % Math.max(1, particles.length);
      dummy.position.set(pt.pos.x, pt.pos.y, pt.pos.z);
      dummy.scale.setScalar(isInspected ? 1.85 : 1.0);
      dummy.updateMatrix();
      if (pt.species === 'electron' && eMesh) {
        eMesh.setMatrixAt(eIdx++, dummy.matrix);
      } else if (pt.species === 'proton' && pMesh) {
        pMesh.setMatrixAt(pIdx++, dummy.matrix);
      }

      if (showTrails && posAttr && i < 96 && pt.trail.length > 1) {
        const len = Math.min(pt.trail.length, 8);
        for (let k = Math.max(0, pt.trail.length - len); k < pt.trail.length - 1; k++) {
          if (segWriteIdx >= MAX_TRAIL_SEGS) break;
          const a = pt.trail[k];
          const b = pt.trail[k + 1];
          const base = segWriteIdx * 6;
          posAttr.array[base] = a.x;
          posAttr.array[base + 1] = a.y;
          posAttr.array[base + 2] = a.z;
          posAttr.array[base + 3] = b.x;
          posAttr.array[base + 4] = b.y;
          posAttr.array[base + 5] = b.z;
          segWriteIdx++;
        }
      }
    }
    if (eMesh) {
      eMesh.count = eIdx;
      eMesh.instanceMatrix.needsUpdate = true;
    }
    if (pMesh) {
      pMesh.count = pIdx;
      pMesh.instanceMatrix.needsUpdate = true;
    }
    if (posAttr && trailSegmentsRef.current) {
      posAttr.needsUpdate = true;
      trailSegmentsRef.current.geometry.setDrawRange(0, showTrails ? segWriteIdx * 2 : 0);
    }
  };

  useEffect(() => {
    syncInstanceMatrices();
    const particles = particlesRef.current;
    const safeIdx = inspectedParticleIdx % Math.max(1, particles.length);
    const inspected = particles[safeIdx] ?? null;
    const probeB = evaluateIGRF14FieldAtVec3(probePos, epoch);
    onTelemetrySample?.({
      probeBNT: Math.round(probeB.fTotalNT),
      probeVectorNt: {
        bx: Math.round(probeB.bxNT),
        by: Math.round(probeB.byNT),
        bz: Math.round(probeB.bzNT),
      },
      shueParams: shueData.params,
      diag: inspected ? computeParticleDiagnostics(inspected, epoch) : null,
      selectedParticleId: inspected ? inspected.id : 0,
      selectedParticleSpecies: inspected ? inspected.species : 'electron',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [particleCount, speciesFilter, pitchAngleDeg, probePos, shueData.params, epoch, inspectedParticleIdx, showTrails]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.045) * simSpeed;

    if (!paused) {
      if (earthRotating && earthGroupRef.current) {
        earthGroupRef.current.rotation.y += delta * 0.1 * simSpeed;
      }

      const maxBoundaryRe =
        viewMode === 'lab' ? Math.max(4.5, shueData.params.r0Re * 0.96) : 3.4;
      const particles = particlesRef.current;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        // Advance using adaptive-subcycling energy-conserving Boris Pusher under E = 0 in true IGRF-14 field
        const stepped = stepBorisLorentz(p.pos, p.vel, p.charge, p.mass, dt * 0.65, epoch, undefined, 2);
        const r = vecMag(stepped.pos);

        if (!Number.isFinite(r) || r < 1.02 || r > maxBoundaryRe) {
          // Physical atmospheric loss-cone absorption / open boundary escape: reseed deterministically
          const seq = reinjectSeqRef.current++;
          const seedInt = (19940717 + p.id * 7919 + Math.imul(seq, 2654435761)) >>> 0;
          const fresh = spawnTrappedParticle(p.id, speciesFilter, pitchAngleDeg, { s: seedInt }, epoch);
          p.pos = fresh.pos;
          p.vel = fresh.vel;
          p.initialSpeed = fresh.initialSpeed;
          p.trail = [{ ...fresh.pos }];
        } else {
          p.trail.push({ ...p.pos });
          if (p.trail.length > 9) p.trail.shift();
          p.pos = stepped.pos;
          p.vel = stepped.vel;
        }
      }
      syncInstanceMatrices();

      // Advance illustrative solar wind flow around physical Shue (1998) magnetopause (Lab view only)
      const windMesh = windMeshRef.current;
      if (windMesh && viewMode === 'lab') {
        const grains = windGrainsRef.current;
        const speedMult = (0.75 + Math.sqrt(solarWindPressure / 2.0) * 0.6) * simSpeed;
        const nosePhysical = shueData.params.r0Re;
        for (let i = 0; i < grains.length; i++) {
          const g = grains[i];
          g.x -= delta * g.speed * speedMult;
          const rYZ = Math.hypot(g.y, g.z);
          if (g.x > -2.0 && Math.hypot(g.x, rYZ) < nosePhysical * 1.12 && rYZ > 0.25) {
            const push = delta * 5.0 * simSpeed;
            g.y += (g.y / rYZ) * push;
            g.z += (g.z / rYZ) * push;
          }
          if (g.x < -18.0) {
            g.x = 16.0;
            g.y = (((i * 37) % 100) / 100 - 0.5) * 18.0;
            g.z = (((i * 19) % 100) / 100 - 0.5) * 18.0;
          }
          dummy.position.set(g.x, g.y, g.z);
          dummy.scale.set(3.2, 0.7, 0.7);
          dummy.updateMatrix();
          windMesh.setMatrixAt(i, dummy.matrix);
        }
        windMesh.count = grains.length;
        windMesh.instanceMatrix.needsUpdate = true;
      }

      if (state.clock.elapsedTime - diagReportAtRef.current > 0.3) {
        diagReportAtRef.current = state.clock.elapsedTime;
        const safeIdx = inspectedParticleIdx % Math.max(1, particles.length);
        const inspected = particles[safeIdx] ?? null;
        const probeB = evaluateIGRF14FieldAtVec3(probePos, epoch);
        onTelemetrySample?.({
          probeBNT: Math.round(probeB.fTotalNT),
          probeVectorNt: {
            bx: Math.round(probeB.bxNT),
            by: Math.round(probeB.byNT),
            bz: Math.round(probeB.bzNT),
          },
          shueParams: shueData.params,
          diag: inspected ? computeParticleDiagnostics(inspected, epoch) : null,
          selectedParticleId: inspected ? inspected.id : 0,
          selectedParticleSpecies: inspected ? inspected.species : 'electron',
        });
      }
    }
  });

  const magnetopauseColor = imfBzNT < 0 ? '#ff5c61' : '#9dff7a';

  return (
    <group>
      {/* EXTERNAL SUN-EARTH FRAME (Lab Global Scale): Physical Shue (1998) Magnetopause, Reference Rings & Axes */}
      {viewMode === 'lab' && showMagnetopause && (
        <>
          <Line points={shueData.xy} color={magnetopauseColor} lineWidth={1.35} transparent opacity={0.55} />
          <Line points={shueData.xz} color={magnetopauseColor} lineWidth={0.9} transparent opacity={0.32} />
        </>
      )}

      {viewMode === 'lab' && (
        <>
          {/* Physical ecliptic R_E scale rings (5 R_E & 10 R_E) */}
          {[5, 10].map((reRadius) => (
            <Line
              key={`re-ring-${reRadius}`}
              points={Array.from({ length: 73 }).map((_, i) => {
                const a = (i / 72) * Math.PI * 2;
                return [reRadius * Math.cos(a), 0, reRadius * Math.sin(a)] as [number, number, number];
              })}
              color="#4b3238"
              lineWidth={0.8}
              transparent
              opacity={0.45}
            />
          ))}
          {/* +X Sunward axis */}
          <Line points={[[1.2, 0, 0], [14.5, 0, 0]]} color="#9dff7a" lineWidth={0.9} dashed dashSize={0.55} gapSize={0.45} transparent opacity={0.45} />
          {/* -X Magnetotail axis */}
          <Line points={[[-1.2, 0, 0], [-16.5, 0, 0]]} color="#ff5c61" lineWidth={0.9} dashed dashSize={0.55} gapSize={0.45} transparent opacity={0.4} />
        </>
      )}

      {viewMode === 'lab' && (
        <instancedMesh ref={windMeshRef} args={[undefined, undefined, 48]}>
          <boxGeometry args={[0.16, 0.055, 0.055]} />
          <meshBasicMaterial color="#f1e6d6" transparent opacity={0.48} />
        </instancedMesh>
      )}

      {/* ROTATING EARTH BODY FRAME: Natural Earth 110m + Co-Rotating IGRF-14 RK4 Field Lines + Boris Particles */}
      <group ref={earthGroupRef}>
        <mesh
          onClick={(e) => {
            if (!onProbeSelect || !earthGroupRef.current) return;
            e.stopPropagation();
            const localPt = earthGroupRef.current.worldToLocal(e.point.clone()).normalize();
            const latDeg = (Math.asin(Math.max(-1, Math.min(1, localPt.y))) * 180) / Math.PI;
            const lonDeg = (Math.atan2(-localPt.z, localPt.x) * 180) / Math.PI;
            onProbeSelect(Math.round(latDeg * 10) / 10, Math.round(lonDeg * 10) / 10);
          }}
        >
          <sphereGeometry args={[EARTH_RADIUS_NORM, 42, 30]} />
          <meshStandardMaterial color="#180d12" roughness={0.78} metalness={0.32} />
        </mesh>

        {/* Geographic Equator Reference */}
        <Line
          points={Array.from({ length: 65 }).map((_, i) => {
            const a = (i / 64) * Math.PI * 2;
            return [1.004 * Math.cos(a), 0, 1.004 * Math.sin(a)] as [number, number, number];
          })}
          color="#4b3238"
          lineWidth={0.9}
        />

        {/* Single-Draw-Call Merged Natural Earth 110m Coastline Vectors */}
        <lineSegments geometry={coastlineGeometry}>
          <lineBasicMaterial color="#d4c3b3" transparent opacity={0.82} />
        </lineSegments>

        {/* Derived IGRF-14 Magnetic Dipole Axis */}
        <Line
          points={[
            [-dipoleAxis.x * 1.65, -dipoleAxis.y * 1.65, -dipoleAxis.z * 1.65],
            [dipoleAxis.x * 1.65, dipoleAxis.y * 1.65, dipoleAxis.z * 1.65],
          ]}
          color="#ff5c61"
          lineWidth={1.0}
          dashed
          dashSize={0.07}
          gapSize={0.05}
        />

        {/* Auroral Zone Footprints */}
        {auroralOvals.map((pts, idx) => (
          <Line key={`aurora-${idx}`} points={pts} color="#9dff7a" lineWidth={1.2} transparent opacity={0.48} />
        ))}

        {/* Genuine RK4 Traced IGRF-14 Degree-10 Geomagnetic Field Lines */}
        {showFieldLines &&
          igrfFieldLines.map((line, idx) => (
            <React.Fragment key={`igrf-fl-${idx}`}>
              <Line
                points={line.points}
                color={line.isHighLat ? '#9dff7a' : '#f1e6d6'}
                lineWidth={line.isHighLat ? 0.8 : 1.0}
                transparent
                opacity={line.isHighLat ? 0.34 : 0.42}
              />
              <Line points={line.arrowPts} color="#ff5c61" lineWidth={2.0} transparent opacity={0.75} />
            </React.Fragment>
          ))}

        {/* Boris Pusher Charged Particles & Trails */}
        <lineSegments ref={trailSegmentsRef} geometry={trailGeometry}>
          <lineBasicMaterial color="#f1e6d6" transparent opacity={0.42} />
        </lineSegments>
        <instancedMesh
          ref={electronMeshRef}
          args={[undefined, undefined, 96]}
          onClick={(e) => {
            if (onSelectParticle && typeof e.instanceId === 'number') {
              e.stopPropagation();
              onSelectParticle(e.instanceId);
            }
          }}
        >
          <sphereGeometry args={[viewMode === 'lab' ? 0.04 : 0.024, 12, 12]} />
          <meshBasicMaterial color="#9dff7a" />
        </instancedMesh>
        <instancedMesh
          ref={protonMeshRef}
          args={[undefined, undefined, 96]}
          onClick={(e) => {
            if (onSelectParticle && typeof e.instanceId === 'number') {
              e.stopPropagation();
              onSelectParticle(e.instanceId);
            }
          }}
        >
          <sphereGeometry args={[viewMode === 'lab' ? 0.05 : 0.03, 12, 12]} />
          <meshBasicMaterial color="#ff5c61" />
        </instancedMesh>

        {/* Active Field Probe Marker & 3D IGRF B-Vector Arrow */}
        <mesh position={[probePos.x, probePos.y, probePos.z]}>
          <octahedronGeometry args={[0.058, 0]} />
          <meshStandardMaterial color="#f1e6d6" emissive="#9dff7a" emissiveIntensity={1.65} />
        </mesh>
        <Line points={probeArrowEndpoints} color="#9dff7a" lineWidth={2.2} />

        {/* Verified Observatory Markers */}
        {markerPositions.map((m) => {
          const isSelected = m.id === selectedId;
          const color =
            m.classification === 'FICTIONAL STATION'
              ? '#ff5c61'
              : m.classification === 'SIMULATED FOOTPOINT'
              ? '#9dff7a'
              : '#f1e6d6';
          return (
            <group key={m.id} position={[m.pos.x, m.pos.y, m.pos.z]}>
              <mesh
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectMarker(m.id);
                }}
                onPointerOver={() => {
                  document.body.style.cursor = 'pointer';
                }}
                onPointerOut={() => {
                  document.body.style.cursor = 'auto';
                }}
              >
                <sphereGeometry args={[isSelected ? 0.062 : 0.044, 16, 16]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isSelected ? 1.8 : 0.85} />
              </mesh>
              {isSelected && (
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.075, 0.105, 24]} />
                  <meshBasicMaterial color={color} side={THREE.DoubleSide} transparent opacity={0.85} />
                </mesh>
              )}
            </group>
          );
        })}
      </group>
    </group>
  );
}

function GlobeCameraRig({
  resetTrigger = 0,
  viewMode = 'lab',
  viewPreset = 'default',
}: {
  resetTrigger?: number;
  viewMode?: 'preview' | 'lab';
  viewPreset?: GlobeCameraPreset;
}) {
  const ref = useRef<OrbitControlsImpl | null>(null);
  const { camera, size, invalidate } = useThree();

  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    const halfFov = ((persp.fov || 38) * Math.PI) / 360;
    const aspectScale = size.width < 460 ? 1.25 : 1.0;

    if (viewMode === 'preview') {
      // Frame near-Earth dipole & coastlines (~1.65 R_E bounding radius) tightly inside 465px hero box
      const fitDist = (1.58 / Math.sin(halfFov)) * 0.64 * aspectScale;
      const dir = new THREE.Vector3(0.32, 0.36, 0.88).normalize();
      camera.position.set(dir.x * fitDist, dir.y * fitDist, dir.z * fitDist);
    } else if (viewPreset === 'near-earth') {
      camera.position.set(0.55, 0.95, 3.05 * aspectScale);
    } else if (viewPreset === 'polar') {
      camera.position.set(0.35, 16.5 * aspectScale, 1.0);
    } else if (viewPreset === 'equatorial') {
      camera.position.set(0.4, 0.6, 13.5 * aspectScale);
    } else if (viewPreset === 'tail') {
      camera.position.set(-11.5 * aspectScale, 3.8, 13.5 * aspectScale);
    } else {
      // Balanced 10-30 R_E Shue magnetopause + crisp inner IGRF-14 shell framing
      camera.position.set(2.8 * aspectScale, 5.4 * aspectScale, 14.8 * aspectScale);
    }
    if (ref.current) {
      ref.current.target.set(0, 0, 0);
      ref.current.update();
    }
    invalidate();
  }, [resetTrigger, viewMode, viewPreset, size.width, camera, invalidate]);

  return (
    <OrbitControls
      ref={ref}
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      minDistance={1.95}
      maxDistance={viewMode === 'preview' ? 4.8 : 36.0}
      rotateSpeed={0.62}
    />
  );
}

const MemoMagnetosphereSystem = React.memo(MagnetosphereSystem);

export default function GlobeScene(props: MagnetosphereSceneProps) {
  const isPreview = props.viewMode === 'preview';
  const initialPos: [number, number, number] = isPreview
    ? [0.95, 1.05, 2.55]
    : props.viewPreset === 'near-earth'
    ? [0.55, 0.95, 3.05]
    : [2.8, 5.4, 14.8];

  return (
    <Canvas
      className="w-full h-full block"
      dpr={[1, 1.5]}
      frameloop={props.paused ? 'demand' : 'always'}
      camera={{ position: initialPos, fov: isPreview ? 38 : 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    >
      <DemandInvalidator
        deps={[
          props.selectedId,
          props.paused,
          props.earthRotating,
          props.showFieldLines,
          props.showTrails,
          props.showMagnetopause,
          props.simSpeed,
          props.epoch,
          props.viewMode,
          props.viewPreset,
          props.solarWindPressure,
          props.imfBzNT,
          props.speciesFilter,
          props.pitchAngleDeg,
          props.particleCount,
          props.probeMode,
          props.customSurfacePoint,
          props.inspectedParticleIdx,
        ]}
      />
      <ambientLight intensity={0.68} color="#d4c3b3" />
      <directionalLight position={[5, 3, 2]} intensity={1.75} color="#f1e6d6" />
      <pointLight position={[-4, -2, -3]} intensity={0.75} color="#ff5c61" />
      <MemoMagnetosphereSystem {...props} />
      <GlobeCameraRig
        resetTrigger={props.resetTrigger}
        viewMode={props.viewMode}
        viewPreset={props.viewPreset}
      />
    </Canvas>
  );
}
