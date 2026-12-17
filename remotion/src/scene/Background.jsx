// Latar SVG sederhana bergaris tebal (statis + parallax tipis dari kamera)
import React from 'react';
import { INK } from '../lib/util.js';

const S = 6;
export const FLOOR_Y = 1290;
export const BG_KEYS = ['kamar_kos', 'kantor', 'kelas', 'warung', 'taman', 'dapur', 'polos'];

const Floor = ({ color, plank }) => (
  <g>
    <rect x={-200} y={FLOOR_Y} width={1480} height={900} fill={color} stroke={INK} strokeWidth={S} />
    <rect x={-200} y={FLOOR_Y} width={1480} height={46} fill="rgba(0,0,0,0.08)" />
    {plank && [0, 1, 2, 3].map((i) => (
      <path key={i} d={`M-200 ${FLOOR_Y + 90 + i * 110} L1280 ${FLOOR_Y + 90 + i * 110}`} stroke={plank} strokeWidth={4} opacity={0.65} />
    ))}
  </g>
);

const Wall = ({ color }) => (
  <g>
    <rect x={-200} y={-200} width={1480} height={FLOOR_Y + 200} fill={color} />
    {/* Cahaya jendela miring lembut (sunbeam ala anime/kartun) */}
    <polygon points="180,-200 620,-200 980,1290 420,1290" fill="rgba(255,255,255,0.16)" />
    <rect x={-200} y={FLOOR_Y - 120} width={1480} height={120} fill="rgba(0,0,0,0.05)" />
  </g>
);

const Window = ({ x, y, w, h, sky = '#A5D8FF', curtain }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={sky} stroke={INK} strokeWidth={S} />
    <path d={`M${x + w / 2} ${y} L${x + w / 2} ${y + h} M${x} ${y + h / 2} L${x + w} ${y + h / 2}`} stroke={INK} strokeWidth={S} />
    <ellipse cx={x + w * 0.3} cy={y + h * 0.25} rx={40} ry={18} fill="#fff" stroke={INK} strokeWidth={6} />
    {curtain && (
      <g>
        <path d={`M${x - 40} ${y - 20} L${x + 50} ${y - 20} Q${x + 20} ${y + h / 2} ${x + 40} ${y + h + 30} L${x - 40} ${y + h + 30} Z`} fill={curtain} stroke={INK} strokeWidth={S} strokeLinejoin="round" />
        <path d={`M${x + w + 40} ${y - 20} L${x + w - 50} ${y - 20} Q${x + w - 20} ${y + h / 2} ${x + w - 40} ${y + h + 30} L${x + w + 40} ${y + h + 30} Z`} fill={curtain} stroke={INK} strokeWidth={S} strokeLinejoin="round" />
      </g>
    )}
  </g>
);

const Clock = ({ x, y, frame }) => {
  const a = (frame * 6) % 360;
  return (
    <g>
      <circle cx={x} cy={y} r={58} fill="#fff" stroke={INK} strokeWidth={S} />
      <path d={`M${x} ${y} L${x} ${y - 34}`} stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <path d={`M${x} ${y} L${x + 30 * Math.sin((a * Math.PI) / 180)} ${y - 30 * Math.cos((a * Math.PI) / 180)}`} stroke="#E03131" strokeWidth={5} strokeLinecap="round" />
    </g>
  );
};

const Plant = ({ x }) => (
  <g>
    <path d={`M${x - 40} ${FLOOR_Y - 120} L${x + 40} ${FLOOR_Y - 120} L${x + 30} ${FLOOR_Y} L${x - 30} ${FLOOR_Y} Z`} fill="#E8590C" stroke={INK} strokeWidth={S} strokeLinejoin="round" />
    {[-50, -15, 20, 50].map((dx, i) => (
      <ellipse key={i} cx={x + dx} cy={FLOOR_Y - 190 - (i % 2) * 40} rx={28} ry={70} transform={`rotate(${dx * 0.6} ${x + dx} ${FLOOR_Y - 190})`} fill="#40C057" stroke={INK} strokeWidth={8} />
    ))}
  </g>
);

