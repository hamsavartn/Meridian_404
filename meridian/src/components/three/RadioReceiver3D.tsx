'use client';

import React, { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  BAND_MIN_MHZ,
  BAND_MAX_MHZ,
  computeSignalTelemetry,
} from '@/lib/signalModel';
import {
  RECEIVER_SUBASSEMBLIES,
  clampWindowProgress,
} from '@/lib/anatomySpecs';
import type {
  CameraPresetId,
  DifficultyMode,
  IFBandwidth,
  ModulationMode,
  ReceiverPhase,
} from '@/types/meridian';

export interface RadioReceiver3DProps {
  tunerMHz: number;
  fineOffsetKHz?: number;
  targetMHz: number;
  targetMode?: Exclude<ModulationMode, 'AM'>;
  phase: ReceiverPhase;
  gainLevel: number;
  mode?: ModulationMode;
  bandwidth?: IFBandwidth;
  difficulty?: DifficultyMode;
  interferenceOffsetMHz?: number;
  reducedMotion: boolean;
  arriving?: boolean;
  isVisible?: boolean;
  resetTrigger?: number;
  cameraPreset?: CameraPresetId;
  explodeProgressRef?: React.MutableRefObject<number>;
  staticExplodeProgress?: number;
  selectedPartId?: string | null;
  isolatedPartId?: string | null;
  recorderAnomalyActive?: boolean;
  secondNeedleMHz?: number | null;
  onSelectPart?: (partId: string) => void;
  onModelReady?: () => void;
}

const GLB_PATH = '/models/meridian-receiver-07a.glb';

