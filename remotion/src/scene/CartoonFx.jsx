// Efek visual khas kartun (debu lari/lompat, speed lines, urat marah, bintang, keringat, tanda tanya)
import React from 'react';
import { FONT_STACK, INK, clamp, rand } from '../lib/util.js';

export const DustPuff = ({ x, y, t, facing = 1 }) => {
  if (t < 0 || t > 18) return null;
  const p = clamp(t / 18, 0, 1);
  const op = (1 - p * p) * 0.82;
  return (
    <g transform={`translate(${(x - facing * 64).toFixed(1)} ${(y - 6).toFixed(1)})`} opacity={op.toFixed(2)}>
      {[0, 1, 2].map((i) => {
        const dx = -facing * (18 + i * 28 + p * 42);
        const dy = -10 - i * 9 - p * 22;
        const r = (18 - i * 2.5) * (0.65 + p * 0.65);
        return <circle key={i} cx={dx} cy={dy} r={r} fill="#F1F3F5" stroke={INK} strokeWidth={3.5} />;
      })}
    </g>
  );
};

export const SpeedLines = ({ active, frame }) => {
  if (!active) return null;
  const lines = 16;
  return (
    <g opacity={0.35}>
      {Array.from({ length: lines }).map((_, i) => {
        const ang = (i / lines) * Math.PI * 2 + (frame % 3) * 0.08;
        const r1 = 360 + rand(i * 11 + Math.floor(frame / 2)) * 120;
        const r2 = 980;
        const cx = 540;
        const cy = 780;
        return (
          <line
            key={i}
            x1={cx + Math.cos(ang) * r1}
            y1={cy + Math.sin(ang) * r1}
            x2={cx + Math.cos(ang) * r2}
            y2={cy + Math.sin(ang) * r2}
            stroke={INK}
            strokeWidth={6 + (i % 3) * 3}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
};

export const EmotionFx = ({ mood, x, y, frame, facing = 1 }) => {
  if (mood === 'marah') {
    const pulse = 0.88 + Math.abs(Math.sin(frame * 0.45)) * 0.25;
    return (
      <g transform={`translate(${(x + facing * 115).toFixed(1)} ${(y - 620).toFixed(1)}) scale(${pulse.toFixed(3)})`}>
        <path d="M-24 -6 Q-6 -6 -6 -24 M24 -6 Q6 -6 6 -24 M-24 10 Q-6 10 -6 28 M24 10 Q6 10 6 28" stroke="#E03131" strokeWidth={10} fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (mood === 'senang' || mood === 'ngakak') {
    const rot = (frame * 4) % 360;
    const s = 0.85 + Math.sin(frame * 0.3) * 0.2;
    return (
      <g transform={`translate(${(x - facing * 125).toFixed(1)} ${(y - 630).toFixed(1)}) rotate(${rot}) scale(${s.toFixed(3)})`}>
        <path d="M0 -30 L7 -7 L30 0 L7 7 L0 30 L-7 7 L-30 0 L-7 -7 Z" fill="#FFD43B" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      </g>
    );
  }
  if (mood === 'bingung') {
    const bob = Math.sin(frame * 0.25) * 8;
    return (
      <g transform={`translate(${(x + facing * 118).toFixed(1)} ${(y - 640 + bob).toFixed(1)}) rotate(${facing * 12})`}>
        <text x={0} y={0} textAnchor="middle" fontFamily={FONT_STACK} fontSize={78} fill="#339AF0" stroke={INK} strokeWidth={8} paintOrder="stroke">?</text>
      </g>
    );
  }
  return null;
};
