const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const komik = require('../komik/engine');
const ROOT = path.resolve(__dirname, '..');
const FFMPEG_BIN = require('ffmpeg-static');
const FFPROBE_BIN = require('ffprobe-static').path;

test('normalizeKomikBlueprint memperbaiki enum, mengunci bg, auto-generate cast, dan auto-deteksi jari', () => {
  const raw = {
    researchTitle: 'Belajar Hitung Jari',
    lines: [
      { speaker: 'alien', spokenLine: 'Ayo angkat 2 jari lalu tambah 3 jari ya!', mood: 'aneh', pose: 'terbang', camera: 'orbit', bg: 'kelas', sfxCue: 'laser' },
      { speaker: 'sari', spokenLine: 'Sekarang hitung 2 apel ditambah 3 jeruk!', mood: 'senang', pose: 'nunjuk', camera: 'two_shot', bg: 'kantor', sfxCue: 'none' },
      { speaker: 'udin', spokenLine: 'Wah gampang banget ternyata!', mood: 'kaget_melotot', pose: 'pegang_kepala', camera: 'two_shot', bg: 'taman', sfxCue: 'none' },
      { speaker: 'sari', spokenLine: 'Coba jawab di komentar ya!', mood: 'senang', pose: 'dadah', camera: 'two_shot', bg: 'kelas', sfxCue: 'none' }
    ]
  };
  const bp = komik.normalizeKomikBlueprint(raw, { topic: 'Belajar Hitung Jari', audience: 'kids_tk_sd' });
  const scenes = bp.episodes[0].scenes;
  assert.equal(scenes.length, 4);
  assert.equal(bp.cast.length, 2);
  assert.notEqual(bp.cast[0].name, bp.cast[1].name);
  // Latar dikunci ke latar awal ('kelas')
  assert.ok(scenes.every((s) => s.bg === 'kelas'));
  // Auto-deteksi hitung jari pada baris 1 (khusus kids_tk_sd)
  assert.equal(scenes[0].visualDemo?.type, 'fingers');
  assert.equal(scenes[0].visualDemo?.left, 2);
  assert.equal(scenes[0].visualDemo?.right, 3);
  assert.equal(scenes[0].visualDemo?.op, '+');
  assert.equal(scenes[0].fingerCount, 2);
  // Auto-deteksi hitung benda pada baris 2
  assert.equal(scenes[1].visualDemo?.type, 'count_objects');
  assert.equal(scenes[1].visualDemo?.item, 'apel');
  assert.equal(scenes[1].visualDemo?.itemB, 'jeruk');
  // Action default terisi
  assert.ok(komik.ACTION_KEYS.includes(scenes[0].action));
  // Punchline (index 2, tanpa demo) dipaksa snap_zoom_shake + vine_boom
  assert.equal(scenes[2].camera, 'snap_zoom_shake');
  assert.equal(scenes[2].sfxCue, 'vine_boom');
  assert.ok(bp.episodes[0].closingQuestion.length > 5);
});

test('Strategi visual berbeda per audiens & tidak ada bias jari untuk Remaja/Umum', () => {
  const pTeens = komik.buildKomikDirectorPrompt({ topic: 'Tips Nabung Gen Z', audience: 'teens', durationSec: 30 });
  const pGen = komik.buildKomikDirectorPrompt({ topic: 'Cara Urus Paspor', audience: 'general_family', durationSec: 30 });
  const pKids = komik.buildKomikDirectorPrompt({ topic: 'Belajar Penjumlahan', audience: 'kids_tk_sd', durationSec: 30 });

  assert.ok(pTeens.includes('DILARANG memakai "fingers"'));
  assert.ok(!pTeens.includes('hitung dua tambah tiga pakai jari'));
  assert.ok(pGen.includes('doc_card'));
  assert.ok(!pGen.includes('hitung dua tambah tiga pakai jari'));
  assert.ok(pKids.includes('ANAK TK/SD'));

  // Auto-detector tidak boleh memunculkan fingers di audiens teens/general_family
  assert.equal(komik.detectAutoVisualDemo('Cincin di 2 jari ini mahal banget', 'teens'), null);
  assert.equal(komik.detectAutoVisualDemo('Ayo hitung 2 jari tambah 3 jari', 'kids_tk_sd')?.type, 'fingers');

  // Validasi doc_card & webQuery di image_card
  const doc = komik.sanitizeVisualDemo({
    type: 'doc_card', docType: 'berkas', title: 'SYARAT PASPOR', stamp: 'WAJIB!',
    fields: [{ label: 'KTP Asli', value: 'Aktif' }, { label: 'KK', value: 'Asli + Copy' }]
  }, '', 'general_family');
  assert.equal(doc.type, 'doc_card');
  assert.equal(doc.fields.length, 2);

  const imgWeb = komik.sanitizeVisualDemo({
    type: 'image_card', title: 'PASPOR', caption: 'Contoh paspor', webQuery: 'indonesian passport', source: 'web'
  }, '', 'general_family');
  assert.equal(imgWeb.webQuery, 'indonesian passport');
});

test('generateCastFromTopic menghasilkan tokoh berbeda untuk topik berbeda', () => {
  const c1 = komik.generateCastFromTopic(null, 'Cara Berhitung Pakai Jari');
  const c2 = komik.generateCastFromTopic(null, 'Tips Merakit Komputer Gaming');
  assert.equal(c1.length, 2);
  assert.equal(c2.length, 2);
  assert.notEqual(JSON.stringify(c1), JSON.stringify(c2));
});

