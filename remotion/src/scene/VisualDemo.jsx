// Panel Peragaan Visual Interaktif (Hitung Jari 1-10, Hitung Benda Konkret, Rumus, Kartu Prop)
import React from 'react';
import { Img } from 'remotion';
import { FONT_STACK, INK, clamp, easeOutBack, resolveSrc } from '../lib/util.js';
import { CountingHand } from '../characters/Hand.jsx';

export const DEMO_ITEMS = ['apel', 'jeruk', 'pisang', 'bintang', 'buku', 'pensil', 'bola', 'koin', 'kue', 'balon'];

const PropIcon = ({ kind = 'apel', x = 0, y = 0, scale = 1 }) => {
  const s = 6;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {kind === 'apel' && (
        <g>
          <path d="M0 -34 Q24 -44 36 -14 Q44 26 14 40 Q0 44 -14 40 Q-44 26 -36 -14 Q-24 -44 0 -34 Z" fill="#FA5252" stroke={INK} strokeWidth={s} strokeLinejoin="round" />
          <path d="M0 -32 Q4 -52 12 -56" stroke="#5C3A21" strokeWidth={7} fill="none" strokeLinecap="round" />
          <ellipse cx={22} cy={-44} rx={14} ry={8} transform="rotate(-24 22 -44)" fill="#40C057" stroke={INK} strokeWidth={5} />
          <ellipse cx={-14} cy={-12} rx={6} ry={12} fill="#fff" opacity={0.45} />
        </g>
      )}
      {kind === 'jeruk' && (
        <g>
          <circle cx={0} cy={4} r={38} fill="#FF922B" stroke={INK} strokeWidth={s} />
          <ellipse cx={16} cy={-38} rx={15} ry={8} transform="rotate(-20 16 -38)" fill="#40C057" stroke={INK} strokeWidth={5} />
          <circle cx={-12} cy={-8} r={5} fill="#FFD8A8" />
        </g>
      )}
      {kind === 'pisang' && (
        <path d="M-36 16 Q-8 44 36 -20 Q42 -34 26 -36 Q12 6 -24 2 Q-40 0 -36 16 Z" fill="#FFD43B" stroke={INK} strokeWidth={s} strokeLinejoin="round" />
      )}
      {kind === 'bintang' && (
        <polygon points="0,-42 12,-14 42,-12 18,8 26,38 0,20 -26,38 -18,8 -42,-12 -12,-14" fill="#FFD43B" stroke={INK} strokeWidth={s} strokeLinejoin="round" />
      )}
      {kind === 'buku' && (
        <g>
          <rect x={-34} y={-36} width={68} height={74} rx={8} fill="#339AF0" stroke={INK} strokeWidth={s} />
          <rect x={-22} y={-36} width={10} height={74} fill="#1971C2" stroke={INK} strokeWidth={4} />
          <rect x={-4} y={-20} width={26} height={14} rx={3} fill="#fff" stroke={INK} strokeWidth={4} />
        </g>
      )}
      {kind === 'pensil' && (
        <g transform="rotate(-35)">
          <rect x={-12} y={-38} width={24} height={60} fill="#FFD43B" stroke={INK} strokeWidth={s} />
          <polygon points="-12,22 12,22 0,46" fill="#F6C9A0" stroke={INK} strokeWidth={s} strokeLinejoin="round" />
          <polygon points="-4,38 4,38 0,46" fill={INK} />
          <rect x={-12} y={-48} width={24} height={14} rx={4} fill="#FF8787" stroke={INK} strokeWidth={s} />
        </g>
      )}
      {kind === 'bola' && (
        <g>
          <circle cx={0} cy={0} r={38} fill="#fff" stroke={INK} strokeWidth={s} />
          <polygon points="0,-16 15,-5 9,13 -9,13 -15,-5" fill={INK} />
          <path d="M0 -16 L0 -38 M15 -5 L36 -12 M9 13 L24 30 M-9 13 L-24 30 M-15 -5 L-36 -12" stroke={INK} strokeWidth={5} />
        </g>
      )}
      {kind === 'koin' && (
        <g>
          <circle cx={0} cy={0} r={38} fill="#FFD43B" stroke={INK} strokeWidth={s} />
          <circle cx={0} cy={0} r={26} fill="#FAB005" stroke={INK} strokeWidth={4} />
          <text x={0} y={13} textAnchor="middle" fontFamily={FONT_STACK} fontSize={34} fill={INK}>Rp</text>
        </g>
      )}
      {kind === 'kue' && (
        <g>
          <rect x={-36} y={-8} width={72} height={44} rx={10} fill="#FFA8A8" stroke={INK} strokeWidth={s} />
          <path d="M-38 -4 Q-20 14 0 -4 Q20 14 38 -4 L38 -16 Q0 -26 -38 -16 Z" fill="#fff" stroke={INK} strokeWidth={s} strokeLinejoin="round" />
          <rect x={-5} y={-42} width={10} height={24} fill="#339AF0" stroke={INK} strokeWidth={4} />
          <ellipse cx={0} cy={-48} rx={7} ry={10} fill="#FFD43B" stroke={INK} strokeWidth={4} />
        </g>
      )}
      {kind === 'balon' && (
        <g>
          <ellipse cx={0} cy={-10} rx={30} ry={36} fill="#FF6B6B" stroke={INK} strokeWidth={s} />
          <path d="M0 26 Q-8 40 4 54" stroke={INK} strokeWidth={5} fill="none" />
          <ellipse cx={-10} cy={-22} rx={6} ry={11} fill="#fff" opacity={0.45} />
        </g>
      )}
    </g>
  );
};

