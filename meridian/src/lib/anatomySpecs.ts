// ============================================================
// MERIDIAN R-07A — Structural 3D Subassembly Spec for Exploded Anatomy
// Matches Blender collection/empty IDs inside meridian-receiver-07a.glb
// Exploded displacement offsets & camera focus coordinates in Three.js Y-up frame.
// ============================================================

export interface ReceiverSubassemblySpec {
  id: string;
  stageNumber: number;
  tStart: number;
  tEnd: number;
  explodeOffset: [number, number, number]; // [dx, dy, dz] in Three.js meters
  focusPoint: [number, number, number];    // Center of mass in assembled model
  focusCameraOffset: [number, number, number];
}

export const RECEIVER_SUBASSEMBLIES: readonly ReceiverSubassemblySpec[] = [
  {
    id: 'asm_01_outer_housing',
    stageNumber: 1,
    tStart: 0.0,
    tEnd: 0.14,
    explodeOffset: [0, 1.75, -0.35],
    focusPoint: [0, 0.35, 0],
    focusCameraOffset: [2.8, 2.2, 4.4],
  },
  {
    id: 'asm_02_faceplate_dial',
    stageNumber: 2,
    tStart: 0.08,
    tEnd: 0.24,
    explodeOffset: [0, 0.05, 1.95],
    focusPoint: [0, 0.05, 1.35],
    focusCameraOffset: [0.4, 0.45, 3.6],
  },
  {
    id: 'asm_03_tuning_mechanism',
    stageNumber: 3,
    tStart: 0.16,
    tEnd: 0.34,
    explodeOffset: [0.28, 1.15, 0.95],
    focusPoint: [0.28, 0.05, 0.65],
    focusCameraOffset: [1.6, 1.3, 2.6],
  },
  {
    id: 'asm_04_antenna_preselector',
    stageNumber: 4,
    tStart: 0.26,
    tEnd: 0.44,
    explodeOffset: [-1.7, 0.85, -1.35],
    focusPoint: [-1.95, 0.35, -0.85],
    focusCameraOffset: [-2.2, 1.4, 2.2],
  },
  {
    id: 'asm_05_rf_frontend',
    stageNumber: 5,
    tStart: 0.36,
    tEnd: 0.54,
    explodeOffset: [-1.65, 0.4, 0.45],
    focusPoint: [-1.28, 0.05, 0.18],
    focusCameraOffset: [-2.0, 1.3, 2.5],
  },
  {
    id: 'asm_06_mixer_lo',
    stageNumber: 6,
    tStart: 0.46,
    tEnd: 0.64,
    explodeOffset: [-0.08, 0.82, -0.82],
    focusPoint: [-0.08, -0.05, -0.22],
    focusCameraOffset: [1.2, 1.4, 2.6],
  },
  {
    id: 'asm_07_if_filters',
    stageNumber: 7,
    tStart: 0.56,
    tEnd: 0.74,
    explodeOffset: [1.35, 0.52, 0.15],
    focusPoint: [1.02, -0.05, 0.08],
    focusCameraOffset: [2.1, 1.3, 2.4],
  },
  {
    id: 'asm_08_detector_bfo_agc',
    stageNumber: 8,
    tStart: 0.66,
    tEnd: 0.84,
    explodeOffset: [1.45, 0.32, -1.18],
    focusPoint: [1.0, -0.05, -0.72],
    focusCameraOffset: [2.2, 1.4, 2.2],
  },
  {
    id: 'asm_09_audio_speaker',
    stageNumber: 9,
    tStart: 0.76,
    tEnd: 0.92,
    explodeOffset: [2.15, -0.08, 0.55],
    focusPoint: [1.98, 0.15, 0.35],
    focusCameraOffset: [2.2, 1.1, 2.6],
  },
  {
    id: 'asm_10_power_supply_harness',
    stageNumber: 10,
    tStart: 0.84,
    tEnd: 1.0,
    explodeOffset: [-1.85, -1.05, 0.18],
    focusPoint: [-1.92, -0.35, 0.05],
    focusCameraOffset: [-2.4, 0.9, 2.8],
  },
];

export function clampWindowProgress(progress: number, tStart: number, tEnd: number): number {
  if (progress <= tStart) return 0;
  if (progress >= tEnd) return 1;
  const u = (progress - tStart) / Math.max(1e-4, tEnd - tStart);
  // Smooth Hermite cubic easing
  return u * u * (3 - 2 * u);
}