test('sanitizeSvgMarkup meloloskan vektor aman dan membuang script/onload', () => {
  const dirty = '<svg viewBox="0 0 100 100"><script>alert(1)</script><g onload="evil()"><circle cx="50" cy="50" r="30" fill="#FFD43B" stroke="#111" stroke-width="6"/></g></svg>';
  const clean = komik.sanitizeSvgMarkup(dirty);
  assert.ok(clean.includes('<circle'));
  assert.ok(!clean.includes('<script'));
  assert.ok(!clean.includes('onload'));
  assert.ok(!clean.includes('<svg'));
});

test('sanitizeVisualDemo & compileKomikVisualDetails mendukung timeline dan image_card', async () => {
  const tl = komik.sanitizeVisualDemo({ type: 'timeline', title: 'SEDUH V60', steps: ['Panaskan air 90C', 'Basahi filter', 'Tuang melingkar'] }, '');
  assert.equal(tl.type, 'timeline');
  assert.equal(tl.steps.length, 3);

  const imgCard = komik.sanitizeVisualDemo({
    type: 'image_card',
    title: 'KOPI V60',
    caption: 'Tuang pelan 30 detik',
    badges: ['90°C', '30 dtk'],
    imagePrompt: 'Bold black outline 2D comic illustration of V60 coffee dripper'
  }, '');
  assert.equal(imgCard.type, 'image_card');
  assert.equal(imgCard.badges.length, 2);

  const ep = {
    scenes: [
      { sceneNumber: 1, sectionLabel: 'HOOK', spokenLine: 'Mau seduh kopi V60 enak?', visualDemo: null },
      { sceneNumber: 2, sectionLabel: 'STEP', spokenLine: 'Pakai air sembilan puluh derajat ya!', visualDemo: null }
    ]
  };
  await komik.compileKomikVisualDetails({
    episode: ep,
    topic: 'Cara Seduh Kopi V60',
    mustIncludePoints: 'Air 90 derajat, tuang melingkar 30 detik',
    generateGeminiJsonSmart: async () => ({
      data: {
        updates: [
          { sceneNumber: 2, visualDemo: { type: 'image_card', title: 'AIR 90°C', caption: 'Tuang melingkar 30 detik', badges: ['90°C', '30 dtk'], imagePrompt: 'V60 dripper comic art' } }
        ]
      }
    })
  });
  assert.equal(ep.scenes[1].visualDemo?.type, 'image_card');
  assert.equal(ep.scenes[1].visualDemo?.title, 'AIR 90°C');
});

test('ensureComicSfx menghasilkan seluruh SFX komedi dan BGM bouncy', async () => {
  await komik.ensureComicSfx();
  const sfxDir = path.join(ROOT, 'runtime_assets', 'sfx_komik');
  const expected = ['vine_boom.wav', 'bonk.wav', 'jangkrik.wav', 'whoosh.wav', 'rimshot.wav', 'tet_tot.wav', 'record_scratch.wav', 'pop.wav', 'ding.wav', 'boing.wav', 'bgm_komik_bouncy.wav'];
  for (const f of expected) {
    const p = path.join(sfxDir, f);
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 1000, `Missing SFX/BGM: ${f}`);
  }
});

test('analyzeMouthEnvelope mendeteksi diam -> bunyi -> diam pada audio sintetis', async () => {
  const tmpWav = path.join(ROOT, 'runtime_assets', 'test_mouth_env.wav');
  execFileSync(FFMPEG_BIN, [
    '-y',
    '-f', 'lavfi', '-i', 'anullsrc=r=16000:cl=mono:d=0.4',
    '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=16000:duration=0.6',
    '-f', 'lavfi', '-i', 'anullsrc=r=16000:cl=mono:d=0.4',
    '-filter_complex', '[0:a][1:a][2:a]concat=n=3:v=0:a=1[out]',
    '-map', '[out]', tmpWav
  ], { stdio: 'pipe' });
  try {
    const env = await komik.analyzeMouthEnvelope(tmpWav, 30);
    assert.ok(env.length >= 40 && env.length <= 45, `Expected ~42 frames, got ${env.length}`);
    assert.equal(env[2], 0, 'Awal harus diam (0)');
    assert.ok(env[20] >= 2, `Tengah harus terbuka (>=2), dapat ${env[20]}`);
    assert.equal(env[env.length - 2], 0, 'Akhir harus diam (0)');
  } finally {
    if (fs.existsSync(tmpWav)) fs.unlinkSync(tmpWav);
  }
});