/** Procedurally engraved Bone-White Glass Dial with worn notch at the target station frequency. */
function createFrequencyDialTexture(targetMHz: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#2a161c');
    grad.addColorStop(0.2, '#3d2229');
    grad.addColorStop(0.82, '#281218');
    grad.addColorStop(1, '#180a0e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    ctx.strokeStyle = '#7d535c';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, 988, 476);

    ctx.fillStyle = '#f1e6d6';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MERIDIAN R-07A · SOLID-STATE SHORTWAVE RECEIVER', 512, 74);

    ctx.fillStyle = '#d4c3b3';
    ctx.font = '20px monospace';
    ctx.fillText('BAND: 17.400 – 19.800 MHz   |   PLL SYNTHESIZED SCALE', 512, 112);

    const leftX = 96;
    const rightX = 928;
    const scaleY = 278;

    ctx.strokeStyle = '#f1e6d6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(leftX, scaleY);
    ctx.lineTo(rightX, scaleY);
    ctx.stroke();

    const span = BAND_MAX_MHZ - BAND_MIN_MHZ;
    for (let i = 0; i <= 48; i++) {
      const frac = i / 48;
      const x = leftX + frac * (rightX - leftX);
      const isMajor = i % 4 === 0;
      const isMid = i % 2 === 0;
      const tickH = isMajor ? 46 : isMid ? 28 : 16;

      ctx.strokeStyle = isMajor ? '#f1e6d6' : '#b89f94';
      ctx.lineWidth = isMajor ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, scaleY - tickH);
      ctx.lineTo(x, scaleY + 10);
      ctx.stroke();

      if (isMajor) {
        const mhz = (BAND_MIN_MHZ + frac * span).toFixed(1);
        ctx.fillStyle = '#f1e6d6';
        ctx.font = 'bold 26px monospace';
        ctx.fillText(mhz, x, scaleY + 52);
      }
    }

    const targetFrac = Math.max(0.02, Math.min(0.98, (targetMHz - BAND_MIN_MHZ) / span));
    const wearX = leftX + targetFrac * (rightX - leftX);

    const wearGrad = ctx.createRadialGradient(wearX, scaleY - 12, 4, wearX, scaleY - 12, 46);
    wearGrad.addColorStop(0, 'rgba(157, 255, 122, 0.42)');
    wearGrad.addColorStop(0.5, 'rgba(255, 92, 97, 0.25)');
    wearGrad.addColorStop(1, 'rgba(241, 230, 214, 0)');
    ctx.fillStyle = wearGrad;
    ctx.beginPath();
    ctx.arc(wearX, scaleY - 12, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ff5c61';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wearX, scaleY - 64);
    ctx.lineTo(wearX, scaleY - 46);
    ctx.moveTo(wearX - 7, scaleY - 58);
    ctx.lineTo(wearX, scaleY - 46);
    ctx.lineTo(wearX + 7, scaleY - 58);
    ctx.stroke();

    ctx.fillStyle = '#ff5c61';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('WORN NOTCH', wearX, scaleY - 76);

    ctx.fillStyle = '#9dff7a';
    ctx.font = '18px monospace';
    ctx.fillText('PHOSPHOR LOCK WINDOW (±0.045 MHz)', 512, 424);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Analog S-Meter printed face texture (S1-S9 + dB over). */
function createSMeterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f1e6d6';
    ctx.fillRect(0, 0, 512, 320);

    ctx.strokeStyle = '#28151b';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 492, 300);

    const cx = 256;
    const cy = 278;
    const radius = 195;

    ctx.strokeStyle = '#28151b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, -Math.PI * 0.74, -Math.PI * 0.26);
    ctx.stroke();

    ctx.strokeStyle = '#c42b33';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 14, -Math.PI * 0.42, -Math.PI * 0.26);
    ctx.stroke();

    const labels = ['1', '3', '5', '7', '9', '+20'];
    labels.forEach((lbl, idx) => {
      const t = idx / (labels.length - 1);
      const ang = -Math.PI * 0.74 + t * (Math.PI * 0.48);
      const x1 = cx + Math.cos(ang) * (radius - 6);
      const y1 = cy + Math.sin(ang) * (radius - 6);
      const x2 = cx + Math.cos(ang) * (radius + 14);
      const y2 = cy + Math.sin(ang) * (radius + 14);
      ctx.strokeStyle = idx >= 4 ? '#c42b33' : '#1b0e13';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      const tx = cx + Math.cos(ang) * (radius + 32);
      const ty = cy + Math.sin(ang) * (radius + 32);
      ctx.fillStyle = idx >= 4 ? '#a11f26' : '#1b0e13';
      ctx.font = 'bold 24px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, tx, ty);
    });

    ctx.fillStyle = '#3b242b';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('SIGNAL / S-UNITS', cx, 196);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function DemandInvalidator({ deps }: { deps: unknown[] }) {
  const { invalidate } = useThree();
  useEffect(() => {
    invalidate();
  }, [invalidate, deps]);
  return null;
}

