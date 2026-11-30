'use client';

/**
 * DecipherReveal — Restrained carrier-decode text effect inspired by and
 * adapted from React Bits DecryptedText (https://reactbits.dev/ · Copyright (c) 2026 David Haz,
 * MIT + Commons Clause License Condition v1.0).
 * Preserves immediate screen-reader & reduced-motion readability.
 */

import { useEffect, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+-/:.';

interface DecryptedTextProps {
  text: string;
  active?: boolean;
  speedMs?: number;
  className?: string;
}

export function DecryptedText({
  text,
  active = true,
  speedMs = 26,
  className = '',
}: DecryptedTextProps) {
  const reducedMotion = useReducedMotion();
  const [revealState, setRevealState] = useState<{ key: string; revealed: number; tick: number }>({
    key: text,
    revealed: 0,
    tick: 0,
  });

  useEffect(() => {
    if (reducedMotion || !active || text.length === 0) {
      return;
    }

    const total = text.length;
    const stepSize = Math.max(1, Math.ceil(total / 24));
    const timer = window.setInterval(() => {
      setRevealState((prev) => {
        const baseRevealed = prev.key === text ? prev.revealed : 0;
        const baseTick = prev.key === text ? prev.tick : 0;
        const nextRevealed = Math.min(total, baseRevealed + stepSize);
        if (nextRevealed >= total) {
          window.clearInterval(timer);
        }
        return { key: text, revealed: nextRevealed, tick: baseTick + 1 };
      });
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [text, active, speedMs, reducedMotion]);

  const effectiveRevealed =
    reducedMotion || !active
      ? text.length
      : revealState.key === text
        ? revealState.revealed
        : 0;

  if (effectiveRevealed >= text.length) {
    return <span className={className}>{text}</span>;
  }

  const locked = text.slice(0, effectiveRevealed);
  const tail = text.slice(effectiveRevealed);
  const tick = revealState.key === text ? revealState.tick : 0;
  let scrambled = '';
  for (let i = 0; i < tail.length; i++) {
    const ch = tail[i];
    if (/\s/.test(ch)) {
      scrambled += ch;
    } else {
      const idx = (i * 7 + tick * 5) % GLYPHS.length;
      scrambled += GLYPHS[idx];
    }
  }

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        <span>{locked}</span>
        <span className="text-tuning-phosphor/70">{scrambled}</span>
      </span>
    </span>
  );
}
