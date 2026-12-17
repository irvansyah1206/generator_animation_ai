// Mesin Tema Visual Otomatis per visualStyle & audience (2D Anime, Kartun, Komik, Flat 2D, Storybook)

export function resolveTheme(visualStyle = 'komik_2d', audience = 'teens') {
  const style = String(visualStyle || 'komik_2d');
  const aud = String(audience || 'teens');

  let base = {
    styleKey: style,
    audienceKey: aud,
    inkColor: '#141414',
    stroke: 7.5,
    bgStroke: 5.5,
    flatVector: false,
    cartoonGloves: false,
    paperWash: false,
    elasticity: 1.0,
    headScale: 0.92,
    bodyScaleY: 1.04,
    jawStyle: 'cartoon', // 'anime' | 'cartoon' | 'soft'
    eyeStyle: 'cartoon', // 'anime' | 'cartoon'
    celShadeOpacity: 0.16,
    hairHighlight: true,
    accentColor: '#FFD43B',
    hookBg: '#E03131',
    subtitleActive: '#FFD43B',
    speedFactor: 1.0,
    alwaysBlush: false
  };

  if (style === 'anime_comic') {
    base = {
      ...base,
      inkColor: '#1B1F3B',
      stroke: 4.8,
      bgStroke: 4.0,
      headScale: 0.85,
      bodyScaleY: 1.12,
      jawStyle: 'anime',
      eyeStyle: 'anime',
      celShadeOpacity: 0.22,
      hairHighlight: true,
      accentColor: '#38D9A9',
      hookBg: '#5F3DC4',
      subtitleActive: '#FFE066',
      speedFactor: 1.1
    };
  } else if (style === 'flat_2d') {
    base = {
      ...base,
      inkColor: 'transparent',
      stroke: 0,
      bgStroke: 0,
      flatVector: true,
      headScale: 0.88,
      bodyScaleY: 1.06,
      jawStyle: 'soft',
      eyeStyle: 'cartoon',
      celShadeOpacity: 0.18,
      hairHighlight: false,
      accentColor: '#4DABF7',
      hookBg: '#1971C2',
      subtitleActive: '#FFD43B',
      speedFactor: 0.96
    };
  } else if (style === 'storybook_2d') {
    base = {
      ...base,
      inkColor: '#4A3525',
      stroke: 4.5,
      bgStroke: 3.5,
      paperWash: true,
      headScale: 0.92,
      bodyScaleY: 1.03,
      jawStyle: 'soft',
      eyeStyle: 'cartoon',
      celShadeOpacity: 0.11,
      hairHighlight: false,
      alwaysBlush: true,
      accentColor: '#FFA94D',
      hookBg: '#D9480F',
      subtitleActive: '#FFE066',
      speedFactor: 0.9
    };
  } else if (style === 'classic_cartoon_2d') {
    base = {
      ...base,
      inkColor: '#111111',
      stroke: 7.2,
      bgStroke: 5.5,
      cartoonGloves: true,
      elasticity: 1.25,
      headScale: 0.96,
      bodyScaleY: 1.01,
      jawStyle: 'cartoon',
      eyeStyle: 'cartoon',
      celShadeOpacity: 0.15,
      accentColor: '#FFD43B',
      hookBg: '#E8590C',
      subtitleActive: '#FFD43B',
      speedFactor: 1.14
    };
  }

  // Penyesuaian halus sesuai Target Audiens
  if (aud === 'kids_tk_sd') {
    base.headScale = Number((base.headScale * 1.06).toFixed(3));
    base.alwaysBlush = true;
    base.accentColor = '#FFD43B';
    if (style !== 'storybook_2d') base.hookBg = '#FF6B6B';
  } else if (aud === 'teens') {
    base.speedFactor = Number((base.speedFactor * 1.08).toFixed(3));
  } else if (aud === 'general_family') {
    base.speedFactor = Number((base.speedFactor * 0.94).toFixed(3));
    if (style !== 'flat_2d') base.hookBg = '#1971C2';
  }

  return base;
}

export function bodyShapeMetrics(bodyType = 'average', ageGroup = 'teen') {
  const ageScale = ageGroup === 'kid' ? 0.86 : (ageGroup === 'adult' ? 1.04 : 1.0);
  const ageHeadBoost = ageGroup === 'kid' ? 1.12 : (ageGroup === 'adult' ? 0.95 : 1.0);
  const map = {
    slim: { shoulderW: 72, waistW: 86, limbW: 28, legW: 36, bodyStretchY: 1.04, scaleX: 0.93 },
    average: { shoulderW: 84, waistW: 108, limbW: 34, legW: 44, bodyStretchY: 1.0, scaleX: 1.0 },
    chubby: { shoulderW: 104, waistW: 136, limbW: 42, legW: 52, bodyStretchY: 0.96, scaleX: 1.08 },
    tall: { shoulderW: 84, waistW: 100, limbW: 32, legW: 40, bodyStretchY: 1.12, scaleX: 0.97 },
    petite: { shoulderW: 72, waistW: 94, limbW: 30, legW: 38, bodyStretchY: 0.88, scaleX: 0.92 },
    athletic: { shoulderW: 102, waistW: 96, limbW: 38, legW: 48, bodyStretchY: 1.05, scaleX: 1.02 }
  };
  const m = map[bodyType] || map.average;
  return {
    ...m,
    ageScale,
    ageHeadBoost,
    totalHeightScale: Number((m.bodyStretchY * ageScale).toFixed(3))
  };
}