function BlenderReceiverAssembly({
  tunerMHz,
  fineOffsetKHz = 0,
  targetMHz,
  targetMode = 'USB',
  phase,
  gainLevel,
  mode = 'USB',
  bandwidth = 'MED_2_4KHZ',
  difficulty = 'STANDARD',
  interferenceOffsetMHz = 0.115,
  reducedMotion,
  arriving = false,
  explodeProgressRef,
  staticExplodeProgress = 0,
  selectedPartId = null,
  isolatedPartId = null,
  recorderAnomalyActive = false,
  secondNeedleMHz = null,
  onSelectPart,
  onModelReady,
  boundsRef,
}: RadioReceiver3DProps & {
  boundsRef: React.MutableRefObject<{ center: THREE.Vector3; size: THREE.Vector3 }>;
}) {
  const gltf = useGLTF(GLB_PATH, false, false, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });
  const ghostPtrRef = useRef<THREE.Mesh | null>(null);

  const telemetry = useMemo(
    () =>
      computeSignalTelemetry(tunerMHz, targetMHz, phase, gainLevel, {
        fineOffsetKHz,
        mode,
        targetMode,
        bandwidth,
        difficulty,
        interferenceOffsetMHz,
      }),
    [
      tunerMHz,
      targetMHz,
      phase,
      gainLevel,
      fineOffsetKHz,
      mode,
      targetMode,
      bandwidth,
      difficulty,
      interferenceOffsetMHz,
    ]
  );

  const dialTexture = useMemo(() => createFrequencyDialTexture(targetMHz), [targetMHz]);
  const meterTexture = useMemo(() => createSMeterTexture(), []);
  const onModelReadyRef = useRef(onModelReady);
  useEffect(() => {
    onModelReadyRef.current = onModelReady;
  }, [onModelReady]);

  // Clone loaded GLB scene and clone mutable materials cleanly so multiple mounts never collide
  const clonedScene = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => m.clone());
        } else if (mesh.material) {
          mesh.material = mesh.material.clone();
        }
      }
    });
    return root;
  }, [gltf.scene]);

  // Index subassemblies, base coordinates, base opacities, and dynamic instrument nodes once
  const registryRef = useRef<{
    asmMap: Map<string, { node: THREE.Object3D; basePos: THREE.Vector3; meshes: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; baseEmissive: THREE.Color; baseEmissiveInt: number; baseOpacity: number; baseTransparent: boolean }[] }>;
    scalePtr: THREE.Object3D | null;
    scalePtrBaseZ: number;
    sMeterNeedle: THREE.Object3D | null;
    flywheel: THREE.Object3D | null;
    fineKnob: THREE.Object3D | null;
    varCapRotor: THREE.Object3D | null;
    recordLedMat: THREE.MeshStandardMaterial | null;
    lockLedMat: THREE.MeshStandardMaterial | null;
    dialMat: THREE.MeshStandardMaterial | null;
  } | null>(null);

  useEffect(() => {
    const asmMap: NonNullable<typeof registryRef.current>['asmMap'] = new Map();
    let scalePtr: THREE.Object3D | null = null;
    let sMeterNeedle: THREE.Object3D | null = null;
    let flywheel: THREE.Object3D | null = null;
    let fineKnob: THREE.Object3D | null = null;
    let varCapRotor: THREE.Object3D | null = null;
    let recordLedMat: THREE.MeshStandardMaterial | null = null;
    let lockLedMat: THREE.MeshStandardMaterial | null = null;
    let dialMat: THREE.MeshStandardMaterial | null = null;

    for (const spec of RECEIVER_SUBASSEMBLIES) {
      const node = clonedScene.getObjectByName(spec.id);
      if (node) {
        const meshes: Array<{
          mesh: THREE.Mesh;
          mat: THREE.MeshStandardMaterial;
          baseEmissive: THREE.Color;
          baseEmissiveInt: number;
          baseOpacity: number;
          baseTransparent: boolean;
        }> = [];
        node.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            const mat = mesh.material as THREE.MeshStandardMaterial;
            if (mat && mat.isMeshStandardMaterial) {
              // Tag each mesh with its parent assembly ID for single-click raycast picking
              mesh.userData.asmId = spec.id;
              if (mesh.name.includes('DialBackplaneScale')) {
                mat.map = dialTexture;
                mat.emissive = new THREE.Color('#f1e6d6');
                mat.emissiveMap = dialTexture;
                mat.emissiveIntensity = 0.55;
                mat.needsUpdate = true;
                dialMat = mat;
              } else if (mesh.name.includes('SMeterFace')) {
                mat.map = meterTexture;
                mat.emissive = new THREE.Color('#f1e6d6');
                mat.emissiveMap = meterTexture;
                mat.emissiveIntensity = 0.35;
                mat.needsUpdate = true;
              } else if (mesh.name.includes('dyn_record_led')) {
                recordLedMat = mat;
              } else if (mesh.name.includes('dyn_lock_led')) {
                lockLedMat = mat;
              }
              meshes.push({
                mesh,
                mat,
                baseEmissive: mat.emissive ? mat.emissive.clone() : new THREE.Color('#000000'),
                baseEmissiveInt: mat.emissiveIntensity ?? 0,
                baseOpacity: mat.opacity ?? 1,
                baseTransparent: mat.transparent ?? false,
              });
            }
          }
        });
        asmMap.set(spec.id, { node, basePos: node.position.clone(), meshes });
      }
    }

    scalePtr = clonedScene.getObjectByName('dyn_scale_pointer') ?? null;
    sMeterNeedle = clonedScene.getObjectByName('dyn_s_meter_needle') ?? null;
    flywheel = clonedScene.getObjectByName('dyn_main_flywheel') ?? null;
    fineKnob = clonedScene.getObjectByName('dyn_fine_vernier_knob') ?? null;
    varCapRotor = clonedScene.getObjectByName('dyn_var_cap_rotor') ?? null;

    registryRef.current = {
      asmMap,
      scalePtr,
      scalePtrBaseZ: scalePtr ? scalePtr.position.z : 1.358,
      sMeterNeedle,
      flywheel,
      fineKnob,
      varCapRotor,
      recordLedMat,
      lockLedMat,
      dialMat,
    };

    // Measure authentic assembled Box3 extents for aspect-aware pinhole framing
    const prevExp = new THREE.Box3().setFromObject(clonedScene);
    const boxSize = new THREE.Vector3();
    const boxCenter = new THREE.Vector3();
    prevExp.getSize(boxSize);
    prevExp.getCenter(boxCenter);
    if (Number.isFinite(boxSize.y) && boxSize.y > 0.2) {
      boundsRef.current = {
        center: boxCenter,
        size: boxSize,
      };
    }
    onModelReadyRef.current?.();

    return () => {
      dialTexture.dispose();
      meterTexture.dispose();
      clonedScene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else if (m.material) {
            m.material.dispose();
          }
        }
      });
    };
  }, [clonedScene, dialTexture, meterTexture, boundsRef]);

  const highlightColor = useMemo(() => new THREE.Color('#2d6b24'), []);

  // Frame loop: smoothly updates exploded displacements, selection highlights, tuning pointer, capacitor & S-meter
  useFrame(({ clock }) => {
    const reg = registryRef.current;
    if (!reg) return;

    const normTune = Math.max(
      0,
      Math.min(1, (telemetry.effectiveMHz - BAND_MIN_MHZ) / (BAND_MAX_MHZ - BAND_MIN_MHZ))
    );

    // 1. Live Tuning Pointer & Mechanical Linkages
    const arrivalSweep =
      arriving && !reducedMotion ? Math.sin(clock.getElapsedTime() * 4.5) * 0.22 : 0;
    if (reg.scalePtr) {
      reg.scalePtr.position.x = Math.max(-1.32, Math.min(1.12, -1.30 + normTune * 2.40 + arrivalSweep));
      reg.scalePtr.position.z = reg.scalePtrBaseZ;
    }
    if (ghostPtrRef.current) {
      if (secondNeedleMHz !== null && !reducedMotion) {
        const ghostNorm = Math.max(
          0,
          Math.min(1, (secondNeedleMHz - BAND_MIN_MHZ) / (BAND_MAX_MHZ - BAND_MIN_MHZ))
        );
        ghostPtrRef.current.visible = true;
        ghostPtrRef.current.position.x = -1.3 + ghostNorm * 2.4;
        ghostPtrRef.current.position.z = reg.scalePtrBaseZ + 0.015;
      } else {
        ghostPtrRef.current.visible = false;
      }
    }
    if (reg.sMeterNeedle) {
      reg.sMeterNeedle.rotation.z = (-telemetry.sMeterAngleDeg * Math.PI) / 180;
    }
    if (reg.flywheel) {
      reg.flywheel.rotation.y = -normTune * Math.PI * 8;
    }
    if (reg.fineKnob) {
      reg.fineKnob.rotation.y = -(fineOffsetKHz / 5) * Math.PI * 2;
    }
    if (reg.varCapRotor) {
      reg.varCapRotor.rotation.x = normTune * Math.PI * 0.55;
    }

    // 2. Dial backlight & Recording / Phosphor LED feedback
    if (reg.dialMat) {
      const arrivalGlow =
        arriving && !reducedMotion
          ? 0.24 + Math.min(0.65, clock.getElapsedTime() * 0.45)
          : 0.42;
      reg.dialMat.emissiveIntensity = arrivalGlow + telemetry.signalStrength * 0.48;
    }
    if (reg.recordLedMat) {
      const anomPulse = recorderAnomalyActive ? 2.15 : 1.1;
      const pulse = reducedMotion
        ? recorderAnomalyActive
          ? 1.9
          : 1.3
        : arriving
        ? 1.65 + Math.sin(clock.getElapsedTime() * 7.5) * 0.45
        : anomPulse + Math.sin(clock.getElapsedTime() * 1.9) * 0.35;
      reg.recordLedMat.emissiveIntensity =
        telemetry.lampState === 'RED_STANDBY' || arriving || recorderAnomalyActive ? pulse : 0.45;
    }
    if (reg.lockLedMat) {
      reg.lockLedMat.emissiveIntensity =
        telemetry.lampState === 'PHOSPHOR_LOCK'
          ? 2.2
          : telemetry.lampState === 'WARM_DRIFT'
          ? 0.9
          : 0.15;
    }

    // 3. Scroll-Driven Exploded Displacement across all 10 GLB Subassemblies
    const rawProgress = explodeProgressRef ? explodeProgressRef.current : staticExplodeProgress;
    const explodeVal = Math.max(0, Math.min(1, rawProgress));

    for (const spec of RECEIVER_SUBASSEMBLIES) {
      const entry = reg.asmMap.get(spec.id);
      if (!entry) continue;

      const stageT = clampWindowProgress(explodeVal, spec.tStart, spec.tEnd);
      const targetX = entry.basePos.x + spec.explodeOffset[0] * stageT;
      const targetY = entry.basePos.y + spec.explodeOffset[1] * stageT;
      const targetZ = entry.basePos.z + spec.explodeOffset[2] * stageT;

      if (reducedMotion) {
        entry.node.position.set(targetX, targetY, targetZ);
      } else {
        entry.node.position.x += (targetX - entry.node.position.x) * 0.18;
        entry.node.position.y += (targetY - entry.node.position.y) * 0.18;
        entry.node.position.z += (targetZ - entry.node.position.z) * 0.18;
      }

      // Highlight / Isolation visual state
      const isSelected = selectedPartId === spec.id;
      const isDimmed = isolatedPartId !== null && isolatedPartId !== spec.id;

      for (const m of entry.meshes) {
        if (isDimmed) {
          m.mat.transparent = true;
          m.mat.opacity = 0.14;
        } else {
          m.mat.transparent = m.baseTransparent;
          m.mat.opacity = m.baseOpacity;
        }

        if (isSelected && !isDimmed && spec.id !== 'asm_01_outer_housing') {
          m.mat.emissive.copy(highlightColor);
          m.mat.emissiveIntensity = Math.max(m.baseEmissiveInt, 0.08);
        } else if (isSelected && !isDimmed && isolatedPartId === spec.id) {
          m.mat.emissive.copy(highlightColor);
          m.mat.emissiveIntensity = Math.max(m.baseEmissiveInt, 0.035);
        } else {
          m.mat.emissive.copy(m.baseEmissive);
          m.mat.emissiveIntensity = m.baseEmissiveInt;
        }
      }
    }
  });

  return (
    <group>
      <mesh ref={ghostPtrRef} visible={false} position={[0, 0.08, 1.37]}>
        <boxGeometry args={[0.028, 0.34, 0.014]} />
        <meshBasicMaterial color="#ff5c61" transparent opacity={0.42} />
      </mesh>
      <primitive
        object={clonedScene}
        onClick={(e: { stopPropagation: () => void; object: THREE.Object3D }) => {
          if (!onSelectPart) return;
          e.stopPropagation();
          const asmId = e.object?.userData?.asmId as string | undefined;
          if (asmId) {
            onSelectPart(asmId);
          }
        }}
        onPointerOver={() => {
          if (onSelectPart) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      />
    </group>
  );
}

function ReceiverCameraRig({
  resetTrigger = 0,
  boundsVersion = 0,
  cameraPreset = 'RESET',
  selectedPartId = null,
  explodeProgressRef,
  staticExplodeProgress = 0,
  boundsRef,
}: {
  resetTrigger?: number;
  boundsVersion?: number;
  cameraPreset?: CameraPresetId;
  selectedPartId?: string | null;
  explodeProgressRef?: React.MutableRefObject<number>;
  staticExplodeProgress?: number;
  boundsRef: React.MutableRefObject<{ center: THREE.Vector3; size: THREE.Vector3 }>;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, size, invalidate } = useThree();

  const aspectFactor = size.width < 520 ? 1.48 : size.width < 760 ? 1.16 : 1.0;

  useEffect(() => {
    const explodeVal = explodeProgressRef ? explodeProgressRef.current : staticExplodeProgress;
    const persp = camera as THREE.PerspectiveCamera;
    const tanHalfV = Math.tan(((persp.fov || 35) * Math.PI) / 360);
    const aspect = Math.max(0.85, size.width / Math.max(1, size.height));
    const tanHalfH = tanHalfV * aspect;
    const { center, size: boxSize } = boundsRef.current;

    const fitFace = (projW: number, projH: number, fillPct = 0.68) =>
      Math.max(
        (projH * 0.5) / (fillPct * tanHalfV),
        (projW * 0.5) / (0.82 * tanHalfH),
      );

    if (cameraPreset === 'SIDE') {
      const distSide = fitFace(boxSize.z, boxSize.y, 0.66) * aspectFactor + explodeVal * 1.45;
      camera.position.set(center.x + distSide * 0.92, center.y + distSide * 0.24, center.z + distSide * 0.34);
      controlsRef.current?.target.set(center.x, center.y + 0.04, center.z);
    } else if (cameraPreset === 'REAR') {
      const distRear = fitFace(boxSize.x, boxSize.y, 0.68) * aspectFactor + explodeVal * 1.45;
      camera.position.set(center.x - distRear * 0.16, center.y + distRear * 0.22, center.z - distRear * 0.96);
      controlsRef.current?.target.set(center.x, center.y + 0.04, center.z);
    } else if (cameraPreset === 'DETAIL' && selectedPartId) {
      const spec = RECEIVER_SUBASSEMBLIES.find((s) => s.id === selectedPartId);
      if (spec) {
        const t = clampWindowProgress(explodeVal, spec.tStart, spec.tEnd);
        const px = spec.focusPoint[0] + spec.explodeOffset[0] * t;
        const py = spec.focusPoint[1] + spec.explodeOffset[1] * t;
        const pz = spec.focusPoint[2] + spec.explodeOffset[2] * t;
        const explodeScale = 1 + explodeVal * 0.44;
        const tx = px * 0.24;
        const ty = py * 0.24 + 0.04;
        const tz = pz * 0.24;
        camera.position.set(
          tx + (px >= 0 ? 2.55 : -2.55) * aspectFactor * explodeScale,
          ty + 1.95 * explodeScale,
          tz + 6.15 * aspectFactor * explodeScale,
        );
        controlsRef.current?.target.set(tx, ty, tz);
      }
    } else if (cameraPreset === 'DETAIL') {
      const explodeScale = 1 + explodeVal * 0.44;
      camera.position.set(
        2.55 * aspectFactor * explodeScale,
        1.95 * explodeScale,
        6.15 * aspectFactor * explodeScale,
      );
      controlsRef.current?.target.set(center.x, center.y + 0.04, center.z);
    } else if (cameraPreset === 'FRONT') {
      const distFront = fitFace(boxSize.x, boxSize.y, 0.68) * aspectFactor + explodeVal * 1.45;
      camera.position.set(center.x + 0.06, center.y + distFront * 0.14, center.z + distFront * 0.96);
      controlsRef.current?.target.set(center.x, center.y + 0.02, center.z);
    } else {
      // Three-quarter Hero Default (fills ~68% vertically across wide & mobile viewports)
      const distHero = fitFace(boxSize.x * 0.92, boxSize.y, 0.68) * aspectFactor + explodeVal * 1.45;
      camera.position.set(
        center.x + distHero * 0.36,
        center.y + distHero * 0.2 + explodeVal * 0.55,
        center.z + distHero * 0.9,
      );
      controlsRef.current?.target.set(center.x, center.y + 0.02, center.z);
    }

    controlsRef.current?.update();
    invalidate();
  }, [
    resetTrigger,
    boundsVersion,
    cameraPreset,
    selectedPartId,
    aspectFactor,
    size.width,
    size.height,
    camera,
    invalidate,
    explodeProgressRef,
    staticExplodeProgress,
    boundsRef,
  ]);

  return (
    <OrbitControls
      ref={controlsRef}
      enableZoom
      enablePan={false}
      minDistance={2.2}
      maxDistance={12.5}
      minAzimuthAngle={-Math.PI}
      maxAzimuthAngle={Math.PI}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI * 0.72}
      rotateSpeed={0.55}
    />
  );
}

