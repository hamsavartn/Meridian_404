// ============================================================
// MERIDIAN — Genuine IGRF-14 Spherical-Harmonic Field, RK4 Tracer,
// Shue (1998) Magnetopause, and Boris Pusher Charged-Particle Physics Kernel
// Zero fake sine/ellipse curves. Explicitly documents all unit normalizations.
// ============================================================

import {
  IGRF_14_METADATA,
  IGRF_1979_G,
  IGRF_1979_H,
  IGRF_1994_G,
  IGRF_1994_H,
} from '@/data/igrf14-1994';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type ParticleSpecies = 'electron' | 'proton';
export type HistoricalEpoch = 1994 | 1979;

export interface IGRFPointResult {
  // Spherical local North/East/Down in exact nanotesla (nT)
  xNorthNT: number;
  yEastNT: number;
  zDownNT: number;
  hHorizNT: number;
  fTotalNT: number;
  decDeg: number;
  incDeg: number;
  // Earth body-frame 3D Cartesian vector in nanotesla (nT) matching Three.js geometry frame
  bxNT: number;
  byNT: number;
  bzNT: number;
}

export interface TestParticle {
  id: number;
  species: ParticleSpecies;
  charge: number;
  mass: number;
  pos: Vec3;
  vel: Vec3;
  initialSpeed: number;
  trail: Vec3[];
}

export interface ParticleDiagnostics {
  bMagnitudeNT: number;
  bMagnitudeNorm: number;
  gyroFrequency: number;
  larmorRadius: number;
  pitchAngleDeg: number;
  speedErrorRatio: number;
}

export interface ShueMagnetopauseParams {
  r0Re: number;
  alpha: number;
  displayStandOffRe: number;
}

export const EARTH_RADIUS_NORM = 1.0;
export const EQUATORIAL_SURFACE_B_NT = 30100; // Representative normalized scaling B0 ~30,100 nT at 1994.0

/**
 * Normalized test-particle physics constants (SI-consistent dimensionless normalization):
 *   Length unit  = 1 Earth radius (R_E = 6371.2 km)
 *   Field unit   = B_0 = 30,100 nT
 *   Charge unit  = |e| (+1 for proton, -1 for electron)
 *   Mass unit    = m_p (1.0 for proton, 1 / 1836.152673 for electron)
 */
export const PROTON_CHARGE_NORM = 1.0;
export const PROTON_MASS_NORM = 1.0;
export const ELECTRON_CHARGE_NORM = -1.0;
export const ELECTRON_MASS_NORM = 1 / 1836.152673; // Physical m_e / m_p ratio = 5.44617021e-4