test('Remotion render mini v2 (cast dinamis + hitung jari + custom_svg) menghasilkan MP4 valid 1080x1920', async () => {
  await komik.ensureComicSfx();
  const serveUrl = await komik.getRemotionBundle();
  const { selectComposition, renderMedia } = require('@remotion/renderer');
  const outMp4 = path.join(ROOT, 'runtime_assets', 'test_komik_mini.mp4');
  const cast = [
    { id: 'udin', side: 'left', name: 'BIMO', gender: 'male', ageGroup: 'teen', bodyType: 'tall', headShape: 'square', outfitType: 'hoodie', skin: '#F6C9A0', hair: '#1E1E1E', hairStyle: 'topi', accessory: 'headphone', shirt: '#74C0FC', shirtDetail: '#1C7ED6', shirtPattern: 'bintang', pants: '#3B5BDB', shoes: '#212529', labelColor: '#74C0FC' },
    { id: 'sari', side: 'right', name: 'KAK RINA', gender: 'female', ageGroup: 'adult', bodyType: 'petite', headShape: 'heart', outfitType: 'dress', skin: '#F9D5B5', hair: '#5C3A21', hairStyle: 'cepol', accessory: 'kacamata_bulat', shirt: '#FF8FB1', shirtDetail: '#E64980', shirtPattern: 'saku', pants: '#495057', shoes: '#C2255C', labelColor: '#FF8FB1' }
  ];
  const inputProps = {
    title: 'HITUNG JARI',
    kicker: 'EDUKASI',
    visualStyle: 'anime_comic',
    audience: 'teens',
    closingQuestion: 'Berapa 2 + 3?',
    cta: 'KOMENTAR',
    follow: '',
    openingFrames: 12,
    closingFrames: 15,
    sfxBase: 'sfx/',
    bgm: { src: 'sfx/bgm_komik_bouncy.wav', volume: 0.2 },
    cast,
    lines: [
      {
        speaker: 'sari',
        spokenLine: 'Angkat dua jari lalu tambah tiga jari, jadi lima!',
        mood: 'senang',
        pose: 'angkat_tangan',
        fingerCount: 3,
        camera: 'two_shot',
        bg: 'kelas',
        sfx: 'pop',
        visualDemo: { type: 'fingers', left: 2, right: 3, op: '+', showResult: true, label: '2 + 3 = 5' },
        audioDurSec: 1.0,
        audioFrames: 30,
        mouth: Array.from({ length: 30 }, (_, i) => (i % 4))
      },
      {
        speaker: 'udin',
        spokenLine: 'Lihat air menguap jadi awan hujan!',
        mood: 'kaget_melotot',
        pose: 'nunjuk',
        camera: 'two_shot',
        bg: 'kelas',
        sfx: 'ding',
        visualDemo: {
          type: 'custom_svg',
          title: 'SIKLUS HUJAN',
          caption: 'Awan menurunkan tetes hujan',
          svg: '<g><ellipse cx="210" cy="95" rx="95" ry="44" fill="#A5D8FF" stroke="#111" stroke-width="7"/><circle cx="145" cy="95" r="36" fill="#A5D8FF" stroke="#111" stroke-width="7"/><circle cx="270" cy="95" r="36" fill="#A5D8FF" stroke="#111" stroke-width="7"/><line x1="165" y1="155" x2="155" y2="205" stroke="#1C7ED6" stroke-width="8" stroke-linecap="round"/><line x1="210" y1="155" x2="200" y2="205" stroke="#1C7ED6" stroke-width="8" stroke-linecap="round"/><line x1="255" y1="155" x2="245" y2="205" stroke="#1C7ED6" stroke-width="8" stroke-linecap="round"/></g>'
        },
        audioDurSec: 0.9,
        audioFrames: 27,
        mouth: Array.from({ length: 27 }, (_, i) => (i % 4))
      }
    ]
  };
  try {
    const comp = await selectComposition({ serveUrl, id: 'KomikEpisode', inputProps });
    await renderMedia({
      composition: comp,
      serveUrl,
      codec: 'h264',
      outputLocation: outMp4,
      inputProps,
      concurrency: 2
    });
    assert.ok(fs.existsSync(outMp4) && fs.statSync(outMp4).size > 20000);
    const probe = JSON.parse(execFileSync(FFPROBE_BIN, [
      '-v', 'error', '-show_format', '-show_streams', '-of', 'json', outMp4
    ], { encoding: 'utf8' }));
    const vStream = probe.streams.find((s) => s.codec_type === 'video');
    const aStream = probe.streams.find((s) => s.codec_type === 'audio');
    assert.ok(vStream, 'Harus ada stream video');
    assert.equal(vStream.width, 1080);
    assert.equal(vStream.height, 1920);
    assert.ok(aStream, 'Harus ada stream audio');
  } finally {
    if (fs.existsSync(outMp4)) fs.unlinkSync(outMp4);
  }
});

test('Remotion CinemaEpisode (3D/AI 2.5D Polish) menghasilkan MP4 valid 1080x1920', async () => {
  await komik.ensureComicSfx();
  const serveUrl = await komik.getRemotionBundle();
  const { selectComposition, renderMedia } = require('@remotion/renderer');
  const outMp4 = path.join(ROOT, 'runtime_assets', 'test_cinema_mini.mp4');
  const inputProps = {
    title: 'TEST 3D CINEMA',
    hookTitle: 'TEST 3D CINEMA',
    visualStyle: 'real_engine_3d',
    audience: 'teens',
    closingQuestion: 'Menurutmu gimana?',
    showSubtitles: true,
    bgm: { src: 'sfx/bgm_komik_bouncy.wav', volume: 0.2 },
    scenes: [
      { spokenLine: 'Ini adalah contoh Cinema 2.5D dengan subtitle Safe Zone!', onScreenText: 'CINEMA 2.5D', cameraMotion: 'zoom_in', slotDurSec: 1.5, audioDurSec: 1.4 }
    ]
  };
  try {
    const comp = await selectComposition({ serveUrl, id: 'CinemaEpisode', inputProps });
    await renderMedia({
      composition: comp,
      serveUrl,
      codec: 'h264',
      outputLocation: outMp4,
      inputProps,
      concurrency: 2
    });
    assert.ok(fs.existsSync(outMp4) && fs.statSync(outMp4).size > 15000);
    const probe = JSON.parse(execFileSync(FFPROBE_BIN, [
      '-v', 'error', '-show_format', '-show_streams', '-of', 'json', outMp4
    ], { encoding: 'utf8' }));
    const vStream = probe.streams.find((s) => s.codec_type === 'video');
    assert.equal(vStream.width, 1080);
    assert.equal(vStream.height, 1920);
  } finally {
    if (fs.existsSync(outMp4)) fs.unlinkSync(outMp4);
  }
});

