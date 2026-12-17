// Komposisi Remotion 2.5D Cinema Polish untuk semua gaya 3D, Pixar, Cute Chibi, Anime AI, & Live-Action!
// Memberikan gerak kamera 30fps luwes, transisi modern, karaoke Safe Zone, Hook 0.00s, & Closing CTA interaktif.
import React from 'react';
import { AbsoluteFill, Html5Audio, Img, OffthreadVideo, Sequence, useCurrentFrame } from 'remotion';
import { FONT_STACK, clamp, easeInOut, easeOutBack, easeOutCubic, resolveSrc } from './lib/util.js';
import { resolveTheme } from './lib/theme.js';
import { buildWordTimings, paginate } from './overlay/Subtitle.jsx';
import { VisualDemo } from './scene/VisualDemo.jsx';

export function buildCinemaTimeline(props) {
  const fps = props.fps || 30;
  let cursor = 0;
  const scenes = (props.scenes || []).map((sc, idx) => {
    const durFrames = Math.max(24, Math.round((sc.slotDurSec || sc.audioDurSec || 3.5) * fps));
    const start = cursor;
    cursor += durFrames;
    return { ...sc, idx, start, durFrames, end: cursor };
  });
  return { fps, scenes, total: Math.max(30, cursor) };
}

const CinemaScene = ({ sc, theme, isFirst, isLast, hookTitle, closingQuestion, ctaText, lang = 'id', showSubtitles }) => {
  const f = useCurrentFrame();
  const dur = Math.max(1, sc.durFrames);
  const beats = Array.isArray(sc.beatImages) && sc.beatImages.length > 0
    ? sc.beatImages
    : (sc.imageSrc ? [sc.imageSrc] : []);
  const beatCount = Math.max(1, beats.length);
  const beatIdx = !sc.videoSrc && beatCount > 1
    ? Math.min(beatCount - 1, Math.floor((f / dur) * beatCount))
    : 0;
  const beatStart = Math.floor((beatIdx / beatCount) * dur);
  const beatDur = Math.max(1, Math.floor(dur / beatCount));
  const fBeat = Math.max(0, f - beatStart);
  const p = clamp(fBeat / beatDur, 0, 1);
  const eased = easeInOut(p);

  // Gerak kamera 2.5D halus 30fps + variasi sudut per beat (anti-slideshow!)
  const breatheX = Math.sin(f * 0.08) * 6;
  const breatheY = Math.cos(f * 0.07) * 5;
  let scale = 1.06;
  let tx = 0;
  let ty = 0;
  const camModes = ['zoom_in', 'pan_right', 'zoom_out', 'pan_left'];
  const cam = beatIdx > 0 ? camModes[(sc.idx + beatIdx) % camModes.length] : (sc.cameraMotion || 'zoom_in');
  if (cam === 'zoom_in') {
    scale = 1.04 + 0.14 * eased;
  } else if (cam === 'zoom_out') {
    scale = 1.18 - 0.13 * eased;
  } else if (cam === 'pan_right') {
    scale = 1.14;
    tx = -42 + 84 * eased;
  } else if (cam === 'pan_left') {
    scale = 1.14;
    tx = 42 - 84 * eased;
  }

  // Transisi masuk kilat (punch-in 5 frame) di awal adegan DAN tiap pergantian beat!
  const cutPop = fBeat < 5 ? (1 + 0.045 * (1 - easeOutCubic(fBeat / 5))) : 1;
  const flashOp = ((!isFirst && f < 4) || (beatIdx > 0 && fBeat < 3)) ? (1 - fBeat / 4) * 0.32 : 0;
  const activeImgSrc = beats[beatIdx] || sc.imageSrc;

  // Subtitle karaoke Safe Zone (bebas tombol kanan & caption bawah)
  const words = sc.spokenLine ? buildWordTimings(sc.spokenLine, Math.round((sc.audioDurSec || sc.slotDurSec || 3) * 30)) : [];
  const pages = words.length ? paginate(words, 3, 20) : [];
  let activeIdx = 0;
  words.forEach((w, i) => { if (f >= w.start) activeIdx = i; });
  const page = pages.find((pg) => pg.some((w) => w.i === activeIdx)) || pages[pages.length - 1];
  const pop = page ? easeOutBack(clamp((f - page[0].start) / 5, 0, 1), 2.3) : 1;

  const hookIn = easeOutBack(clamp(f / 8, 0, 1), 2);
  const hookOut = f > 36 ? clamp(1 - (f - 36) / 8, 0, 1) : 1;
  const badgeIn = easeOutBack(clamp((f - 6) / 7, 0, 1), 2.2);
  const closeIn = easeOutBack(clamp((f - Math.max(12, dur - 45)) / 10, 0, 1), 1.9);

  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      {/* Media 3D/AI dengan gerak 2.5D halus */}
      <AbsoluteFill style={{ transform: `translate(${(tx + breatheX).toFixed(1)}px, ${(ty + breatheY).toFixed(1)}px) scale(${(scale * cutPop).toFixed(4)})` }}>
        {sc.videoSrc ? (
          <OffthreadVideo src={resolveSrc(sc.videoSrc)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : activeImgSrc ? (
          <Img src={resolveSrc(activeImgSrc)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : null}
      </AbsoluteFill>

      {/* Vignette sinematik bawah agar subtitle super terbaca */}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 56%, rgba(0,0,0,0.62) 100%)' }} />

      {/* Flash transisi antar adegan */}
      {flashOp > 0.01 && <AbsoluteFill style={{ background: `rgba(255,255,255,${flashOp.toFixed(2)})` }} />}

      {/* Cold-Open Hook Banner 0.00s di Safe Zone (y: 260) */}
      {isFirst && hookTitle && f < 45 && !sc.visualDemo ? (
        <div style={{
          position: 'absolute', top: 260, left: 48, right: 148, display: 'flex', justifyContent: 'center',
          opacity: hookOut, transform: `scale(${(0.72 + 0.28 * hookIn).toFixed(3)}) rotate(-1.5deg)`
        }}>
          <div style={{
            background: theme.hookBg, color: '#fff', border: '7px solid #111', borderRadius: 24,
            padding: '14px 32px', fontFamily: FONT_STACK, fontSize: 52, lineHeight: 1.08, textAlign: 'center',
            boxShadow: '0 10px 0 rgba(0,0,0,0.75)'
          }}>
            {hookTitle}
          </div>
        </div>
      ) : null}

      {/* Badge Poin Kunci per Adegan (visual reset) */}
      {!isFirst && sc.onScreenText && !sc.visualDemo && f >= 6 && f < dur - 8 ? (
        <div style={{
          position: 'absolute', top: 265, left: 48, right: 148, display: 'flex', justifyContent: 'center',
          transform: `scale(${badgeIn.toFixed(3)})`
        }}>
          <div style={{
            background: 'rgba(17,17,17,0.82)', color: theme.accentColor, border: '5px solid #fff',
            borderRadius: 18, padding: '8px 26px', fontFamily: FONT_STACK, fontSize: 38, letterSpacing: 1
          }}>
            {sc.onScreenText}
          </div>
        </div>
      ) : null}

      {/* VisualDemo Akurat di atas Video 3D/AI (Jari 1-10, Berkas, Checklist, Rumus — 100% Sinkron Narasi!) */}
      {sc.visualDemo && sc.visualDemo.type && sc.visualDemo.type !== 'none' ? (
        <VisualDemo demo={sc.visualDemo} tAudio={f} audioFrames={Math.round((sc.audioDurSec || sc.slotDurSec || 3) * 30)} lang={lang} />
      ) : null}

      {/* Subtitle Karaoke Safe Zone (y: 1315, kanan aman 140px) */}
      {showSubtitles && page ? (
        <div style={{ position: 'absolute', left: 40, right: 140, top: 1315, display: 'flex', justifyContent: 'center' }}>
          <div style={{
            maxWidth: 860, textAlign: 'center', transform: `scale(${(0.75 + 0.25 * pop).toFixed(3)})`,
            fontFamily: FONT_STACK, fontSize: 78, lineHeight: 1.08, fontWeight: 900
          }}>
            {page.map((w) => {
              const active = w.i === activeIdx;
              return (
                <span key={w.i} style={{
                  display: 'inline-block', margin: '0 14px',
                  color: active ? theme.subtitleActive : '#FFFFFF',
                  WebkitTextStroke: '15px #111', paintOrder: 'stroke fill',
                  textShadow: '0 8px 0 #111',
                  transform: active ? 'scale(1.1) translateY(-4px)' : 'none'
                }}>
                  {w.text}
                </span>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Kartu CTA Closing Interaktif di akhir adegan terakhir */}
      {isLast && closingQuestion && f > Math.max(12, dur - 45) ? (
        <div style={{
          position: 'absolute', top: 960, left: 48, right: 148, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18,
          transform: `scale(${closeIn.toFixed(3)})`
        }}>
          <div style={{
            background: '#fff', color: '#111', border: '8px solid #111', borderRadius: 28,
            padding: '20px 30px', fontFamily: FONT_STACK, fontSize: 44, lineHeight: 1.15, textAlign: 'center',
            boxShadow: '0 10px 0 #111'
          }}>
            {closingQuestion}
          </div>
          <div style={{
            background: '#FFD43B', color: '#111', border: '7px solid #111', borderRadius: 999,
            padding: '10px 36px', fontFamily: FONT_STACK, fontSize: 40, boxShadow: '0 8px 0 #111',
            transform: `scale(${(1 + Math.abs(Math.sin(f * 0.25)) * 0.05).toFixed(3)})`
          }}>
            {ctaText || (lang === 'en' ? 'DROP YOUR COMMENT! 👇' : 'TULIS DI KOMENTAR! 👇')}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const CinemaEpisode = (props) => {
  const tl = buildCinemaTimeline(props);
  const theme = resolveTheme(props.visualStyle || 'real_engine_3d', props.audience || 'teens');
  const baseVol = props.bgm?.volume ?? 0.22;

  const bgmVolume = (f) => {
    let v = baseVol * 0.35; // ducked selama narasi
    const fadeStart = tl.total - 36;
    if (f > fadeStart) v *= Math.max(0, 1 - (f - fadeStart) / 36);
    return v;
  };

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {tl.scenes.map((sc, i) => (
        <Sequence key={`cs_${i}`} from={sc.start} durationInFrames={sc.durFrames} name={`Scene ${i + 1}`}>
          <CinemaScene
            sc={sc}
            theme={theme}
            isFirst={i === 0}
            isLast={i === tl.scenes.length - 1}
            hookTitle={props.hookTitle || props.title || ''}
            closingQuestion={props.closingQuestion || ''}
            ctaText={props.cta || ''}
            lang={props.lang || 'id'}
            showSubtitles={props.showSubtitles !== false}
          />
          {sc.audioSrc ? <Html5Audio src={resolveSrc(sc.audioSrc)} volume={1} /> : null}
          {sc.sfxSrc ? <Html5Audio src={resolveSrc(sc.sfxSrc)} volume={0.65} /> : null}
        </Sequence>
      ))}
      {props.bgm?.src ? <Html5Audio src={resolveSrc(props.bgm.src)} loop volume={bgmVolume} /> : null}
    </AbsoluteFill>
  );
};