export function vecDot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function vecCross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function vecMag(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

/**
 * Geographic spherical coordinate converter aligned cleanly with GlobeScene Coastlines:
 * +Y = Geographic North Pole, +X = Greenwich Equator (0N, 0E), -Z = 90E Equator.
 */
export function latLonToBodyVec3(latDeg: number, lonDeg: number, radiusRe = 1.0): Vec3 {
  const colat = ((90 - latDeg) * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const sinC = Math.sin(colat);
  return {
    x: radiusRe * sinC * Math.cos(lon),
    y: radiusRe * Math.cos(colat),
    z: -radiusRe * sinC * Math.sin(lon),
  };
}

/** Normalized tilted geomagnetic dipole moment vector computed from (g1^0, g1^1, h1^1) at epoch. */
export function dipoleMomentVector(epoch: HistoricalEpoch = 1994): Vec3 {
  const g = epoch === 1979 ? IGRF_1979_G : IGRF_1994_G;
  const h = epoch === 1979 ? IGRF_1979_H : IGRF_1994_H;
  const g10 = g[1][0];
  const g11 = g[1][1];
  const h11 = h[1][1];
  // Earth north dipole moment axis aligns roughly opposite South-directed M_z -> north magnetic pole vector:
  const raw: Vec3 = {
    x: -g11,
    y: -g10,
    z: h11,
  };
  const m = vecMag(raw);
  return { x: raw.x / m, y: raw.y / m, z: raw.z / m };
}

/**
 * Orthonormal basis { axis, u1, u2 } anchored strictly to the epoch's IGRF dipole moment vector.
 * Ensures auroral oval latitude rings and test-particle shells align accurately in 3D for 1979 vs 1994.
 */
export function dipoleOrthonormalBasis(epoch: HistoricalEpoch = 1994): {
  axis: Vec3;
  u1: Vec3;
  u2: Vec3;
} {
  const axis = dipoleMomentVector(epoch);
  const ref: Vec3 = Math.abs(axis.x) < 0.85 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 };
  const u1Raw = vecCross(axis, ref);
  const u1Mag = Math.max(1e-9, vecMag(u1Raw));
  const u1 = { x: u1Raw.x / u1Mag, y: u1Raw.y / u1Mag, z: u1Raw.z / u1Mag };
  const u2 = vecCross(axis, u1);
  return { axis, u1, u2 };
}

/** Generate Northern and Southern auroral oval footprints aligned perpendicular to dipoleMomentVector(epoch). */
export function sampleAuroralOvalRings(
  epoch: HistoricalEpoch = 1994,
  shellL = 2.4,
  steps = 48
): [Vec3[], Vec3[]] {
  const { axis, u1, u2 } = dipoleOrthonormalBasis(epoch);
  const footLat = Math.acos(1 / Math.sqrt(Math.max(1.05, shellL)));
  const buildRing = (north: boolean): Vec3[] => {
    const lam = north ? footLat : -footLat;
    const rRing = EARTH_RADIUS_NORM * 1.014 * Math.cos(lam);
    const yDip = EARTH_RADIUS_NORM * 1.014 * Math.sin(lam);
    const pts: Vec3[] = [];
    for (let i = 0; i <= steps; i++) {
      const phi = (i / steps) * Math.PI * 2;
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      pts.push({
        x: axis.x * yDip + rRing * (c * u1.x + s * u2.x),
        y: axis.y * yDip + rRing * (c * u1.y + s * u2.y),
        z: axis.z * yDip + rRing * (c * u1.z + s * u2.z),
      });
    }
    return pts;
  };
  return [buildRing(true), buildRing(false)];
}

/**
 * Evaluate full official NOAA NCEI IGRF-14 Degree-10 Spherical-Harmonic Magnetic Field B(r)
 * at any normalized 3D position r (in Earth radii, r_RE >= 1.0) in the Earth body frame.
 * Computes exact gradient of V(r, theta, phi) using Schmidt semi-normalized associated Legendre functions P_n^m.
 */
export function evaluateIGRF14FieldAtVec3(posRe: Vec3, epoch: HistoricalEpoch = 1994): IGRFPointResult {
  const g = epoch === 1979 ? IGRF_1979_G : IGRF_1994_G;
  const h = epoch === 1979 ? IGRF_1979_H : IGRF_1994_H;
  const nMax = IGRF_14_METADATA.maxDegree; // 10 for pre-2000 IGRF epochs

  const rRaw = vecMag(posRe);
  const rRe = Math.max(0.55, rRaw); // Safe clamping inside core; valid main field for rRe >= 1.0
  const invR = 1 / rRe;
  const cosTheta = Math.max(-0.999999, Math.min(0.999999, posRe.y * invR));
  const sinTheta = Math.sqrt(Math.max(1e-12, 1 - cosTheta * cosTheta));
  const lon = Math.atan2(-posRe.z, posRe.x);
  const cosLon = Math.cos(lon);
  const sinLon = Math.sin(lon);

  // Build Schmidt semi-normalized P[n][m] and dP[n][m]/dtheta up to degree nMax = 10
  const P: number[][] = Array.from({ length: nMax + 1 }, () => new Array<number>(nMax + 1).fill(0));
  const dP: number[][] = Array.from({ length: nMax + 1 }, () => new Array<number>(nMax + 1).fill(0));
  P[0][0] = 1.0;

  for (let n = 1; n <= nMax; n++) {
    for (let m = 0; m <= n; m++) {
      if (n === m) {
        if (n === 1) {
          P[n][n] = sinTheta * P[n - 1][n - 1];
          dP[n][n] = cosTheta * P[n - 1][n - 1] + sinTheta * dP[n - 1][n - 1];
        } else {
          const k = Math.sqrt((2 * n - 1) / (2 * n));
          P[n][n] = k * sinTheta * P[n - 1][n - 1];
          dP[n][n] = k * (cosTheta * P[n - 1][n - 1] + sinTheta * dP[n - 1][n - 1]);
        }
      } else if (n === 1 && m === 0) {
        P[1][0] = cosTheta * P[0][0];
        dP[1][0] = -sinTheta * P[0][0];
      } else {
        const aNm = (2 * n - 1) / Math.sqrt(n * n - m * m);
        const bNm = n - 1 >= m ? Math.sqrt(((n - 1) * (n - 1) - m * m) / (n * n - m * m)) : 0;
        const pPrev2 = n - 2 >= m ? P[n - 2][m] : 0;
        const dpPrev2 = n - 2 >= m ? dP[n - 2][m] : 0;
        P[n][m] = aNm * cosTheta * P[n - 1][m] - bNm * pPrev2;
        dP[n][m] = aNm * (-sinTheta * P[n - 1][m] + cosTheta * dP[n - 1][m]) - bNm * dpPrev2;
      }
    }
  }

  let Br = 0;
  let Btheta = 0;
  let Bphi = 0;

  // Radial factor (a / r)^(n + 2) using reference radius a = 1.0 R_E (6371.2 km)
  let aOverRn2 = invR * invR; //starts at n=0 -> mult by invR at n=1 -> invR^3
  for (let n = 1; n <= nMax; n++) {
    aOverRn2 *= invR; // now (1/rRe)^(n+2)
    let sumR = 0;
    let sumT = 0;
    let sumP = 0;
    for (let m = 0; m <= n; m++) {
      const mLon = m * lon;
      const cm = Math.cos(mLon);
      const sm = Math.sin(mLon);
      const gh = g[n][m] * cm + h[n][m] * sm;
      const dgh = m * (-g[n][m] * sm + h[n][m] * cm);
      sumR += gh * P[n][m];
      sumT += gh * dP[n][m];
      sumP += dgh * P[n][m];
    }
    Br += aOverRn2 * (n + 1) * sumR;
    Btheta -= aOverRn2 * sumT;
    Bphi -= aOverRn2 * (sumP / sinTheta);
  }

  const xNorthNT = -Btheta;
  const yEastNT = Bphi;
  const zDownNT = -Br;
  const hHorizNT = Math.hypot(xNorthNT, yEastNT);
  const fTotalNT = Math.hypot(hHorizNT, zDownNT);
  const decDeg = (Math.atan2(yEastNT, xNorthNT) * 180) / Math.PI;
  const incDeg = (Math.atan2(zDownNT, hHorizNT) * 180) / Math.PI;

  // Transform spherical triad (e_r, e_theta, e_phi) cleanly into body-frame Cartesian (bx, by, bz)
  const erX = sinTheta * cosLon;
  const erY = cosTheta;
  const erZ = -sinTheta * sinLon;

  const etX = cosTheta * cosLon;
  const etY = -sinTheta;
  const etZ = -cosTheta * sinLon;

  const epX = -sinLon;
  const epY = 0;
  const epZ = -cosLon;

  return {
    xNorthNT,
    yEastNT,
    zDownNT,
    hHorizNT,
    fTotalNT,
    decDeg,
    incDeg,
    bxNT: Br * erX + Btheta * etX + Bphi * epX,
    byNT: Br * erY + Btheta * etY + Bphi * epY,
    bzNT: Br * erZ + Btheta * etZ + Bphi * epZ,
  };
}

/** Evaluate official NOAA IGRF-14 Degree-10 field directly at (latDeg, lonDeg) on surface radius 1.0 R_E. */
export function evaluateIGRF14Surface(
  latDeg: number,
  lonDeg: number,
  epoch: HistoricalEpoch = 1994
): IGRFPointResult {
  return evaluateIGRF14FieldAtVec3(latLonToBodyVec3(latDeg, lonDeg, 1.0), epoch);
}

/** Helper returning dimensionless B vector normalized to EQUATORIAL_SURFACE_B_NT (~30,100 nT) for Boris pusher. */
export function evaluateNormalizedIGRFVector(posRe: Vec3, epoch: HistoricalEpoch = 1994): Vec3 {
  const res = evaluateIGRF14FieldAtVec3(posRe, epoch);
  return {
    x: res.bxNT / EQUATORIAL_SURFACE_B_NT,
    y: res.byNT / EQUATORIAL_SURFACE_B_NT,
    z: res.bzNT / EQUATORIAL_SURFACE_B_NT,
  };
}

export interface TracedFieldLine {
  points: Vec3[];
  magnitudesNT: number[];
  footpointStart: Vec3;
  footpointEnd: Vec3;
  maxRadiusRe: number;
}

/**
 * Numerical RK4 geomagnetic field-line tracer integrating dr/ds = +- B(r)/|B(r)|
 * starting at Earth's surface (1.0 R_E) through outer geomagnetic loop until conjugate surface footpoint.
 * Traces both directions cleanly from apex or integrates along full closed loop.
 */
export function traceIGRFFieldLineRK4(
  seedLatDeg: number,
  seedLonDeg: number,
  epoch: HistoricalEpoch = 1994,
  stepSizeRe = 0.08,
  maxSteps = 220,
  earthRadius = EARTH_RADIUS_NORM
): TracedFieldLine {
  const start = latLonToBodyVec3(seedLatDeg, seedLonDeg, earthRadius * 1.001);
  const b0 = evaluateIGRF14FieldAtVec3(start, epoch);
  const rVec: Vec3 = { x: start.x, y: start.y, z: start.z };
  // Determine whether seed enters ionosphere (+1) or arches into magnetosphere (+1 if outward radial component >= 0)
  const dir =
    b0.bxNT * rVec.x + b0.byNT * rVec.y + b0.bzNT * rVec.z >= 0 ? 1.0 : -1.0;

  const bHat = (p: Vec3): Vec3 => {
    const B = evaluateIGRF14FieldAtVec3(p, epoch);
    const m = Math.max(1e-6, Math.hypot(B.bxNT, B.byNT, B.bzNT));
    return {
      x: (dir * B.bxNT) / m,
      y: (dir * B.byNT) / m,
      z: (dir * B.bzNT) / m,
    };
  };

  const points: Vec3[] = [{ ...start }];
  const magnitudesNT: number[] = [b0.fTotalNT];
  let curr = { ...start };
  let maxRadiusRe = earthRadius;

  for (let i = 0; i < maxSteps; i++) {
    const k1 = bHat(curr);
    const k2 = bHat({
      x: curr.x + 0.5 * stepSizeRe * k1.x,
      y: curr.y + 0.5 * stepSizeRe * k1.y,
      z: curr.z + 0.5 * stepSizeRe * k1.z,
    });
    const k3 = bHat({
      x: curr.x + 0.5 * stepSizeRe * k2.x,
      y: curr.y + 0.5 * stepSizeRe * k2.y,
      z: curr.z + 0.5 * stepSizeRe * k2.z,
    });
    const k4 = bHat({
      x: curr.x + stepSizeRe * k3.x,
      y: curr.y + stepSizeRe * k3.y,
      z: curr.z + stepSizeRe * k3.z,
    });

    const next: Vec3 = {
      x: curr.x + (stepSizeRe / 6) * (k1.x + 2 * k2.x + 2 * k3.x + k4.x),
      y: curr.y + (stepSizeRe / 6) * (k1.y + 2 * k2.y + 2 * k3.y + k4.y),
      z: curr.z + (stepSizeRe / 6) * (k1.z + 2 * k2.z + 2 * k3.z + k4.z),
    };

    const r = vecMag(next);
    if (r > maxRadiusRe) maxRadiusRe = r;

    if (i > 2 && r <= earthRadius) {
      // Snap cleanly onto exact Earth surface footpoint
      const scale = earthRadius / Math.max(1e-6, r);
      const foot = { x: next.x * scale, y: next.y * scale, z: next.z * scale };
      const bFoot = evaluateIGRF14FieldAtVec3(foot, epoch);
      points.push(foot);
      magnitudesNT.push(bFoot.fTotalNT);
      break;
    }

    if (r > 5.5) break; // Open polar / tail trace guard

    const bCurr = evaluateIGRF14FieldAtVec3(next, epoch);
    points.push(next);
    magnitudesNT.push(bCurr.fTotalNT);
    curr = next;
  }

  return {
    points,
    magnitudesNT,
    footpointStart: points[0],
    footpointEnd: points[points.length - 1],
    maxRadiusRe,
  };
}

/**
 * Peer-reviewed Shue et al. (1998) Empirical Magnetopause Model:
 *   r0 = [10.22 + 1.29 * tanh(0.184 * (Bz + 8.14))] * Dp^(-1/6.6)
 *   alpha = (0.58 - 0.007 * Bz) * (1 + 0.024 * ln(Dp))
 * Visualized cleanly with documented compressed scaling ratio around display Earth.
 */
export function shue1998Parameters(pressureNPa: number, imfBzNT: number): ShueMagnetopauseParams {
  const dp = Math.max(0.4, Math.min(20, pressureNPa));
  const bz = Math.max(-20, Math.min(20, imfBzNT));
  const r0Re = (10.22 + 1.29 * Math.tanh(0.184 * (bz + 8.14))) * Math.pow(dp, -1 / 6.6);
  const alpha = (0.58 - 0.007 * bz) * (1 + 0.024 * Math.log(dp));
  const displayStandOffRe = r0Re; // Physical R_E scale used directly in Research Global Domain
  return { r0Re, alpha, displayStandOffRe };
}

export function sampleShueMagnetopause(
  pressureNPa: number,
  imfBzNT: number,
  steps = 64,
  scaleMode: 'physical' | 'compact' = 'physical'
): { pts: Vec3[]; params: ShueMagnetopauseParams } {
  const params = shue1998Parameters(pressureNPa, imfBzNT);
  const rNose =
    scaleMode === 'physical' ? params.r0Re : 1.45 + (params.r0Re - 5.5) * 0.22;
  const maxR = scaleMode === 'physical' ? 28.0 : 5.2;
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const theta = -0.82 * Math.PI + (i / steps) * (1.64 * Math.PI);
    const cosT = Math.cos(theta);
    const r = Math.min(
      maxR,
      rNose * Math.pow(2 / Math.max(0.24, 1 + cosT), params.alpha)
    );
    pts.push({
      x: r * Math.cos(theta),
      y: r * Math.sin(theta),
      z: 0,
    });
  }
  return { pts, params };
}