test('classifyHardware mendeteksi Intel Iris Xe, NVIDIA GPU, dan UHD dengan gl & concurrency tepat', () => {
  const { classifyHardware } = require('../komik/hardware_profile');

  const iris16 = classifyHardware({
    gpuNames: ['Intel(R) Iris(R) Xe Graphics'],
    cpuCount: 8,
    totalRamBytes: 16 * 1024 * 1024 * 1024,
    envProfile: 'auto',
    envGl: 'auto'
  });
  assert.equal(iris16.tier, 'iris_xe');
  assert.equal(iris16.gl, 'angle');
  assert.equal(iris16.shadows3d, true);
  assert.equal(iris16.concurrency, 4);

  const iris8 = classifyHardware({
    gpuNames: ['Intel(R) Iris(R) Xe Graphics'],
    cpuCount: 8,
    totalRamBytes: 8 * 1024 * 1024 * 1024,
    envProfile: 'auto',
    envGl: 'auto'
  });
  assert.equal(iris8.tier, 'iris_xe');
  assert.equal(iris8.concurrency, 2);

  const uhd = classifyHardware({
    gpuNames: ['Intel(R) UHD Graphics'],
    cpuCount: 4,
    totalRamBytes: 8 * 1024 * 1024 * 1024,
    envProfile: 'auto',
    envGl: 'auto'
  });
  assert.equal(uhd.tier, 'intel_uhd');
  assert.equal(uhd.shadows3d, false);
});

test('generateCastFromTopic selalu menghasilkan bentuk & karakter berbeda walau topik sama persis', () => {
  const sig = (c) => `${c.bodyType}|${c.headShape}|${c.outfitType}|${c.hairStyle}|${c.shirt}`;
  const runs = [];
  for (let i = 0; i < 3; i++) {
    const cast = komik.generateCastFromTopic(null, 'Tips Freelance Pemula', {
      audience: 'teens',
      visualStyle: 'pixar_3d',
      forceNew: true,
      nonce: `run_${i}_${Date.now()}`
    });
    assert.equal(cast.length, 2);
    // Kedua tokoh dalam satu video wajib berbeda siluet tubuh/kepala/pakaian
    assert.notEqual(cast[0].bodyType, cast[1].bodyType);
    assert.notEqual(cast[0].headShape, cast[1].headShape);
    assert.notEqual(cast[0].outfitType, cast[1].outfitType);
    assert.notEqual(cast[0].shirt, cast[1].shirt);
    runs.push(cast.map(sig).join('__'));
  }
  assert.equal(new Set(runs).size, 3, 'Ketiga video harus memiliki kombinasi karakter berbeda');
});

test('Tema 2D (5 style) & Tema 3D (4 style) menghasilkan profil visual yang berbeda nyata', async () => {
  const { pathToFileURL } = require('node:url');
  const { resolveTheme } = await import(pathToFileURL(path.join(ROOT, 'remotion', 'src', 'lib', 'theme.js')).href);
  const { resolveThreeTheme } = await import(pathToFileURL(path.join(ROOT, 'remotion', 'src', 'three', 'ThreeTheme.js')).href);

  const tKomik = resolveTheme('komik_2d', 'teens');
  const tAnime = resolveTheme('anime_comic', 'teens');
  const tClassic = resolveTheme('classic_cartoon_2d', 'teens');
  const tFlat = resolveTheme('flat_2d', 'teens');
  const tStory = resolveTheme('storybook_2d', 'teens');

  assert.equal(tFlat.flatVector, true);
  assert.equal(tFlat.stroke, 0);
  assert.equal(tAnime.eyeStyle, 'anime');
  assert.equal(tClassic.cartoonGloves, true);
  assert.equal(tStory.inkColor, '#4A3525');
  assert.ok(tKomik.stroke > tAnime.stroke);

  const dPixar = resolveThreeTheme('pixar_3d', 'teens');
  const dChibi = resolveThreeTheme('cute_3d_chibi', 'teens');
  const dUe5 = resolveThreeTheme('real_engine_3d', 'teens');
  const dClay = resolveThreeTheme('claymation_3d', 'teens');

  assert.equal(dChibi.chibiMode, true);
  assert.ok(dChibi.headScale > dUe5.headScale);
  assert.equal(dClay.stepFps, 12);
  assert.ok(dClay.skinRoughness > 0.9);
  assert.ok(dUe5.rimIntensity > dPixar.rimIntensity);
});

