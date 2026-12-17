// Komponen tangan kartun ber-outline tebal:
// 1. CharacterHand: tangan di ujung lengan karakter (bisa diam, nunjuk, dadah, atau angkat 1..5 jari)
// 2. CountingHand: tangan besar close-up untuk panel peragaan berhitung 1..10 jari
import React from 'react';
import { FONT_STACK, INK, clamp, easeOutBack } from '../lib/util.js';

const OUT = 7;

// Tangan kecil di ujung lengan karakter
export const CharacterHand = ({ x, y, skin, dir = [0, 1], mode = 'diam', fingerCount = 0, facing = 1 }) => {
  const count = Math.max(0, Math.min(5, Number(fingerCount) || 0));
  const angle = Math.atan2(dir[1], dir[0]) * (180 / Math.PI) - 90;

  // Jika sedang mengangkat jari (1..5), tangan selalu menghadap ke atas agar jari terbaca jelas!
  if (count > 0) {
    const fingerOffsets = [-22, -11, 0, 11, 22];
    const fingerHeights = [22, 34, 38, 34, 26];
    // Urutan jari yang diangkat agar alami: telunjuk(1), tengah(2), manis(3), kelingking(4), jempol(0)
    const order = [1, 2, 3, 4, 0];
    const raised = new Set(order.slice(0, count));
    return (
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
        {fingerOffsets.map((fx, idx) => {
          const isUp = raised.has(idx);
          const h = isUp ? fingerHeights[idx] : 10;
          const cy = isUp ? -20 - h / 2 : -14;
          const rot = idx === 0 && isUp ? -28 * facing : 0;
          return (
            <g key={idx} transform={rot ? `rotate(${rot} ${fx} -16)` : undefined}>
              <rect
                x={fx - 6}
                y={cy - h / 2}
                width={12}
                height={h}
                rx={6}
                fill={skin}
                stroke={INK}
                strokeWidth={5}
              />
            </g>
          );
        })}
        <rect x={-26} y={-22} width={52} height={38} rx={18} fill={skin} stroke={INK} strokeWidth={OUT} />
      </g>
    );
  }

  // Pose menunjuk: telapak + jari telunjuk panjang + ibu jari
  if (mode === 'nunjuk') {
    return (
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})`}>
        <rect x={-7} y={10} width={14} height={42} rx={7} fill={skin} stroke={INK} strokeWidth={6} />
        <ellipse cx={facing * 18} cy={6} rx={11} ry={7} fill={skin} stroke={INK} strokeWidth={6} />
        <circle cx={0} cy={0} r={24} fill={skin} stroke={INK} strokeWidth={OUT} />
      </g>
    );
  }

  // Pose dadah / terbuka: 4 jari terbuka di atas telapak
  if (mode === 'dadah') {
    return (
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
        {[-18, -6, 6, 18].map((fx, i) => (
          <rect key={i} x={fx - 5.5} y={-44 + (i === 0 || i === 3 ? 6 : 0)} width={11} height={30} rx={5.5} fill={skin} stroke={INK} strokeWidth={5} />
        ))}
        <rect x={-28} y={-20} width={14} height={24} rx={7} transform="rotate(-35 -22 -10)" fill={skin} stroke={INK} strokeWidth={5} />
        <rect x={-24} y={-22} width={48} height={36} rx={16} fill={skin} stroke={INK} strokeWidth={OUT} />
      </g>
    );
  }

  // Default: tangan kepal santai dengan jempol terlihat
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <circle cx={0} cy={0} r={24} fill={skin} stroke={INK} strokeWidth={OUT} />
      <ellipse cx={facing * 18} cy={-4} rx={10} ry={8} fill={skin} stroke={INK} strokeWidth={5} />
    </g>
  );
};

// Tangan besar close-up untuk peragaan berhitung (1..5 jari per tangan, bisa 2 tangan = 1..10)
// side: 'left' | 'right'
// progressCount: float 0..5 (misal 2.4 artinya jari ke-1 & ke-2 sudah penuh, jari ke-3 sedang naik 40%)
export const CountingHand = ({
  x,
  y,
  scale = 1,
  skin = '#F6C9A0',
  side = 'left',
  targetCount = 5,
  progressCount = 5,
  labelStart = 1,
  showNumbers = true
}) => {
  const mirror = side === 'right' ? -1 : 1;
  // 5 jari dalam urutan alami dari kiri ke kanan (untuk tangan kiri telapak menghadap depan: kelingking..jempol atau telunjuk dulu)
  // Urutan visual di layar (kiri->kanan sebelum mirror): Kelingking, Manis, Tengah, Telunjuk, Jempol
  // Urutan mengangkat saat berhitung: Telunjuk (idx 3) -> Tengah (idx 2) -> Manis (idx 1) -> Kelingking (idx 0) -> Jempol (idx 4)
  const fingers = [
    { name: 'kelingking', fx: -74, baseY: -54, w: 30, h: 102, order: 4, angle: -8 },
    { name: 'manis', fx: -36, baseY: -68, w: 32, h: 132, order: 3, angle: -3 },
    { name: 'tengah', fx: 4, baseY: -74, w: 34, h: 148, order: 2, angle: 0 },
    { name: 'telunjuk', fx: 44, baseY: -68, w: 33, h: 136, order: 1, angle: 4 },
    { name: 'jempol', fx: 84, baseY: -6, w: 34, h: 98, order: 5, angle: 34 }
  ];

  const activeTotal = Math.max(0, Math.min(5, Math.round(targetCount)));

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g transform={`scale(${mirror} 1)`}>
        {/* Pergelangan tangan */}
        <rect x={-56} y={44} width={112} height={74} rx={20} fill={skin} stroke={INK} strokeWidth={10} />

        {/* Jari-jari */}
        {fingers.map((fg) => {
          const isTarget = fg.order <= activeTotal;
          const rawP = isTarget ? clamp(progressCount - (fg.order - 1), 0, 1) : 0;
          const p = easeOutBack(rawP, 1.9);
          const foldedH = 38;
          const curH = foldedH + (fg.h - foldedH) * p;
          const curY = fg.baseY - curH + 22;

          return (
            <g key={fg.name} transform={`rotate(${fg.angle} ${fg.fx} ${fg.baseY})`}>
              {/* Jari */}
              <rect
                x={fg.fx - fg.w / 2}
                y={curY}
                width={fg.w}
                height={curH}
                rx={fg.w / 2}
                fill={rawP > 0.05 ? skin : '#E3B289'}
                stroke={INK}
                strokeWidth={9}
              />
              {/* Garis kuku / ruas jari saat terangkat */}
              {rawP > 0.35 && (
                <path
                  d={`M${fg.fx - fg.w * 0.25} ${curY + 26} L${fg.fx + fg.w * 0.25} ${curY + 26}`}
                  stroke={INK}
                  strokeWidth={4}
                  strokeLinecap="round"
                  opacity={0.45}
                />
              )}
            </g>
          );
        })}

        {/* Telapak tangan */}
        <path
          d="M-86 -54 Q0 -76 86 -54 Q98 48 64 78 L-64 78 Q-98 48 -86 -54 Z"
          fill={skin}
          stroke={INK}
          strokeWidth={10}
          strokeLinejoin="round"
        />
        {/* Garis telapak tipis agar makin detail */}
        <path d="M-44 -14 Q0 -26 42 -8" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.35} />
        <path d="M-34 22 Q10 10 44 26" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.35} />
      </g>

      {/* Gelembung nomor di ujung tiap jari yang terangkat (tidak ikut mirror agar angka tidak terbalik!) */}
      {showNumbers && fingers.map((fg) => {
        const isTarget = fg.order <= activeTotal;
        const rawP = isTarget ? clamp(progressCount - (fg.order - 1), 0, 1) : 0;
        if (rawP < 0.25) return null;
        const pop = easeOutBack(clamp((rawP - 0.25) / 0.75, 0, 1), 2.4);
        const rad = (fg.angle * Math.PI) / 180;
        const tipLocalX = fg.fx + Math.sin(rad) * (fg.h + 18);
        const tipLocalY = fg.baseY - Math.cos(rad) * (fg.h + 18);
        const bx = tipLocalX * mirror;
        const by = tipLocalY - 10;
        const num = labelStart + fg.order - 1;
        return (
          <g key={`num_${fg.name}`} transform={`translate(${bx.toFixed(1)} ${by.toFixed(1)}) scale(${pop.toFixed(3)})`}>
            <circle cx={0} cy={0} r={27} fill="#FFD43B" stroke={INK} strokeWidth={6} />
            <text x={0} y={12} textAnchor="middle" fontFamily={FONT_STACK} fontSize={34} fill={INK}>{num}</text>
          </g>
        );
      })}
    </g>
  );
};
