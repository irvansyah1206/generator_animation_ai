// Subtitle ala IG: tebal, stroke hitam, maks 4 kata, kata aktif kuning, pop-in
import React from 'react';
import { FONT_STACK, clamp, easeOutBack } from '../lib/util.js';
import { getCast } from '../characters/cast.js';

export function buildWordTimings(text, audioFrames) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return [];
  const weights = words.map((w) => Math.max(2, w.replace(/[^\p{L}\p{N}]/gu, '').length + (/[.,!?]$/.test(w) ? 2 : 0)));
  const total = weights.reduce((a, b) => a + b, 0);
  const usable = audioFrames * 0.94;
  let cur = 0;
  return words.map((w, i) => {
    const start = Math.round(cur);
    cur += (weights[i] / total) * usable;
    return { text: w, start, end: Math.round(cur) };
  });
}

export function paginate(words, maxWords = 4, maxChars = 22) {
  const pages = [];
  let page = [];
  let chars = 0;
  words.forEach((w, i) => {
    const wouldChars = chars + w.text.length + (page.length ? 1 : 0);
    if (page.length && (page.length >= maxWords || wouldChars > maxChars)) {
      pages.push(page);
      page = [];
      chars = 0;
    }
    page.push({ ...w, i });
    chars += w.text.length + (page.length > 1 ? 1 : 0);
    if (/[.!?…]$/.test(w.text) && i < words.length - 1 && page.length >= 2) {
      pages.push(page);
      page = [];
      chars = 0;
    }
  });
  if (page.length) pages.push(page);
  return pages;
}

export const Subtitle = ({ line, f, cast = [], subjectMode = 'character_acting' }) => {
  if (!line || !line.spokenLine) return null;
  const t = f - line.audioStart;
  if (t < 0) return null;
  const words = line.words && line.words.length ? line.words : buildWordTimings(line.spokenLine, line.audioFrames);
  const pages = paginate(words);
  let activeIdx = 0;
  words.forEach((w, i) => { if (t >= w.start) activeIdx = i; });
  const page = pages.find((p) => p.some((w) => w.i === activeIdx)) || pages[pages.length - 1];
  const pageStart = page[0].start;
  const pop = easeOutBack(clamp((t - pageStart) / 5, 0, 1), 2.4);
  const isObjectMode = line?.sceneMode === 'object' || subjectMode === 'object_mechanism' || cast.length === 0;
  const matched = !isObjectMode ? cast.find((m) => m.id === line.speaker) : null;
  const c = matched ? getCast(matched) : null;
  const pillText = isObjectMode ? (line.objectStep?.activePart || '') : (c?.name || '');
  const pillColor = isObjectMode ? (line.objectStep?.accentColor || '#38BDF8') : (c?.labelColor || '#FFD43B');

  return (
    <div style={{ position: 'absolute', left: 40, right: 140, top: 1315, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {pillText ? (
        <div style={{
          fontFamily: FONT_STACK, fontSize: 32, color: '#111', background: pillColor, border: '6px solid #111',
          borderRadius: 18, padding: '2px 22px', marginBottom: 12, transform: 'rotate(-2deg)', letterSpacing: 2
        }}>
          {pillText}
        </div>
      ) : null}
      <div style={{
        maxWidth: 860, textAlign: 'center', transform: `scale(${(0.72 + 0.28 * pop).toFixed(3)})`,
        fontFamily: FONT_STACK, fontSize: 78, lineHeight: 1.08, fontWeight: 900
      }}>
        {page.map((w) => {
          const active = w.i === activeIdx;
          return (
            <span key={w.i} style={{
              display: 'inline-block', margin: '0 16px',
              color: active ? '#FFD43B' : '#FFFFFF',
              WebkitTextStroke: '16px #111', paintOrder: 'stroke fill',
              textShadow: '0 9px 0 #111',
              transform: active ? 'scale(1.1) translateY(-4px)' : 'none'
            }}>
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