export default function RadioReceiver3D(props: RadioReceiver3DProps) {
  const [boundsVersion, setBoundsVersion] = useState(0);
  const boundsRef = useRef<{ center: THREE.Vector3; size: THREE.Vector3 }>({
    center: new THREE.Vector3(0, 0, 0),
    size: new THREE.Vector3(3.2, 1.15, 1.8),
  });
  const onModelReadyPropRef = useRef(props.onModelReady);
  useEffect(() => {
    onModelReadyPropRef.current = props.onModelReady;
  }, [props.onModelReady]);
  const handleModelReady = useCallback(() => {
    setBoundsVersion((v) => v + 1);
    onModelReadyPropRef.current?.();
  }, []);

  const isAnimating =
    !props.reducedMotion &&
    props.isVisible !== false &&
    (props.arriving ||
      props.phase === 'SWEEPING' ||
      props.phase === 'FRAGMENT_RECOVERED' ||
      props.phase === 'IDLE_STATIC' ||
      props.phase === 'NEAR_LOCK' ||
      props.explodeProgressRef !== undefined);

  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={isAnimating ? 'always' : 'demand'}
      camera={{ position: [1.72, 0.96, 3.68], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    >
      <DemandInvalidator
        deps={[
          props.tunerMHz,
          props.fineOffsetKHz,
          props.targetMHz,
          props.phase,
          props.gainLevel,
          props.mode,
          props.bandwidth,
          props.reducedMotion,
          props.selectedPartId,
          props.isolatedPartId,
          props.staticExplodeProgress,
          props.cameraPreset,
        ]}
      />
      <hemisphereLight args={['#f1e6d6', '#3a1a22', 1.55]} />
      <ambientLight intensity={1.15} color="#ebd6bf" />
      <directionalLight position={[4.2, 5.8, 5.4]} intensity={2.85} color="#f1e6d6" />
      <directionalLight position={[-4.5, 3.2, 4.0]} intensity={1.95} color="#d4c3b3" />
      <directionalLight position={[-3.5, 4.8, -4.6]} intensity={2.6} color="#f1e6d6" />
      <directionalLight position={[3.2, 3.6, -4.2]} intensity={2.2} color="#d4c3b3" />
      <pointLight position={[0, 1.2, 2.5]} intensity={1.65} color="#ff5c61" distance={8} />
      <pointLight position={[0, 1.1, -3.8]} intensity={1.65} color="#f1e6d6" distance={8} />
      <pointLight
        position={[2.0, 0.4, 2.0]}
        intensity={props.phase === 'LOCKED' || props.phase === 'TRANSMISSION_COMPLETE' ? 2.2 : 0.75}
        color="#9dff7a"
        distance={6}
      />
      <React.Suspense fallback={null}>
        <BlenderReceiverAssembly
          {...props}
          boundsRef={boundsRef}
          onModelReady={handleModelReady}
        />
      </React.Suspense>
      <ReceiverCameraRig
        resetTrigger={props.resetTrigger}
        boundsVersion={boundsVersion}
        cameraPreset={props.cameraPreset}
        selectedPartId={props.selectedPartId}
        explodeProgressRef={props.explodeProgressRef}
        staticExplodeProgress={props.staticExplodeProgress}
        boundsRef={boundsRef}
      />
    </Canvas>
  );
}