test('Remotion ThreeEpisode (3D WebGL Iris Xe) menghasilkan MP4 valid 1080x1920', async () => {
  await komik.ensureComicSfx();
  const outMp4 = path.join(ROOT, 'runtime_assets', 'test_three_mini.mp4');
  const cast = [
    { id: 'udin', side: 'left', name: 'RAFI', gender: 'male', ageGroup: 'teen', bodyType: 'tall', headShape: 'square', outfitType: 'hoodie', hairStyle: 'undercut', accessory: 'headphone', shirt: '#4DABF7', shirtDetail: '#1971C2', shirtPattern: 'bintang', pants: '#343A40', shoes: '#212529', labelColor: '#4DABF7' },
    { id: 'sari', side: 'right', name: 'ZARA', gender: 'female', ageGroup: 'kid', bodyType: 'chubby', headShape: 'round', outfitType: 'overalls', hairStyle: 'cepol', accessory: 'kacamata_bulat', shirt: '#FF8FB1', shirtDetail: '#E64980', shirtPattern: 'hati', pants: '#3B5BDB', shoes: '#C2255C', labelColor: '#FF8FB1' }
  ];
  const inputProps = {
    title: 'ANIMASI 3D IRIS XE',
    kicker: '3D PIXAR',
    visualStyle: 'pixar_3d',
    audience: 'teens',
    closingQuestion: 'Bagus gak animasi 3D lokalnya?',
    cta: 'KOMENTAR',
    follow: '',
    openingFrames: 0,
    closingFrames: 12,
    sfxBase: 'sfx/',
    bgm: { src: 'sfx/bgm_komik_bouncy.wav', volume: 0.2 },
    cast,
    lines: [
      {
        speaker: 'udin',
        spokenLine: 'Ini animasi tiga dimensi langsung di laptop!',
        mood: 'senang',
        pose: 'nunjuk',
        action: 'walk_in',
        camera: 'two_shot',
        bg: 'kamar_kos',
        sfx: 'pop',
        audioDurSec: 1.0,
        audioFrames: 30,
        mouth: Array.from({ length: 30 }, (_, i) => (i % 4))
      },
      {
        speaker: 'sari',
        spokenLine: 'Bentuk tubuh dan gayanya beda tiap video!',
        mood: 'kaget_melotot',
        pose: 'angkat_tangan',
        action: 'jump_excited',
        fingerCount: 3,
        camera: 'snap_zoom_shake',
        bg: 'kamar_kos',
        sfx: 'vine_boom',
        textFx: 'KEREN!',
        audioDurSec: 1.0,
        audioFrames: 30,
        mouth: Array.from({ length: 30 }, (_, i) => (i % 4))
      }
    ]
  };
  try {
    await komik.renderMediaSmart({
      compositionId: 'ThreeEpisode',
      inputProps,
      outputLocation: outMp4
    });
    assert.ok(fs.existsSync(outMp4) && fs.statSync(outMp4).size > 25000);
    const probe = JSON.parse(execFileSync(FFPROBE_BIN, [
      '-v', 'error', '-show_format', '-show_streams', '-of', 'json', outMp4
    ], { encoding: 'utf8' }));
    const vStream = probe.streams.find((s) => s.codec_type === 'video');
    const aStream = probe.streams.find((s) => s.codec_type === 'audio');
    assert.ok(vStream, 'ThreeEpisode harus punya stream video');
    assert.equal(vStream.width, 1080);
    assert.equal(vStream.height, 1920);
    assert.ok(aStream, 'ThreeEpisode harus punya stream audio');
  } finally {
    if (fs.existsSync(outMp4)) fs.unlinkSync(outMp4);
  }
});

test('detectSubjectMode & detectObjectPreset membedakan objek bebas, mesin, jantung, panel surya vs cerita orang', () => {
  assert.equal(komik.detectSubjectMode('Mekanisme kerja mesin 4-tak'), 'object_mechanism');
  assert.equal(komik.detectObjectPreset('Mekanisme kerja mesin 4-tak'), 'piston_engine');

  assert.equal(komik.detectSubjectMode('Cara kerja panel surya menghasilkan listrik'), 'object_mechanism');
  assert.equal(komik.detectObjectPreset('Cara kerja panel surya menghasilkan listrik'), 'solar_energy');

  assert.equal(komik.detectSubjectMode('Bagaimana jantung memompa darah ke seluruh tubuh'), 'object_mechanism');
  assert.equal(komik.detectObjectPreset('Bagaimana jantung memompa darah ke seluruh tubuh'), 'fluid_flow');

  assert.equal(komik.detectSubjectMode('Cara kerja kamera DSLR memotret cahaya'), 'object_mechanism');
  assert.equal(komik.detectObjectPreset('Cara kerja kamera DSLR memotret cahaya'), 'process_nodes');

  assert.equal(komik.detectSubjectMode('Anak kos kaget saldo tinggal dua ribu'), 'character_acting');
});

test('normalizeKomikBlueprint mode object_mechanism bebas orang + dukung svgParts, parts3d & lokalisasi EN', () => {
  const raw = {
    researchTitle: 'How Solar Panels Work',
    objectPreset: 'custom_object',
    svgParts: [
      { anim: 'pulse', cx: 220, cy: 180, svg: '<g><circle cx="220" cy="180" r="70" fill="#FFD43B"/><script>evil()</script></g>' },
      { anim: 'flow', svg: '<g><line x1="250" y1="220" x2="550" y2="420" stroke="#38BDF8" stroke-width="10"/></g>' }
    ],
    parts3d: [
      { shape: 'box', pos: [0, 1.2, 0], scale: [1.6, 0.15, 1.1], color: '#1D4ED8', anim: 'bob_y' },
      { shape: 'sphere', pos: [0, 2.2, 0], scale: [0.4, 0.4, 0.4], color: '#FFD43B', emissive: '#F59F00', anim: 'pulse' }
    ],
    lines: [
      { speaker: 'udin', spokenLine: 'Sunlight photons hit the silicon solar cells.', camera: 'two_shot' },
      { speaker: 'sari', spokenLine: 'Electrons start flowing to create electricity.', camera: 'closeup' }
    ]
  };
  const bp = komik.normalizeKomikBlueprint(raw, { topic: 'How Solar Panels Work', marketLang: 'en', subjectMode: 'auto' });
  assert.equal(bp.subjectMode, 'object_mechanism');
  assert.equal(bp.cast.length, 0, 'Mode objek tidak boleh menghasilkan tokoh orang');
  assert.equal(bp.svgParts.length, 2);
  assert.ok(!bp.svgParts[0].svg.includes('<script'));
  assert.equal(bp.parts3d.length, 2);
  assert.ok(bp.episodes[0].closingQuestion.toLowerCase().includes('comment') || bp.episodes[0].closingQuestion.toLowerCase().includes('what'));
});

