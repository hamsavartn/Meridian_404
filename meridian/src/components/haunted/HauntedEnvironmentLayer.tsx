'use client';

import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export type ReflectionRevealState = 'hidden' | 'glimpse' | 'examined';

interface HauntedEnvironmentLayerProps {
  lampState: 'RED_STANDBY' | 'WARM_DRIFT' | 'PHOSPHOR_LOCK';
  arriving: boolean;
  recorderAnomalyActive: boolean;
  reflectionState: ReflectionRevealState;
  reducedMotion: boolean;
  reflectionAriaLabel: string;
}

interface DustMote {
  xFrac: number;
  yFrac: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
}

const INITIAL_MOTES: DustMote[] = Array.from({ length: 18 }, (_, i) => ({
  xFrac: 0.24 + ((i * 37) % 52) / 100,
  yFrac: 0.14 + ((i * 29) % 48) / 100,
  vx: (((i % 5) - 2) * 0.00012) || 0.00008,
  vy: -0.00018 - (i % 4) * 0.00005,
  r: 0.9 + (i % 3) * 0.45,
  phase: i * 0.85,
}));

/**
 * Multi-plane Listening Room Atmosphere Canvas + Window Reflection Layer.
 * Renders inland Wiltshire ridge fog drift, one slow rhombic mast beacon pulse,
 * subtle cloud attenuation, condensation glints, red recording lamp bounce,
 * and low-density illuminated dust motes bounded strictly near instrument glow.
 */
