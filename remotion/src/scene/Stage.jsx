// Panggung dialog & panggung objek v4: mendukung character_acting (2 tokoh) dan object_mechanism (100% tanpa orang!)
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Background } from './Background.jsx';
import { MechanismStage2D } from './MechanismStage2D.jsx';
import { Character } from '../characters/Character.jsx';
import { getCast } from '../characters/cast.js';
import { resolveTheme } from '../lib/theme.js';
import { computeCamera, cameraTransform } from './camera.js';
import { VisualDemo } from './VisualDemo.jsx';
import { DustPuff, EmotionFx, SpeedLines } from './CartoonFx.jsx';
import { Subtitle } from '../overlay/Subtitle.jsx';
import { TextFx } from '../overlay/TextFx.jsx';
import { lineAt } from '../lib/timeline.js';
import { FONT_STACK, clamp, easeOutBack } from '../lib/util.js';

const FEET_Y = 1395;
const SIDE_X = { left: 300, right: 780 };
const CENTER = [540, 930];
const HOP_MOODS = new Set(['kaget_melotot', 'panik', 'marah']);
const DUST_ACTIONS = new Set(['run_in', 'jump_excited', 'stumble_back', 'pace_panic']);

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

export const Stage = ({
  lines,
  cast = [],
  topCaption,
  hookTitle = '',
  visualStyle = 'komik_2d',
  audience = 'teens',
  lang = 'id',
  subjectMode = 'character_acting',
  objectPreset = 'process_nodes',
  svgParts = [],
  showSubtitles = true,
  frameOffset = 0
}) => {
  const curF = useCurrentFrame();
  const f = curF + frameOffset;
  const theme = resolveTheme(visualStyle, audience);
  const line = lineAt(lines, f);
  const prev = line && line.idx > 0 ? lines[line.idx - 1] : null;
  const lineSceneMode = line?.sceneMode || (subjectMode === 'object_mechanism' ? 'object' : 'actor');
  const isObjectMode = lineSceneMode === 'object' || cast.length === 0;
  const hasActorAndObject = lineSceneMode === 'actor_and_object' && cast.length > 0;
  const showObject = isObjectMode || hasActorAndObject;
  const hasDemo = Boolean(!showObject && line?.visualDemo && line.visualDemo.type && line.visualDemo.type !== 'none');

  const speakerCast = !isObjectMode ? (cast.find((c) => c.id === line?.speaker) || cast[0]) : null;
  const speakerInfo = speakerCast ? getCast(speakerCast) : { skin: '#F6C9A0' };
  const speakerX = speakerCast ? (hasActorAndObject ? 245 : (SIDE_X[speakerCast.side] ?? 540)) : 540;
  const focus = isObjectMode ? [540, 720] : [speakerX, FEET_Y - 520];
  const camLine = (hasDemo || hasActorAndObject) ? { ...line, camera: 'two_shot' } : line;
  const cam = computeCamera(camLine, f, focus, CENTER);
  const tLine = f - (line?.start ?? 0);
  const tAudio = f - (line?.audioStart ?? 0);

  const charScale = hasActorAndObject ? 0.78 : (hasDemo ? 0.78 : 0.96);
  const charY = hasActorAndObject ? 1455 : (hasDemo ? 1475 : FEET_Y);
  const maxJump = (hasDemo || hasActorAndObject) ? 36 : 105;
  const showSpeed = (line?.camera === 'snap_zoom_shake' && tAudio >= 0 && tAudio < 14) ||
    (!isObjectMode && (line?.action === 'run_in' || line?.action === 'stumble_back') && tLine < 16);

  const activeCastList = isObjectMode
    ? []
    : (hasActorAndObject ? [speakerCast].filter(Boolean) : cast);

  const fxList = [];
  const characters = activeCastList.map((c, i) => {
    const st = stateFor(line, c.id);
    const pst = stateFor(prev, c.id);
    const isSpeaker = line?.speaker === c.id;
    let talk = 0;
    if (isSpeaker && tAudio >= 0 && tAudio < (line.audioFrames || 0)) {
      talk = Number((line.mouth || [])[tAudio] || 0);
    }
    const poseT = pst.pose === st.pose ? 1 : tLine / 6;
    let hop = 0;
    if (isSpeaker && st.action === 'idle_alive' && HOP_MOODS.has(st.mood) && tAudio >= 0 && tAudio < 8) {
      hop = Math.sin((tAudio / 8) * Math.PI) * (hasDemo ? 18 : 30);
    }
    const facing = hasActorAndObject ? 1 : (c.side === 'left' ? 1 : -1);
    const cx = hasActorAndObject ? 245 : (SIDE_X[c.side] ?? 540);
    const fingerCount = isSpeaker ? (Number(line?.fingerCount) || (line?.visualDemo?.type === 'fingers' ? Math.min(5, Number(line.visualDemo.left || 0)) : 0)) : 0;

    if (DUST_ACTIONS.has(st.action)) {
      fxList.push(<DustPuff key={`d_${c.id}`} x={cx} y={charY} t={tLine} facing={facing} />);
    }
    fxList.push(<EmotionFx key={`e_${c.id}`} mood={st.mood} x={cx} y={charY} frame={f} facing={facing} />);

    return (
      <Character
        key={c.id}
        castId={c.id}
        member={c}
        x={cx}
        y={charY}
        scale={charScale}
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
        lookAtDemo={hasDemo || hasActorAndObject}
        maxJump={maxJump}
        theme={theme}
        frame={f}
        seed={i * 31 + 7}
        hop={hop}
      />
    );
  });

  const fxX = speakerCast?.side === 'left' ? 380 : 620;
  const capIn = easeOutBack(clamp(f / 8, 0, 1), 1.8);
  const showColdHook = Boolean(hookTitle) && f < 34 && !hasDemo && !isObjectMode;
  const hookOut = f > 26 ? clamp(1 - (f - 26) / 8, 0, 1) : 1;

  return (
    <AbsoluteFill style={{ background: isObjectMode ? '#0F172A' : '#fff', overflow: 'hidden' }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', filter: cam.blur ? `blur(${cam.blur.toFixed(1)}px)` : undefined }}>
        <g transform={cameraTransform(cam, 0.75)}>
          <Background bg={isObjectMode ? 'kantor' : (line?.bg || 'kamar_kos')} frame={f} theme={theme} lang={lang} isObjectMode={isObjectMode} />
          <SpeedLines active={showSpeed} frame={f} />
        </g>
        <g transform={cameraTransform(cam, 1)}>
          {isObjectMode ? (
            <MechanismStage2D line={line} frame={f} theme={theme} objectPreset={objectPreset} svgParts={svgParts} />
          ) : (
            <>
              {characters}
              {fxList}
              {hasActorAndObject && (
                <g transform="translate(360 155) scale(0.64)">
                  <MechanismStage2D line={line} frame={f} theme={theme} objectPreset={objectPreset} svgParts={svgParts} />
                </g>
              )}
            </>
          )}
        </g>
      </svg>

      {hasDemo && !isObjectMode ? (
        <VisualDemo demo={line.visualDemo} tAudio={Math.max(0, tAudio)} audioFrames={line.audioFrames || 60} skin={speakerInfo.skin} lang={lang} />
      ) : null}

      {showColdHook ? (
        <div style={{
          position: 'absolute', top: 260, left: 50, right: 140, display: 'flex', justifyContent: 'center',
          opacity: hookOut, transform: `scale(${(0.75 + 0.25 * capIn).toFixed(3)}) rotate(-2deg)`
        }}>
          <div style={{
            background: theme.hookBg, color: '#fff', border: '8px solid #111', borderRadius: 26,
            padding: '14px 34px', fontFamily: FONT_STACK, fontSize: 54, lineHeight: 1.08, textAlign: 'center',
            boxShadow: '0 10px 0 #111'
          }}>
            {hookTitle}
          </div>
        </div>
      ) : null}

      {line?.textFx && !hasDemo && !showColdHook ? <TextFx text={line.textFx} t={tAudio} x={fxX} y={isObjectMode ? 245 : 420} seed={line.idx * 5 + 2} tilt={-4} /> : null}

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
