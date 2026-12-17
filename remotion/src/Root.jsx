import React from 'react';
import { Composition } from 'remotion';
import { KomikEpisode } from './KomikEpisode.jsx';
import { CinemaEpisode, buildCinemaTimeline } from './CinemaEpisode.jsx';
import { ThreeEpisode } from './ThreeEpisode.jsx';
import { buildTimeline } from './lib/timeline.js';
import { FPS, H, W } from './lib/util.js';

const PREVIEW_PROPS = {
  title: 'SALDO TINGGAL 2 RIBU',
  kicker: 'SKETSA KOMIK',
  topCaption: '',
  visualStyle: 'komik_2d',
  audience: 'teens',
  closingQuestion: 'Kamu pernah begini juga?',
  cast: [{ id: 'udin', side: 'left' }, { id: 'sari', side: 'right' }],
  sfxBase: 'sfx/',
  lines: [
    { speaker: 'udin', spokenLine: 'Lho, kok saldo tinggal dua ribu?!', mood: 'kaget_melotot', pose: 'pegang_kepala', action: 'stumble_back', camera: 'snap_zoom_shake', bg: 'kamar_kos', sfx: 'vine_boom', textFx: 'LHO?!', audioDurSec: 2 },
    { speaker: 'sari', spokenLine: 'Kemarin kamu beli apa aja?', mood: 'curiga', pose: 'tangan_pinggang', action: 'lean_in', listenerMood: 'datar', camera: 'two_shot', bg: 'kamar_kos', audioDurSec: 1.8 }
  ]
};

const THREE_PREVIEW_PROPS = {
  ...PREVIEW_PROPS,
  title: 'ANIMASI 3D IRIS XE',
  visualStyle: 'pixar_3d',
  shadows3d: true
};

const CINEMA_PREVIEW = {
  title: 'CONTOH 3D CINEMA',
  visualStyle: 'real_engine_3d',
  audience: 'teens',
  closingQuestion: 'Menurutmu gimana?',
  scenes: [{ spokenLine: 'Ini adalah contoh render Cinema 2.5D!', onScreenText: 'CINEMA 2.5D', slotDurSec: 3 }]
};

export const Root = () => (
  <>
    <Composition
      id="KomikEpisode"
      component={KomikEpisode}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={300}
      defaultProps={PREVIEW_PROPS}
      calculateMetadata={({ props }) => ({ durationInFrames: buildTimeline(props).total })}
    />
    <Composition
      id="ThreeEpisode"
      component={ThreeEpisode}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={300}
      defaultProps={THREE_PREVIEW_PROPS}
      calculateMetadata={({ props }) => ({ durationInFrames: buildTimeline(props).total })}
    />
    <Composition
      id="CinemaEpisode"
      component={CinemaEpisode}
      width={W}
      height={H}
      fps={FPS}
      durationInFrames={90}
      defaultProps={CINEMA_PREVIEW}
      calculateMetadata={({ props }) => ({ durationInFrames: buildCinemaTimeline(props).total })}
    />
  </>
);