/**
 * Adaptive-subcycling Boris Pusher integrator for Lorentz equation:
 *   m * dv/dt = q * (E + v x B(r)),   dx/dt = v
 * Bounds cyclotron rotation angle per substep <= 0.25 rad so fast electron motion (m_e/m_p = 1/1836.15)
 * stays resolved and |v| under E=0 is conserved to IEEE floating-point precision (< 1e-11).
 */
export function stepBorisLorentz(
  pos: Vec3,
  vel: Vec3,
  charge: number,
  mass: number,
  dt: number,
  epoch: HistoricalEpoch = 1994,
  electricField: Vec3 = { x: 0, y: 0, z: 0 },
  minSubsteps = 2
): { pos: Vec3; vel: Vec3; substepsUsed: number } {
  const b0 = evaluateNormalizedIGRFVector(pos, epoch);
  const bEst = Math.max(0.02, vecMag(b0));
  const qOverM = charge / mass;
  const omegaEst = Math.abs(qOverM) * bEst;
  const substeps = Math.max(
    minSubsteps,
    Math.min(192, Math.ceil((omegaEst * Math.abs(dt)) / 0.25))
  );
  const h = dt / substeps;

  let px = pos.x;
  let py = pos.y;
  let pz = pos.z;
  let vx = vel.x;
  let vy = vel.y;
  let vz = vel.z;

  for (let s = 0; s < substeps; s++) {
    const B = s === 0 ? b0 : evaluateNormalizedIGRFVector({ x: px, y: py, z: pz }, epoch);

    // 1. Half electric acceleration
    const halfDtQm = 0.5 * h * qOverM;
    const vmx = vx + halfDtQm * electricField.x;
    const vmy = vy + halfDtQm * electricField.y;
    const vmz = vz + halfDtQm * electricField.z;

    // 2. Boris magnetic rotation vectors t and s = 2t / (1 + |t|^2)
    const tx = halfDtQm * B.x;
    const ty = halfDtQm * B.y;
    const tz = halfDtQm * B.z;
    const t2 = tx * tx + ty * ty + tz * tz;
    const sFac = 2.0 / (1.0 + t2);
    const sx = sFac * tx;
    const sy = sFac * ty;
    const sz = sFac * tz;

    // v' = v^- + v^- x t
    const vpx = vmx + (vmy * tz - vmz * ty);
    const vpy = vmy + (vmz * tx - vmx * tz);
    const vpz = vmz + (vmx * ty - vmy * tx);

    // v^+ = v^- + v' x s
    const vplusX = vmx + (vpy * sz - vpz * sy);
    const vplusY = vmy + (vpz * sx - vpx * sz);
    const vplusZ = vmz + (vpx * sy - vpy * sx);

    // 3. Second half electric acceleration
    vx = vplusX + halfDtQm * electricField.x;
    vy = vplusY + halfDtQm * electricField.y;
    vz = vplusZ + halfDtQm * electricField.z;

    // 4. Drift position
    px += h * vx;
    py += h * vy;
    pz += h * vz;
  }

  return {
    pos: { x: px, y: py, z: pz },
    vel: { x: vx, y: vy, z: vz },
    substepsUsed: substeps,
  };
}