function KamarKos({ frame, lang = 'id' }) {
  const isEn = lang === 'en';
  return (
    <g>
      <Wall color="#BAC8FF" />
      <Window x={620} y={330} w={300} h={280} curtain="#FCC419" />
      <rect x={110} y={360} width={200} height={260} fill="#fff" stroke={INK} strokeWidth={S} transform="rotate(-4 210 490)" />
      <text x={210} y={470} fontSize={36} fontFamily="Arial Black" textAnchor="middle" fill="#E03131" transform="rotate(-4 210 490)">{isEn ? 'NOTES' : 'SKRIPSI'}</text>
      <text x={210} y={530} fontSize={36} fontFamily="Arial Black" textAnchor="middle" fill={INK} transform="rotate(-4 210 490)">{isEn ? 'CH. 1' : 'BAB 1'}</text>
      <path d={`M-200 ${FLOOR_Y - 230} L380 ${FLOOR_Y - 230} L380 ${FLOOR_Y} L-200 ${FLOOR_Y} Z`} fill="#F783AC" stroke={INK} strokeWidth={S} />
      <rect x={-200} y={FLOOR_Y - 300} width={200} height={80} rx={30} fill="#fff" stroke={INK} strokeWidth={S} />
      <path d="M840 -20 L840 120" stroke={INK} strokeWidth={6} />
      <path d="M790 120 L890 120 L870 180 L810 180 Z" fill="#FFE066" stroke={INK} strokeWidth={8} />
      <Floor color="#D9A066" plank="#B0763A" />
      <Clock x={900} y={760} frame={frame} />
    </g>
  );
}

function Kantor({ frame, lang = 'id', isObjectMode = false }) {
  const isEn = lang === 'en';
  if (isObjectMode) {
    return (
      <g>
        <rect x={-200} y={-200} width={1480} height={2320} fill="#0F172A" />
        <polygon points="180,-200 620,-200 980,1500 420,1500" fill="rgba(56,189,248,0.08)" />
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1={-100 + i * 120} y1={-100} x2={-100 + i * 120} y2={2000} stroke="rgba(148,163,184,0.09)" strokeWidth={3} />
        ))}
      </g>
    );
  }
  return (
    <g>
      <Wall color="#DEE2E6" />
      <rect x={110} y={300} width={560} height={340} fill="#fff" stroke={INK} strokeWidth={S} />
      <path d="M160 560 L260 470 L350 520 L470 380 L600 420" stroke="#1C7ED6" strokeWidth={12} fill="none" strokeLinejoin="round" />
      <path d="M560 400 L600 420 L590 460" stroke="#1C7ED6" strokeWidth={12} fill="none" />
      <text x={390} y={360} fontSize={38} fontFamily="Arial Black" textAnchor="middle" fill="#E03131">{isEn ? 'GOALS!!' : 'TARGET!!'}</text>
      <Clock x={860} y={420} frame={frame} />
      <Plant x={940} />
      <Floor color="#868E96" plank="#717A82" />
    </g>
  );
}

function Kelas({ frame, lang = 'id' }) {
  const isEn = lang === 'en';
  return (
    <g>
      <Wall color="#FFF3BF" />
      <rect x={90} y={280} width={900} height={420} fill="#2B8A3E" stroke="#8B5A2B" strokeWidth={26} />
      <text x={300} y={420} fontSize={64} fontFamily="Comic Sans MS, Arial" fill="#fff">2 + 3 = ?</text>
      <path d="M620 380 Q700 330 780 390 Q850 450 760 520" stroke="#fff" strokeWidth={8} fill="none" />
      <text x={170} y={620} fontSize={40} fontFamily="Comic Sans MS, Arial" fill="#fff">{isEn ? 'HOMEWORK!!' : 'PR besok!!'}</text>
      <Clock x={940} y={150} frame={frame} />
      <Floor color="#C9A27E" plank="#A8805A" />
    </g>
  );
}

function Warung({ lang = 'id' }) {
  const isEn = lang === 'en';
  return (
    <g>
      <rect x={-200} y={-200} width={1480} height={FLOOR_Y + 200} fill="#99E9F2" />
      <rect x={-200} y={260} width={1480} height={FLOOR_Y - 260} fill="#FFE8CC" stroke={INK} strokeWidth={S} />
      {Array.from({ length: 10 }).map((_, i) => (
        <path key={i} d={`M${-200 + i * 160} 180 L${-40 + i * 160} 180 L${-40 + i * 160} 300 Q${-120 + i * 160} 350 ${-200 + i * 160} 300 Z`} fill={i % 2 ? '#fff' : '#E03131'} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      ))}
      <rect x={300} y={60} width={480} height={110} fill="#FCC419" stroke={INK} strokeWidth={S} />
      <text x={540} y={140} fontSize={70} fontFamily="Arial Black" textAnchor="middle" fill={INK}>{isEn ? 'SHOP' : 'WARUNG'}</text>
      {[440, 620, 800].map((y) => (
        <g key={y}>
          <rect x={80} y={y} width={920} height={18} fill="#8B5A2B" stroke={INK} strokeWidth={6} />
          {[0, 1, 2, 3, 4, 5, 6].map((j) => (
            <rect key={j} x={110 + j * 128} y={y - 90} width={70} height={90} rx={12} fill={['#FF922B', '#51CF66', '#339AF0', '#F06595'][(j + y) % 4]} stroke={INK} strokeWidth={6} />
          ))}
        </g>
      ))}
      <Floor color="#ADB5BD" />
    </g>
  );
}

