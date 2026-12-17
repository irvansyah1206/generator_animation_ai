// Panggung Animasi Objek & Mekanisme 2D (100% Tanpa Orang!)
// Mendukung objek apapun via svgParts (animasi per-layer 30fps) + preset mekanis (Piston 4-Tak, Roda Gigi, Turbin, Aliran Fluida, Panel Surya, Proses Bertahap).
import React from 'react';
import { FONT_STACK, INK, clamp, easeOutBack } from '../lib/util.js';

function layerTransform(part, frame, cx = 450, cy = 420) {
  const anim = part?.anim || 'static';
  const spd = Number(part?.speed) || 1;
  const amp = Number(part?.amp) || 16;
  const px = Number.isFinite(Number(part?.cx)) ? Number(part.cx) : cx;
  const py = Number.isFinite(Number(part?.cy)) ? Number(part.cy) : cy;

  if (anim === 'spin') {
    const deg = (frame * 5.2 * spd) % 360;
    return `rotate(${deg.toFixed(2)} ${px} ${py})`;
  }
  if (anim === 'bob') {
    const dy = Math.sin(frame * 0.22 * spd) * amp;
    return `translate(0 ${dy.toFixed(2)})`;
  }
  if (anim === 'pump') {
    const dy = -Math.abs(Math.sin(frame * 0.26 * spd)) * amp * 1.4;
    return `translate(0 ${dy.toFixed(2)})`;
  }
  if (anim === 'swing') {
    const deg = Math.sin(frame * 0.20 * spd) * Math.min(28, amp);
    return `rotate(${deg.toFixed(2)} ${px} ${py})`;
  }
  if (anim === 'pulse') {
    const s = 1 + Math.sin(frame * 0.24 * spd) * 0.08;
    return `translate(${px} ${py}) scale(${s.toFixed(4)}) translate(${-px} ${-py})`;
  }
  if (anim === 'flow') {
    const dx = ((frame * 6 * spd) % 80) - 40;
    return `translate(${dx.toFixed(2)} 0)`;
  }
  return undefined;
}

