// Komposisi utama Mode Komik 2D
import React from 'react';
import { AbsoluteFill, Html5Audio, Sequence } from 'remotion';
import { Stage } from './scene/Stage.jsx';
import { Opening, Closing } from './overlay/OpenClose.jsx';
import { buildTimeline } from './lib/timeline.js';
import { resolveSrc } from './lib/util.js';

const DEFAULT_CAST = [{ id: 'udin', side: 'left' }, { id: 'sari', side: 'right' }];
const SFX_AT_LINE_START = new Set(['jangkrik', 'record_scratch']);
const SFX_VOLUME = { vine_boom: 0.9, bonk: 0.85, jangkrik: 0.55, whoosh: 0.6, rimshot: 0.8, tet_tot: 0.7, record_scratch: 0.7, pop: 0.7, ding: 0.6, boing: 0.75 };

function sfxSrc(base, name) {
  if (!name || name === 'none') return null;
  return resolveSrc(`${base || 'sfx/'}${name}.wav`);
}

export const KomikEpisode = (props) => {
  const tl = buildTimeline(props);
  const lang = props.lang === 'en' ? 'en' : 'id';
  const subjectMode = props.subjectMode || 'character_acting';
  const isObjectMode = subjectMode === 'object_mechanism';
  const cast = isObjectMode ? [] : (props.cast && props.cast.length ? props.cast : DEFAULT_CAST);
  const O = tl.openingFrames;
  const stageProps = {
    lines: tl.lines,
    cast,
    topCaption: props.topCaption,
    hookTitle: O === 0 ? (props.title || '') : '',
    visualStyle: props.visualStyle || 'komik_2d',
    audience: props.audience || 'teens',
    lang,
    subjectMode,
    objectPreset: props.objectPreset || 'process_nodes',
    svgParts: props.svgParts || [],
    showSubtitles: props.showSubtitles !== false
  };

  // Jadwal SFX
  const cues = [];
  if (props.openingSfx !== false) {
    cues.push({ at: 0, name: 'whoosh' });
    cues.push({ at: 9, name: 'vine_boom' });
  }
  tl.lines.forEach((l) => {
    if (l.sfx && l.sfx !== 'none') {
      const at = O + (SFX_AT_LINE_START.has(l.sfx) && l.pauseFrames > 0 ? l.start : l.audioStart);
      cues.push({ at, name: l.sfx });
    }
    if (l.textFx && (!l.sfx || l.sfx === 'none')) cues.push({ at: O + l.audioStart, name: 'pop' });
    if (l.camera === 'whip' && l.sfx !== 'whoosh') cues.push({ at: O + l.start, name: 'whoosh' });
  });
  const closeStart = O + tl.dialogFrames;
  cues.push({ at: closeStart + 2, name: props.closingSfx || 'rimshot' });

  // Ducking BGM: kecil saat dialog, hening total saat jeda komedi, fade out di akhir
  const talkRanges = tl.lines.map((l) => [O + l.audioStart, O + l.audioStart + l.audioFrames]);
  const silentRanges = tl.lines.filter((l) => l.pauseFrames >= 9).map((l) => [O + l.start, O + l.audioStart]);
  const base = props.bgm?.volume ?? 0.24;
  const bgmVolume = (f) => {
    if (silentRanges.some(([a, b]) => f >= a && f < b)) return 0;
    let v = base;
    for (const [a, b] of talkRanges) {
      const d = f < a ? a - f : f > b ? f - b : 0;
      if (d < 6) v = Math.min(v, base * 0.32 + (base * 0.68 * d) / 6);
    }
    const fadeStart = tl.total - 36;
    if (f > fadeStart) v *= Math.max(0, 1 - (f - fadeStart) / 36);
    return v;
  };

  return (
    <AbsoluteFill style={{ background: '#fff' }}>
      {O > 0 ? (
        <Sequence durationInFrames={O} name="Opening">
          <Opening title={props.title || 'STUDIO'} kicker={props.kicker} cast={cast} subjectMode={subjectMode} />
        </Sequence>
      ) : null}
      <Sequence from={O} durationInFrames={tl.dialogFrames} name="Dialog">
        <Stage {...stageProps} />
      </Sequence>
      <Sequence from={closeStart} durationInFrames={tl.closingFrames} name="Closing">
        <Closing
          question={props.closingQuestion || (lang === 'en' ? 'What do you think? Comment below!' : 'Menurut kalian gimana? Tulis di komentar!')}
          cta={props.cta || (lang === 'en' ? 'DROP YOUR COMMENT!' : 'TULIS DI KOMENTAR!')}
          follow={props.follow || (lang === 'en' ? 'FOLLOW FOR PART 2' : 'IKUTI BUAT PART 2')}
          lang={lang}
          freezeAt={Math.max(0, tl.dialogFrames - 1)}
          stageProps={{ ...stageProps, frameOffset: Math.max(0, tl.dialogFrames - 12) }}
        />
      </Sequence>

      {tl.lines.map((l) => (l.audioSrc ? (
        <Sequence key={`a${l.idx}`} from={O + l.audioStart} durationInFrames={l.audioFrames + 4} name={`Suara ${l.idx + 1}`}>
          <Html5Audio src={resolveSrc(l.audioSrc)} volume={1} />
        </Sequence>
      ) : null))}

      {cues.map((c, i) => {
        const src = sfxSrc(props.sfxBase, c.name);
        return src ? (
          <Sequence key={`s${i}`} from={c.at} durationInFrames={75} name={`SFX ${c.name}`}>
            <Html5Audio src={src} volume={SFX_VOLUME[c.name] ?? 0.7} />
          </Sequence>
        ) : null;
      })}

      {props.bgm?.src ? <Html5Audio src={resolveSrc(props.bgm.src)} loop volume={bgmVolume} /> : null}
    </AbsoluteFill>
  );
};
