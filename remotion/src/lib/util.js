// Utilitas umum Mode Komik 2D (deterministik agar hasil render selalu sama)
import { staticFile } from 'remotion';

export const W = 1080;
export const H = 1920;
export const FPS = 30;

// Garis & warna gaya komik IG (outline hitam tebal)
export const INK = '#111111';
export const STROKE = 10;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// PRNG deterministik (mulberry32) dari seed angka
export function rand(seed) {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Gerak karakter "on twos/threes" ala limited animation komik (patah-patah ekspresif)
export const stepFrame = (frame, step = 2) => Math.floor(frame / step) * step;

// Ease out back (overshoot kecil untuk snap pose / pop-in)
export function easeOutBack(t, s = 1.70158) {
  const x = clamp(t, 0, 1) - 1;
  return x * x * ((s + 1) * x + s) + 1;
}
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeInOut = (t) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

// Sumber aset: URL http/file dipakai apa adanya, selain itu dianggap file di remotion/public
export function resolveSrc(src) {
  if (!src) return null;
  if (/^(https?:|file:|data:)/i.test(src)) return src;
  return staticFile(src.replace(/^\/+/, ''));
}

export const FONT_STACK = '"Arial Black", "Segoe UI Black", Impact, "Helvetica Neue", Arial, sans-serif';