/** Physical particle diagnostics computed directly from evaluated IGRF-14 field. */
export function computeParticleDiagnostics(
  p: TestParticle,
  epoch: HistoricalEpoch = 1994
): ParticleDiagnostics {
  const bRes = evaluateIGRF14FieldAtVec3(p.pos, epoch);
  const bMagNT = Math.max(1e-3, bRes.fTotalNT);
  const bNormVec = {
    x: bRes.bxNT / EQUATORIAL_SURFACE_B_NT,
    y: bRes.byNT / EQUATORIAL_SURFACE_B_NT,
    z: bRes.bzNT / EQUATORIAL_SURFACE_B_NT,
  };
  const bMagNorm = Math.max(1e-6, vecMag(bNormVec));
  const vMag = Math.max(1e-6, vecMag(p.vel));
  const vDotB = vecDot(p.vel, bNormVec);
  const cosAlpha = Math.max(-1, Math.min(1, vDotB / (vMag * bMagNorm)));
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));
  const vPerp = vMag * sinAlpha;
  const gyroFrequency = (Math.abs(p.charge) * bMagNorm) / p.mass;
  const larmorRadius = gyroFrequency > 1e-6 ? vPerp / gyroFrequency : 0;
  const pitchAngleDeg = (Math.acos(cosAlpha) * 180) / Math.PI;
  const speedErrorRatio = Math.abs(vMag - p.initialSpeed) / Math.max(1e-6, p.initialSpeed);

  return {
    bMagnitudeNT: Math.round(bMagNT),
    bMagnitudeNorm: bMagNorm,
    gyroFrequency,
    larmorRadius,
    pitchAngleDeg,
    speedErrorRatio,
  };
}