const GearSvg = ({ x, y, r, teeth = 10, color, rotDeg, stroke = 7 }) => {
  const pts = [];
  const inner = r * 0.78;
  const outer = r;
  for (let i = 0; i < teeth * 2; i++) {
    const a1 = (i / (teeth * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? outer : inner;
    pts.push(`${(Math.cos(a1) * rad).toFixed(1)},${(Math.sin(a1) * rad).toFixed(1)}`);
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotDeg.toFixed(2)})`}>
      <polygon points={pts.join(' ')} fill={color} stroke={INK} strokeWidth={stroke} strokeLinejoin="round" />
      <circle cx={0} cy={0} r={r * 0.36} fill="#1E293B" stroke={INK} strokeWidth={stroke * 0.8} />
      <circle cx={0} cy={0} r={r * 0.14} fill="#E2E8F0" />
    </g>
  );
};

// Rig 1: Mesin Piston 4-Tak Cutaway (berfungsi nyata tanpa ada orang!)
const PistonEngineRig = ({ frame, phase = 'power', flowLabel, accentColor = '#FF922B', stroke = 7 }) => {
  const phaseSpeed = phase === 'power' ? 0.28 : 0.19;
  const theta = frame * phaseSpeed;
  const crankX = 450;
  const crankY = 675;
  const crankR = 68;
  const pinX = crankX + Math.sin(theta) * crankR;
  const pinY = crankY - Math.cos(theta) * crankR;
  const pistonY = 395 + (1 - Math.cos(theta)) * 68;
  const isIntake = phase === 'intake' || Math.sin(theta * 0.5) > 0.45;
  const isExhaust = phase === 'exhaust' || Math.sin(theta * 0.5) < -0.45;
  const isSpark = phase === 'power' || (Math.cos(theta) > 0.72 && Math.sin(theta) > -0.2);

  return (
    <g>
      {/* Blok Mesin Cutaway */}
      <rect x={250} y={180} width={400} height={580} rx={36} fill="#334155" stroke={INK} strokeWidth={stroke} />
      <rect x={315} y={245} width={270} height={320} rx={16} fill="#0F172A" stroke={INK} strokeWidth={stroke} />
      {/* Rumah Crankshaft */}
      <circle cx={crankX} cy={crankY} r={126} fill="#1E293B" stroke={INK} strokeWidth={stroke} />

      {/* Ruang Bakar & Percikan Busi */}
      {isSpark && (
        <g opacity={0.85}>
          <ellipse cx={450} cy={pistonY - 42} rx={105} ry={46} fill="#FF922B" />
          <ellipse cx={450} cy={pistonY - 42} rx={65} ry={28} fill="#FFE066" />
        </g>
      )}
      {isIntake && (
        <path d={`M230 215 Q340 215 390 ${pistonY - 45}`} stroke="#38BDF8" strokeWidth={18} strokeDasharray="18 14" strokeDashoffset={-frame * 6} fill="none" strokeLinecap="round" />
      )}
      {isExhaust && (
        <path d={`M510 ${pistonY - 45} Q580 215 690 215`} stroke="#FF6B6B" strokeWidth={18} strokeDasharray="18 14" strokeDashoffset={-frame * 6} fill="none" strokeLinecap="round" />
      )}

      {/* Busi di tengah atas */}
      <rect x={432} y={120} width={36} height={135} rx={8} fill="#E2E8F0" stroke={INK} strokeWidth={stroke} />
      <rect x={440} y={252} width={20} height={18} fill={isSpark ? '#FFD43B' : '#94A3B8'} stroke={INK} strokeWidth={4} />

      {/* Katup Masuk & Buang */}
      <g transform={`translate(0 ${isIntake ? 24 : 0})`}>
        <rect x={356} y={150} width={16} height={112} fill="#38BDF8" stroke={INK} strokeWidth={5} />
        <rect x={332} y={256} width={64} height={16} rx={6} fill="#38BDF8" stroke={INK} strokeWidth={5} />
      </g>
      <g transform={`translate(0 ${isExhaust ? 24 : 0})`}>
        <rect x={528} y={150} width={16} height={112} fill="#FF8787" stroke={INK} strokeWidth={5} />
        <rect x={504} y={256} width={64} height={16} rx={6} fill="#FF8787" stroke={INK} strokeWidth={5} />
      </g>

      {/* Crankshaft & Flywheel */}
      <circle cx={crankX} cy={crankY} r={88} fill="#64748B" stroke={INK} strokeWidth={stroke} />
      <line x1={crankX} y1={crankY} x2={pinX} y2={pinY} stroke="#CBD5E1" strokeWidth={24} strokeLinecap="round" />

      {/* Connecting Rod (Stang Piston) */}
      <line x1={pinX} y1={pinY} x2={450} y2={pistonY + 55} stroke="#94A3B8" strokeWidth={24} strokeLinecap="round" />
      <line x1={pinX} y1={pinY} x2={450} y2={pistonY + 55} stroke={INK} strokeWidth={6} strokeLinecap="round" />

      {/* Kepala Piston */}
      <rect x={332} y={pistonY} width={236} height={110} rx={18} fill="#E2E8F0" stroke={INK} strokeWidth={stroke} />
      <line x1={336} y1={pistonY + 26} x2={564} y2={pistonY + 26} stroke={INK} strokeWidth={6} />
      <line x1={336} y1={pistonY + 46} x2={564} y2={pistonY + 46} stroke={INK} strokeWidth={6} />
      <circle cx={450} cy={pistonY + 68} r={18} fill="#475569" stroke={INK} strokeWidth={5} />
      <circle cx={pinX} cy={pinY} r={16} fill={accentColor} stroke={INK} strokeWidth={5} />

      {flowLabel ? (
        <g transform="translate(450 810)">
          <rect x={-195} y={-28} width={390} height={52} rx={16} fill={accentColor} stroke={INK} strokeWidth={5} />
          <text x={0} y={8} textAnchor="middle" fontFamily={FONT_STACK} fontSize={28} fill="#111">{flowLabel}</text>
        </g>
      ) : null}
    </g>
  );
};

// Rig 2: Rangkaian Roda Gigi (Transmisi / Mekanik)
const GearSystemRig = ({ frame, flowLabel, accentColor = '#4DABF7', stroke = 7 }) => {
  const deg1 = (frame * 3.8) % 360;
  const deg2 = (-frame * 5.7 + 14) % 360;
  const deg3 = (frame * 4.5 + 8) % 360;
  return (
    <g>
      <rect x={140} y={175} width={620} height={560} rx={36} fill="#1E293B" stroke={INK} strokeWidth={stroke} />
      <GearSvg x={320} y={390} r={142} teeth={12} color="#FFD43B" rotDeg={deg1} stroke={stroke} />
      <GearSvg x={542} y={345} r={96} teeth={8} color="#4DABF7" rotDeg={deg2} stroke={stroke} />
      <GearSvg x={555} y={555} r={116} teeth={10} color="#51CF66" rotDeg={deg3} stroke={stroke} />
      {/* Panah torsi bergerak */}
      <path d="M210 645 L690 645" stroke={accentColor} strokeWidth={12} strokeDasharray="24 14" strokeDashoffset={-frame * 5} strokeLinecap="round" />
      {flowLabel ? (
        <g transform="translate(450 770)">
          <rect x={-195} y={-28} width={390} height={52} rx={16} fill={accentColor} stroke={INK} strokeWidth={5} />
          <text x={0} y={8} textAnchor="middle" fontFamily={FONT_STACK} fontSize={28} fill="#111">{flowLabel}</text>
        </g>
      ) : null}
    </g>
  );
};

// Rig 3: Turbin / Kincir / Generator Berputar
const TurbineRotorRig = ({ frame, flowLabel, accentColor = '#38D9A9', stroke = 7 }) => {
  const rot = (frame * 8.5) % 360;
  return (
    <g>
      <rect x={145} y={240} width={610} height={380} rx={42} fill="#0F172A" stroke={INK} strokeWidth={stroke} />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M110 ${355 + i * 75} Q310 ${335 + i * 75} 790 ${355 + i * 75}`} stroke="#38BDF8" strokeWidth={10} strokeDasharray="20 14" strokeDashoffset={-frame * 8} fill="none" strokeLinecap="round" />
      ))}
      <g transform={`translate(450 430) rotate(${rot})`}>
        <circle cx={0} cy={0} r={175} fill="rgba(56,189,248,0.14)" stroke={accentColor} strokeWidth={stroke} />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <ellipse key={a} cx={0} cy={-95} rx={30} ry={78} transform={`rotate(${a})`} fill={accentColor} stroke={INK} strokeWidth={stroke * 0.85} />
        ))}
        <circle cx={0} cy={0} r={42} fill="#FFD43B" stroke={INK} strokeWidth={stroke} />
      </g>
      {flowLabel ? (
        <g transform="translate(450 720)">
          <rect x={-195} y={-28} width={390} height={52} rx={16} fill={accentColor} stroke={INK} strokeWidth={5} />
          <text x={0} y={8} textAnchor="middle" fontFamily={FONT_STACK} fontSize={28} fill="#111">{flowLabel}</text>
        </g>
      ) : null}
    </g>
  );
};