test('Remotion KomikEpisode & ThreeEpisode mode object_mechanism (tanpa orang, English) menghasilkan MP4 valid 1080x1920', async () => {
  await komik.ensureComicSfx();
  const out2d = path.join(ROOT, 'runtime_assets', 'test_obj_2d.mp4');
  const out3d = path.join(ROOT, 'runtime_assets', 'test_obj_3d.mp4');
  const sharedProps = {
    title: 'SOLAR CELL MECHANISM',
    kicker: 'HOW IT WORKS',
    visualStyle: 'flat_2d',
    audience: 'teens',
    lang: 'en',
    subjectMode: 'object_mechanism',
    objectPreset: 'custom_object',
    closingQuestion: 'Which system should we animate next?',
    cta: 'DROP YOUR COMMENT!',
    follow: 'FOLLOW FOR PART 2',
    openingFrames: 0,
    closingFrames: 12,
    sfxBase: 'sfx/',
    bgm: { src: 'sfx/bgm_komik_bouncy.wav', volume: 0.2 },
    cast: [],
    svgParts: [
      { anim: 'pulse', cx: 240, cy: 220, svg: '<g><circle cx="240" cy="220" r="80" fill="#FFD43B"/></g>' },
      { anim: 'flow', cx: 450, cy: 420, svg: '<g><rect x="260" y="380" width="380" height="160" rx="20" fill="#1D4ED8"/></g>' }
    ],
    parts3d: [
      { shape: 'box', pos: [0, 1.1, 0], scale: [1.8, 0.14, 1.2], rot: [0.35, 0, 0], color: '#1D4ED8', anim: 'bob_y' },
      { shape: 'sphere', pos: [-0.8, 2.2, 0], scale: [0.45, 0.45, 0.45], color: '#FFD43B', emissive: '#F59F00', anim: 'pulse' }
    ],
    lines: [
      {
        speaker: 'narrator',
        spokenLine: 'Photons excite electrons inside the panel.',
        objectStep: { preset: 'custom_object', activePart: 'PHOTON INPUT', flowLabel: 'SOLAR ENERGY', accentColor: '#FFD43B', stepOrder: 1 },
        camera: 'two_shot',
        bg: 'kantor',
        sfx: 'pop',
        audioDurSec: 0.9,
        audioFrames: 27,
        mouth: Array.from({ length: 27 }, () => 1)
      }
    ]
  };
  try {
    await komik.renderMediaSmart({ compositionId: 'KomikEpisode', inputProps: sharedProps, outputLocation: out2d });
    assert.ok(fs.existsSync(out2d) && fs.statSync(out2d).size > 20000);

    await komik.renderMediaSmart({
      compositionId: 'ThreeEpisode',
      inputProps: { ...sharedProps, visualStyle: 'real_engine_3d' },
      outputLocation: out3d
    });
    assert.ok(fs.existsSync(out3d) && fs.statSync(out3d).size > 20000);

    for (const f of [out2d, out3d]) {
      const probe = JSON.parse(execFileSync(FFPROBE_BIN, [
        '-v', 'error', '-show_format', '-show_streams', '-of', 'json', f
      ], { encoding: 'utf8' }));
      const vStream = probe.streams.find((s) => s.codec_type === 'video');
      assert.equal(vStream.width, 1080);
      assert.equal(vStream.height, 1920);
    }
  } finally {
    if (fs.existsSync(out2d)) fs.unlinkSync(out2d);
    if (fs.existsSync(out3d)) fs.unlinkSync(out3d);
  }
});