export function HauntedEnvironmentLayer({
  lampState,
  arriving,
  recorderAnomalyActive,
  reflectionState,
  reducedMotion,
  reflectionAriaLabel,
}: HauntedEnvironmentLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ lampState, arriving, recorderAnomalyActive });

  useEffect(() => {
    stateRef.current = { lampState, arriving, recorderAnomalyActive };
  }, [lampState, arriving, recorderAnomalyActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motes = INITIAL_MOTES.map((m) => ({ ...m }));
    let rafId = 0;
    let lastDrawMs = 0;

    const syncCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const targetW = Math.max(320, Math.round(rect.width * dpr));
      const targetH = Math.max(240, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    const drawFrame = (tSec: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const { lampState: lamp, arriving: isArriving, recorderAnomalyActive: recGlow } =
        stateRef.current;

      ctx.clearRect(0, 0, w, h);

      // 1. Slow cloud-shadow drift modulating outer limestone ridge luminance
      const cloudShadow = reducedMotion ? 0.08 : 0.06 + 0.06 * Math.sin(tSec * 0.14);
      const fogDriftA = reducedMotion ? 0 : tSec * 9.5;
      const fogDriftB = reducedMotion ? 0 : -tSec * 6.0;

      for (let layer = 0; layer < 2; layer++) {
        const yCenter = h * (0.29 + layer * 0.085);
        const amp = h * (0.022 + layer * 0.012);
        const phaseShift = layer === 0 ? fogDriftA : fogDriftB;
        ctx.beginPath();
        ctx.moveTo(0, yCenter + amp);
        for (let x = 0; x <= w; x += Math.max(24, w / 28)) {
          const wave =
            Math.sin((x + phaseShift) * 0.0042 + layer * 1.9) * amp +
            Math.cos((x - phaseShift * 0.6) * 0.0075) * (amp * 0.45);
          ctx.lineTo(x, yCenter + wave);
        }
        ctx.lineTo(w, yCenter + h * 0.16);
        ctx.lineTo(0, yCenter + h * 0.16);
        ctx.closePath();
        ctx.fillStyle =
          layer === 0
            ? `rgba(241, 230, 214, ${0.032 - cloudShadow * 0.12})`
            : `rgba(212, 195, 179, ${0.024 - cloudShadow * 0.08})`;
        ctx.fill();
      }

      // 2. Distant rhombic antenna mast obstruction light (single slow restrained pulse)
      const mastX = w * 0.808;
      const mastY = h * 0.136;
      const beaconWave = reducedMotion ? 0.52 : Math.pow(0.5 + 0.5 * Math.sin(tSec * 0.85), 2.4);
      const beaconRadius = Math.max(24, w * 0.065) * (0.78 + beaconWave * 0.35);
      const beaconGrad = ctx.createRadialGradient(mastX, mastY, 1, mastX, mastY, beaconRadius);
      beaconGrad.addColorStop(0, `rgba(255, 92, 97, ${0.34 * beaconWave})`);
      beaconGrad.addColorStop(0.45, `rgba(255, 92, 97, ${0.1 * beaconWave})`);
      beaconGrad.addColorStop(1, 'rgba(18, 9, 12, 0)');
      ctx.fillStyle = beaconGrad;
      ctx.fillRect(mastX - beaconRadius, mastY - beaconRadius, beaconRadius * 2, beaconRadius * 2);

      // 3. Dim red cabinet reflection bounce across desk glass/metal surface
      const recStrength =
        recGlow || isArriving
          ? 0.12
          : lamp === 'RED_STANDBY'
            ? 0.065
            : lamp === 'WARM_DRIFT'
              ? 0.045
              : 0.025;
      const reflGrad = ctx.createRadialGradient(
        w * 0.36,
        h * 0.33,
        8,
        w * 0.36,
        h * 0.33,
        w * 0.28,
      );
      reflGrad.addColorStop(0, `rgba(255, 92, 97, ${recStrength})`);
      reflGrad.addColorStop(0.65, `rgba(157, 255, 122, ${lamp === 'PHOSPHOR_LOCK' ? 0.055 : 0.01})`);
      reflGrad.addColorStop(1, 'rgba(18, 9, 12, 0)');
      ctx.fillStyle = reflGrad;
      ctx.fillRect(0, h * 0.08, w, h * 0.56);

      // 4. Illuminated dust motes drifting strictly inside the console light cone
      if (!reducedMotion) {
        const coneCenterX = 0.5;
        const coneCenterY = 0.34;
        for (const m of motes) {
          m.xFrac = (m.xFrac + m.vx + 1) % 1;
          m.yFrac += m.vy;
          if (m.yFrac < 0.12) m.yFrac = 0.58;

          const distFromCone = Math.hypot((m.xFrac - coneCenterX) * 1.25, m.yFrac - coneCenterY);
          const coneMask = Math.max(0, 1 - distFromCone / 0.32);
          if (coneMask > 0.02) {
            const twinkle = 0.55 + 0.45 * Math.sin(tSec * 1.4 + m.phase);
            ctx.fillStyle = `rgba(241, 230, 214, ${0.19 * coneMask * twinkle})`;
            ctx.beginPath();
            ctx.arc(m.xFrac * w, m.yFrac * h, m.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    syncCanvasSize();
    drawFrame(0);

    const onResize = () => {
      syncCanvasSize();
      drawFrame(performance.now() * 0.001);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(canvas);

    if (!reducedMotion) {
      const loop = (nowMs: number) => {
        if (!document.hidden && nowMs - lastDrawMs >= 34) {
          lastDrawMs = nowMs;
          drawFrame(nowMs * 0.001);
        }
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const reflectionOpacity =
    reflectionState === 'examined' ? 0.24 : reflectionState === 'glimpse' ? 0.11 : 0;

  return (
    <div
      aria-hidden={reflectionState === 'hidden'}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Layer A: Deep Architectural Vault Interior, Aperture Mullions, Ridge Horizon & Foreground Desk */}
      <img
        src="/graphics/listening-room-depth.svg"
        alt=""
        width={1600}
        height={900}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-80"
      />

      {/* Layer B: Procedural Mist, Distant Slow Beacon Sweep, Cloud Attenuation & Light-Cone Dust */}
      <canvas
        ref={canvasRef}
        data-testid="haunted-environment-canvas"
        width={1280}
        height={720}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full block"
      />

      {/* Layer C: Abstract Absent Operator Window Reflection (Zero face, zero gore, slow calm reveal) */}
      <motion.div
        data-testid="haunted-reflection-silhouette"
        data-reflection-state={reflectionState}
        initial={false}
        animate={{ opacity: reflectionOpacity }}
        transition={{ duration: reducedMotion ? 0 : 1.6, ease: 'easeInOut' }}
        className="absolute right-[13%] top-[10%] w-40 sm:w-52 h-56 sm:h-72"
      >
        {reflectionState !== 'hidden' && (
          <svg
            viewBox="0 0 180 240"
            className="w-full h-full"
            role="img"
            aria-label={reflectionAriaLabel}
          >
            <defs>
              <radialGradient id="silhouetteSoft" cx="50%" cy="42%" r="54%">
                <stop offset="0%" stopColor="#d4c3b3" stopOpacity="0.46"/>
                <stop offset="62%" stopColor="#4b3238" stopOpacity="0.24"/>
                <stop offset="100%" stopColor="#12090c" stopOpacity="0"/>
              </radialGradient>
            </defs>
            {/* Abstract Faceless Head & Coat Shoulder Reflection Standing by Glass Aperture */}
            <path
              d="M90 36 C74 36, 65 50, 67 68 C68 82, 75 91, 90 91 C105 91, 112 82, 113 68 C115 50, 106 36, 90 36 Z M34 228 C38 158, 52 114, 90 112 C128 114, 142 158, 146 228 Z"
              fill="url(#silhouetteSoft)"
            />
          </svg>
        )}
      </motion.div>

      {/* Soft Outer Cabinet Vignette (Preserves Center Text WCAG AAA Contrast) */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(18,9,12,0.08) 0%, rgba(18,9,12,0.48) 68%, rgba(8,3,5,0.88) 100%)',
        }}
      />
    </div>
  );
}