// Rig 4: Panel Surya / Energi / Rangkaian Listrik
const SolarEnergyRig = ({ frame, flowLabel, accentColor = '#FFD43B', stroke = 7 }) => {
  const pulse = 1 + Math.sin(frame * 0.2) * 0.08;
  return (
    <g>
      <g transform={`translate(230 220) scale(${pulse.toFixed(3)})`}>
        <circle cx={0} cy={0} r={88} fill="#FFD43B" stroke={INK} strokeWidth={stroke} />
      </g>
      {[0, 1, 2].map((i) => (
        <line key={i} x1={270 + i * 35} y1={285} x2={410 + i * 65} y2={425} stroke="#FFE066" strokeWidth={10} strokeDasharray="18 14" strokeDashoffset={-frame * 7} strokeLinecap="round" />
      ))}
      <polygon points="240,440 660,400 720,580 190,630" fill="#1D4ED8" stroke={INK} strokeWidth={stroke} strokeLinejoin="round" />
      <path d="M230 480 L670 440 M215 540 L690 500 M360 430 L345 615 M520 415 L515 600" stroke="#93C5FD" strokeWidth={6} />
      <path d="M450 610 L450 705 L660 705" stroke="#51CF66" strokeWidth={14} strokeDasharray="18 12" strokeDashoffset={-frame * 6} fill="none" strokeLinecap="round" />
      <rect x={630} y={645} width={120} height={115} rx={20} fill="#40C057" stroke={INK} strokeWidth={stroke} />
      <text x={690} y={716} textAnchor="middle" fontFamily={FONT_STACK} fontSize={44} fill="#fff">⚡</text>
      {flowLabel ? (
        <g transform="translate(360 765)">
          <rect x={-180} y={-28} width={360} height={52} rx={16} fill={accentColor} stroke={INK} strokeWidth={5} />
          <text x={0} y={8} textAnchor="middle" fontFamily={FONT_STACK} fontSize={28} fill="#111">{flowLabel}</text>
        </g>
      ) : null}
    </g>
  );
};