function Taman({ frame }) {
  const cloud = (frame * 0.6) % 1400;
  return (
    <g>
      <rect x={-200} y={-200} width={1480} height={FLOOR_Y + 200} fill="#74C0FC" />
      <circle cx={860} cy={240} r={110} fill="#FFD43B" stroke={INK} strokeWidth={S} />
      <g transform={`translate(${cloud - 300} 0)`}>
        <path d="M100 380 Q120 300 210 320 Q260 260 330 320 Q420 310 410 380 Z" fill="#fff" stroke={INK} strokeWidth={S} strokeLinejoin="round" />
      </g>
      {[[140, 0.9], [960, 1.1]].map(([x, s], i) => (
        <g key={i} transform={`translate(${x} ${FLOOR_Y}) scale(${s})`}>
          <rect x={-30} y={-360} width={60} height={360} fill="#8B5A2B" stroke={INK} strokeWidth={S} />
          <circle cx={0} cy={-430} r={150} fill="#37B24D" stroke={INK} strokeWidth={S} />
        </g>
      ))}
      <path d={`M-200 ${FLOOR_Y - 90} Q300 ${FLOOR_Y - 170} 700 ${FLOOR_Y - 90} Q1000 ${FLOOR_Y - 40} 1280 ${FLOOR_Y - 110} L1280 ${FLOOR_Y} L-200 ${FLOOR_Y} Z`} fill="#69DB7C" stroke={INK} strokeWidth={S} />
      <Floor color="#8CE99A" />
    </g>
  );
}

function Dapur() {
  return (
    <g>
      <Wall color="#FFFFFF" />
      {Array.from({ length: 12 }).map((_, i) => (
        <path key={i} d={`M${-200 + i * 130} 500 L${-200 + i * 130} ${FLOOR_Y - 260}`} stroke="#CED4DA" strokeWidth={5} />
      ))}
      {[600, 730, 860].map((y) => <path key={y} d={`M-200 ${y} L1280 ${y}`} stroke="#CED4DA" strokeWidth={5} />)}
      <rect x={-200} y={170} width={1480} height={300} fill="#63E6BE" stroke={INK} strokeWidth={S} />
      {[0, 1, 2, 3].map((i) => <circle key={i} cx={60 + i * 280} cy={320} r={14} fill={INK} />)}
      <rect x={-200} y={FLOOR_Y - 260} width={1480} height={260} fill="#63E6BE" stroke={INK} strokeWidth={S} />
      <rect x={-200} y={FLOOR_Y - 290} width={1480} height={40} fill="#F1F3F5" stroke={INK} strokeWidth={S} />
      <rect x={760} y={560} width={260} height={440} rx={20} fill="#F8F9FA" stroke={INK} strokeWidth={S} />
      <path d="M760 760 L1020 760 M800 640 L800 720 M800 800 L800 900" stroke={INK} strokeWidth={S} strokeLinecap="round" />
      <Floor color="#FFC9C9" plank="#FFA8A8" />
    </g>
  );
}

function Polos({ frame, color = '#FFD43B' }) {
  const rays = 22;
  const rot = (frame * 1.5) % 360;
  return (
    <g>
      <rect x={-300} y={-300} width={1680} height={2520} fill={color} />
      <g transform={`rotate(${rot} 540 760)`}>
        {Array.from({ length: rays }).map((_, i) => {
          const a1 = (i / rays) * Math.PI * 2;
          const a2 = a1 + Math.PI / rays;
          return (
            <path key={i} d={`M540 760 L${540 + Math.cos(a1) * 2200} ${760 + Math.sin(a1) * 2200} L${540 + Math.cos(a2) * 2200} ${760 + Math.sin(a2) * 2200} Z`} fill="rgba(255,255,255,0.35)" />
          );
        })}
      </g>
    </g>
  );
}

export const Background = ({ bg, frame, theme, lang = 'id', isObjectMode = false }) => {
  const flat = Boolean(theme?.flatVector);
  const paper = Boolean(theme?.paperWash);
  let inner = null;
  switch (bg) {
    case 'kantor': inner = <Kantor frame={frame} lang={lang} isObjectMode={isObjectMode} />; break;
    case 'kelas': inner = <Kelas frame={frame} lang={lang} />; break;
    case 'warung': inner = <Warung lang={lang} />; break;
    case 'taman': inner = <Taman frame={frame} />; break;
    case 'dapur': inner = <Dapur frame={frame} />; break;
    case 'polos': inner = <Polos frame={frame} />; break;
    case 'kamar_kos':
    default: inner = <KamarKos frame={frame} lang={lang} />; break;
  }
  return (
    <g opacity={1}>
      {inner}
      {flat && <rect x={-300} y={-300} width={1680} height={2520} fill="rgba(255,255,255,0.06)" pointerEvents="none" />}
      {paper && <rect x={-300} y={-300} width={1680} height={2520} fill="rgba(255,244,214,0.18)" pointerEvents="none" />}
    </g>
  );
};

export { Polos };
