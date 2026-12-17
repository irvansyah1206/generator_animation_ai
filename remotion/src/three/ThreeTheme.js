// Mesin Tema 3D Real-Time (@remotion/three) per Style 3D & Audiens
// Mengatur material, pencahayaan, proporsi chibi/pixar/UE5, dan framerate stop-motion claymation!

export function resolveThreeTheme(visualStyle = 'pixar_3d', audience = 'teens') {
  const style = String(visualStyle || 'pixar_3d');
  const aud = String(audience || 'teens');

  let base = {
    styleKey: style,
    audienceKey: aud,
    label: '3D Pixar / Toy Animation',
    skinRoughness: 0.52,
    clothRoughness: 0.78,
    hairRoughness: 0.55,
    metalness: 0.04,
    headScale: 1.05,
    chibiMode: false,
    stepFps: 30,
    ambientIntensity: 0.78,
    keyColor: '#FFF4E0',
    keyIntensity: 2.1,
    rimColor: '#74C0FC',
    rimIntensity: 0.9,
    skyColor: '#CFE8FF',
    floorTint: '#FFFFFF',
    hookBg: '#E8590C',
    speedFactor: 1.0
  };

  if (style === 'cute_3d_chibi') {
    base = {
      ...base,
      label: '3D Cute Chibi / Vinyl Toy',
      skinRoughness: 0.22,
      clothRoughness: 0.28,
      hairRoughness: 0.25,
      metalness: 0.10,
      headScale: 1.34,
      chibiMode: true,
      stepFps: 30,
      ambientIntensity: 0.92,
      keyColor: '#FFFFFF',
      keyIntensity: 1.95,
      rimColor: '#FF8FB1',
      rimIntensity: 1.15,
      skyColor: '#FFE3EC',
      hookBg: '#E64980',
      speedFactor: 1.08
    };
  } else if (style === 'real_engine_3d') {
    base = {
      ...base,
      label: 'Real Engine 3D (UE5 Sinematik)',
      skinRoughness: 0.40,
      clothRoughness: 0.60,
      hairRoughness: 0.42,
      metalness: 0.16,
      headScale: 0.93,
      chibiMode: false,
      stepFps: 30,
      ambientIntensity: 0.52,
      keyColor: '#FFE5C4',
      keyIntensity: 2.45,
      rimColor: '#339AF0',
      rimIntensity: 1.65,
      skyColor: '#1E2A4A',
      hookBg: '#1C7ED6',
      speedFactor: 1.04
    };
  } else if (style === 'claymation_3d') {
    base = {
      ...base,
      label: '3D Claymation (Stop-Motion Plastisin)',
      skinRoughness: 0.95,
      clothRoughness: 0.96,
      hairRoughness: 0.94,
      metalness: 0.0,
      headScale: 1.08,
      chibiMode: false,
      stepFps: 12,
      ambientIntensity: 0.80,
      keyColor: '#FFF1D6',
      keyIntensity: 1.95,
      rimColor: '#FFD43B',
      rimIntensity: 0.72,
      skyColor: '#F3E9DC',
      hookBg: '#D9480F',
      speedFactor: 0.95
    };
  }

  if (aud === 'kids_tk_sd') {
    base.headScale = Number((base.headScale * 1.06).toFixed(3));
    if (style !== 'cute_3d_chibi') base.hookBg = '#FF6B6B';
  } else if (aud === 'teens') {
    base.speedFactor = Number((base.speedFactor * 1.06).toFixed(3));
  } else if (aud === 'general_family') {
    base.speedFactor = Number((base.speedFactor * 0.95).toFixed(3));
  }

  return base;
}