// Rig 5: Aliran Fluida / Sirkulasi / Pompa / Proses Sistem
const FluidFlowRig = ({ frame, activePart = 'FLOW', flowLabel, accentColor = '#38BDF8', stepOrder = 1, stroke = 7 }) => {
  const pulse = 1 + Math.sin(frame * 0.25) * 0.08;
  const activeIdx = ((stepOrder - 1) % 3);
  const nodes = [
    { x: 205, y: 450, col: '#4DABF7', tag: 'INPUT' },
    { x: 450, y: 365, col: accentColor, tag: activePart.slice(0, 12) },
    { x: 695, y: 450, col: '#51CF66', tag: 'OUTPUT' }
  ];
  return (
    <g>
      <path d="M205 450 Q325 320 450 365 Q575 320 695 450 Q450 610 205 450 Z" fill="none" stroke="#334155" strokeWidth={46} strokeLinejoin="round" />
      <path d="M205 450 Q325 320 450 365 Q575 320 695 450 Q450 610 205 450 Z" fill="none" stroke={accentColor} strokeWidth={18} strokeDasharray="24 18" strokeDashoffset={-frame * 7} strokeLinecap="round" />
      {nodes.map((n, i) => (
        <g key={i} transform={`translate(${n.x} ${n.y}) scale(${i === activeIdx ? pulse.toFixed(3) : 1})`}>
          <circle cx={0} cy={0} r={i === activeIdx ? 84 : 68} fill={n.col} stroke={INK} strokeWidth={stroke} />
          <text x={0} y={10} textAnchor="middle" fontFamily={FONT_STACK} fontSize={24} fill="#111">{n.tag}</text>
        </g>
      ))}
      {flowLabel ? (
        <g transform="translate(450 695)">
          <rect x={-195} y={-28} width={390} height={52} rx={16} fill={accentColor} stroke={INK} strokeWidth={5} />
          <text x={0} y={8} textAnchor="middle" fontFamily={FONT_STACK} fontSize={28} fill="#111">{flowLabel}</text>
        </g>
      ) : null}
    </g>
  );
};

export const MechanismStage2D = ({ line, frame = 0, theme, objectPreset = 'process_nodes', svgParts = [] }) => {
  const step = line?.objectStep || {};
  const parts = Array.isArray(step.svgParts) && step.svgParts.length > 0 ? step.svgParts : svgParts;
  const preset = step.preset || objectPreset || 'process_nodes';
  const accent = step.accentColor || theme?.accentColor || '#38BDF8';
  const activePart = step.activePart || '';
  const flowLabel = step.flowLabel || '';
  const tIn = easeOutBack(clamp((frame - (line?.start ?? 0)) / 8, 0, 1), 1.7);

  let body = null;
  if (parts && parts.length > 0) {
    body = (
      <g>
        {parts.map((part, idx) => (
          <g
            key={idx}
            transform={layerTransform(part, frame)}
            dangerouslySetInnerHTML={{ __html: part.svg }}
          />
        ))}
        {flowLabel ? (
          <g transform="translate(450 770)">
            <rect x={-210} y={-28} width={420} height={52} rx={16} fill={accent} stroke={INK} strokeWidth={5} />
            <text x={0} y={8} textAnchor="middle" fontFamily={FONT_STACK} fontSize={28} fill="#111">{flowLabel}</text>
          </g>
        ) : null}
      </g>
    );
  } else if (preset === 'piston_engine') {
    body = <PistonEngineRig frame={frame} phase={step.phase} flowLabel={flowLabel} accentColor={accent} />;
  } else if (preset === 'gear_system') {
    body = <GearSystemRig frame={frame} flowLabel={flowLabel} accentColor={accent} />;
  } else if (preset === 'turbine_rotor') {
    body = <TurbineRotorRig frame={frame} flowLabel={flowLabel} accentColor={accent} />;
  } else if (preset === 'solar_energy') {
    body = <SolarEnergyRig frame={frame} flowLabel={flowLabel} accentColor={accent} />;
  } else {
    body = <FluidFlowRig frame={frame} activePart={activePart || 'SYSTEM'} flowLabel={flowLabel} accentColor={accent} stepOrder={step.stepOrder || 1} />;
  }

  return (
    <g transform={`translate(90 290) translate(450 420) scale(${(0.92 + 0.08 * tIn).toFixed(4)}) translate(-450 -420)`}>
      {/* Kartu Panggung Objek Semi-Transparan */}
      <rect x={16} y={16} width={868} height={830} rx={42} fill="rgba(15,23,42,0.78)" stroke={accent} strokeWidth={7} />
      {activePart ? (
        <g transform="translate(450 78)">
          <rect x={-240} y={-34} width={480} height={64} rx={20} fill={accent} stroke={INK} strokeWidth={6} />
          <text x={0} y={12} textAnchor="middle" fontFamily={FONT_STACK} fontSize={32} fill="#111">{activePart}</text>
        </g>
      ) : null}
      <g transform="translate(0 40)">
        {body}
      </g>
    </g>
  );
};
