// Rig Karakter Anime / Kartun 2D Luwes (v5):
// Mendukung 6 bentuk tubuh, 5 bentuk kepala, 6 jenis pakaian, 12 gaya rambut, 8 aksesoris,
// variasi mata & hidung, serta 5 gaya visual 2D yang benar-benar berbeda (Komik, Anime, Kartun Klasik, Flat Kurzgesagt, Storybook).
import React from 'react';
import { clamp, rand } from '../lib/util.js';
import { computeCharacterPhysics, dampedSpring } from '../lib/physics.js';
import { bodyShapeMetrics, resolveTheme } from '../lib/theme.js';
import { getCast } from './cast.js';
import { getMood, getPose } from './presets.js';
import { CharacterHand } from './Hand.jsx';

const DEG = Math.PI / 180;

const Limb = ({ pts, color, width, stroke = 7, ink = '#141414' }) => {
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  return (
    <g>
      {stroke > 0 && (
        <path d={d} stroke={ink} strokeWidth={width + stroke * 2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      )}
      <path d={d} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

function armPoints(side, a1, a2, shoulderX = 86, shoulderY = -342, lenScale = 1) {
  const S = [side * shoulderX, shoulderY];
  const L1 = 104 * lenScale;
  const L2 = 96 * lenScale;
  const E = [S[0] + side * Math.sin(a1 * DEG) * L1, S[1] + Math.cos(a1 * DEG) * L1];
  const Hd = [E[0] + side * Math.sin(a2 * DEG) * L2, E[1] + Math.cos(a2 * DEG) * L2];
  return { S, E, H: Hd, dir: [side * Math.sin(a2 * DEG), Math.cos(a2 * DEG)] };
}

function legPoints(hipX, hipAngleDeg, kneeBendDeg, facing, legStretch = 1) {
  const H = [hipX, -172];
  const L1 = 80 * legStretch;
  const L2 = 80 * legStretch;
  const a1 = hipAngleDeg * DEG;
  const K = [H[0] + Math.sin(a1) * L1, H[1] + Math.cos(a1) * L1];
  const a2 = (hipAngleDeg - facing * kneeBendDeg) * DEG;
  const F = [K[0] + Math.sin(a2) * L2, K[1] + Math.cos(a2) * L2];
  return { H, K, F };
}

const Shoe = ({ x, y, facing, color, stroke, ink }) => {
  const dir = facing >= 0 ? 1 : -1;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${dir} 1)`}>
      <path d="M-28 -10 L18 -10 Q48 -10 54 12 L-30 12 Q-34 0 -28 -10 Z" fill={color} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
      <path d="M-30 8 L54 8 Q54 16 46 16 L-26 16 Q-32 16 -30 8 Z" fill="#F8F9FA" stroke={ink} strokeWidth={stroke * 0.75} strokeLinejoin="round" />
    </g>
  );
};

// ---------------- MATA ANIME / KARTUN BER-IRIS, HIGHLIGHT & BENTUK ----------------
const Eye = ({ cx, cy, rxScale = 1, kind, eyeShape = 'round', lookX, lookY, skin, side, frame, eyeStyle, irisColor, featInk, featStroke }) => {
  const white = '#FFFFFF';
  let shapeRx = 1.0;
  let shapeRy = 1.0;
  if (eyeShape === 'almond') { shapeRx = 1.08; shapeRy = 0.84; }
  else if (eyeShape === 'wide') { shapeRx = 1.15; shapeRy = 1.15; }
  else if (eyeShape === 'sharp') { shapeRx = 1.12; shapeRy = 0.76; }
  else if (eyeShape === 'droopy') { shapeRx = 0.96; shapeRy = 0.92; }

  const rx = (eyeStyle === 'anime' ? 27 : 25) * rxScale * shapeRx;
  const ry = (eyeStyle === 'anime' ? 32 : 28) * shapeRy;
  const droopyRot = eyeShape === 'droopy' ? side * 8 : (eyeShape === 'sharp' ? -side * 7 : 0);

  switch (kind) {
    case 'kedip':
      return <path d={`M${cx - rx} ${cy + 4} Q${cx} ${cy + 16} ${cx + rx} ${cy + 4}`} stroke={featInk} strokeWidth={featStroke * 1.15} fill="none" strokeLinecap="round" />;
    case 'melotot':
      return (
        <g>
          <ellipse cx={cx} cy={cy - 2} rx={rx * 1.28} ry={ry * 1.25} fill={white} stroke={featInk} strokeWidth={featStroke} />
          <circle cx={cx + lookX * 0.55} cy={cy - 1 + lookY * 0.55} r={7} fill={featInk} />
        </g>
      );
    case 'sipit':
      return (
        <g>
          <path d={`M${cx - rx} ${cy} Q${cx} ${cy + ry * 0.9} ${cx + rx} ${cy} Z`} fill={white} stroke={featInk} strokeWidth={featStroke * 0.85} strokeLinejoin="round" />
          <circle cx={cx + lookX} cy={cy + 8 + lookY * 0.35} r={8.5} fill={featInk} />
          <path d={`M${cx - rx - 4} ${cy + (side < 0 ? 2 : -2)} L${cx + rx + 4} ${cy + (side < 0 ? -2 : 2)}`} stroke={featInk} strokeWidth={featStroke * 1.2} strokeLinecap="round" />
        </g>
      );
    case 'datar':
      return (
        <g>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry * 0.95} fill={white} stroke={featInk} strokeWidth={featStroke * 0.85} />
          <circle cx={cx + lookX * 0.5} cy={cy + 9 + lookY * 0.3} r={10} fill={irisColor} stroke={featInk} strokeWidth={3} />
          <circle cx={cx + lookX * 0.5} cy={cy + 9 + lookY * 0.3} r={5} fill={featInk} />
          <rect x={cx - rx - 4} y={cy - ry - 4} width={(rx + 4) * 2} height={ry + 4} fill={skin} />
          <path d={`M${cx - rx - 3} ${cy} L${cx + rx + 3} ${cy}`} stroke={featInk} strokeWidth={featStroke * 1.2} strokeLinecap="round" />
        </g>
      );
    case 'nangis': {
      const flow = 34 + ((frame * 5) % 52);
      return (
        <g>
          <path d={`M${cx - rx} ${cy + 6} Q${cx} ${cy - 12} ${cx + rx} ${cy + 6}`} stroke={featInk} strokeWidth={featStroke * 1.1} fill="none" strokeLinecap="round" />
          <path d={`M${cx - 8} ${cy + 12} L${cx + 8} ${cy + 12} L${cx + 11} ${cy + 12 + flow} Q${cx} ${cy + 20 + flow} ${cx - 11} ${cy + 12 + flow} Z`} fill="#74C0FC" stroke={featInk} strokeWidth={4} strokeLinejoin="round" />
        </g>
      );
    }
    case 'ngakak':
      return side < 0
        ? <path d={`M${cx - rx * 0.75} ${cy - 14} L${cx + rx * 0.75} ${cy} L${cx - rx * 0.75} ${cy + 14}`} stroke={featInk} strokeWidth={featStroke * 1.1} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        : <path d={`M${cx + rx * 0.75} ${cy - 14} L${cx - rx * 0.75} ${cy} L${cx + rx * 0.75} ${cy + 14}`} stroke={featInk} strokeWidth={featStroke * 1.1} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
    case 'normal':
    default:
      return (
        <g transform={droopyRot ? `rotate(${droopyRot} ${cx} ${cy})` : undefined}>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={white} stroke={featInk} strokeWidth={featStroke * 0.8} />
          <ellipse cx={cx + lookX} cy={cy + 3 + lookY} rx={rx * 0.56} ry={ry * 0.62} fill={irisColor} />
          <ellipse cx={cx + lookX} cy={cy + 4 + lookY} rx={rx * 0.30} ry={ry * 0.36} fill={featInk} />
          <circle cx={cx + lookX - 4} cy={cy - 6 + lookY} r={eyeStyle === 'anime' ? 6.5 : 5} fill={white} />
          <circle cx={cx + lookX + 6} cy={cy + 9 + lookY} r={3} fill={white} opacity={0.85} />
          <path d={`M${cx - rx - 3} ${cy - ry * 0.25} Q${cx} ${cy - ry * 1.25} ${cx + rx + 3} ${cy - ry * 0.2}`} stroke={featInk} strokeWidth={featStroke * 1.25} fill="none" strokeLinecap="round" />
        </g>
      );
  }
};

const BROW_TABLE = {
  normal: [-2, -6],
  naik: [-14, -14],
  tinggi: [-24, -22],
  marah: [12, -10],
  sedih: [-14, 6],
  datar: [4, 4],
  curiga: null,
  bingung: null
};
const Brow = ({ bx, by, side, kind, featInk, featStroke }) => {
  let pair = BROW_TABLE[kind];
  if (kind === 'curiga') pair = side < 0 ? [6, 6] : [-16, -10];
  if (kind === 'bingung') pair = side < 0 ? [-14, -6] : [4, 4];
  if (!pair) pair = BROW_TABLE.normal;
  const inner = [bx - side * 20, by + pair[0]];
  const outer = [bx + side * 22, by + pair[1]];
  return <path d={`M${inner[0]} ${inner[1]} Q${bx} ${by + (pair[0] + pair[1]) / 2 - 4} ${outer[0]} ${outer[1]}`} stroke={featInk} strokeWidth={featStroke * 1.25} fill="none" strokeLinecap="round" />;
};

const Nose = ({ facing, noseStyle = 'line', skin, featInk, featStroke }) => {
  const nx = facing * 14;
  if (noseStyle === 'button') {
    return <circle cx={nx + facing * 4} cy={18} r={7.5} fill={skin} stroke={featInk} strokeWidth={featStroke * 0.65} />;
  }
  if (noseStyle === 'round') {
    return <ellipse cx={nx + facing * 4} cy={18} rx={11} ry={9} fill="rgba(224,110,90,0.28)" stroke={featInk} strokeWidth={featStroke * 0.65} />;
  }
  if (noseStyle === 'pointed') {
    return <path d={`M${nx - facing * 2} 6 L${nx + facing * 16} 22 L${nx} 27`} fill={skin} stroke={featInk} strokeWidth={featStroke * 0.7} strokeLinejoin="round" strokeLinecap="round" />;
  }
  return <path d={`M${nx} 10 Q${nx + facing * 10} 22 ${nx - facing * 2} 28`} stroke={featInk} strokeWidth={featStroke * 0.7} fill="none" strokeLinecap="round" />;
};

const DARK = '#6B1A1A';
const TONGUE = '#FF6B6B';
const Mouth = ({ shape, featInk, featStroke }) => {
  const sw = featStroke * 0.85;
  switch (shape) {
    case 'kecil':
      return <ellipse cx={0} cy={0} rx={15} ry={10} fill={DARK} stroke={featInk} strokeWidth={sw} />;
    case 'sedang':
      return (
        <g>
          <path d="M-26 -6 Q0 -12 26 -6 Q23 24 0 27 Q-23 24 -26 -6 Z" fill={DARK} stroke={featInk} strokeWidth={sw} strokeLinejoin="round" />
          <ellipse cx={0} cy={16} rx={13} ry={7} fill={TONGUE} />
        </g>
      );
    case 'lebar':
      return (
        <g>
          <path d="M-38 -10 Q0 -16 38 -10 Q33 48 0 50 Q-33 48 -38 -10 Z" fill={DARK} stroke={featInk} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M-30 -8 Q0 -13 30 -8 L28 3 Q0 0 -28 3 Z" fill="#FFFFFF" />
          <ellipse cx={0} cy={34} rx={19} ry={10} fill={TONGUE} />
        </g>
      );
    case 'O':
      return (
        <g>
          <ellipse cx={0} cy={6} rx={18} ry={24} fill={DARK} stroke={featInk} strokeWidth={sw} />
          <ellipse cx={0} cy={20} rx={9} ry={5} fill={TONGUE} />
        </g>
      );
    case 'nyengir':
      return (
        <g>
          <path d="M-40 -8 Q0 4 40 -8 Q32 30 0 32 Q-32 30 -40 -8 Z" fill="#FFFFFF" stroke={featInk} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M-34 6 Q0 16 34 6" stroke={featInk} strokeWidth={3.5} fill="none" />
        </g>
      );
    case 'cemberut':
      return <path d="M-24 12 Q0 -10 24 12" stroke={featInk} strokeWidth={featStroke} fill="none" strokeLinecap="round" />;
    case 'tutup':
    default:
      return <path d="M-24 0 Q0 10 24 -2" stroke={featInk} strokeWidth={featStroke} fill="none" strokeLinecap="round" />;
  }
};

export function mouthFromLevel(level, moodKey, frame) {
  const mood = getMood(moodKey);
  if (level <= 0) return mood.idleMouth === 'lebar' ? 'nyengir' : mood.idleMouth;
  if (level === 1) return moodKey === 'senang' || moodKey === 'ngakak' ? 'nyengir' : 'kecil';
  if (level === 2) return Math.floor(frame / 3) % 4 === 0 ? 'O' : 'sedang';
  return moodKey === 'kaget_melotot' && frame % 6 < 2 ? 'O' : 'lebar';
}

function getJawPath(headShape = 'round', jawStyle = 'cartoon') {
  if (headShape === 'square') {
    return 'M-126 -42 C-130 -142 130 -142 126 -42 L120 74 Q114 116 0 118 Q-114 116 -120 74 Z';
  }
  if (headShape === 'oval') {
    return 'M-116 -36 C-122 -148 122 -148 116 -36 C112 62 56 126 0 128 C-56 126 -112 62 -116 -36 Z';
  }
  if (headShape === 'heart' || jawStyle === 'anime') {
    return 'M-126 -38 C-132 -142 132 -142 126 -38 C118 46 56 118 0 124 C-56 118 -118 46 -126 -38 Z';
  }
  if (headShape === 'pear') {
    return 'M-114 -42 C-118 -142 118 -142 114 -42 C134 38 122 116 0 120 C-122 116 -134 38 -114 -42 Z';
  }
  // round
  return 'M-132 -28 C-138 -140 138 -140 132 -28 C128 60 70 118 0 122 C-70 118 -128 60 -132 -28 Z';
}

function spikyHairPath() {
  const pts = [];
  const n = 8;
  for (let i = 0; i <= n * 2; i++) {
    const t = i / (n * 2);
    const ang = Math.PI + t * Math.PI;
    const r = i % 2 === 0 ? 128 : 174;
    pts.push([Math.cos(ang) * r, Math.sin(ang) * r * 0.92 - 14]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) d += ` L${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}`;
  d += ' Q128 -52 94 -68 Q0 -34 -94 -68 Q-128 -52 -128 -10 Z';
  return d;
}
const SPIKY = spikyHairPath();

const HairBack = ({ style, hair, detail, facing, hairLag = 0, stroke, ink }) => {
  const backSide = -facing;
  if (style === 'kuncir') {
    return (
      <g transform={`rotate(${(hairLag * 1.05).toFixed(1)} ${backSide * 116} -76)`}>
        <ellipse cx={backSide * 144} cy={-30} rx={44} ry={84} fill={hair} stroke={ink} strokeWidth={stroke} transform={`rotate(${backSide * -24} ${backSide * 144} -30)`} />
        <circle cx={backSide * 118} cy={-76} r={16} fill={detail} stroke={ink} strokeWidth={stroke * 0.7} />
      </g>
    );
  }
  if (style === 'cepol') {
    return (
      <g transform={`translate(${(hairLag * 0.35).toFixed(1)} 0)`}>
        <circle cx={-facing * 18} cy={-148} r={46} fill={hair} stroke={ink} strokeWidth={stroke} />
        <rect x={-facing * 18 - 32} y={-118} width={64} height={15} rx={7} fill={detail} stroke={ink} strokeWidth={stroke * 0.7} />
      </g>
    );
  }
  if (style === 'bob') {
    return <path d="M-142 84 Q-154 -138 0 -144 Q154 -138 142 84 Q96 102 80 54 L-80 54 Q-96 102 -142 84 Z" fill={hair} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />;
  }
  if (style === 'poni_panjang') {
    return <path d="M-148 118 Q-160 -138 0 -148 Q160 -138 148 118 Q106 138 78 96 L-78 96 Q-106 138 -148 118 Z" fill={hair} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />;
  }
  if (style === 'hijab') {
    return <path d="M-150 132 Q-162 -148 0 -154 Q162 -148 150 132 Q0 162 -150 132 Z" fill={detail} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />;
  }
  return null;
};

const HairFront = ({ style, hair, detail, facing, hairLag = 0, stroke, ink, highlight }) => {
  const sheen = highlight && style !== 'topi' && style !== 'peci' && style !== 'hijab' ? (
    <path d="M-64 -102 Q0 -120 66 -98" stroke="rgba(255,255,255,0.28)" strokeWidth={11} fill="none" strokeLinecap="round" />
  ) : null;
  switch (style) {
    case 'jabrik':
      return <g><path d={SPIKY} fill={hair} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />{sheen}</g>;
    case 'kribo':
      return (
        <g>
          {[-108, -74, -28, 28, 74, 108].map((cx, i) => (
            <circle key={i} cx={cx} cy={-86 - (i === 2 || i === 3 ? 38 : (i === 1 || i === 4 ? 22 : -10))} r={48} fill={hair} stroke={ink} strokeWidth={stroke} />
          ))}
        </g>
      );
    case 'belah_tengah':
      return (
        <g>
          <path d="M-134 10 Q-144 -142 0 -144 Q144 -142 134 10 Q100 -58 14 -88 Q2 -48 -12 -88 Q-100 -58 -134 10 Z" fill={hair} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
          {sheen}
        </g>
      );
    case 'undercut':
      return (
        <g>
          <path d="M-126 -16 Q-128 -146 0 -150 Q128 -146 126 -16 Q98 -64 46 -72 Q-42 -84 -126 -16 Z" fill={hair} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
          {sheen}
        </g>
      );
    case 'mohawk_lucu':
      return (
        <g>
          <path d="M-36 -74 Q-44 -188 0 -196 Q44 -188 36 -74 Z" fill={hair} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
          {sheen}
        </g>
      );
    case 'poni_panjang':
      return (
        <g>
          <path d="M-138 14 Q-144 -144 0 -146 Q144 -144 138 14 L106 -52 Q40 -42 0 -64 Q-40 -42 -106 -52 Z" fill={hair} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
          {sheen}
        </g>
      );
    case 'hijab':
      return (
        <g>
          <path d="M-134 38 Q-148 -144 0 -148 Q148 -144 134 38 Q122 -56 70 -78 Q0 -96 -70 -78 Q-122 -56 -134 38 Z" fill={detail} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
          <path d="M-112 72 Q0 128 112 72 L126 122 Q0 162 -126 122 Z" fill={detail} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
        </g>
      );
    case 'topi':
      return (
        <g transform={`rotate(${(hairLag * 0.35).toFixed(1)} 0 -76)`}>
          <path d="M-132 -28 Q-132 -148 0 -148 Q132 -148 132 -28 Z" fill={detail} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
          <path d={facing > 0 ? 'M-134 -32 Q24 -44 184 -18 Q144 4 -134 -20 Z' : 'M134 -32 Q-24 -44 -184 -18 Q-144 4 134 -20 Z'} fill={detail} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
          <circle cx={0} cy={-150} r={12} fill="#fff" stroke={ink} strokeWidth={stroke * 0.7} />
        </g>
      );
    case 'peci':
      return (
        <g>
          <path d="M-126 -34 Q-126 -90 0 -90 Q126 -90 126 -34 Z" fill={hair} stroke={ink} strokeWidth={stroke} />
          <path d="M-116 -52 L-102 -150 Q0 -162 102 -150 L116 -52 Q0 -42 -116 -52 Z" fill="#212529" stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
        </g>
      );
    case 'bob':
    case 'cepol':
    case 'kuncir':
    default:
      return (
        <g>
          <path d="M-134 8 Q-144 -140 0 -142 Q144 -140 134 8 Q122 -58 58 -82 Q16 -50 -24 -86 Q-102 -74 -134 8 Z" fill={hair} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
          {sheen}
        </g>
      );
  }
};

const ShirtPattern = ({ pattern, detail, stroke, ink }) => {
  const sw = stroke > 0 ? stroke * 0.7 : 0;
  switch (pattern) {
    case 'garis':
      return <path d="M-22 -308 L22 -308 L26 -170 L-26 -170 Z" fill={detail} stroke={ink} strokeWidth={sw} />;
    case 'hati':
      return <path d="M0 -256 C-26 -292 -62 -256 0 -212 C62 -256 26 -292 0 -256 Z" fill={detail} stroke={ink} strokeWidth={sw} />;
    case 'bintang':
      return <polygon points="0,-292 12,-262 44,-260 18,-240 28,-208 0,-228 -28,-208 -18,-240 -44,-260 -12,-262" fill={detail} stroke={ink} strokeWidth={sw} strokeLinejoin="round" />;
    case 'saku':
      return <path d="M26 -290 L76 -290 L76 -246 Q51 -230 26 -246 Z" fill={detail} stroke={ink} strokeWidth={sw} strokeLinejoin="round" />;
    case 'dasi':
      return (
        <g>
          <polygon points="-20,-356 20,-356 10,-326 -10,-326" fill={detail} stroke={ink} strokeWidth={sw} />
          <polygon points="-10,-326 10,-326 18,-228 0,-200 -18,-228" fill={detail} stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
        </g>
      );
    case 'polos':
    default:
      return null;
  }
};

const OutfitOverlay = ({ outfitType, sw, ww, shirt, shirtDetail, pants, stroke, ink }) => {
  if (outfitType === 'hoodie') {
    return (
      <g>
        <path d={`M-${sw * 0.55} -362 Q0 -392 ${sw * 0.55} -362 Q${sw * 0.72} -332 ${sw * 0.45} -324 Q0 -344 -${sw * 0.45} -324 Q-${sw * 0.72} -332 -${sw * 0.55} -362 Z`} fill={shirtDetail} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
        <line x1={-16} y1={-330} x2={-18} y2={-266} stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" />
        <line x1={16} y1={-330} x2={18} y2={-266} stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" />
        <path d={`M-${ww * 0.52} -218 L${ww * 0.52} -218 L${ww * 0.62} -170 L-${ww * 0.62} -170 Z`} fill={shirtDetail} stroke={ink} strokeWidth={stroke * 0.8} strokeLinejoin="round" />
      </g>
    );
  }
  if (outfitType === 'collar_shirt') {
    return (
      <g>
        <polygon points="-44,-364 -6,-324 -30,-312" fill="#FFFFFF" stroke={ink} strokeWidth={stroke * 0.75} strokeLinejoin="round" />
        <polygon points="44,-364 6,-324 30,-312" fill="#FFFFFF" stroke={ink} strokeWidth={stroke * 0.75} strokeLinejoin="round" />
        <circle cx={0} cy={-292} r={5} fill="#FFFFFF" stroke={ink} strokeWidth={2.5} />
        <circle cx={0} cy={-250} r={5} fill="#FFFFFF" stroke={ink} strokeWidth={2.5} />
        <circle cx={0} cy={-208} r={5} fill="#FFFFFF" stroke={ink} strokeWidth={2.5} />
      </g>
    );
  }
  if (outfitType === 'overalls') {
    return (
      <g>
        <rect x={-ww * 0.54} y={-278} width={ww * 1.08} height={116} rx={14} fill={pants} stroke={ink} strokeWidth={stroke} />
        <rect x={-ww * 0.52} y={-358} width={22} height={90} fill={pants} stroke={ink} strokeWidth={stroke * 0.75} />
        <rect x={ww * 0.52 - 22} y={-358} width={22} height={90} fill={pants} stroke={ink} strokeWidth={stroke * 0.75} />
        <circle cx={-ww * 0.52 + 11} cy={-272} r={7} fill="#FFD43B" stroke={ink} strokeWidth={3} />
        <circle cx={ww * 0.52 - 11} cy={-272} r={7} fill="#FFD43B" stroke={ink} strokeWidth={3} />
      </g>
    );
  }
  if (outfitType === 'dress') {
    return (
      <g>
        <path d={`M-${ww * 0.85} -224 L${ww * 0.85} -224 L${ww * 1.24} -112 Q0 -96 -${ww * 1.24} -112 Z`} fill={shirt} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
        <rect x={-ww * 0.88} y={-232} width={ww * 1.76} height={18} rx={8} fill={shirtDetail} stroke={ink} strokeWidth={stroke * 0.7} />
      </g>
    );
  }
  if (outfitType === 'vest_jacket') {
    return (
      <g>
        <path d={`M-${sw} -358 L-18 -358 L-26 -164 L-${ww} -164 Z`} fill={shirtDetail} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
        <path d={`M${sw} -358 L18 -358 L26 -164 L${ww} -164 Z`} fill={shirtDetail} stroke={ink} strokeWidth={stroke} strokeLinejoin="round" />
      </g>
    );
  }
  return null;
};

const FaceAccessory = ({ accessory, detail, facing, stroke, featInk, eyeFrontX, eyeBackX }) => {
  const sw = Math.max(4.5, stroke * 0.9);
  if (accessory === 'kacamata') {
    return (
      <g>
        <rect x={eyeBackX - 36} y={-40} width={72} height={58} rx={12} fill="rgba(255,255,255,0.22)" stroke={featInk} strokeWidth={sw} />
        <rect x={eyeFrontX - 38} y={-40} width={76} height={58} rx={12} fill="rgba(255,255,255,0.22)" stroke={featInk} strokeWidth={sw} />
        <path d={`M${Math.min(eyeBackX, eyeFrontX) + 36} -12 L${Math.max(eyeBackX, eyeFrontX) - 36} -12`} stroke={featInk} strokeWidth={sw} />
      </g>
    );
  }
  if (accessory === 'kacamata_bulat') {
    return (
      <g>
        <circle cx={eyeBackX} cy={-8} r={34} fill="rgba(255,255,255,0.22)" stroke={featInk} strokeWidth={sw} />
        <circle cx={eyeFrontX} cy={-8} r={36} fill="rgba(255,255,255,0.22)" stroke={featInk} strokeWidth={sw} />
        <path d={`M${Math.min(eyeBackX, eyeFrontX) + 34} -8 L${Math.max(eyeBackX, eyeFrontX) - 34} -8`} stroke={featInk} strokeWidth={sw} />
      </g>
    );
  }
  if (accessory === 'headphone') {
    return (
      <g>
        <path d="M-132 -12 C-140 -174 140 -174 132 -12" fill="none" stroke={detail} strokeWidth={16} strokeLinecap="round" />
        <ellipse cx={-facing * 128} cy={0} rx={26} ry={40} fill={detail} stroke={featInk} strokeWidth={sw * 0.85} />
        <ellipse cx={facing * 122} cy={0} rx={16} ry={34} fill={detail} stroke={featInk} strokeWidth={sw * 0.85} />
      </g>
    );
  }
  if (accessory === 'kumis') {
    return <path d={`M${facing * 10 - 44} 44 Q${facing * 10 - 20} 24 ${facing * 10} 38 Q${facing * 10 + 20} 24 ${facing * 10 + 44} 44 Q${facing * 10 + 20} 52 ${facing * 10} 44 Q${facing * 10 - 20} 52 ${facing * 10 - 44} 44 Z`} fill={featInk} />;
  }
  if (accessory === 'pita') {
    const px = -facing * 76;
    return (
      <g transform={`translate(${px} -106) rotate(${-facing * 18})`}>
        <polygon points="-32,-18 0,0 -32,18" fill={detail} stroke={featInk} strokeWidth={sw * 0.8} strokeLinejoin="round" />
        <polygon points="32,-18 0,0 32,18" fill={detail} stroke={featInk} strokeWidth={sw * 0.8} strokeLinejoin="round" />
        <circle cx={0} cy={0} r={10} fill={detail} stroke={featInk} strokeWidth={sw * 0.8} />
      </g>
    );
  }
  return null;
};

export const Character = ({
  castId,
  member,
  x,
  y,
  scale = 1,
  facing = 1,
  mood = 'normal',
  prevPose = 'diam',
  pose = 'diam',
  poseT = 1,
  action = 'idle_alive',
  tLine = 0,
  tAudio = 0,
  talkLevel = 0,
  fingerCount = 0,
  lookAtDemo = false,
  maxJump = 110,
  theme: themeProp,
  frame = 0,
  seed = 1,
  hop = 0
}) => {
  const c = getCast(member || castId);
  const m = getMood(mood);
  const th = themeProp || resolveTheme('komik_2d', 'teens');
  const st = th.stroke;
  const ink = th.inkColor || '#141414';
  const featInk = th.flatVector ? '#141414' : ink;
  const featStroke = th.flatVector ? 5.2 : st;
  const bm = bodyShapeMetrics(c.bodyType, c.ageGroup);

  const phys = computeCharacterPhysics({ action, tLine, tAudio, talkLevel, facing, seed, maxJump });

  // Kedip alami 30fps
  const blinkPeriod = 78 + Math.floor(rand(seed) * 42);
  const blinkPhase = (Math.floor(frame) + Math.floor(rand(seed + 7) * blinkPeriod)) % blinkPeriod;
  const blinking = blinkPhase < 4 && ['normal', 'melotot', 'sipit', 'datar'].includes(m.eyes);
  const eyeKind = blinking ? 'kedip' : m.eyes;

  const nod = talkLevel > 0 ? Math.sin(frame * 0.34 + seed) * (1.6 + talkLevel * 0.85) : Math.sin(frame * 0.055 + seed) * 0.7;
  const tilt = (m.tilt || 0) * facing + nod + phys.headLagDeg;

  const effectivePose = fingerCount > 0 ? 'angkat_tangan' : pose;
  const kShoulder = poseT >= 1 ? 1 : dampedSpring(tLine, 0.30, 0.24);
  const kElbow = poseT >= 1 ? 1 : dampedSpring(tLine - 2, 0.28, 0.22);
  const P0 = getPose(prevPose);
  const P1 = getPose(effectivePose);
  let front = [
    P0.front[0] + (P1.front[0] - P0.front[0]) * kShoulder + phys.armSwing,
    P0.front[1] + (P1.front[1] - P0.front[1]) * kElbow + phys.armSwing * 0.6
  ];
  let back = [
    P0.back[0] + (P1.back[0] - P0.back[0]) * kShoulder - phys.armSwing * 0.85,
    P0.back[1] + (P1.back[1] - P0.back[1]) * kElbow - phys.armSwing * 0.5
  ];
  if (P1.wave === 'front' && fingerCount === 0) front = [front[0], front[1] + Math.sin(frame * 0.40) * 18];
  if (effectivePose === 'pegang_kepala' || mood === 'panik') {
    front = [front[0] + Math.sin(frame * 0.72) * 3, front[1]];
  }

  const sw = bm.shoulderW;
  const ww = bm.waistW;
  const armF = armPoints(facing, front[0], front[1], sw + 2, -342, bm.ageScale);
  const armB = armPoints(-facing, back[0], back[1], sw + 2, -342, bm.ageScale);
  const legHipX = Math.max(30, ww * 0.35);
  const lL = legPoints(-legHipX, phys.legL.hip, phys.legL.knee, facing, bm.bodyStretchY);
  const lR = legPoints(legHipX, phys.legR.hip, phys.legR.knee, facing, bm.bodyStretchY);

  const eyeFrontX = facing * 50;
  const eyeBackX = -facing * 32;
  const lookX = lookAtDemo ? facing * 3 : facing * 6;
  const lookY = lookAtDemo ? -10 : 0;

  const frontHandMode = P1.point === 'front' && poseT > 0.5 ? 'nunjuk' : (P1.wave === 'front' ? 'dadah' : 'diam');
  const headY = -510;
  const shadowScale = clamp(1 + phys.dy / 220, 0.58, 1.10);
  const irisColor = c.irisColor || (c.gender === 'female' ? '#5C3A21' : '#2B2D42');
  const jawPath = getJawPath(c.headShape, th.jawStyle);
  const headTotalScale = th.headScale * bm.ageHeadBoost;
  const handSkin = th.cartoonGloves ? '#FFFDF7' : c.skin;

  const elMult = th.elasticity || 1.0;
  const syFinal = (1 + (phys.scaleY - 1) * elMult) * th.bodyScaleY * bm.totalHeightScale;
  const sxFinal = (1 + (phys.scaleX - 1) * elMult) * bm.scaleX;

  return (
    <g transform={`translate(${(x + phys.dx).toFixed(1)} ${(y - hop).toFixed(1)}) scale(${scale.toFixed(4)})`}>
      <ellipse cx={0} cy={8} rx={(128 * bm.scaleX * shadowScale).toFixed(1)} ry={(20 * shadowScale).toFixed(1)} fill="rgba(0,0,0,0.16)" />

      <g transform={`translate(0 ${phys.dy.toFixed(1)}) scale(${sxFinal.toFixed(4)} ${syFinal.toFixed(4)})`}>
        <Limb pts={[lL.H, lL.K, lL.F]} color={c.pants} width={bm.legW} stroke={st} ink={ink} />
        <Limb pts={[lR.H, lR.K, lR.F]} color={c.pants} width={bm.legW} stroke={st} ink={ink} />
        <Shoe x={lL.F[0]} y={lL.F[1] + 4} facing={facing} color={c.shoes} stroke={st} ink={ink} />
        <Shoe x={lR.F[0]} y={lR.F[1] + 4} facing={facing} color={c.shoes} stroke={st} ink={ink} />

        <g transform={`translate(0 -165) rotate(${phys.leanDeg.toFixed(2)}) translate(0 ${(165 + phys.breath * 0.4).toFixed(1)})`}>
          <Limb pts={[armB.S, armB.E, armB.H]} color={c.shirt} width={bm.limbW} stroke={st} ink={ink} />
          <CharacterHand x={armB.H[0]} y={armB.H[1]} skin={handSkin} dir={armB.dir} mode="diam" facing={-facing} />

          {/* Badan kontur adaptif per bodyType */}
          <path
            d={`M-${sw} -358 Q0 -372 ${sw} -358 Q${sw + 20} -344 ${sw + 16} -296 L${ww} -164 Q0 -148 -${ww} -164 L-${sw + 16} -296 Q-${sw + 20} -344 -${sw} -358 Z`}
            fill={c.shirt}
            stroke={ink}
            strokeWidth={st}
            strokeLinejoin="round"
          />
          <path
            d={facing > 0
              ? `M-${sw} -358 Q-${sw * 0.64} -358 -${sw * 0.56} -296 L-${ww * 0.54} -160 Q-${ww * 0.8} -160 -${ww} -164 L-${sw + 16} -296 Q-${sw + 20} -344 -${sw} -358 Z`
              : `M${sw} -358 Q${sw * 0.64} -358 ${sw * 0.56} -296 L${ww * 0.54} -160 Q${ww * 0.8} -160 ${ww} -164 L${sw + 16} -296 Q${sw + 20} -344 ${sw} -358 Z`}
            fill={`rgba(0,0,0,${th.celShadeOpacity})`}
          />

          <path d="M-36 -362 Q0 -336 36 -362" fill="none" stroke={ink} strokeWidth={st * 0.8} strokeLinecap="round" />
          <ShirtPattern pattern={c.accessory === 'dasi' ? 'dasi' : c.shirtPattern} detail={c.shirtDetail} stroke={st} ink={ink} />
          <OutfitOverlay outfitType={c.outfitType} sw={sw} ww={ww} shirt={c.shirt} shirtDetail={c.shirtDetail} pants={c.pants} stroke={st} ink={ink} />

          {c.accessory === 'kalung' && (
            <path d="M-44 -354 Q0 -318 44 -354" fill="none" stroke="#FFD43B" strokeWidth={8} strokeLinecap="round" />
          )}

          {/* Leher */}
          <rect x={-26} y={-416} width={52} height={64} rx={16} fill={c.skin} stroke={ink} strokeWidth={st} />
          <path d="M-24 -404 Q0 -382 24 -404 L24 -416 L-24 -416 Z" fill={`rgba(0,0,0,${th.celShadeOpacity * 1.15})`} />

          {/* Kepala dengan bentuk kontur unik per headShape */}
          <g transform={`translate(0 ${(headY + phys.breath * 0.3).toFixed(1)}) rotate(${tilt.toFixed(2)}) scale(${headTotalScale.toFixed(3)})`}>
            <HairBack style={c.hairStyle} hair={c.hair} detail={c.shirtDetail} facing={facing} hairLag={phys.hairLag} stroke={st} ink={ink} />
            <ellipse cx={-facing * 126} cy={8} rx={24} ry={30} fill={c.skin} stroke={ink} strokeWidth={st} />
            <path d={`M${-facing * 126} -4 Q${-facing * 134} 8 ${-facing * 124} 18`} stroke={featInk} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.45} />
            <ellipse cx={facing * 122} cy={10} rx={13} ry={22} fill={c.skin} stroke={ink} strokeWidth={st * 0.85} />

            <path d={jawPath} fill={c.skin} stroke={ink} strokeWidth={st} strokeLinejoin="round" />
            <path
              d={facing > 0
                ? 'M-126 -30 C-128 50 -74 114 -12 122 C-58 102 -96 42 -96 -30 Z'
                : 'M126 -30 C128 50 74 114 12 122 C58 102 96 42 96 -30 Z'}
              fill={`rgba(0,0,0,${th.celShadeOpacity * 0.65})`}
            />

            <HairFront style={c.hairStyle} hair={c.hair} detail={c.shirtDetail} facing={facing} hairLag={phys.hairLag} stroke={st} ink={ink} highlight={th.hairHighlight} />

            {(m.blush || th.alwaysBlush) && (
              <g opacity={0.48}>
                <ellipse cx={eyeBackX - facing * 12} cy={38} rx={22} ry={11} fill="#FF8787" />
                <ellipse cx={eyeFrontX + facing * 12} cy={38} rx={22} ry={11} fill="#FF8787" />
              </g>
            )}

            <Brow bx={eyeBackX} by={-56 - (m.eyes === 'melotot' ? 10 : 0)} side={-facing} kind={m.brows} featInk={featInk} featStroke={featStroke} />
            <Brow bx={eyeFrontX} by={-56 - (m.eyes === 'melotot' ? 10 : 0)} side={facing} kind={m.brows} featInk={featInk} featStroke={featStroke} />
            <Eye cx={eyeBackX} cy={-8} rxScale={0.92} kind={eyeKind} eyeShape={c.eyeShape} lookX={lookX} lookY={lookY} skin={c.skin} side={-facing} frame={frame} eyeStyle={th.eyeStyle} irisColor={irisColor} featInk={featInk} featStroke={featStroke} />
            <Eye cx={eyeFrontX} cy={-8} rxScale={1.04} kind={eyeKind} eyeShape={c.eyeShape} lookX={lookX} lookY={lookY} skin={c.skin} side={facing} frame={frame} eyeStyle={th.eyeStyle} irisColor={irisColor} featInk={featInk} featStroke={featStroke} />

            <Nose facing={facing} noseStyle={c.noseStyle} skin={c.skin} featInk={featInk} featStroke={featStroke} />

            <FaceAccessory accessory={c.accessory} detail={c.shirtDetail} facing={facing} stroke={featStroke} featInk={featInk} eyeFrontX={eyeFrontX} eyeBackX={eyeBackX} />

            <g transform={`translate(${facing * 12} 68)`}>
              <Mouth shape={mouthFromLevel(talkLevel, mood, frame)} featInk={featInk} featStroke={featStroke} />
            </g>

            {(mood === 'panik' || mood === 'kaget_melotot') && (
              <path d={`M${-facing * 102} ${-84 + (frame % 16) * 2} Q${-facing * 88} ${-50 + (frame % 16) * 2} ${-facing * 102} ${-40 + (frame % 16) * 2} Q${-facing * 116} ${-50 + (frame % 16) * 2} ${-facing * 102} ${-84 + (frame % 16) * 2} Z`} fill="#A5D8FF" stroke={featInk} strokeWidth={4} />
            )}
          </g>

          <Limb pts={[armF.S, armF.E, armF.H]} color={c.shirt} width={bm.limbW} stroke={st} ink={ink} />
          <circle cx={armF.S[0]} cy={armF.S[1]} r={bm.limbW * 0.58} fill={c.shirt} />
          <CharacterHand
            x={armF.H[0]}
            y={armF.H[1]}
            skin={handSkin}
            dir={armF.dir}
            mode={frontHandMode}
            fingerCount={fingerCount}
            facing={facing}
          />
        </g>
      </g>
    </g>
  );
};
