'use client';

import { useSyncExternalStore } from 'react';

let cachedWebGL: boolean | null = null;

function subscribe() {
  return () => {};
}

function getWebGLSnapshot(): boolean {
  if (cachedWebGL !== null) return cachedWebGL;
  try {
    const canvas = document.createElement('canvas');
    cachedWebGL = !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
  } catch {
    cachedWebGL = false;
  }
  return cachedWebGL;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Safely checks whether WebGL is supported without triggering synchronous setState in effects
 * or SSR hydration mismatches.
 */
export function useWebGLSupport(): boolean {
  return useSyncExternalStore(subscribe, getWebGLSnapshot, getServerSnapshot);
}