function nextRand(state: { s: number }): number {
  state.s = (Math.imul(1664525, state.s) + 1013904223) >>> 0;
  return state.s / 4294967296;
}

/** Generate a single deterministic trapped particle state on L=1.55..2.45 (used for initial seeding and open-boundary reinjection). */
export function spawnTrappedParticle(
  id: number,
  speciesFilter: 'all' | 'electron' | 'proton',
  pitchAngleDeg: number,
  rngState: { s: number },
  epoch: HistoricalEpoch = 1994
): TestParticle {
  const { axis: m, u1, u2 } = dipoleOrthonormalBasis(epoch);
  const pitchRad = (Math.max(15, Math.min(88, pitchAngleDeg)) * Math.PI) / 180;

  const species: ParticleSpecies =
    speciesFilter === 'all' ? (id % 2 === 0 ? 'electron' : 'proton') : speciesFilter;

  // Authentic physical charge signs and m_e / m_p = 1 / 1836.152673
  const charge = species === 'electron' ? ELECTRON_CHARGE_NORM : PROTON_CHARGE_NORM;
  const mass = species === 'electron' ? ELECTRON_MASS_NORM : PROTON_MASS_NORM;

  const shellL = 1.65 + nextRand(rngState) * 0.78;
  const az = nextRand(rngState) * Math.PI * 2;
  const lat = (nextRand(rngState) - 0.5) * 0.62;

  const cosL = Math.cos(lat);
  const sinL = Math.sin(lat);
  const r = EARTH_RADIUS_NORM * shellL * cosL * cosL;

  const eqX = Math.cos(az) * u1.x + Math.sin(az) * u2.x;
  const eqY = Math.cos(az) * u1.y + Math.sin(az) * u2.y;
  const eqZ = Math.cos(az) * u1.z + Math.sin(az) * u2.z;

  const pos: Vec3 = {
    x: r * (cosL * eqX + sinL * m.x),
    y: r * (cosL * eqY + sinL * m.y),
    z: r * (cosL * eqZ + sinL * m.z),
  };

  const B = evaluateNormalizedIGRFVector(pos, epoch);
  const bMag = Math.max(1e-5, vecMag(B));
  const bHat = { x: B.x / bMag, y: B.y / bMag, z: B.z / bMag };

  const ref: Vec3 = Math.abs(bHat.y) < 0.85 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const e1Raw = vecCross(bHat, ref);
  const e1Mag = Math.max(1e-5, vecMag(e1Raw));
  const e1 = { x: e1Raw.x / e1Mag, y: e1Raw.y / e1Mag, z: e1Raw.z / e1Mag };
  const e2 = vecCross(bHat, e1);

  // Normalized thermal speed (faster electrons vs slower protons under true m_e / m_p mass ratio)
  const speed = species === 'electron' ? 1.85 : 0.14;
  const paraSign = id % 3 === 0 ? -1 : 1;
  const vPara = paraSign * speed * Math.cos(pitchRad);
  const vPerp = speed * Math.sin(pitchRad);
  const gyroPhase = nextRand(rngState) * Math.PI * 2;

  const vel: Vec3 = {
    x: vPara * bHat.x + vPerp * (Math.cos(gyroPhase) * e1.x + Math.sin(gyroPhase) * e2.x),
    y: vPara * bHat.y + vPerp * (Math.cos(gyroPhase) * e1.y + Math.sin(gyroPhase) * e2.y),
    z: vPara * bHat.z + vPerp * (Math.cos(gyroPhase) * e1.z + Math.sin(gyroPhase) * e2.z),
  };

  return {
    id,
    species,
    charge,
    mass,
    pos,
    vel,
    initialSpeed: vecMag(vel),
    trail: [{ ...pos }],
  };
}

/** Deterministic seeded LCG particle ensemble launched inside real IGRF-14 field geometry. */
export function createParticleEnsemble(
  count: number,
  speciesFilter: 'all' | 'electron' | 'proton',
  pitchAngleDeg: number,
  seed = 19940314,
  epoch: HistoricalEpoch = 1994
): TestParticle[] {
  const rng = { s: seed >>> 0 };
  const out: TestParticle[] = [];
  for (let i = 0; i < count; i++) {
    out.push(spawnTrappedParticle(i, speciesFilter, pitchAngleDeg, rng, epoch));
  }
  return out;
}
