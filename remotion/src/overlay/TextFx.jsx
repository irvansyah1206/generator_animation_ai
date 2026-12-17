// Teks efek komik ("LHO?!", "HAH?") dalam ledakan bergaris tebal
import React from 'react';
import { FONT_STACK, INK, clamp, easeOutBack, rand } from '../lib/util.js';

function burstPath(cx, cy, r1, r2, n, seed) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const r = (i % 2 ? r1 : r2) * (0.9 + rand(seed + i) * 0.2);
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r * 0.62).toFixed(1)} `;
  }
  return d + 'Z';
}

export const TextFx = ({ text, t, x, y, seed = 3, tilt = -8 }) => {
  if (!text || t < 0 || t > 34) return null;
  const k = easeOutBack(clamp(t / 6, 0, 1), 2.6);
  const out = t > 28 ? 1 - (t - 28) / 6 : 1;
  const jitter = Math.floor(t / 2) % 2 ? 2 : -2;
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
      <g transform={`translate(${x} ${y}) rotate(${tilt + jitter}) scale(${(k * out).toFixed(3)})`}>
        <path d={burstPath(0, 0, 160, 230, 11, seed)} fill="#FFF3BF" stroke={INK} strokeWidth={12} strokeLinejoin="round" />
        <text x={0} y={30} textAnchor="middle" fontFamily={FONT_STACK} fontSize={text.length > 6 ? 72 : 96} fill="#E03131" stroke={INK} strokeWidth={10} paintOrder="stroke" letterSpacing={2}>
          {text}
        </text>
      </g>
    </svg>
  );
};
