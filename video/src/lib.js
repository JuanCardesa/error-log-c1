import { Easing, interpolate } from 'remotion';

export const C = {
  bg: '#080c0b',
  white: '#f1f5f2',
  dim: '#7d8c85',
  red: '#ff4a3a',
  mint: '#5ef0b4',
  brand: '#304f46',
};

export const out = Easing.bezier(0.16, 1, 0.3, 1);
export const inOut = Easing.bezier(0.76, 0, 0.24, 1);
export const into = Easing.bezier(0.7, 0, 0.84, 0);
export const back = Easing.bezier(0.34, 1.5, 0.64, 1);

/** Progress 0..1 between two frames, clamped. */
export const p = (f, a, b, easing = out) =>
  interpolate(f, [a, b], [0, 1], {
    easing,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

export const mix = (a, b, t) => a + (b - a) * t;

/** Deterministic pseudo-random 0..1. */
export const rnd = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