test('cleanupJobIntermediateFiles membersihkan gambar & file sementara sambil mempertahankan MP4 final', () => {
  const tmpDir = path.join(ROOT, 'runtime_assets', '_test_cleanup_job');
  fs.mkdirSync(tmpDir, { recursive: true });
  try {
    fs.writeFileSync(path.join(tmpDir, 'output_v11_final.mp4'), Buffer.alloc(30000, 1));
    fs.writeFileSync(path.join(tmpDir, 'blueprint_snapshot.json'), '{"ok":true}');
    fs.writeFileSync(path.join(tmpDir, 'prop_scene_1.png'), 'fake_png');
    fs.writeFileSync(path.join(tmpDir, 'scene_1_beat2.png'), 'fake_beat2');
    fs.writeFileSync(path.join(tmpDir, 'scene_1_raw.mp3'), 'fake_mp3');
    fs.writeFileSync(path.join(tmpDir, 'clip_1.mp4'), 'fake_clip');
    fs.writeFileSync(path.join(tmpDir, 'komik_props.json'), '{}');

    const res = komik.cleanupJobIntermediateFiles(tmpDir);
    assert.equal(res.removedCount, 5);
    assert.ok(fs.existsSync(path.join(tmpDir, 'output_v11_final.mp4')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'blueprint_snapshot.json')));
    assert.ok(!fs.existsSync(path.join(tmpDir, 'prop_scene_1.png')));
    assert.ok(!fs.existsSync(path.join(tmpDir, 'scene_1_beat2.png')));
    assert.ok(!fs.existsSync(path.join(tmpDir, 'scene_1_raw.mp3')));
    assert.ok(!fs.existsSync(path.join(tmpDir, 'clip_1.mp4')));
    assert.ok(!fs.existsSync(path.join(tmpDir, 'komik_props.json')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('detectSubjectMode respects explicit human/no-human/hybrid intent and normalizeKomikBlueprint preserves per-scene sceneMode', () => {
  assert.equal(
    komik.detectSubjectMode('Cara kerja AC split tanpa orang sama sekali', [], 'auto'),
    'object_mechanism'
  );
  assert.equal(
    komik.detectSubjectMode('Jelaskan cara kerja AC dengan presenter menjelaskan ke kamera', [], 'auto'),
    'character_acting'
  );
  assert.equal(
    komik.detectSubjectMode('Pembuka presenter menjelaskan dulu lalu cara kerja mesin AC tanpa orang', [], 'auto'),
    'hybrid'
  );
  assert.deepEqual(komik.SCENE_MODES, ['actor', 'object', 'actor_and_object']);

  const hybridBp = komik.normalizeKomikBlueprint(
    {
      researchTitle: 'Cara Kerja AC Split Hybrid',
      subjectMode: 'hybrid',
      objectPreset: 'custom_object',
      svgParts: [
        { anim: 'pulse', cx: 220, cy: 200, svg: '<g><circle cx="220" cy="200" r="65" fill="#38BDF8"/></g>' }
      ],
      parts3d: [
        { shape: 'box', pos: [0, 1.2, 0], scale: [1.4, 0.4, 0.9], color: '#38BDF8', anim: 'bob_y' }
      ],
      lines: [
        {
          speaker: 'host',
          spokenLine: 'Pernah kepikiran gimana AC bikin kamar langsung adem?',
          mood: 'happy',
          pose: 'wave',
          camera: 'medium',
          sceneMode: 'actor'
        },
        {
          speaker: 'narrator',
          spokenLine: 'Kompresor memompa refrigeran bertekanan tinggi ke kondensor.',
          mood: 'explain',
          pose: 'idle',
          camera: 'closeup',
          sceneMode: 'object',
          objectStep: { preset: 'custom_object', activePart: 'KOMPRESOR', flowLabel: 'TEKANAN TINGGI', accentColor: '#38BDF8', stepOrder: 1 }
        },
        {
          speaker: 'host',
          spokenLine: 'Lihat aliran dingin di evaporator ini, langsung menyerap panas kamar!',
          mood: 'amazed',
          pose: 'point',
          camera: 'two_shot',
          sceneMode: 'actor_and_object',
          objectStep: { preset: 'custom_object', activePart: 'EVAPORATOR', flowLabel: 'SERAP PANAS', accentColor: '#22D3EE', stepOrder: 2 }
        }
      ]
    },
    {
      topic: 'Pembuka presenter lalu cara kerja AC tanpa orang',
      marketLang: 'id',
      subjectMode: 'hybrid'
    }
  );

  assert.equal(hybridBp.subjectMode, 'hybrid');
  assert.ok(Array.isArray(hybridBp.cast) && hybridBp.cast.length >= 1);
  const scenes = hybridBp.episodes[0].scenes;
  assert.equal(scenes.length, 3);
  assert.equal(scenes[0].sceneMode, 'actor');
  assert.equal(scenes[1].sceneMode, 'object');
  assert.equal(scenes[2].sceneMode, 'actor_and_object');
});

test('KomikEpisode (2D) and ThreeEpisode (3D) render hybrid scenes (actor, object, actor_and_object) to valid 1080x1920 MP4s', async () => {
  await komik.ensureComicSfx();
  const out2d = path.join(ROOT, 'runtime_assets', 'test_hybrid_2d.mp4');
  const out3d = path.join(ROOT, 'runtime_assets', 'test_hybrid_3d.mp4');
  const bp = komik.normalizeKomikBlueprint(
    {
      researchTitle: 'Hybrid Engine Test',
      subjectMode: 'hybrid',
      objectPreset: 'custom_object',
      svgParts: [
        { anim: 'pulse', cx: 240, cy: 220, svg: '<g><circle cx="240" cy="220" r="80" fill="#FFD43B"/></g>' },
        { anim: 'flow', cx: 450, cy: 420, svg: '<g><rect x="260" y="380" width="380" height="160" rx="20" fill="#1D4ED8"/></g>' }
      ],
      parts3d: [
        { shape: 'box', pos: [0, 1.1, 0], scale: [1.8, 0.14, 1.2], rot: [0.35, 0, 0], color: '#1D4ED8', anim: 'bob_y' },
        { shape: 'sphere', pos: [-0.8, 2.2, 0], scale: [0.45, 0.45, 0.45], color: '#FFD43B', emissive: '#F59F00', anim: 'pulse' }
      ],
      lines: [
        {
          speaker: 'udin',
          spokenLine: 'Halo, hari ini kita bahas cara kerja mesin!',
          mood: 'happy',
          pose: 'wave',
          camera: 'two_shot',
          sceneMode: 'actor'
        },
        {
          speaker: 'narrator',
          spokenLine: 'Piston bergerak turun di langkah hisap.',
          mood: 'explain',
          pose: 'idle',
          camera: 'closeup',
          sceneMode: 'object',
          objectStep: { preset: 'custom_object', activePart: 'LANGKAH HISAP', flowLabel: 'UDARA MASUK', accentColor: '#FFD43B', stepOrder: 1 }
        },
        {
          speaker: 'udin',
          spokenLine: 'Perhatikan piston mendorong tenaga penuh!',
          mood: 'amazed',
          pose: 'point',
          camera: 'two_shot',
          sceneMode: 'actor_and_object',
          objectStep: { preset: 'custom_object', activePart: 'LANGKAH USAHA', flowLabel: 'TENAGA PENUH', accentColor: '#F59F00', stepOrder: 2 }
        }
      ]
    },
    { topic: 'Pembuka presenter lalu cara kerja mesin tanpa orang', marketLang: 'id', subjectMode: 'hybrid' }
  );

  const sharedProps = {
    title: 'HYBRID ENGINE TEST',
    kicker: 'CARA KERJA',
    visualStyle: 'flat_2d',
    audience: 'teens',
    lang: 'id',
    subjectMode: 'hybrid',
    objectPreset: 'custom_object',
    closingQuestion: 'Bagian mana yang paling menarik?',
    cta: 'TULIS KOMENTAR!',
    follow: 'FOLLOW UNTUK PART 2',
    openingFrames: 0,
    closingFrames: 12,
    sfxBase: 'sfx/',
    bgm: { src: 'sfx/bgm_komik_bouncy.wav', volume: 0.2 },
    cast: bp.cast,
    svgParts: bp.svgParts,
    parts3d: bp.parts3d,
    lines: bp.episodes[0].scenes.map((l) => ({
      ...l,
      bg: 'kantor',
      sfx: 'pop',
      audioDurSec: 0.5,
      audioFrames: 15,
      mouth: Array.from({ length: 15 }, () => 1)
    }))
  };

  try {
    await komik.renderMediaSmart({ compositionId: 'KomikEpisode', inputProps: sharedProps, outputLocation: out2d });
    assert.ok(fs.existsSync(out2d) && fs.statSync(out2d).size > 20000);

    await komik.renderMediaSmart({
      compositionId: 'ThreeEpisode',
      inputProps: { ...sharedProps, visualStyle: 'real_engine_3d' },
      outputLocation: out3d
    });
    assert.ok(fs.existsSync(out3d) && fs.statSync(out3d).size > 20000);

    for (const f of [out2d, out3d]) {
      const probe = JSON.parse(execFileSync(FFPROBE_BIN, [
        '-v', 'error', '-show_format', '-show_streams', '-of', 'json', f
      ], { encoding: 'utf8' }));
      const vStream = probe.streams.find((s) => s.codec_type === 'video');
      assert.equal(vStream.width, 1080);
      assert.equal(vStream.height, 1920);
    }
  } finally {
    if (fs.existsSync(out2d)) fs.unlinkSync(out2d);
    if (fs.existsSync(out3d)) fs.unlinkSync(out3d);
  }
});

test('renderEpisodeWithRemotion emits onProgress with hw tier cleanly without TDZ ReferenceError', async () => {
  const http = require('node:http');
  const os = require('node:os');
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'komik-tdz-reg-'));
  const jobDir = path.join(tmpRoot, 'job_reg');
  fs.mkdirSync(jobDir, { recursive: true });

  const server = http.createServer((req, res) => {
    const cleanRel = String(req.url || '').replace(/^\/output\//, '').split('?')[0];
    const target = path.join(tmpRoot, path.normalize(cleanRel));
    if (target.startsWith(tmpRoot) && fs.existsSync(target) && fs.statSync(target).isFile()) {
      res.writeHead(200, { 'Content-Type': target.endsWith('.mp3') ? 'audio/mpeg' : 'application/octet-stream' });
      fs.createReadStream(target).pipe(res);
    } else {
      res.writeHead(404);
      res.end();
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const progressEvents = [];

  try {
    const bp = komik.normalizeKomikBlueprint(
      {
        researchTitle: 'Progress Regression Test',
        lines: [
          {
            speaker: 'udin',
            spokenLine: 'Tes progress callback aman tanpa TDZ.',
            mood: 'happy',
            pose: 'wave',
            camera: 'two_shot'
          }
        ]
      },
      { topic: 'Tes progress callback', marketLang: 'id', visualStyle: 'real_engine_3d' }
    );

    const res = await komik.renderEpisodeWithRemotion({
      subId: 'job_reg',
      jobDir,
      ep: bp.episodes[0],
      inputCfg: { topic: 'Tes progress callback', marketLang: 'id', visualStyle: 'real_engine_3d', audience: 'teens' },
      overlayOpts: { renderEngine: 'remotion_3d', showSubtitles: true, enableSfx: true },
      deps: {
        generateSceneVoiceover: async (_txt, outPath) => {
          fs.copyFileSync(path.join(ROOT, 'remotion', 'public', 'sample', 'line_1.mp3'), outPath);
          return 'mock_tts';
        },
        trimAudioSilenceSafe: async () => {},
        getMediaDurationSec: async () => 0.7,
        BGM_DIR: path.join(tmpRoot, 'empty_bgm'),
        getPort: () => port
      },
      onProgress: (ev) => progressEvents.push(ev)
    });

    assert.ok(fs.existsSync(res.outMp4) && fs.statSync(res.outMp4).size > 20000);
    const assembleProgress = progressEvents.filter((e) => e.step === 'assemble' && e.agent === 'lobi');
    assert.ok(assembleProgress.length >= 1, 'onProgress harus menerima update render dari renderMediaSmart');
    assert.ok(/Render .*\((Iris Xe|GPU|CPU)\): \d+%/.test(assembleProgress[0].bubble));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
