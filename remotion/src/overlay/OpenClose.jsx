// Opening kuat & Closing hidup (TANPA Freeze statis, mendukung mode objek tanpa orang & multi-bahasa ID/EN)
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Polos } from '../scene/Background.jsx';
import { Character } from '../characters/Character.jsx';
import { Stage } from '../scene/Stage.jsx';
import { FONT_STACK, INK, clamp, easeOutBack, easeOutCubic, rand } from '../lib/util.js';

const bigText = (size, color = '#fff') => ({
  fontFamily: FONT_STACK, fontSize: size, color, lineHeight: 1.05, textAlign: 'center',
  WebkitTextStroke: `${Math.round(size / 5)}px #111`, paintOrder: 'stroke fill', textShadow: '0 12px 0 #111'
});

export const Opening = ({ title, kicker, cast = [], subjectMode = 'character_acting' }) => {
  const f = useCurrentFrame();
  const land = easeOutBack(clamp((f - 4) / 6, 0, 1), 2.2);
  const titleScale = f < 4 ? 0 : 2.6 - 1.6 * land;
  const shake = f >= 10 && f < 20 ? (rand(f * 7) - 0.5) * 28 * (1 - (f - 10) / 10) : 0;
  const kickIn = easeOutCubic(clamp((f - 14) / 6, 0, 1));
  const showPeople = subjectMode !== 'object_mechanism' && Array.isArray(cast) && cast.length > 0;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <svg width={1080} height={1920} style={{ position: 'absolute' }}>
        <Polos frame={f * 3} color="#FFD43B" />
        {showPeople && (
          <g transform={`translate(${shake.toFixed(1)} 0)`}>
            {cast.map((c, i) => {
              const delay = 8 + i * 4;
              const k = easeOutBack(clamp((f - delay) / 7, 0, 1), 2);
              const x = c.side === 'left' ? 290 : 790;
              return (
                <Character key={c.id} castId={c.id} member={c} x={x} y={1960 - k * 480} scale={1.05} facing={c.side === 'left' ? 1 : -1}
                  mood={i === 0 ? 'kaget_melotot' : 'curiga'} pose={i === 0 ? 'pegang_kepala' : 'tangan_pinggang'} prevPose="diam" poseT={1}
                  frame={f} seed={i * 31 + 7} />
              );
            })}
          </g>
        )}
      </svg>
      <div style={{ position: 'absolute', top: 350, left: 40, right: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `translate(${shake.toFixed(1)}px,0) scale(${titleScale.toFixed(3)}) rotate(-4deg)` }}>
        <div style={bigText(title.length > 26 ? 92 : 118)}>{title}</div>
      </div>
      {kicker ? (
        <div style={{ position: 'absolute', top: 250, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: kickIn, transform: `translateY(${((1 - kickIn) * -60).toFixed(1)}px)` }}>
          <div style={{ background: '#E03131', color: '#fff', border: '8px solid #111', borderRadius: 20, padding: '8px 30px', fontFamily: FONT_STACK, fontSize: 52, transform: 'rotate(3deg)' }}>{kicker}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const Closing = ({ question, cta, follow, lang = 'id', stageProps, StageComponent = Stage }) => {
  const f = useCurrentFrame();
  const isEn = lang === 'en';
  const z = 1 + 0.08 * easeOutCubic(f / 40);
  const dim = 0.42 * easeOutCubic(f / 10);
  const cardIn = easeOutBack(clamp((f - 4) / 9, 0, 1), 1.8);
  const pillBounce = 1 + Math.abs(Math.sin(Math.floor(f / 2) * 0.5)) * 0.07;
  const arrowY = Math.abs(Math.sin(f * 0.25)) * 22;
  const qText = question || (isEn ? 'What do you think? Comment below!' : 'Menurut kalian gimana? Tulis di komentar!');
  const ctaText = cta || (isEn ? 'DROP YOUR COMMENT!' : 'TULIS DI KOMENTAR!');
  const followText = follow !== undefined ? follow : (isEn ? 'FOLLOW FOR PART 2' : 'IKUTI BUAT PART 2');

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      {/* Panggung tetap BERGERAK HIDUP (tanpa Freeze statis!) di belakang card penutup */}
      <AbsoluteFill style={{ transform: `scale(${z.toFixed(4)})` }}>
        <StageComponent {...stageProps} showSubtitles={false} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(0,0,0,${dim.toFixed(3)})` }} />
      <div style={{ position: 'absolute', top: 560, left: 60, right: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 46, transform: `translateY(${((1 - cardIn) * 900).toFixed(1)}px)` }}>
        <div style={{ background: '#fff', border: '10px solid #111', borderRadius: 40, padding: '40px 44px', boxShadow: '0 16px 0 #111', transform: 'rotate(-2deg)' }}>
          <div style={{ fontFamily: FONT_STACK, fontSize: 64, lineHeight: 1.12, color: '#111', textAlign: 'center' }}>{qText}</div>
        </div>
        <div style={{ transform: `scale(${pillBounce.toFixed(3)}) rotate(2deg)`, background: '#FFD43B', border: '10px solid #111', borderRadius: 999, padding: '18px 48px', boxShadow: '0 12px 0 #111', fontFamily: FONT_STACK, fontSize: 66, color: '#111' }}>
          {ctaText}
        </div>
        <svg width={140} height={140} style={{ transform: `translateY(${arrowY.toFixed(1)}px)` }}>
          <path d="M45 10 L95 10 L95 70 L130 70 L70 132 L10 70 L45 70 Z" fill="#FFD43B" stroke={INK} strokeWidth={10} strokeLinejoin="round" />
        </svg>
        {followText ? <div style={{ ...bigText(48, '#fff') }}>{followText}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
