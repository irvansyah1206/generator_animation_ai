// Komposisi 3D Real-Time (@remotion/three WebGL) — Ringan untuk Intel Iris Xe, Gratis Rp 0!
import React from 'react';
import { AbsoluteFill, Html5Audio, Sequence, useCurrentFrame } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { Stage3D } from './three/Stage3D.jsx';
import { Character3D } from './three/Character3D.jsx';
import { Mechanism3D } from './three/Mechanism3D.jsx';
import { resolveThreeTheme } from './three/ThreeTheme.js';
import { getCast } from './characters/cast.js';
import { VisualDemo } from './scene/VisualDemo.jsx';
import { Subtitle } from './overlay/Subtitle.jsx';
import { TextFx } from './overlay/TextFx.jsx';
import { Opening, Closing } from './overlay/OpenClose.jsx';
import { buildTimeline, lineAt } from './lib/timeline.js';
import { FONT_STACK, H, W, clamp, easeOutBack, resolveSrc } from './lib/util.js';

const DEFAULT_CAST = [{ id: 'udin', side: 'left' }, { id: 'sari', side: 'right' }];
const SFX_AT_LINE_START = new Set(['jangkrik', 'record_scratch']);
const SFX_VOLUME = { vine_boom: 0.9, bonk: 0.85, jangkrik: 0.55, whoosh: 0.6, rimshot: 0.8, tet_tot: 0.7, record_scratch: 0.7, pop: 0.7, ding: 0.6, boing: 0.75 };

function sfxSrc(base, name) {
  if (!name || name === 'none') return null;
  return resolveSrc(`${base || 'sfx/'}${name}.wav`);
}

function stateFor(line, charId) {
  if (!line) return { mood: 'normal', pose: 'diam', action: 'idle_alive' };
  if (line.speaker === charId) {
    return { mood: line.mood || 'normal', pose: line.pose || 'diam', action: line.action || 'idle_alive' };
  }
  return {
    mood: line.listenerMood || 'normal',
    pose: line.listenerPose || 'diam',
    action: line.listenerAction || 'idle_alive'
  };
}