export const VisualDemo = ({ demo, tAudio = 0, audioFrames = 60, skin = '#F6C9A0', lang = 'id' }) => {
  if (!demo || !demo.type || demo.type === 'none') return null;
  const isEn = lang === 'en';
  const enter = easeOutBack(clamp(tAudio / 7, 0, 1), 1.9);
  const ratio = clamp(tAudio / Math.max(12, audioFrames * 0.72), 0, 1);

  // Universal Safe Zone (TikTok/Reels/Shorts): bebas 250px atas & 140px kanan
  const panelW = 880;
  const panelH = 490;
  const panelX = 60;
  const panelY = 255;

  // ---------------- 1. PERAGAAN HITUNG JARI (1..10) ----------------
  if (demo.type === 'fingers') {
    const leftCount = Math.max(0, Math.min(5, Number(demo.left ?? demo.count ?? 0)));
    const rightCount = Math.max(0, Math.min(5, Number(demo.right ?? 0)));
    const useTwoHands = rightCount > 0 || Boolean(demo.op);
    const totalToRaise = Math.max(1, leftCount + rightCount);
    const raisedTotal = ratio * totalToRaise;
    const leftProg = clamp(raisedTotal, 0, leftCount);
    const rightProg = clamp(raisedTotal - leftCount, 0, rightCount);
    const op = demo.op || (rightCount > 0 ? '+' : '');
    const resultVal = op === '-' ? Math.max(0, leftCount - rightCount) : leftCount + rightCount;
    const showRes = demo.showResult !== false && ratio >= 0.85;
    const resPop = easeOutBack(clamp((ratio - 0.85) / 0.15, 0, 1), 2.3);
    const labelText = demo.label || (useTwoHands && op ? `${leftCount} ${op} ${rightCount} = ${resultVal}` : `${leftCount} ${isEn ? 'FINGERS' : 'JARI'}`);

    return (
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <g transform={`translate(540 ${panelY + panelH / 2}) scale(${enter.toFixed(3)}) translate(-540 ${-(panelY + panelH / 2)})`}>
          {/* Papan Kartu Peragaan */}
          <rect x={panelX} y={panelY} width={panelW} height={panelH} rx={38} fill="#FFFDF5" stroke={INK} strokeWidth={10} />
          <rect x={panelX + 14} y={panelY + 14} width={panelW - 28} height={panelH - 28} rx={28} fill="none" stroke="#FFD43B" strokeWidth={6} strokeDasharray="16 10" />

          {/* Badge Atas */}
          <g transform={`translate(540 ${panelY})`}>
            <rect x={-190} y={-32} width={380} height={60} rx={20} fill="#339AF0" stroke={INK} strokeWidth={8} />
            <text x={0} y={12} textAnchor="middle" fontFamily={FONT_STACK} fontSize={34} fill="#fff">{isEn ? 'FINGER COUNTING' : 'PERAGAAN JARI'}</text>
          </g>

          {/* Tangan Kiri & Kanan */}
          {useTwoHands ? (
            <g>
              <CountingHand x={305} y={panelY + 320} scale={0.98} skin={skin} side="left" targetCount={leftCount} progressCount={leftProg} labelStart={1} />
              {op ? (
                <g transform={`translate(540 ${panelY + 280})`}>
                  <circle cx={0} cy={0} r={44} fill="#FF6B6B" stroke={INK} strokeWidth={8} />
                  <text x={0} y={20} textAnchor="middle" fontFamily={FONT_STACK} fontSize={62} fill="#fff">{op}</text>
                </g>
              ) : null}
              <CountingHand x={775} y={panelY + 320} scale={0.98} skin={skin} side="right" targetCount={rightCount} progressCount={rightProg} labelStart={op === '+' ? leftCount + 1 : 1} />
            </g>
          ) : (
            <CountingHand x={540} y={panelY + 325} scale={1.15} skin={skin} side="left" targetCount={leftCount} progressCount={leftProg} labelStart={1} />
          )}

          {/* Kartu Hasil Rumus di Bawah Panel */}
          {showRes && (
            <g transform={`translate(540 ${panelY + panelH - 12}) scale(${resPop.toFixed(3)})`}>
              <rect x={-230} y={-40} width={460} height={82} rx={24} fill="#51CF66" stroke={INK} strokeWidth={9} />
              <text x={0} y={18} textAnchor="middle" fontFamily={FONT_STACK} fontSize={54} fill={INK}>{labelText}</text>
            </g>
          )}
        </g>
      </svg>
    );
  }

  // ---------------- 2. PERAGAAN HITUNG BENDA KONKRET ----------------
  if (demo.type === 'count_objects') {
    const countA = Math.max(1, Math.min(6, Number(demo.countA ?? demo.count ?? 2)));
    const countB = Math.max(0, Math.min(6, Number(demo.countB ?? 0)));
    const itemA = DEMO_ITEMS.includes(demo.item) ? demo.item : 'apel';
    const itemB = DEMO_ITEMS.includes(demo.itemB) ? demo.itemB : itemA;
    const op = demo.op || (countB > 0 ? '+' : '');
    const total = countA + countB;
    const prog = ratio * total;
    const resultVal = op === '-' ? Math.max(0, countA - countB) : total;
    const showRes = demo.showResult !== false && ratio >= 0.85;
    const resPop = easeOutBack(clamp((ratio - 0.85) / 0.15, 0, 1), 2.3);

    const renderGroup = (kind, count, startX, endX, startNum) => {
      const cols = Math.min(3, count);
      const rows = Math.ceil(count / cols);
      const w = endX - startX;
      return Array.from({ length: count }).map((_, i) => {
        const order = startNum + i;
        const p = easeOutBack(clamp(prog - (order - 1), 0, 1), 2.2);
        if (p <= 0.02) return null;
        const col = i % cols;
        const row = Math.floor(i / cols);
        const ix = startX + ((col + 0.5) / cols) * w;
        const iy = panelY + (rows === 1 ? 260 : 185 + row * 155);
        return (
          <g key={`${kind}_${i}`} transform={`translate(${ix.toFixed(1)} ${iy.toFixed(1)}) scale(${(p * 1.1).toFixed(3)})`}>
            <PropIcon kind={kind} x={0} y={0} scale={1} />
            <circle cx={34} cy={-34} r={20} fill="#FFD43B" stroke={INK} strokeWidth={5} />
            <text x={34} y={-25} textAnchor="middle" fontFamily={FONT_STACK} fontSize={26} fill={INK}>{order}</text>
          </g>
        );
      });
    };

    return (
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <g transform={`translate(540 ${panelY + panelH / 2}) scale(${enter.toFixed(3)}) translate(-540 ${-(panelY + panelH / 2)})`}>
          <rect x={panelX} y={panelY} width={panelW} height={panelH} rx={38} fill="#FFFDF5" stroke={INK} strokeWidth={10} />
          <g transform={`translate(540 ${panelY})`}>
            <rect x={-195} y={-32} width={390} height={60} rx={20} fill="#FF922B" stroke={INK} strokeWidth={8} />
            <text x={0} y={12} textAnchor="middle" fontFamily={FONT_STACK} fontSize={34} fill="#fff">{isEn ? 'COUNTING DEMO' : 'CONTOH HITUNG'}</text>
          </g>
          {countB > 0 ? (
            <g>
              {renderGroup(itemA, countA, panelX + 36, 480, 1)}
              <g transform={`translate(540 ${panelY + 260})`}>
                <circle cx={0} cy={0} r={42} fill="#FF6B6B" stroke={INK} strokeWidth={8} />
                <text x={0} y={20} textAnchor="middle" fontFamily={FONT_STACK} fontSize={60} fill="#fff">{op || '+'}</text>
              </g>
              {renderGroup(itemB, countB, 600, panelX + panelW - 36, countA + 1)}
            </g>
          ) : (
            renderGroup(itemA, countA, panelX + 80, panelX + panelW - 80, 1)
          )}
          {showRes && (
            <g transform={`translate(540 ${panelY + panelH - 12}) scale(${resPop.toFixed(3)})`}>
              <rect x={-230} y={-40} width={460} height={82} rx={24} fill="#51CF66" stroke={INK} strokeWidth={9} />
              <text x={0} y={18} textAnchor="middle" fontFamily={FONT_STACK} fontSize={54} fill={INK}>
                {demo.label || (countB > 0 ? `${countA} ${op || '+'} ${countB} = ${resultVal}` : `TOTAL: ${countA}`)}
              </text>
            </g>
          )}
        </g>
      </svg>
    );
  }

  // ---------------- 3. PAPAN RUMUS BERTAHAP ----------------
  if (demo.type === 'equation') {
    const s1 = easeOutBack(clamp(ratio * 3, 0, 1), 2);
    const s2 = easeOutBack(clamp((ratio - 0.3) * 3, 0, 1), 2);
    const s3 = easeOutBack(clamp((ratio - 0.65) * 3.2, 0, 1), 2.4);
    return (
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <g transform={`translate(540 ${panelY + 200}) scale(${enter.toFixed(3)}) translate(-540 ${-(panelY + 200)})`}>
          <rect x={panelX} y={panelY + 40} width={panelW} height={320} rx={36} fill="#2B8A3E" stroke="#8B5A2B" strokeWidth={22} />
          <text x={240} y={panelY + 235} textAnchor="middle" fontFamily={FONT_STACK} fontSize={120} fill="#fff" opacity={s1}>{demo.left ?? '2'}</text>
          <text x={390} y={panelY + 235} textAnchor="middle" fontFamily={FONT_STACK} fontSize={110} fill="#FFD43B" opacity={s2}>{demo.op || '+'}</text>
          <text x={540} y={panelY + 235} textAnchor="middle" fontFamily={FONT_STACK} fontSize={120} fill="#fff" opacity={s2}>{demo.right ?? '3'}</text>
          <text x={685} y={panelY + 235} textAnchor="middle" fontFamily={FONT_STACK} fontSize={110} fill="#FFD43B" opacity={s3}>=</text>
          <text x={835} y={panelY + 235} textAnchor="middle" fontFamily={FONT_STACK} fontSize={132} fill="#69DB7C" opacity={s3}>{demo.result ?? '5'}</text>
          {demo.note ? <text x={540} y={panelY + 326} textAnchor="middle" fontFamily={FONT_STACK} fontSize={36} fill="#FFF3BF">{demo.note}</text> : null}
        </g>
      </svg>
    );
  }

  // ---------------- 4. KARTU PROPERTI CERITA ----------------
  if (demo.type === 'prop_card') {
    return (
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <g transform={`translate(540 ${panelY + 180}) scale(${enter.toFixed(3)}) translate(-540 ${-(panelY + 180)})`}>
          <rect x={panelX + 120} y={panelY + 40} width={panelW - 240} height={290} rx={34} fill="#FFF3BF" stroke={INK} strokeWidth={10} />
          <PropIcon kind={DEMO_ITEMS.includes(demo.item) ? demo.item : 'bintang'} x={320} y={panelY + 185} scale={1.7} />
          <text x={610} y={panelY + 150} textAnchor="middle" fontFamily={FONT_STACK} fontSize={40} fill="#495057">{demo.title || 'INFO'}</text>
          <text x={610} y={panelY + 235} textAnchor="middle" fontFamily={FONT_STACK} fontSize={74} fill="#E03131">{demo.value || demo.label || ''}</text>
        </g>
      </svg>
    );
  }

  // ---------------- 5. CHECKLIST LANGKAH BERTAHAP ----------------
  if (demo.type === 'checklist') {
    const items = Array.isArray(demo.items) && demo.items.length ? demo.items.slice(0, 4) : ['Langkah 1', 'Langkah 2', 'Langkah 3'];
    const rowH = Math.min(102, Math.floor(380 / items.length));
    return (
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <g transform={`translate(540 ${panelY + panelH / 2}) scale(${enter.toFixed(3)}) translate(-540 ${-(panelY + panelH / 2)})`}>
          <rect x={panelX} y={panelY} width={panelW} height={panelH} rx={38} fill="#FFFDF5" stroke={INK} strokeWidth={10} />
          <g transform={`translate(540 ${panelY})`}>
            <rect x={-210} y={-32} width={420} height={60} rx={20} fill="#40C057" stroke={INK} strokeWidth={8} />
            <text x={0} y={12} textAnchor="middle" fontFamily={FONT_STACK} fontSize={34} fill="#fff">{String(demo.title || 'LANGKAH DETAIL').slice(0, 22)}</text>
          </g>
          {items.map((txt, i) => {
            const p = easeOutBack(clamp(ratio * items.length - i, 0, 1), 2.1);
            const ry = panelY + 88 + i * (rowH + 14);
            return (
              <g key={i} transform={`translate(${panelX + 46} ${ry}) scale(${(0.75 + 0.25 * p).toFixed(3)})`} opacity={clamp(p * 1.4, 0, 1)}>
                <rect x={0} y={0} width={panelW - 92} height={rowH} rx={22} fill={p > 0.65 ? '#EBFBEE' : '#F8F9FA'} stroke={INK} strokeWidth={7} />
                <circle cx={48} cy={rowH / 2} r={26} fill={p > 0.65 ? '#40C057' : '#DEE2E6'} stroke={INK} strokeWidth={6} />
                <text x={48} y={rowH / 2 + 12} textAnchor="middle" fontFamily={FONT_STACK} fontSize={34} fill="#fff">{p > 0.65 ? '✓' : i + 1}</text>
                <text x={96} y={rowH / 2 + 12} fontFamily={FONT_STACK} fontSize={36} fill={INK}>{String(txt).slice(0, 32)}</text>
              </g>
            );
          })}
        </g>
      </svg>
    );
  }

  // ---------------- 6. PERBANDINGAN SALAH vs BENAR ----------------
  if (demo.type === 'compare') {
    const pL = easeOutBack(clamp(ratio * 2.4, 0, 1), 2);
    const pR = easeOutBack(clamp((ratio - 0.38) * 2.4, 0, 1), 2.2);
    return (
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <g transform={`translate(540 ${panelY + panelH / 2}) scale(${enter.toFixed(3)}) translate(-540 ${-(panelY + panelH / 2)})`}>
          <g transform={`translate(295 ${panelY + 260}) scale(${pL.toFixed(3)})`}>
            <rect x={-215} y={-210} width={430} height={420} rx={34} fill="#FFF5F5" stroke="#E03131" strokeWidth={12} />
            <circle cx={0} cy={-125} r={46} fill="#E03131" stroke={INK} strokeWidth={8} />
            <text x={0} y={-105} textAnchor="middle" fontFamily={FONT_STACK} fontSize={56} fill="#fff">✕</text>
            <text x={0} y={-32} textAnchor="middle" fontFamily={FONT_STACK} fontSize={40} fill="#C92A2A">{String(demo.leftTitle || 'SALAH').slice(0, 16)}</text>
            <text x={0} y={48} textAnchor="middle" fontFamily={FONT_STACK} fontSize={34} fill={INK}>{String(demo.leftText || '').slice(0, 22)}</text>
            <text x={0} y={96} textAnchor="middle" fontFamily={FONT_STACK} fontSize={34} fill={INK}>{String(demo.leftText || '').slice(22, 44)}</text>
          </g>
          <g transform={`translate(785 ${panelY + 260}) scale(${pR.toFixed(3)})`}>
            <rect x={-215} y={-210} width={430} height={420} rx={34} fill="#EBFBEE" stroke="#2F9E44" strokeWidth={12} />
            <circle cx={0} cy={-125} r={46} fill="#2F9E44" stroke={INK} strokeWidth={8} />
            <text x={0} y={-105} textAnchor="middle" fontFamily={FONT_STACK} fontSize={56} fill="#fff">✓</text>
            <text x={0} y={-32} textAnchor="middle" fontFamily={FONT_STACK} fontSize={40} fill="#2B8A3E">{String(demo.rightTitle || 'BENAR').slice(0, 16)}</text>
            <text x={0} y={48} textAnchor="middle" fontFamily={FONT_STACK} fontSize={34} fill={INK}>{String(demo.rightText || '').slice(0, 22)}</text>
            <text x={0} y={96} textAnchor="middle" fontFamily={FONT_STACK} fontSize={34} fill={INK}>{String(demo.rightText || '').slice(22, 44)}</text>
          </g>
        </g>
      </svg>
    );
  }

  // ---------------- 7. METER / INDIKATOR PROGRESS / SALDO ----------------
  if (demo.type === 'meter') {
    const targetPct = clamp(Number(demo.percent ?? 50), 0, 100);
    const curPct = targetPct * clamp(ratio * 1.4, 0, 1);
    const barW = 760;
    const fillW = Math.max(24, (barW * curPct) / 100);
    return (
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <g transform={`translate(540 ${panelY + 210}) scale(${enter.toFixed(3)}) translate(-540 ${-(panelY + 210)})`}>
          <rect x={panelX} y={panelY + 40} width={panelW} height={340} rx={38} fill="#FFFDF5" stroke={INK} strokeWidth={10} />
          <text x={540} y={panelY + 125} textAnchor="middle" fontFamily={FONT_STACK} fontSize={44} fill="#495057">{String(demo.title || 'LEVEL').slice(0, 26)}</text>
          <rect x={540 - barW / 2} y={panelY + 165} width={barW} height={74} rx={37} fill="#E9ECEF" stroke={INK} strokeWidth={9} />
          <rect x={540 - barW / 2 + 5} y={panelY + 170} width={Math.max(18, fillW - 10)} height={64} rx={32} fill={demo.color || '#339AF0'} />
          <text x={540} y={panelY + 322} textAnchor="middle" fontFamily={FONT_STACK} fontSize={68} fill={INK}>{String(demo.valueLabel || `${Math.round(curPct)}%`).slice(0, 22)}</text>
        </g>
      </svg>
    );
  }

  // ---------------- 8. CUSTOM SVG PERINTILAN BEBAS DARI GEMINI ----------------
  if (demo.type === 'custom_svg' && demo.svg) {
    const floatY = Math.sin(tAudio * 0.14) * 5;
    return (
      <div style={{
        position: 'absolute', left: panelX, top: panelY, width: panelW, height: panelH,
        background: '#FFFDF5', border: '10px solid #111', borderRadius: 38, boxSizing: 'border-box',
        transform: `scale(${enter.toFixed(3)})`, display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'space-between', padding: '42px 28px 26px', boxShadow: '0 12px 0 #111', pointerEvents: 'none'
      }}>
        <div style={{
          position: 'absolute', top: -34, background: '#7950F2', color: '#fff', border: '8px solid #111',
          borderRadius: 20, padding: '4px 30px', fontFamily: FONT_STACK, fontSize: 34
        }}>
          {String(demo.title || 'DETAIL VISUAL').slice(0, 24)}
        </div>
        <svg
          width={760}
          height={370}
          viewBox="0 0 420 260"
          style={{ transform: `translateY(${floatY.toFixed(1)}px)` }}
          dangerouslySetInnerHTML={{ __html: demo.svg }}
        />
        {demo.caption ? (
          <div style={{
            background: '#FFF3BF', border: '6px solid #111', borderRadius: 18, padding: '6px 26px',
            fontFamily: FONT_STACK, fontSize: 34, color: '#111', textAlign: 'center'
          }}>
            {String(demo.caption).slice(0, 38)}
          </div>
        ) : null}
      </div>
    );
  }

  // ---------------- 9. TIMELINE / ALUR PROSES BERTAHAP ----------------
  if (demo.type === 'timeline') {
    const steps = Array.isArray(demo.steps) && demo.steps.length ? demo.steps.slice(0, 4) : ['Tahap 1', 'Tahap 2', 'Tahap 3'];
    const n = steps.length;
    const cardW = Math.floor((panelW - 80 - (n - 1) * 34) / n);
    return (
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <g transform={`translate(540 ${panelY + panelH / 2}) scale(${enter.toFixed(3)}) translate(-540 ${-(panelY + panelH / 2)})`}>
          <rect x={panelX} y={panelY} width={panelW} height={panelH} rx={38} fill="#FFFDF5" stroke={INK} strokeWidth={10} />
          <g transform={`translate(540 ${panelY})`}>
            <rect x={-215} y={-32} width={430} height={60} rx={20} fill="#1C7ED6" stroke={INK} strokeWidth={8} />
            <text x={0} y={12} textAnchor="middle" fontFamily={FONT_STACK} fontSize={34} fill="#fff">{String(demo.title || 'URUTAN PROSES').slice(0, 22)}</text>
          </g>
          {steps.map((st, i) => {
            const p = easeOutBack(clamp(ratio * n - i, 0, 1), 2.1);
            const cx = panelX + 40 + i * (cardW + 34);
            const cy = panelY + 110;
            const ch = 350;
            const words = String(st).slice(0, 36).split(' ');
            const lines = [];
            let cur = '';
            for (const w of words) {
              if ((cur + ' ' + w).trim().length > 12 && cur) { lines.push(cur); cur = w; }
              else cur = (cur + ' ' + w).trim();
            }
            if (cur) lines.push(cur);
            return (
              <g key={i}>
                <g transform={`translate(${cx + cardW / 2} ${cy + ch / 2}) scale(${(0.7 + 0.3 * p).toFixed(3)}) translate(${-(cx + cardW / 2)} ${-(cy + ch / 2)})`} opacity={clamp(p * 1.4, 0, 1)}>
                  <rect x={cx} y={cy} width={cardW} height={ch} rx={26} fill={p > 0.65 ? '#E7F5FF' : '#F8F9FA'} stroke={INK} strokeWidth={8} />
                  <circle cx={cx + cardW / 2} cy={cy + 62} r={34} fill="#FFD43B" stroke={INK} strokeWidth={7} />
                  <text x={cx + cardW / 2} y={cy + 75} textAnchor="middle" fontFamily={FONT_STACK} fontSize={40} fill={INK}>{i + 1}</text>
                  {lines.slice(0, 4).map((ln, li) => (
                    <text key={li} x={cx + cardW / 2} y={cy + 150 + li * 42} textAnchor="middle" fontFamily={FONT_STACK} fontSize={30} fill={INK}>{ln}</text>
                  ))}
                </g>
                {i < n - 1 && (
                  <path
                    d={`M${cx + cardW + 4} ${cy + ch / 2} L${cx + cardW + 30} ${cy + ch / 2} M${cx + cardW + 20} ${cy + ch / 2 - 12} L${cx + cardW + 30} ${cy + ch / 2} L${cx + cardW + 20} ${cy + ch / 2 + 12}`}
                    stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={clamp(p, 0.25, 1)}
                  />
                )}
              </g>
            );
          })}
        </g>
      </svg>
    );
  }

  // ---------------- 10. IMAGE CARD ILUSTRASI / FOTO WEB REALISTIS ----------------
  if (demo.type === 'image_card' && demo.imageSrc) {
    const imgZoom = 1 + 0.06 * ratio;
    const badges = Array.isArray(demo.badges) ? demo.badges.slice(0, 3) : [];
    const isWeb = demo.source === 'web';
    return (
      <div style={{
        position: 'absolute', left: panelX, top: panelY, width: panelW, height: panelH,
        background: '#FFFDF5', border: '10px solid #111', borderRadius: 38, boxSizing: 'border-box',
        transform: `scale(${enter.toFixed(3)})`, display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'space-between', padding: '42px 26px 22px', boxShadow: '0 12px 0 #111', pointerEvents: 'none'
      }}>
        <div style={{
          position: 'absolute', top: -34, background: isWeb ? '#1971C2' : '#E8590C', color: '#fff', border: '8px solid #111',
          borderRadius: 20, padding: '4px 30px', fontFamily: FONT_STACK, fontSize: 34
        }}>
          {String(demo.title || (isWeb ? (isEn ? 'REAL EXAMPLE' : 'CONTOH NYATA') : (isEn ? 'DETAIL VIEW' : 'ILUSTRASI DETAIL'))).slice(0, 24)}
        </div>
        <div style={{
          width: '100%', height: 375, borderRadius: 24, border: '7px solid #111', overflow: 'hidden',
          position: 'relative', background: '#F8F9FA', boxShadow: 'inset 0 0 0 4px #fff'
        }}>
          <Img
            src={resolveSrc(demo.imageSrc)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${imgZoom.toFixed(3)})` }}
          />
          {isWeb && (
            <div style={{
              position: 'absolute', bottom: 10, left: 12, background: 'rgba(17,17,17,0.78)', color: '#fff',
              borderRadius: 10, padding: '3px 12px', fontFamily: 'Arial, sans-serif', fontSize: 20, fontWeight: 700
            }}>
              {isEn ? '📷 Real Reference' : '📷 Foto Referensi Asli'}
            </div>
          )}
          {badges.length > 0 && (
            <div style={{ position: 'absolute', top: 14, right: 14, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
              {badges.map((b, bi) => {
                const bp = easeOutBack(clamp(ratio * (badges.length + 1) - bi, 0, 1), 2.2);
                return (
                  <div key={bi} style={{
                    transform: `scale(${bp.toFixed(3)})`, background: '#FFD43B', color: '#111',
                    border: '6px solid #111', borderRadius: 16, padding: '4px 18px', fontFamily: FONT_STACK, fontSize: 28
                  }}>
                    {String(b).slice(0, 18)}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {demo.caption ? (
          <div style={{
            background: '#FFF3BF', border: '6px solid #111', borderRadius: 18, padding: '6px 24px',
            fontFamily: FONT_STACK, fontSize: 32, color: '#111', textAlign: 'center'
          }}>
            {String(demo.caption).slice(0, 42)}
          </div>
        ) : null}
      </div>
    );
  }

  // ---------------- 11. DOC CARD (MOCKUP BERKAS / FORMULIR / STRUK REALISTIS) ----------------
  if (demo.type === 'doc_card') {
    const fields = Array.isArray(demo.fields) && demo.fields.length
      ? demo.fields.slice(0, 4)
      : [{ label: 'Dokumen 1', value: 'Asli & jelas' }, { label: 'Dokumen 2', value: 'Fotokopi' }];
    const rowH = Math.min(82, Math.floor(295 / fields.length));
    const stampProg = easeOutBack(clamp((ratio - 0.68) / 0.25, 0, 1), 2.5);
    const isStruk = demo.docType === 'struk';
    return (
      <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <g transform={`translate(540 ${panelY + panelH / 2}) scale(${enter.toFixed(3)}) translate(-540 ${-(panelY + panelH / 2)})`}>
          {/* Bayangan kertas & badan kertas putih realistis */}
          <rect x={panelX + 54} y={panelY + 18} width={panelW - 84} height={panelH - 12} rx={isStruk ? 8 : 22} fill="rgba(0,0,0,0.22)" />
          <rect x={panelX + 42} y={panelY + 8} width={panelW - 84} height={panelH - 12} rx={isStruk ? 8 : 22} fill="#FFFFFF" stroke={INK} strokeWidth={9} />

          {/* Klip / Header Kop Dokumen */}
          <rect x={panelX + 42} y={panelY + 8} width={panelW - 84} height={86} rx={isStruk ? 8 : 20} fill={isStruk ? '#343A40' : '#1C7ED6'} stroke={INK} strokeWidth={9} />
          <rect x={450} y={panelY - 14} width={180} height={32} rx={12} fill="#ADB5BD" stroke={INK} strokeWidth={6} />
          <text x={540} y={panelY + 66} textAnchor="middle" fontFamily={FONT_STACK} fontSize={38} fill="#FFFFFF">
            {String(demo.title || (isEn ? 'OFFICIAL DOC' : 'BERKAS RESMI')).slice(0, 26)}
          </text>

          {/* Baris Isian Berkas + Stabilo Kuning Animasi */}
          {fields.map((fld, i) => {
            const p = clamp(ratio * fields.length - i, 0, 1);
            const hlW = (panelW - 148) * clamp(p * 1.3, 0, 1);
            const ry = panelY + 122 + i * (rowH + 12);
            return (
              <g key={i}>
                {p > 0.05 && (
                  <rect x={panelX + 74} y={ry + 6} width={hlW} height={rowH - 12} rx={10} fill="#FFF3BF" />
                )}
                <rect x={panelX + 74} y={ry} width={panelW - 148} height={rowH} rx={12} fill="none" stroke="#CED4DA" strokeWidth={4} />
                <circle cx={panelX + 108} cy={ry + rowH / 2} r={16} fill={p > 0.5 ? '#40C057' : '#DEE2E6'} stroke={INK} strokeWidth={4} />
                <text x={panelX + 140} y={ry + rowH / 2 + 10} fontFamily={FONT_STACK} fontSize={30} fill={INK}>
                  {String(fld.label || '').slice(0, 22)}
                </text>
                <text x={panelX + panelW - 94} y={ry + rowH / 2 + 10} textAnchor="end" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize={27} fill="#495057">
                  {String(fld.value || '').slice(0, 22)}
                </text>
              </g>
            );
          })}

          {/* Stempel Merah Berputar di Pojok Kanan Bawah */}
          {demo.stamp && stampProg > 0.05 && (
            <g transform={`translate(${panelX + panelW - 185} ${panelY + panelH - 86}) rotate(-14) scale(${stampProg.toFixed(3)})`}>
              <rect x={-125} y={-40} width={250} height={80} rx={14} fill="rgba(224,49,49,0.12)" stroke="#E03131" strokeWidth={8} />
              <text x={0} y={14} textAnchor="middle" fontFamily={FONT_STACK} fontSize={40} fill="#E03131">{String(demo.stamp).slice(0, 12)}</text>
            </g>
          )}
        </g>
      </svg>
    );
  }

  return null;
};