const ThreeDialogScene = ({
  lines,
  cast = [],
  topCaption,
  hookTitle = '',
  visualStyle = 'pixar_3d',
  audience = 'teens',
  lang = 'id',
  subjectMode = 'character_acting',
  objectPreset = 'process_nodes',
  parts3d = [],
  showSubtitles = true,
  shadows3d = true,
  frameOffset = 0
}) => {
  const curF = useCurrentFrame();
  const f = curF + frameOffset;
  const threeTheme = resolveThreeTheme(visualStyle, audience);
  const line = lineAt(lines, f);
  const prev = line && line.idx > 0 ? lines[line.idx - 1] : null;
  const lineSceneMode = line?.sceneMode || (subjectMode === 'object_mechanism' ? 'object' : 'actor');
  const isObjectMode = lineSceneMode === 'object' || cast.length === 0;
  const hasActorAndObject = lineSceneMode === 'actor_and_object' && cast.length > 0;
  const hasDemo = Boolean(!isObjectMode && !hasActorAndObject && line?.visualDemo && line.visualDemo.type && line.visualDemo.type !== 'none');
  const speakerCast = !isObjectMode ? (cast.find((c) => c.id === line?.speaker) || cast[0]) : null;
  const speakerInfo = speakerCast ? getCast(speakerCast) : { skin: '#F6C9A0' };
  const tLine = f - (line?.start ?? 0);
  const tAudio = f - (line?.audioStart ?? 0);
  const fxX = speakerCast?.side === 'left' ? 380 : 620;
  const capIn = easeOutBack(clamp(f / 8, 0, 1), 1.8);
  const showColdHook = Boolean(hookTitle) && f < 34 && !hasDemo;
  const hookOut = f > 26 ? clamp(1 - (f - 26) / 8, 0, 1) : 1;

  const sideX3d = { left: -0.95, right: 0.95 };
  const activeCastList = isObjectMode
    ? []
    : (hasActorAndObject ? [speakerCast].filter(Boolean) : cast);

  return (
    <AbsoluteFill style={{ background: '#111', overflow: 'hidden' }}>
      <ThreeCanvas
        width={W}
        height={H}
        shadows={shadows3d}
        dpr={[1, 1]}
        camera={{ position: [0, 1.4, 5.5], fov: 40 }}
        style={{ width: W, height: H }}
      >
        <Stage3D
          bg={isObjectMode ? 'kantor' : (line?.bg || 'kamar_kos')}
          threeTheme={threeTheme}
          line={line}
          frame={f}
          speakerSide={isObjectMode || hasActorAndObject ? 'center' : (speakerCast?.side || 'left')}
          hasDemo={hasDemo}
          isObjectMode={isObjectMode}
        >
          {isObjectMode ? (
            <Mechanism3D
              line={line}
              frame={f}
              threeTheme={threeTheme}
              objectPreset={objectPreset}
              parts3d={parts3d}
            />
          ) : (
            <>
              {activeCastList.map((c, i) => {
                const st = stateFor(line, c.id);
                const pst = stateFor(prev, c.id);
                const isSpeaker = line?.speaker === c.id;
                let talk = 0;
                if (isSpeaker && tAudio >= 0 && tAudio < (line.audioFrames || 0)) {
                  talk = Number((line.mouth || [])[tAudio] || 0);
                }
                const poseT = pst.pose === st.pose ? 1 : tLine / 6;
                const facing = hasActorAndObject ? 1 : (c.side === 'left' ? 1 : -1);
                const posX = hasActorAndObject ? -1.05 : (sideX3d[c.side] ?? 0);
                const fingerCount = isSpeaker
                  ? (Number(line?.fingerCount) || (line?.visualDemo?.type === 'fingers' ? Math.min(5, Number(line.visualDemo.left || 0)) : 0))
                  : 0;
                return (
                  <Character3D
                    key={c.id}
                    castId={c.id}
                    member={c}
                    position={[posX, 0, isSpeaker ? 0.15 : -0.15]}
                    facing={facing}
                    mood={st.mood}
                    prevPose={pst.pose}
                    pose={st.pose}
                    poseT={poseT}
                    action={st.action}
                    tLine={tLine}
                    tAudio={tAudio}
                    talkLevel={talk}
                    fingerCount={fingerCount}
                    threeTheme={threeTheme}
                    frame={f}
                    seed={i * 31 + 7}
                  />
                );
              })}
              {hasActorAndObject && (
                <group position={[0.78, 0.15, -0.05]} scale={[0.72, 0.72, 0.72]}>
                  <Mechanism3D
                    line={line}
                    frame={f}
                    threeTheme={threeTheme}
                    objectPreset={objectPreset}
                    parts3d={parts3d}
                  />
                </group>
              )}
            </>
          )}
        </Stage3D>
      </ThreeCanvas>

      {hasDemo ? (
        <VisualDemo demo={line.visualDemo} tAudio={Math.max(0, tAudio)} audioFrames={line.audioFrames || 60} skin={speakerInfo.skin} lang={lang} />
      ) : null}

      {showColdHook ? (
        <div style={{
          position: 'absolute', top: 260, left: 50, right: 140, display: 'flex', justifyContent: 'center',
          opacity: hookOut, transform: `scale(${(0.75 + 0.25 * capIn).toFixed(3)}) rotate(-2deg)`
        }}>
          <div style={{
            background: threeTheme.hookBg, color: '#fff', border: '8px solid #111', borderRadius: 26,
            padding: '14px 34px', fontFamily: FONT_STACK, fontSize: 54, lineHeight: 1.08, textAlign: 'center',
            boxShadow: '0 10px 0 #111'
          }}>
            {hookTitle}
          </div>
        </div>
      ) : null}

      {line?.textFx && !hasDemo && !showColdHook ? (
        <TextFx text={line.textFx} t={tAudio} x={fxX} y={isObjectMode ? 245 : 420} seed={line.idx * 5 + 2} tilt={-4} />
      ) : null}

      {topCaption && !showColdHook ? (
        <div style={{ position: 'absolute', top: 225, left: 50, right: 140, display: 'flex', justifyContent: 'center', transform: `translateY(${((1 - capIn) * -120).toFixed(1)}px)` }}>
          <div style={{
            maxWidth: 860, background: '#fff', border: '7px solid #111', borderRadius: 22, padding: '10px 24px',
            fontFamily: FONT_STACK, fontSize: 38, lineHeight: 1.15, color: '#111', textAlign: 'center', boxShadow: '0 8px 0 #111'
          }}>
            {topCaption}
          </div>
        </div>
      ) : null}

      {showSubtitles ? <Subtitle line={line} f={f} cast={cast} lang={lang} subjectMode={isObjectMode ? 'object_mechanism' : 'character_acting'} /> : null}
    </AbsoluteFill>
  );
};

export const ThreeEpisode = (props) => {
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
    visualStyle: props.visualStyle || 'pixar_3d',
    audience: props.audience || 'teens',
    lang,
    subjectMode,
    objectPreset: props.objectPreset || 'process_nodes',
    parts3d: props.parts3d || [],
    showSubtitles: props.showSubtitles !== false,
    shadows3d: props.shadows3d !== false
  };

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
    <AbsoluteFill style={{ background: '#111' }}>
      {O > 0 ? (
        <Sequence durationInFrames={O} name="Opening">
          <Opening title={props.title || '3D ANIMATION'} kicker={props.kicker} cast={cast} subjectMode={subjectMode} />
        </Sequence>
      ) : null}
      <Sequence from={O} durationInFrames={tl.dialogFrames} name="Dialog3D">
        <ThreeDialogScene {...stageProps} />
      </Sequence>
      <Sequence from={closeStart} durationInFrames={tl.closingFrames} name="Closing">
        <Closing
          question={props.closingQuestion || (lang === 'en' ? 'What do you think? Comment below!' : 'Menurut kalian gimana? Tulis di komentar!')}
          cta={props.cta || (lang === 'en' ? 'DROP YOUR COMMENT!' : 'TULIS DI KOMENTAR!')}
          follow={props.follow || (lang === 'en' ? 'FOLLOW FOR PART 2' : 'IKUTI BUAT PART 2')}
          lang={lang}
          freezeAt={Math.max(0, tl.dialogFrames - 1)}
          stageProps={{ ...stageProps, frameOffset: Math.max(0, tl.dialogFrames - 12) }}
          StageComponent={ThreeDialogScene}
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
