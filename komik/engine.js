// Mesin Mode Komik 2D & 3D Real-Time v3 (Karakter DNA Unik Anti-Kembar, Multi-Style 2D/3D, Iris Xe WebGL)
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { getHardwareProfile } = require('./hardware_profile');

const KOMIK_STYLE_KEY = 'komik_2d';
const STYLE_2D_SET = new Set(['komik_2d', 'anime_comic', 'classic_cartoon_2d', 'flat_2d', 'storybook_2d']);
const STYLE_3D_SET = new Set(['pixar_3d', 'cute_3d_chibi', 'real_engine_3d', 'claymation_3d']);
const ROOT_DIR = path.resolve(__dirname, '..');
const REMOTION_DIR = path.join(ROOT_DIR, 'remotion');
const REMOTION_SRC_DIR = path.join(REMOTION_DIR, 'src');
const REMOTION_ENTRY = path.join(REMOTION_SRC_DIR, 'index.jsx');
const REMOTION_PUBLIC_SFX = path.join(REMOTION_DIR, 'public', 'sfx');
const SFX_KOMIK_DIR = path.join(ROOT_DIR, 'runtime_assets', 'sfx_komik');
const BUNDLE_CACHE_DIR = path.join(ROOT_DIR, 'runtime_assets', 'remotion_bundle');
const CAST_HISTORY_PATH = path.join(ROOT_DIR, 'runtime_assets', 'cast_history.json');

const CAST_IDS = ['udin', 'sari'];
const HAIR_STYLES = ['jabrik', 'kuncir', 'belah_tengah', 'bob', 'kribo', 'cepol', 'topi', 'peci', 'poni_panjang', 'undercut', 'mohawk_lucu', 'hijab'];
const ACCESSORIES = ['none', 'kacamata', 'kacamata_bulat', 'kumis', 'pita', 'dasi', 'kalung', 'headphone'];
const SHIRT_PATTERNS = ['garis', 'hati', 'bintang', 'saku', 'dasi', 'polos'];
const BODY_TYPES = ['slim', 'average', 'chubby', 'tall', 'petite', 'athletic'];
const HEAD_SHAPES = ['round', 'oval', 'square', 'heart', 'pear'];
const OUTFIT_TYPES = ['tshirt', 'hoodie', 'collar_shirt', 'overalls', 'dress', 'vest_jacket'];
const EYE_SHAPES = ['round', 'almond', 'wide', 'sharp', 'droopy'];
const NOSE_STYLES = ['button', 'pointed', 'round', 'line'];
const AGE_GROUPS = ['kid', 'teen', 'adult'];
const MOOD_KEYS = ['normal', 'senang', 'kaget_melotot', 'curiga', 'datar', 'marah', 'sedih_nangis', 'ngakak', 'panik', 'bingung'];
const POSE_KEYS = ['diam', 'nunjuk', 'angkat_bahu', 'pegang_kepala', 'tangan_pinggang', 'dadah', 'nunjuk_diri', 'angkat_tangan'];
const CAMERA_KEYS = ['two_shot', 'closeup', 'snap_zoom', 'snap_zoom_shake', 'shake', 'slow_push', 'whip'];
const BG_KEYS = ['kamar_kos', 'kantor', 'kelas', 'warung', 'taman', 'dapur', 'polos'];
const SFX_KEYS = ['vine_boom', 'bonk', 'jangkrik', 'whoosh', 'rimshot', 'tet_tot', 'record_scratch', 'pop', 'ding', 'boing', 'none'];
const ACTION_KEYS = ['idle_alive', 'walk_in', 'run_in', 'jump_excited', 'stumble_back', 'lean_in', 'wiggle_fun', 'pace_panic'];
const DEMO_TYPES = ['none', 'fingers', 'count_objects', 'equation', 'prop_card', 'checklist', 'compare', 'meter', 'timeline', 'doc_card', 'custom_svg', 'image_card'];
const DEMO_ITEMS = ['apel', 'jeruk', 'pisang', 'bintang', 'buku', 'pensil', 'bola', 'koin', 'kue', 'balon'];
const SUBJECT_MODES = ['auto', 'object_mechanism', 'character_acting', 'hybrid'];
const SCENE_MODES = ['actor', 'object', 'actor_and_object'];
const OBJECT_PRESETS = ['custom_object', 'piston_engine', 'gear_system', 'turbine_rotor', 'fluid_flow', 'solar_energy', 'process_nodes'];
const ANIM_2D_TYPES = ['static', 'spin', 'bob', 'pump', 'pulse', 'flow', 'swing'];
const ANIM_3D_TYPES = ['none', 'spin_y', 'spin_z', 'spin_x', 'bob_y', 'pump_y', 'pulse', 'orbit', 'flow_x', 'flow_y'];
const SHAPES_3D = ['box', 'sphere', 'cylinder', 'cone', 'torus', 'capsule'];

function getLocalizedLabels(marketLang = 'id') {
  const isEn = String(marketLang || 'id').toLowerCase() === 'en';
  return isEn
    ? {
        lang: 'en',
        cta: 'DROP YOUR COMMENT!',
        follow: 'FOLLOW FOR PART 2',
        closingQuestion: 'What should we break down next? Comment below!',
        kickerObject: 'HOW IT WORKS',
        kickerActor: 'ANIMATED STORY',
        narratorName: 'EXPLAINER',
        demoFinger: 'FINGER COUNTING',
        demoCount: 'COUNT OBJECTS',
        demoSteps: 'STEP BY STEP',
        demoWrong: 'WRONG',
        demoRight: 'RIGHT',
        demoDoc: 'DOCUMENT'
      }
    : {
        lang: 'id',
        cta: 'TULIS DI KOMENTAR!',
        follow: 'IKUTI BUAT PART 2',
        closingQuestion: 'Menurut kalian gimana? Tulis di komentar!',
        kickerObject: 'CARA KERJA OBJEK',
        kickerActor: 'ANIMASI 2D LUWES',
        narratorName: 'NARATOR',
        demoFinger: 'PERAGAAN JARI',
        demoCount: 'CONTOH HITUNG',
        demoSteps: 'LANGKAH',
        demoWrong: 'SALAH',
        demoRight: 'BENAR',
        demoDoc: 'BERKAS RESMI'
      };
}

function detectSubjectMode(topic = '', mustIncludePoints = '', requestedMode = 'auto') {
  const req = String(requestedMode || 'auto').trim();
  if (req === 'object_mechanism' || req === 'character_acting' || req === 'hybrid') return req;
  const text = `${topic} ${mustIncludePoints}`.toLowerCase();
  const explicitHybrid = /\b(hybrid|campuran|pembuka .* (lalu|kemudian) .* (tanpa orang|mesin|objek)|presenter .* (lalu|kemudian) .* (cara kerja|mekanisme|cutaway)|(orang|tokoh) .* (lalu|lantas|masuk ke) .* (mesin|objek|cutaway))\b/.test(text);
  if (explicitHybrid) return 'hybrid';

  const explicitNoHuman = /\b(tanpa orang|tanpa manusia|gak usah orang|tidak usah orang|tidak pakai orang|jangan ada orang|no human|no humans|no people|no mechanic|mesinnya saja|objeknya saja|benda saja)\b/.test(text);
  if (explicitNoHuman) return 'object_mechanism';

  const explicitHuman = /\b(pakai orang|ada orang|dengan tokoh|pakai tokoh|pakai presenter|dengan presenter|ada presenter|ada mekanik|ada montir|ada guru|with presenter|with character|with human)\b/.test(text);
  if (explicitHuman) return 'character_acting';

  const strongMechanism = /\b(mekanisme|cara kerja|cara kerjanya|prinsip kerja|how .* works?|cutaway|exploded|diagram|komponen|anatomi|cara mesin|mesin 4|mesin 2|turbin|piston|gear|roda gigi|panel surya|solar panels?|fotosintesis|siklus air|jantung|pompa|kelistrikan|sirkuit|rangkaian|arsitektur|sistem pendingin|cara kerja ac|kulkas)\b/.test(text);
  const humanStory = /\b(cerita|sketsa|komedi|dialog|percakapan|ngobrol|debat|bos|karyawan|anak kos|pacar|loket|keluarga|curhat|dramatis)\b/.test(text);
  if (strongMechanism) return 'object_mechanism';
  if (humanStory) return 'character_acting';
  const generalObject = /\b(mesin|engine|motor|mobil|pesawat|roket|kapal|kamera|lensa|baterai|cpu|gpu|komputer|listrik|generator|planet|tata surya|gunung|reaksi|kopi v60|espresso|blender|ac|alat)\b/.test(text);
  return generalObject ? 'object_mechanism' : 'character_acting';
}

function detectObjectPreset(topic = '', mustIncludePoints = '', rawPreset = '') {
  const raw = String(rawPreset || '').trim();
  if (OBJECT_PRESETS.includes(raw) && raw !== 'custom_object') return raw;
  const text = `${topic} ${mustIncludePoints}`.toLowerCase();
  if (/\b(piston|4-tak|4 tak|2-tak|silinder|busi|engkol|combustion|bensin|diesel|mesin motor|mesin mobil|engine)\b/.test(text)) return 'piston_engine';
  if (/\b(gear|roda gigi|transmisi|katrol|pulley|rantai|gigi|clockwork|jam mekanik)\b/.test(text)) return 'gear_system';
  if (/\b(turbin|baling|kipas|generator|jet|propeller|kincir|wind|angin)\b/.test(text)) return 'turbine_rotor';
  if (/\b(jantung|darah|pompa|pipa|air|fluida|hidrolik|pendingin|kulkas|ac\b|hujan|sirkulasi|kopi|espresso)\b/.test(text)) return 'fluid_flow';
  if (/\b(surya|solar|panel|foton|listrik|baterai|lampu|rangkaian|sirkuit|fotosintesis|tegangan)\b/.test(text)) return 'solar_energy';
  return raw === 'custom_object' ? 'custom_object' : 'process_nodes';
}

function sanitizeSvgParts(rawParts) {
  if (!Array.isArray(rawParts)) return [];
  return rawParts.slice(0, 8).map((p) => {
    const clean = sanitizeSvgMarkup(p?.svg || '');
    if (!clean) return null;
    return {
      anim: pickEnum(p?.anim, ANIM_2D_TYPES, 'static'),
      cx: Number.isFinite(Number(p?.cx)) ? Math.max(0, Math.min(900, Number(p.cx))) : 450,
      cy: Number.isFinite(Number(p?.cy)) ? Math.max(0, Math.min(900, Number(p.cy))) : 420,
      speed: Number.isFinite(Number(p?.speed)) ? Math.max(0.2, Math.min(4, Number(p.speed))) : 1,
      amp: Number.isFinite(Number(p?.amp)) ? Math.max(2, Math.min(80, Number(p.amp))) : 16,
      label: String(p?.label || '').slice(0, 24),
      svg: clean
    };
  }).filter(Boolean);
}

function sanitizeParts3d(rawParts) {
  if (!Array.isArray(rawParts)) return [];
  const vec3 = (arr, def, minV, maxV) => {
    const src = Array.isArray(arr) ? arr : def;
    return [0, 1, 2].map((i) => {
      const n = Number(src[i]);
      return Number.isFinite(n) ? Math.max(minV, Math.min(maxV, n)) : def[i];
    });
  };
  return rawParts.slice(0, 18).map((p) => ({
    shape: pickEnum(p?.shape, SHAPES_3D, 'box'),
    pos: vec3(p?.pos, [0, 1, 0], -4, 4),
    scale: vec3(p?.scale, [0.6, 0.6, 0.6], 0.05, 3.5),
    rot: vec3(p?.rot, [0, 0, 0], -6.3, 6.3),
    color: /^#[0-9a-fA-F]{3,6}$/.test(String(p?.color || '')) ? String(p.color) : '#4DABF7',
    emissive: /^#[0-9a-fA-F]{3,6}$/.test(String(p?.emissive || '')) ? String(p.emissive) : '#000000',
    opacity: Number.isFinite(Number(p?.opacity)) ? Math.max(0.15, Math.min(1, Number(p.opacity))) : 1,
    roughness: Number.isFinite(Number(p?.roughness)) ? Math.max(0.1, Math.min(1, Number(p.roughness))) : 0.45,
    metalness: Number.isFinite(Number(p?.metalness)) ? Math.max(0, Math.min(1, Number(p.metalness))) : 0.35,
    anim: pickEnum(p?.anim, ANIM_3D_TYPES, 'none'),
    speed: Number.isFinite(Number(p?.speed)) ? Math.max(0.2, Math.min(5, Number(p.speed))) : 1,
    range: Number.isFinite(Number(p?.range)) ? Math.max(0.05, Math.min(1.5, Number(p.range))) : 0.25
  }));
}

function cleanupJobIntermediateFiles(jobDir, { keepFinalVideo = 'output_v11_final.mp4', keepSnapshot = true } = {}) {
  if (!jobDir || !fs.existsSync(jobDir)) return { removedCount: 0, freedBytes: 0 };
  const finalPath = path.join(jobDir, keepFinalVideo);
  if (!fs.existsSync(finalPath) || fs.statSync(finalPath).size < 20000) {
    return { removedCount: 0, freedBytes: 0 };
  }
  let removedCount = 0;
  let freedBytes = 0;
  for (const name of fs.readdirSync(jobDir)) {
    if (name === keepFinalVideo) continue;
    if (keepSnapshot && name === 'blueprint_snapshot.json') continue;
    const full = path.join(jobDir, name);
    try {
      const st = fs.statSync(full);
      if (!st.isFile()) continue;
      const isUnnecessaryMedia = /\.(png|jpe?g|webp|gif|mp3|wav|m4a|ass|txt)$/i.test(name) ||
        (/\.mp4$/i.test(name) && name !== keepFinalVideo) ||
        name === 'komik_props.json';
      if (isUnnecessaryMedia) {
        fs.unlinkSync(full);
        removedCount += 1;
        freedBytes += st.size;
      }
    } catch (_) {}
  }
  return { removedCount, freedBytes };
}

const AUDIENCE_VISUAL_GUIDES = {
  kids_tk_sd: {
    rule: 'Fokus audiens ANAK TK/SD (5-11 th): gunakan peragaan ceria & konkret! Gunakan "fingers" HANYA jika topik/baris memang mengajarkan berhitung jari, "count_objects" untuk benda/buah, "equation" untuk angka, "image_card" (dengan webQuery atau imagePrompt kartun ceria), atau "checklist" singkat.',
    exampleLine: `{
      "sceneNumber": 1,
      "beat": "HOOK",
      "speaker": "udin",
      "spokenLine": "Wah, dua apel ditambah tiga jeruk jadi berapa ya?",
      "mood": "senang",
      "pose": "nunjuk",
      "action": "jump_excited",
      "listenerMood": "senang",
      "listenerPose": "diam",
      "listenerAction": "idle_alive",
      "fingerCount": 0,
      "camera": "two_shot",
      "bg": "dapur",
      "sfxCue": "pop",
      "textFx": "",
      "pauseBeforeMs": 0,
      "visualDemo": {"type":"count_objects","item":"apel","countA":2,"itemB":"jeruk","countB":3,"op":"+","showResult":true}
    }`
  },
  teens: {
    rule: 'Fokus audiens REMAJA & GEN Z (12-22 th): DILARANG memakai "fingers" atau hitung-hitungan ala TK! Utamakan "compare" (Ekspektasi vs Realita / Salah vs Benar), "meter" (saldo/skor/level), "image_card" (pakai "webQuery" foto asli benda/tempat/gadget dari web atau "imagePrompt"), "doc_card" (struk/chat/tagihan), "timeline", serta aksi komedi ekspresif ("run_in", "stumble_back", "wiggle_fun").',
    exampleLine: `{
      "sceneNumber": 1,
      "beat": "HOOK",
      "speaker": "udin",
      "spokenLine": "Gaji baru masuk kemarin, sekarang saldo tinggal segini?!",
      "mood": "kaget_melotot",
      "pose": "pegang_kepala",
      "action": "stumble_back",
      "listenerMood": "datar",
      "listenerPose": "tangan_pinggang",
      "listenerAction": "lean_in",
      "fingerCount": 0,
      "camera": "two_shot",
      "bg": "kamar_kos",
      "sfxCue": "vine_boom",
      "textFx": "LHO?!",
      "pauseBeforeMs": 0,
      "visualDemo": {"type":"meter","title":"SISA SALDO","valueLabel":"Rp 2.000","percent":6,"color":"#FA5252"}
    }`
  },
  general_family: {
    rule: 'Fokus audiens UMUM & KELUARGA: DILARANG memakai "fingers" ala TK (kecuali topik memang ajar anak berhitung)! Utamakan "doc_card" (berkas/formulir/syarat administrasi/struk nyata), "checklist" (langkah praktis), "timeline" (urutan tutorial/resep), "compare" (Salah vs Benar / Mitos vs Fakta), dan "image_card" (pakai "webQuery" foto asli alat/dokumen/bahan dari web).',
    exampleLine: `{
      "sceneNumber": 1,
      "beat": "HOOK",
      "speaker": "sari",
      "spokenLine": "Jangan sampai ditolak loket, cek tiga berkas wajib ini dulu!",
      "mood": "senang",
      "pose": "nunjuk",
      "action": "walk_in",
      "listenerMood": "bingung",
      "listenerPose": "angkat_bahu",
      "listenerAction": "lean_in",
      "fingerCount": 0,
      "camera": "two_shot",
      "bg": "kantor",
      "sfxCue": "pop",
      "textFx": "",
      "pauseBeforeMs": 0,
      "visualDemo": {"type":"doc_card","docType":"berkas","title":"SYARAT BERKAS","stamp":"WAJIB!","fields":[{"label":"KTP Asli","value":"Aktif & jelas"},{"label":"Kartu Keluarga","value":"Asli + Fotokopi"},{"label":"Akta Lahir","value":"Nama sama"}]}
    }`
  }
};

const SKIN_PALETTE = ['#F6C9A0', '#F9D5B5', '#E8B48A', '#D99B6C', '#F2C197', '#FCE1CB'];
const HAIR_COLORS = ['#1E1E1E', '#3D2618', '#5C3A21', '#2B2D42', '#4A2C2A', '#6D4C41', '#1B263B'];
const IRIS_COLORS = ['#2B2D42', '#5C3A21', '#1864AB', '#2B8A3E', '#5F3DC4', '#343A40'];
const SHIRT_PALETTES = [
  ['#FFD43B', '#F59F00'],
  ['#FF8FB1', '#E64980'],
  ['#74C0FC', '#1C7ED6'],
  ['#69DB7C', '#2F9E44'],
  ['#FFA94D', '#E8590C'],
  ['#B197FC', '#7048E8'],
  ['#63E6BE', '#0CA678'],
  ['#FF8787', '#E03131'],
  ['#4DABF7', '#1971C2'],
  ['#F783AC', '#C2255C']
];
const PANTS_COLORS = ['#3B5BDB', '#495057', '#2B8A3E', '#343A40', '#1971C2', '#5F3DC4', '#7950F2', '#0B7285'];
const MALE_NAMES = ['BIMO', 'RENDI', 'DONI', 'FAJAR', 'AGUS', 'TEGAR', 'YOGA', 'KEVIN', 'BAGAS', 'ILHAM', 'DAFA', 'RAFI'];
const FEMALE_NAMES = ['RINA', 'NADIA', 'MIRA', 'LALA', 'DINA', 'TASYA', 'PUTRI', 'CICI', 'NISA', 'AULIA', 'KAYLA', 'ZARA'];

let FFMPEG_BIN = 'ffmpeg';
try {
  const staticFfmpeg = require('ffmpeg-static');
  if (staticFfmpeg && fs.existsSync(staticFfmpeg)) FFMPEG_BIN = staticFfmpeg;
} catch (_) {}

function execFfmpegRaw(args, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    execFile(FFMPEG_BIN, ['-y', ...args], { cwd: ROOT_DIR, maxBuffer: 1024 * 1024 * 60, encoding: 'buffer', timeout: timeoutMs }, (err, stdout, stderr) => {
      if (err) {
        const msg = Buffer.isBuffer(stderr) ? stderr.toString('utf8').split(/\r?\n/).slice(-5).join(' | ') : err.message;
        return reject(new Error(`FFmpeg error: ${msg}`));
      }
      resolve(stdout);
    });
  });
}

function hashString(str) {
  let h = 2166136261;
  const s = String(str || 'komik');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickEnum(val, list, fallback) {
  const s = String(val || '').trim();
  return list.includes(s) ? s : fallback;
}

// ============================================================================
// 1. SINTESIS SFX KOMEDI & BGM BOUNCY (LOKAL, BEBAS HAK CIPTA)
// ============================================================================
let ensureSfxPromise = null;
async function ensureComicSfx(runFfmpegFn = null) {
  if (ensureSfxPromise) return ensureSfxPromise;
  ensureSfxPromise = (async () => {
    fs.mkdirSync(SFX_KOMIK_DIR, { recursive: true });
    fs.mkdirSync(REMOTION_PUBLIC_SFX, { recursive: true });
    const run = runFfmpegFn || ((args) => execFfmpegRaw(args, 60000));

    const specs = [
      {
        file: 'vine_boom.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=95:duration=0.95',
          '-f', 'lavfi', '-i', 'sine=frequency=48:duration=0.95',
          '-f', 'lavfi', '-i', 'anoisesrc=color=brown:duration=0.95',
          '-filter_complex', '[0:a]asetrate=44100*0.58,aresample=44100,afade=t=in:st=0:d=0.01,afade=t=out:st=0.06:d=0.85,volume=0.92[a];[1:a]afade=t=out:st=0.10:d=0.82,volume=0.85[b];[2:a]lowpass=f=240,afade=t=out:st=0.02:d=0.65,volume=0.65[c];[a][b][c]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'bonk.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=340:duration=0.22',
          '-f', 'lavfi', '-i', 'anoisesrc=color=white:duration=0.08',
          '-filter_complex', '[0:a]asetrate=44100*0.72,aresample=44100,afade=t=out:st=0.02:d=0.19,volume=0.85[a];[1:a]bandpass=f=900:w=500,afade=t=out:st=0.01:d=0.06,volume=0.5[b];[a][b]amix=inputs=2:duration=first:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'jangkrik.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=4300:duration=1.10',
          '-filter_complex', "[0:a]tremolo=f=22:d=0.85,volume='if(lt(mod(t,0.36),0.20),0.45,0)':eval=frame,afade=t=in:st=0:d=0.02,afade=t=out:st=0.85:d=0.24[out]",
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'whoosh.wav',
        args: [
          '-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=0.42',
          '-filter_complex', '[0:a]bandpass=f=1300:w=900,afade=t=in:st=0:d=0.12,afade=t=out:st=0.15:d=0.26,volume=0.72[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'rimshot.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=160:duration=0.18',
          '-f', 'lavfi', '-i', 'sine=frequency=210:duration=0.18',
          '-f', 'lavfi', '-i', 'anoisesrc=color=white:duration=0.75',
          '-filter_complex', '[0:a]afade=t=out:st=0.02:d=0.15,volume=0.75[t1];[1:a]adelay=140|140,afade=t=out:st=0.02:d=0.15,volume=0.75[t2];[2:a]highpass=f=3500,adelay=290|290,afade=t=out:st=0.02:d=0.68,volume=0.58[cym];[t1][t2][cym]amix=inputs=3:duration=longest:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'tet_tot.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=311.13:duration=0.35',
          '-f', 'lavfi', '-i', 'sine=frequency=233.08:duration=0.65',
          '-filter_complex', '[0:a]afade=t=out:st=0.25:d=0.09,volume=0.55[n1];[1:a]adelay=360|360,afade=t=out:st=0.30:d=0.32,volume=0.55[n2];[n1][n2]amix=inputs=2:duration=longest:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'record_scratch.wav',
        args: [
          '-f', 'lavfi', '-i', 'anoisesrc=color=white:duration=0.45',
          '-f', 'lavfi', '-i', 'sine=frequency=680:duration=0.45',
          '-filter_complex', '[0:a]bandpass=f=1800:w=1200,afade=t=out:st=0.12:d=0.32,volume=0.62[n];[1:a]asetrate=44100*0.42,aresample=44100,afade=t=out:st=0.08:d=0.34,volume=0.48[s];[n][s]amix=inputs=2:duration=first:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'pop.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=580:duration=0.14',
          '-f', 'lavfi', '-i', 'sine=frequency=1100:duration=0.10',
          '-filter_complex', '[0:a]asetrate=44100*1.45,aresample=44100,afade=t=out:st=0.02:d=0.11,volume=0.75[a];[1:a]afade=t=out:st=0.01:d=0.08,volume=0.38[b];[a][b]amix=inputs=2:duration=first:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'ding.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=1046.5:duration=0.85',
          '-f', 'lavfi', '-i', 'sine=frequency=1567.98:duration=0.85',
          '-filter_complex', '[0:a]afade=t=out:st=0.06:d=0.75,volume=0.52[a];[1:a]afade=t=out:st=0.05:d=0.70,volume=0.30[b];[a][b]amix=inputs=2:duration=first:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'boing.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=240:duration=0.55',
          '-filter_complex', '[0:a]vibrato=f=14:d=0.65,asetrate=44100*1.35,aresample=44100,afade=t=out:st=0.15:d=0.38,volume=0.65[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'bgm_komik_bouncy.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=261.63:duration=2',
          '-f', 'lavfi', '-i', 'sine=frequency=329.63:duration=2',
          '-f', 'lavfi', '-i', 'sine=frequency=220.00:duration=2',
          '-f', 'lavfi', '-i', 'sine=frequency=196.00:duration=2',
          '-filter_complex', '[0:a]tremolo=f=4:d=0.8,volume=0.22[c1];[1:a]tremolo=f=4:d=0.7,volume=0.16[c2];[2:a]tremolo=f=4:d=0.8,volume=0.20[a1];[3:a]tremolo=f=4:d=0.8,volume=0.20[g1];[c1][c2]amix=inputs=2:duration=first:normalize=0[bar1];[a1][g1]concat=n=2:v=0:a=1[bar2];[bar1][bar2]concat=n=2:v=0:a=1,aloop=loop=1:size=264600,atrim=0:12,lowpass=f=1100[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      }
    ];

    for (const s of specs) {
      const p1 = path.join(SFX_KOMIK_DIR, s.file);
      const p2 = path.join(REMOTION_PUBLIC_SFX, s.file);
      if (!fs.existsSync(p1) || fs.statSync(p1).size < 1000) {
        try {
          await run([...s.args, p1]);
        } catch (e) {
          console.warn(`[Komik SFX] Gagal buat ${s.file}:`, e.message);
        }
      }
      if (fs.existsSync(p1) && (!fs.existsSync(p2) || fs.statSync(p2).size !== fs.statSync(p1).size)) {
        try { fs.copyFileSync(p1, p2); } catch (_) {}
      }
    }
    return true;
  })().finally(() => { ensureSfxPromise = null; });
  return ensureSfxPromise;
}

// ============================================================================
// 2. ANALISIS VOLUME AUDIO -> JADWAL MULUT PER FRAME (0..3)
// ============================================================================
async function analyzeMouthEnvelope(audioPath, fps = 30) {
  if (!audioPath || !fs.existsSync(audioPath)) return [];
  const sampleRate = 16000;
  const pcm = await execFfmpegRaw([
    '-i', audioPath,
    '-vn', '-ac', '1', '-ar', String(sampleRate), '-f', 's16le', 'pipe:1'
  ], 30000);

  const totalSamples = Math.floor(pcm.length / 2);
  if (totalSamples === 0) return [];
  const samplesPerFrame = Math.max(1, Math.round(sampleRate / fps));
  const rmsList = [];
  for (let offset = 0; offset < totalSamples; offset += samplesPerFrame) {
    const end = Math.min(totalSamples, offset + samplesPerFrame);
    let sumSq = 0;
    for (let i = offset; i < end; i++) {
      const val = pcm.readInt16LE(i * 2) / 32768;
      sumSq += val * val;
    }
    rmsList.push(Math.sqrt(sumSq / Math.max(1, end - offset)));
  }

  const voiced = rmsList.filter((r) => r > 0.012).sort((a, b) => a - b);
  const peakRef = voiced.length > 0 ? Math.max(0.05, voiced[Math.floor(voiced.length * 0.92)]) : 0.25;

  const rawLevels = rmsList.map((r) => {
    const norm = r / peakRef;
    if (norm < 0.08) return 0;
    if (norm < 0.30) return 1;
    if (norm < 0.62) return 2;
    return 3;
  });

  return rawLevels.map((lv, i) => {
    if (lv === 0 && i > 0 && i < rawLevels.length - 1 && rawLevels[i - 1] >= 2 && rawLevels[i + 1] >= 2) {
      return 1;
    }
    return lv;
  });
}

// ============================================================================
// 3. AUTO-GENERATE CAST UNIK ANTI-KEMBAR (RIWAYAT 10 VIDEO) & SVG SANITIZER
// ============================================================================
function readCastHistory() {
  try {
    if (fs.existsSync(CAST_HISTORY_PATH)) {
      const arr = JSON.parse(fs.readFileSync(CAST_HISTORY_PATH, 'utf8'));
      if (Array.isArray(arr)) return arr.slice(-16);
    }
  } catch (_) {}
  return [];
}

function writeCastHistory(entries) {
  try {
    fs.mkdirSync(path.dirname(CAST_HISTORY_PATH), { recursive: true });
    fs.writeFileSync(CAST_HISTORY_PATH, JSON.stringify(entries.slice(-16), null, 2), 'utf8');
  } catch (_) {}
}

function pickDistinctFromPool(pool, seedNum, avoidSet = new Set(), hardAvoidSet = new Set()) {
  const notSameVideo = pool.filter((x) => !hardAvoidSet.has(x));
  const candidates = notSameVideo.length ? notSameVideo : pool;
  const fresh = candidates.filter((x) => !avoidSet.has(x));
  const target = fresh.length ? fresh : candidates;
  const idx = (Math.abs(Number(seedNum) || 0) >>> 0) % target.length;
  return target[idx];
}

function generateCastFromTopic(rawCast, topic = '', options = {}) {
  const useHistory = options.useHistory !== false;
  const audience = options.audience || 'teens';
  const visualStyle = options.visualStyle || KOMIK_STYLE_KEY;
  const noncePart = options.nonce !== undefined ? String(options.nonce) : '';
  const history = useHistory ? readCastHistory() : [];
  const seed = hashString(`${topic || 'komik'}|${visualStyle}|${noncePart}|${history.length}`);

  const recentBodies = new Set(history.slice(-2).map((h) => h.bodyType).filter(Boolean));
  const recentHeads = new Set(history.slice(-2).map((h) => h.headShape).filter(Boolean));
  const recentOutfits = new Set(history.slice(-2).map((h) => h.outfitType).filter(Boolean));
  const recentHairs = new Set(history.slice(-4).map((h) => h.hairStyle).filter(Boolean));
  const recentNames = new Set(history.slice(-6).map((h) => h.name).filter(Boolean));
  const recentShirts = new Set(history.slice(-4).map((h) => h.shirt).filter(Boolean));

  const maleHairs = ['jabrik', 'belah_tengah', 'kribo', 'topi', 'peci', 'undercut', 'mohawk_lucu'];
  const femaleHairs = ['kuncir', 'bob', 'cepol', 'belah_tengah', 'poni_panjang', 'hijab'];
  const maleOutfits = ['tshirt', 'hoodie', 'collar_shirt', 'overalls', 'vest_jacket'];
  const femaleOutfits = ['tshirt', 'hoodie', 'collar_shirt', 'overalls', 'dress', 'vest_jacket'];
  const maleAcc = audience === 'kids_tk_sd' ? ['none', 'kacamata', 'kacamata_bulat', 'headphone', 'dasi'] : ['none', 'kacamata', 'kacamata_bulat', 'kumis', 'dasi', 'headphone'];
  const femaleAcc = ['none', 'kacamata', 'kacamata_bulat', 'pita', 'kalung', 'headphone'];
  const hexOk = (v, fb) => (/^#[0-9a-fA-F]{3,6}$/.test(String(v || '').trim()) ? String(v).trim() : fb);

  const usedInVideo = {
    bodyType: new Set(),
    headShape: new Set(),
    outfitType: new Set(),
    hairStyle: new Set(),
    shirt: new Set(),
    name: new Set()
  };

  const buildOne = (idx, raw) => {
    const h = hashString(`${seed}_${idx}_${history.length}`);
    const isForceNew = Boolean(options.forceNew);
    const defaultGender = idx === 0 ? ((h % 3 === 0) ? 'female' : 'male') : ((usedInVideo.gender === 'female') ? 'male' : 'female');
    const gender = !isForceNew && (raw?.gender === 'female' || raw?.gender === 'male') ? raw.gender : defaultGender;
    if (idx === 0) usedInVideo.gender = gender;
    const isFemale = gender === 'female';
    const id = idx === 0 ? 'udin' : 'sari';

    const agePool = audience === 'kids_tk_sd' ? ['kid', 'kid', 'teen'] : (audience === 'general_family' ? ['adult', 'teen', 'adult'] : ['teen', 'teen', 'adult']);
    const ageGroup = !isForceNew && AGE_GROUPS.includes(raw?.ageGroup) ? raw.ageGroup : agePool[(h >>> 2) % agePool.length];

    const bodyPool = ageGroup === 'kid' ? ['petite', 'chubby', 'slim', 'average'] : BODY_TYPES;
    const bodyType = !isForceNew && BODY_TYPES.includes(raw?.bodyType) && !usedInVideo.bodyType.has(raw.bodyType)
      ? raw.bodyType
      : pickDistinctFromPool(bodyPool, h >>> 3, recentBodies, usedInVideo.bodyType);

    const headShape = !isForceNew && HEAD_SHAPES.includes(raw?.headShape) && !usedInVideo.headShape.has(raw.headShape)
      ? raw.headShape
      : pickDistinctFromPool(HEAD_SHAPES, h >>> 5, recentHeads, usedInVideo.headShape);

    const outPool = isFemale ? femaleOutfits : maleOutfits;
    const outfitType = !isForceNew && OUTFIT_TYPES.includes(raw?.outfitType) && !usedInVideo.outfitType.has(raw.outfitType)
      ? raw.outfitType
      : pickDistinctFromPool(outPool, h >>> 7, recentOutfits, usedInVideo.outfitType);

    const hairPool = isFemale ? femaleHairs : maleHairs;
    const hairStyle = !isForceNew && HAIR_STYLES.includes(raw?.hairStyle) && !usedInVideo.hairStyle.has(raw.hairStyle)
      ? raw.hairStyle
      : pickDistinctFromPool(hairPool, h >>> 9, recentHairs, usedInVideo.hairStyle);

    const namePool = isFemale ? FEMALE_NAMES : MALE_NAMES;
    const rawCleanName = String(raw?.name || '').toUpperCase().replace(/[^A-Z0-9 ._-]/g, '').trim().slice(0, 14);
    const name = !isForceNew && rawCleanName && !usedInVideo.name.has(rawCleanName) && (!recentNames.has(rawCleanName) || rawCast)
      ? rawCleanName
      : pickDistinctFromPool(namePool, h >>> 1, recentNames, usedInVideo.name);

    const availPalettes = SHIRT_PALETTES.filter(([s]) => !usedInVideo.shirt.has(s) && !recentShirts.has(s));
    const palPool = availPalettes.length ? availPalettes : SHIRT_PALETTES.filter(([s]) => !usedInVideo.shirt.has(s));
    const chosenPair = palPool[(h + idx * 3) % palPool.length] || SHIRT_PALETTES[idx];
    const [shirtDef, detailDef] = chosenPair;
    const shirt = !isForceNew && raw?.shirt && !usedInVideo.shirt.has(raw.shirt) ? hexOk(raw.shirt, shirtDef) : shirtDef;
    const shirtDetail = !isForceNew && raw?.shirtDetail ? hexOk(raw.shirtDetail, detailDef) : detailDef;

    const accPool = isFemale ? femaleAcc : maleAcc;
    const accessory = !isForceNew && ACCESSORIES.includes(raw?.accessory)
      ? raw.accessory
      : accPool[(h >>> 11) % accPool.length];

    const eyeShape = !isForceNew && EYE_SHAPES.includes(raw?.eyeShape) ? raw.eyeShape : EYE_SHAPES[(h >>> 4) % EYE_SHAPES.length];
    const noseStyle = !isForceNew && NOSE_STYLES.includes(raw?.noseStyle) ? raw.noseStyle : NOSE_STYLES[(h >>> 6) % NOSE_STYLES.length];
    const shirtPattern = !isForceNew && SHIRT_PATTERNS.includes(raw?.shirtPattern) ? raw.shirtPattern : SHIRT_PATTERNS[(h >>> 13) % SHIRT_PATTERNS.length];

    usedInVideo.bodyType.add(bodyType);
    usedInVideo.headShape.add(headShape);
    usedInVideo.outfitType.add(outfitType);
    usedInVideo.hairStyle.add(hairStyle);
    usedInVideo.shirt.add(shirt);
    usedInVideo.name.add(name);

    return {
      id,
      side: idx === 0 ? 'left' : 'right',
      name,
      gender,
      ageGroup,
      bodyType,
      headShape,
      outfitType,
      eyeShape,
      noseStyle,
      skin: hexOk(raw?.skin, SKIN_PALETTE[(h + idx * 2) % SKIN_PALETTE.length]),
      hair: hexOk(raw?.hair, HAIR_COLORS[((h >>> 3) + idx) % HAIR_COLORS.length]),
      irisColor: hexOk(raw?.irisColor, IRIS_COLORS[((h >>> 5) + idx) % IRIS_COLORS.length]),
      hairStyle,
      accessory,
      shirt,
      shirtDetail,
      shirtPattern,
      pants: hexOk(raw?.pants, PANTS_COLORS[((h >> 11) + idx * 2) % PANTS_COLORS.length]),
      shoes: '#212529',
      labelColor: shirt
    };
  };

  const list = Array.isArray(rawCast) ? rawCast : [];
  const cast = [buildOne(0, list[0]), buildOne(1, list[1])];

  if (useHistory && options.recordHistory !== false) {
    const nextHist = [
      ...history,
      ...cast.map((c) => ({
        ts: Date.now(),
        name: c.name,
        bodyType: c.bodyType,
        headShape: c.headShape,
        outfitType: c.outfitType,
        hairStyle: c.hairStyle,
        shirt: c.shirt
      }))
    ];
    writeCastHistory(nextHist);
  }
  return cast;
}

function buildCharacterVariationDirective(cast = [], audience = 'teens', visualStyle = 'cinematic_real') {
  const c0 = cast[0] || generateCastFromTopic(null, `${visualStyle}_${Date.now()}`, { audience, visualStyle, forceNew: true })[0];
  const ageWord = c0.ageGroup === 'kid' ? 'cheerful 8-year-old child' : (c0.ageGroup === 'adult' ? 'expressive 32-year-old adult' : 'energetic 19-year-old young person');
  const buildWord = {
    slim: 'slender lean build',
    average: 'balanced average build',
    chubby: 'lovable chubby rounded build',
    tall: 'tall lanky build',
    petite: 'compact petite build',
    athletic: 'broad-shouldered athletic build'
  }[c0.bodyType] || 'distinct build';
  const outfitWord = {
    tshirt: 'casual patterned graphic t-shirt',
    hoodie: 'stylish streetwear hoodie',
    collar_shirt: 'crisp collared button-up shirt',
    overalls: 'playful denim overalls over shirt',
    dress: 'vibrant A-line outfit',
    vest_jacket: 'layered vest jacket over shirt'
  }[c0.outfitType] || 'distinctive outfit';
  return `Unique protagonist "${c0.name}": ${ageWord}, ${c0.gender}, ${buildWord}, ${c0.headShape} face shape, ${c0.hairStyle} hairstyle, wearing ${outfitWord} (accent ${c0.shirt}), accessory: ${c0.accessory}.`;
}

const ALLOWED_SVG_TAGS = new Set(['g', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline', 'line', 'text', 'tspan']);

function sanitizeSvgMarkup(rawSvg) {
  if (!rawSvg || typeof rawSvg !== 'string') return '';
  let s = rawSvg.trim();
  // Buang pembungkus <svg ...>...</svg> bila ada agar masuk rapi ke viewBox="0 0 420 260"
  s = s.replace(/^<svg[^>]*>/i, '').replace(/<\/svg>$/i, '').trim();
  // Hapus blok berbahaya
  s = s.replace(/<(script|style|foreignObject|iframe|object|embed|image|link|meta)[\s\S]*?<\/\1>/gi, '');
  s = s.replace(/<(script|style|foreignObject|iframe|object|embed|image|link|meta)[^>]*\/?>/gi, '');
  // Hapus event handler on*= dan javascript:
  s = s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  s = s.replace(/javascript\s*:/gi, '');
  // Validasi hanya tag yang diizinkan
  s = s.replace(/<\/?([a-zA-Z][a-zA-Z0-9:-]*)([^>]*)>/g, (full, tag, attrs) => {
    const t = tag.toLowerCase();
    if (!ALLOWED_SVG_TAGS.has(t)) return '';
    return full;
  });
  return s.trim().slice(0, 6000);
}

const ID_NUM_WORDS = {
  satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5,
  enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10
};

function extractSmallNumbers(text) {
  const nums = [];
  const tokens = String(text || '').toLowerCase().replace(/[^a-z0-9+\-\s]/g, ' ').split(/\s+/);
  for (const tok of tokens) {
    if (/^\d+$/.test(tok)) {
      const n = Number(tok);
      if (n >= 1 && n <= 10) nums.push(n);
    } else if (ID_NUM_WORDS[tok]) {
      nums.push(ID_NUM_WORDS[tok]);
    }
  }
  return nums;
}

function detectAutoVisualDemo(spokenLine, audience = 'teens') {
  const low = String(spokenLine || '').toLowerCase();
  const nums = extractSmallNumbers(low);
  const isMinus = /\b(kurang|dikurangi|ambil|hilang|minus)\b/.test(low);
  const isPlus = /\b(tambah|ditambah|plus|gabung|dan)\b/.test(low);
  const isCountingCtx = /\b(hitung|tambah|ditambah|kurang|angka|berapa|jumlah|angkat)\b/.test(low);

  // Peragaan hitung jari HANYA diaktifkan otomatis untuk audiens anak TK/SD dalam konteks berhitung
  if (audience === 'kids_tk_sd' && /\bjari\b/.test(low) && isCountingCtx && nums.length > 0) {
    if (nums.length >= 2 && (isPlus || isMinus)) {
      const left = Math.min(5, nums[0]);
      const right = Math.min(5, nums[1]);
      return { type: 'fingers', left, right, op: isMinus ? '-' : '+', showResult: true };
    }
    const n = nums[0];
    if (n <= 5) return { type: 'fingers', left: n, right: 0, showResult: true };
    return { type: 'fingers', left: 5, right: Math.min(5, n - 5), op: '+', showResult: true };
  }

  // Deteksi peragaan hitung benda konkret (anak TK/SD)
  if (audience === 'kids_tk_sd') {
    const foundItems = DEMO_ITEMS.filter((it) => low.includes(it));
    if (foundItems.length > 0 && nums.length > 0) {
      if (nums.length >= 2 && (isPlus || isMinus)) {
        return {
          type: 'count_objects',
          item: foundItems[0],
          countA: Math.min(6, nums[0]),
          itemB: foundItems[1] || foundItems[0],
          countB: Math.min(6, nums[1]),
          op: isMinus ? '-' : '+',
          showResult: true
        };
      }
      return { type: 'count_objects', item: foundItems[0], countA: Math.min(6, nums[0]), countB: 0, showResult: true };
    }
  }

  return null;
}

function sanitizeVisualDemo(rawDemo, spokenLine, audience = 'teens') {
  if (!rawDemo || typeof rawDemo !== 'object' || rawDemo.type === 'none') {
    return detectAutoVisualDemo(spokenLine, audience);
  }
  const type = pickEnum(rawDemo.type, DEMO_TYPES, 'none');
  if (type === 'none') return detectAutoVisualDemo(spokenLine, audience);

  if (type === 'fingers') {
    const left = Math.max(0, Math.min(5, Number(rawDemo.left ?? rawDemo.count ?? 1)));
    const right = Math.max(0, Math.min(5, Number(rawDemo.right ?? 0)));
    const op = rawDemo.op === '-' ? '-' : (rawDemo.op === '+' || right > 0 ? '+' : '');
    return {
      type: 'fingers',
      left,
      right,
      op,
      showResult: rawDemo.showResult !== false,
      label: rawDemo.label ? String(rawDemo.label).slice(0, 24) : ''
    };
  }
  if (type === 'count_objects') {
    return {
      type: 'count_objects',
      item: pickEnum(rawDemo.item, DEMO_ITEMS, 'apel'),
      countA: Math.max(1, Math.min(6, Number(rawDemo.countA ?? rawDemo.count ?? 2))),
      itemB: pickEnum(rawDemo.itemB, DEMO_ITEMS, pickEnum(rawDemo.item, DEMO_ITEMS, 'apel')),
      countB: Math.max(0, Math.min(6, Number(rawDemo.countB ?? 0))),
      op: rawDemo.op === '-' ? '-' : '+',
      showResult: rawDemo.showResult !== false,
      label: rawDemo.label ? String(rawDemo.label).slice(0, 24) : ''
    };
  }
  if (type === 'equation') {
    return {
      type: 'equation',
      left: String(rawDemo.left ?? '2').slice(0, 6),
      op: String(rawDemo.op || '+').slice(0, 3),
      right: String(rawDemo.right ?? '3').slice(0, 6),
      result: String(rawDemo.result ?? '5').slice(0, 8),
      note: String(rawDemo.note || '').slice(0, 28)
    };
  }
  if (type === 'checklist') {
    const items = Array.isArray(rawDemo.items) ? rawDemo.items.map((x) => String(x).slice(0, 32)).filter(Boolean).slice(0, 4) : [];
    if (!items.length) return null;
    return { type: 'checklist', title: String(rawDemo.title || 'LANGKAH').slice(0, 22), items };
  }
  if (type === 'compare') {
    return {
      type: 'compare',
      leftTitle: String(rawDemo.leftTitle || 'SALAH').slice(0, 16),
      leftText: String(rawDemo.leftText || '').slice(0, 44),
      rightTitle: String(rawDemo.rightTitle || 'BENAR').slice(0, 16),
      rightText: String(rawDemo.rightText || '').slice(0, 44)
    };
  }
  if (type === 'meter') {
    return {
      type: 'meter',
      title: String(rawDemo.title || 'LEVEL').slice(0, 26),
      valueLabel: String(rawDemo.valueLabel || '').slice(0, 22),
      percent: Math.max(0, Math.min(100, Number(rawDemo.percent ?? 50))),
      color: /^#[0-9a-fA-F]{3,6}$/.test(String(rawDemo.color || '')) ? rawDemo.color : '#339AF0'
    };
  }
  if (type === 'custom_svg') {
    const clean = sanitizeSvgMarkup(rawDemo.svg);
    if (!clean) {
      return {
        type: 'prop_card',
        item: 'bintang',
        title: String(rawDemo.title || 'DETAIL').slice(0, 22),
        value: String(rawDemo.caption || '').slice(0, 22)
      };
    }
    return {
      type: 'custom_svg',
      title: String(rawDemo.title || 'DETAIL VISUAL').slice(0, 24),
      caption: String(rawDemo.caption || '').slice(0, 38),
      svg: clean
    };
  }
  if (type === 'timeline') {
    const steps = Array.isArray(rawDemo.steps) ? rawDemo.steps.map((x) => String(x).slice(0, 36)).filter(Boolean).slice(0, 4) : [];
    if (!steps.length) return null;
    return {
      type: 'timeline',
      title: String(rawDemo.title || 'URUTAN PROSES').slice(0, 22),
      steps
    };
  }
  if (type === 'doc_card') {
    const fields = Array.isArray(rawDemo.fields)
      ? rawDemo.fields.map((f) => ({
          label: String(f?.label || f || '').slice(0, 22),
          value: String(f?.value || '').slice(0, 22)
        })).filter((f) => f.label).slice(0, 4)
      : [];
    if (!fields.length) return null;
    return {
      type: 'doc_card',
      docType: rawDemo.docType === 'struk' ? 'struk' : 'berkas',
      title: String(rawDemo.title || 'BERKAS RESMI').slice(0, 26),
      stamp: String(rawDemo.stamp || '').toUpperCase().slice(0, 12),
      fields
    };
  }
  if (type === 'image_card') {
    return {
      type: 'image_card',
      title: String(rawDemo.title || 'CONTOH NYATA').slice(0, 24),
      caption: String(rawDemo.caption || '').slice(0, 42),
      webQuery: String(rawDemo.webQuery || '').slice(0, 120),
      imagePrompt: String(rawDemo.imagePrompt || '').slice(0, 360),
      imageSrc: rawDemo.imageSrc ? String(rawDemo.imageSrc) : '',
      source: rawDemo.source === 'web' ? 'web' : 'ai',
      badges: Array.isArray(rawDemo.badges) ? rawDemo.badges.map((b) => String(b).slice(0, 18)).filter(Boolean).slice(0, 3) : []
    };
  }
  return {
    type: 'prop_card',
    item: pickEnum(rawDemo.item, DEMO_ITEMS, 'bintang'),
    title: String(rawDemo.title || 'INFO').slice(0, 20),
    value: String(rawDemo.value || rawDemo.label || '').slice(0, 22)
  };
}

// ============================================================================
// 4. GEMINI SEBAGAI "SUTRADARA JSON" SKETSA & EDUKASI DETAIL
// ============================================================================
function getLineCountByDuration(durationSec) {
  const d = Number(durationSec) || 30;
  if (d <= 20) return { durationSec: 15, lineCount: 6 };
  if (d <= 35) return { durationSec: 30, lineCount: 10 };
  if (d <= 50) return { durationSec: 45, lineCount: 14 };
  return { durationSec: 60, lineCount: 18 };
}

function buildObjectMechanismDirectorPrompt({
  topic,
  mustIncludePoints = '',
  audience = 'teens',
  audienceDesc = '',
  visualStyle = KOMIK_STYLE_KEY,
  visualStyleLabel = '',
  objectPreset = 'process_nodes',
  durationSec = 30,
  marketLang = 'id',
  remixUrl = '',
  remixNotes = '',
  linkMeta = null
}) {
  const spec = getLineCountByDuration(durationSec);
  const isEn = marketLang === 'en';
  const is3D = STYLE_3D_SET.has(visualStyle);
  const styleDesc = visualStyleLabel || visualStyle;
  const remixBlock = remixUrl ? `\nINSPIRATION URL: ${remixUrl} (${linkMeta?.title || '-'})\n` : '';

  return `Kamu adalah SUTRADARA VISUAL ANIMASI OBJEK & MEKANISME ${is3D ? '3D' : '2D'} (TANPA ORANG / TANPA MANUSIA!).
Tugasmu menjelaskan cara kerja, komponen, atau proses dari OBJEK APAPUN yang diminta user secara hidup, bertahap, dan visual.

INPUT:
- Topik / Objek Utama: "${topic}"
- Poin Wajib: "${mustIncludePoints || 'Perlihatkan komponen utama dan bagaimana sistem/objek bekerja langkah demi langkah.'}"
- Preset Dasar Opsional: ${objectPreset} (pilih dari [${OBJECT_PRESETS.join(', ')}] atau gunakan "custom_object" + "svgParts"/"parts3d" agar sesuai persis dengan objek di topik!)
- Gaya Visual: ${styleDesc}
- Target Audiens: ${audienceDesc || audience}
- Bahasa Narasi & Semua Teks: ${isEn ? '100% Natural American English (ZERO Indonesian words!)' : '100% Bahasa Indonesia yang jelas, konkret, menarik'}
${remixBlock}

ATURAN WAJIB 1 — DILARANG ADA ORANG / MANUSIA / MEKANIK:
- Video HARUS menampilkan OBJEK / ALAT / PROSES itu sendiri yang bekerja/bergerak (contoh: mesin cutaway yang pistonnya bergerak sendiri, jantung berdetak memompa darah, panel surya menangkap cahaya, turbin berputar, kopi diseduh, planet mengorbit, CPU memproses data).
- JANGAN pernah memunculkan orang, mekanik, tangan manusia, atau karakter tokoh!

ATURAN WAJIB 2 — DESAIN ANIMASI OBJEK UNIVERSAL ("svgParts" untuk 2D & "parts3d" untuk 3D):
- Rancang visual objek sesuai topik dalam "svgParts" (viewBox 0 0 900 840, array 2-5 lapisan SVG bersih) dan "parts3d" (array 4-14 bentuk 3D sederhana: box, sphere, cylinder, cone, torus, capsule dengan posisi di y:0.4..2.8, x:-1.6..1.6).
- Setiap layer di "svgParts" punya atribut animasi agar BERGERAK NYATA (tidak statis!):
  "anim": "static" | "spin" | "bob" | "pump" | "pulse" | "flow" | "swing"
- Setiap part di "parts3d" punya atribut animasi:
  "anim": "none" | "spin_y" | "spin_z" | "spin_x" | "bob_y" | "pump_y" | "pulse" | "orbit" | "flow_x" | "flow_y"
- JANGAN gunakan "image_card" statis kecuali terpaksa; utamakan animasi vektor/3D nyata!

ATURAN WAJIB 3 — NARASI PROGRESIF (${spec.lineCount} BARIS, 1 NARATOR TUNGGAL):
- Tiap baris berisi:
  * "spokenLine" (4-12 kata, bahasa ${isEn ? 'English' : 'Indonesia'})
  * "objectStep": { "preset": "${objectPreset}", "phase": "phase_1|phase_2|phase_3|phase_4|intake|compression|power|exhaust", "activePart": "Nama komponen (<=22 chars)", "flowLabel": "Aliran/Status singkat (<=24 chars)", "accentColor": "#38D9A9", "stepOrder": 1 }
  * Opsional: "svgParts" & "parts3d" khusus langkah ini jika berbeda (atau warisi dari level episode).
  * "camera": ${CAMERA_KEYS.join(' | ')}
  * "sfxCue": ${SFX_KEYS.join(' | ')}
  * "visualDemo": boleh null (fokus penuh ke animasi objek utama!) atau "meter" / "compare" / "timeline" singkat bila sangat membantu.

BALAS HANYA DENGAN JSON VALID:
{
  "researchTitle": "Judul Singkat",
  "sourceInsight": "Ringkasan mekanisme/objek",
  "subjectBible": "Detailed English visual spec of the object/machine itself (material, cutaway view, glowing parts, NO humans, NO hands)",
  "objectPreset": "${objectPreset}",
  "svgParts": [
    {"anim":"static","cx":450,"cy":420,"svg":"<g><rect x='220' y='180' width='460' height='460' rx='36' fill='#334155' stroke='#111' stroke-width='8'/></g>"},
    {"anim":"spin","cx":450,"cy":420,"speed":1.6,"svg":"<g><circle cx='450' cy='420' r='110' fill='#4DABF7' stroke='#111' stroke-width='8'/><rect x='436' y='280' width='28' height='280' fill='#FFD43B' stroke='#111' stroke-width='6'/></g>"}
  ],
  "parts3d": [
    {"shape":"cylinder","pos":[0,1.2,0],"scale":[0.9,1.4,0.9],"rot":[0,0,0],"color":"#94A3B8","opacity":0.35,"anim":"none"},
    {"shape":"cylinder","pos":[0,1.3,0],"scale":[0.65,0.5,0.65],"rot":[0,0,0],"color":"#F59F00","opacity":1,"anim":"pump_y","speed":2,"range":0.35},
    {"shape":"torus","pos":[0,0.4,0],"scale":[0.55,0.55,0.55],"rot":[0,0,0],"color":"#38BDF8","opacity":1,"anim":"spin_z","speed":2.2}
  ],
  "factSheet": {
    "coreConcept": "Konsep kerja objek",
    "detailedSteps": ["Tahap 1", "Tahap 2", "Tahap 3"],
    "concreteExample": "Contoh kerja nyata",
    "practicalTakeaway": "${isEn ? 'What mechanism do you want to explore next?' : 'Objek apa lagi yang mau kita bedah cara kerjanya?'}"
  },
  "episodeTitle": "Judul Episode",
  "hook": "Hook singkat (<=6 kata)",
  "closingQuestion": "${isEn ? 'Which part surprised you most? Comment below!' : 'Bagian mana yang paling keren menurutmu?'}",
  "fbCaption": "Caption + #hashtag",
  "tiktokCaption": "Caption + #hashtag",
  "igCaption": "Caption + #hashtag",
  "fbFirstComment": "First comment",
  "lines": [
    {
      "sceneNumber": 1,
      "beat": "HOOK",
      "speaker": "udin",
      "spokenLine": "${isEn ? 'Ever wondered how this mechanism works inside?' : 'Pernah penasaran bagaimana bagian dalamnya bekerja?'}",
      "objectStep": {"preset":"${objectPreset}","phase":"intake","activePart":"${isEn ? 'MAIN CHAMBER' : 'RUANG UTAMA'}","flowLabel":"${isEn ? 'START CYCLE' : 'MULAI SIKLUS'}","accentColor":"#38BDF8","stepOrder":1},
      "camera": "two_shot",
      "bg": "kantor",
      "sfxCue": "whoosh",
      "textFx": "",
      "pauseBeforeMs": 0
    }
  ]
}`;
}

function buildHybridDirectorPrompt(opts) {
  const basePrompt = buildObjectMechanismDirectorPrompt(opts);
  const spec = getLineCountByDuration(opts.durationSec);
  return `${basePrompt}

MODE HYBRID PER-ADEGAN (ATURAN TAMBAHAN):
- Kamu boleh memunculkan tokoh/presenter ("cast": [udin, sari]) HANYA pada adegan yang membutuhkan manusia ("sceneMode": "actor" atau "actor_and_object"), dan MENGHILANGKAN manusia ("sceneMode": "object") saat menjelaskan cara kerja internal objek/mesin!
- Setiap baris di "lines" WAJIB memiliki field "sceneMode":
  * "actor": tampilkan karakter manusia (misal HOOK pembuka atau CLOSING).
  * "object": HILANGKAN manusia 100%, tampilkan fokus penuh animasi objek/mekanisme!
  * "actor_and_object": presenter di sisi kiri + animasi objek bekerja di sebelah kanan.
- Pastikan ada TEPAT ${spec.lineCount} baris berurutan, sertakan array "cast" (2 tokoh unik dengan bodyType/headShape/outfitType) di root JSON.`;
}

function buildKomikDirectorPrompt({
  topic,
  mustIncludePoints = '',
  audience = 'teens',
  audienceDesc = '',
  visualStyle = KOMIK_STYLE_KEY,
  visualStyleLabel = '',
  durationSec = 30,
  marketLang = 'id',
  remixUrl = '',
  remixNotes = '',
  linkMeta = null
}) {
  const spec = getLineCountByDuration(durationSec);
  const isEn = marketLang === 'en';
  const audGuide = AUDIENCE_VISUAL_GUIDES[audience] || AUDIENCE_VISUAL_GUIDES.general_family;
  const is3D = STYLE_3D_SET.has(visualStyle);
  const styleDesc = visualStyleLabel || (is3D ? `Animasi 3D (${visualStyle})` : `Animasi 2D (${visualStyle})`);
  const remixBlock = remixUrl
    ? `\nINSPIRASI LINK (ambil pola ceritanya saja, buat dialog 100% baru):\n- URL: ${remixUrl}\n- Judul: ${linkMeta?.title || '-'}\n- Catatan: ${remixNotes || '-'}\n`
    : '';

  return `Kamu adalah SUTRADARA ANIMASI ${is3D ? '3D LUWES' : '2D LUWES'} untuk video vertikal IG Reels / TikTok (~${spec.durationSec} detik).

INPUT:
- Ide / Topik: "${topic}"
- Gaya Visual Dipilih: ${styleDesc}
- Poin Wajib: "${mustIncludePoints || 'Buat detail, konkret, seru, dan langsung memperagakan visual yang dibahas!'}"
- Target Audiens: ${audienceDesc || audience}
- Bahasa Dialog: ${isEn ? 'Casual natural American English' : 'Bahasa Indonesia santai, hidup, konkret, ramah anak bila audiens TK/SD'}
${remixBlock}

ATURAN WAJIB 1 — CIPTAKAN 2 TOKOH UNIK & BERBEDA BENTUK TUBUH ("cast"):
- Rancang 2 tokoh dengan id "udin" (kiri) dan "sari" (kanan), tetapi NAMA, BENTUK TUBUH, BENTUK KEPALA, PAKAIAN & GAYA RAMBUT WAJIB berbeda satu sama lain dan cocok dengan topik serta audiens!
- Pilih bodyType dari [${BODY_TYPES.join(', ')}] (tokoh kiri & kanan WAJIB beda bentuk tubuh!), headShape dari [${HEAD_SHAPES.join(', ')}], outfitType dari [${OUTFIT_TYPES.join(', ')}], ageGroup dari [${AGE_GROUPS.join(', ')}], hairStyle dari [${HAIR_STYLES.join(', ')}], accessory dari [${ACCESSORIES.join(', ')}], shirtPattern dari [${SHIRT_PATTERNS.join(', ')}], gender ("male"|"female").

ATURAN WAJIB 2 — STRATEGI PERAGAAN SESUAI AUDIENS & "SHOW, DON'T JUST TELL":
- ${audGuide.rule}
- Pilihan "visualDemo" yang tersedia (sesuaikan dengan audiens & topik!):
  1. Mockup Berkas / Formulir / Struk Nyata (COCOK untuk syarat dokumen, administrasi, tagihan, resep):
     {"type":"doc_card","docType":"berkas","title":"SYARAT PASPOR","stamp":"WAJIB!","fields":[{"label":"KTP Asli","value":"Aktif & jelas"},{"label":"Kartu Keluarga","value":"Asli + Fotokopi"}]}
  2. Foto Nyata dari Web / Ilustrasi Detail (COCOK untuk alat, tempat, kendaraan, produk, dokumen, makanan, proses nyata):
     {"type":"image_card","title":"JUDUL SINGKAT","caption":"Penjelasan singkat","badges":["Poin 1","Poin 2"],"webQuery":"2-4 english keywords to search real photo on Wikimedia Commons","imagePrompt":"Bold black ink outline 2D comic illustration of [exact object in English], clean flat colors, no text"}
     (Isi "webQuery" jika butuh FOTO ASLI dari web, dan selalu sertakan "imagePrompt" sebagai cadangan!)
  3. Perbandingan salah vs benar / ekspektasi vs realita: {"type":"compare","leftTitle":"SALAH","leftText":"...","rightTitle":"BENAR","rightText":"..."}.
  4. Langkah / tips: {"type":"checklist","title":"3 CARA CEPAT","items":["Langkah 1","Langkah 2","Langkah 3"]}.
  5. Urutan proses: {"type":"timeline","title":"ALUR PROSES","steps":["Tahap 1","Tahap 2","Tahap 3"]}.
  6. Saldo / level / skor: {"type":"meter","title":"SISA SALDO","valueLabel":"Rp 2.000","percent":8,"color":"#FA5252"}.
  7. Diagram vektor bebas: {"type":"custom_svg","title":"JUDUL","caption":"Penjelasan","svg":"<g>...vektor SVG viewBox 0 0 420 260...</g>"}.
  8. Hitung benda / rumus / jari (KHUSUS anak TK/SD atau materi matematika): "count_objects", "equation", atau "fingers".
- Minimal 40% baris dalam episode WAJIB memakai "visualDemo" yang konkret!

ATURAN WAJIB 3 — GERAKAN TUBUH LUWES ("action") & KESINAMBUNGAN:
- TEPAT ${spec.lineCount} baris dialog berurutan: HOOK (tanpa "Halo teman-teman") -> SETUP -> ESKALASI & PERAGAAN DETAIL -> PUNCHLINE/AHA -> CLOSING KOMENTAR.
- KESINAMBUNGAN PROGRESIF (WAJIB!): setiap baris & visualDemo harus menyambung secara logis dari baris sebelumnya (misal langkah 1 -> langkah 2 -> hasil akhir, JANGAN loncat-loncat). Selaraskan "action" & "mood" dengan isi kalimat (bertanya -> lean_in+bingung, kaget -> stumble_back+kaget_melotot, solusi/aha -> jump_excited+senang).
- Konsisten 1 latar utama dari [${BG_KEYS.join(', ')}].
- Panjang tiap "spokenLine": 4-12 kata.
- Enum valid:
  - speaker: udin | sari
  - mood / listenerMood: ${MOOD_KEYS.join(' | ')}
  - pose / listenerPose: ${POSE_KEYS.join(' | ')}
  - action / listenerAction: ${ACTION_KEYS.join(' | ')} (variasikan agar karakter berjalan masuk, melompat kaget, condong penasaran, goyang ceria, atau terjengkang!)
  - camera: ${CAMERA_KEYS.join(' | ')}
  - bg: ${BG_KEYS.join(' | ')}
  - sfxCue: ${SFX_KEYS.join(' | ')}

BALAS HANYA DENGAN JSON VALID:
{
  "researchTitle": "Judul Singkat (3-5 kata)",
  "sourceInsight": "Ringkasan premis 1 kalimat",
  "cast": [
    {"id":"udin","name":"BIMO","gender":"male","ageGroup":"teen","bodyType":"tall","headShape":"square","outfitType":"hoodie","hairStyle":"topi","accessory":"none","shirt":"#74C0FC","shirtDetail":"#1C7ED6","shirtPattern":"bintang"},
    {"id":"sari","name":"RINA","gender":"female","ageGroup":"teen","bodyType":"petite","headShape":"round","outfitType":"overalls","hairStyle":"cepol","accessory":"kacamata","shirt":"#FF8FB1","shirtDetail":"#E64980","shirtPattern":"saku"}
  ],
  "factSheet": {
    "coreConcept": "Konsep utama",
    "detailedSteps": ["Langkah 1", "Langkah 2", "Langkah 3"],
    "concreteExample": "Contoh konkret yang diperagakan",
    "practicalTakeaway": "Pertanyaan pemancing komentar"
  },
  "episodeTitle": "Judul Episode",
  "hook": "Teks hook singkat (maks 6 kata)",
  "closingQuestion": "Pertanyaan penutup (maks 10 kata)",
  "fbCaption": "Caption FB + 4 hashtag",
  "tiktokCaption": "Caption TikTok + 4 hashtag",
  "igCaption": "Caption IG + 5 hashtag",
  "fbFirstComment": "Komentar pertama pancingan",
  "lines": [
    ${audGuide.exampleLine}
  ]
}`;
}

function normalizeKomikBlueprint(raw, inputCfg = {}) {
  const srcLines = Array.isArray(raw?.lines)
    ? raw.lines
    : (Array.isArray(raw?.episodes?.[0]?.scenes) ? raw.episodes[0].scenes : []);
  if (srcLines.length === 0) {
    throw new Error('Blueprint tidak memiliki baris dialog/narasi.');
  }

  const marketLang = inputCfg.marketLang === 'en' ? 'en' : 'id';
  const labels = getLocalizedLabels(marketLang);
  const subjectMode = detectSubjectMode(
    inputCfg.topic || raw?.researchTitle || '',
    inputCfg.mustIncludePoints || '',
    inputCfg.subjectMode || raw?.subjectMode || 'auto'
  );
  const isPureObjectMode = subjectMode === 'object_mechanism';
  const isHybridMode = subjectMode === 'hybrid';
  const needsObjects = isPureObjectMode || isHybridMode;
  const objectPreset = needsObjects
    ? detectObjectPreset(inputCfg.topic || raw?.researchTitle || '', inputCfg.mustIncludePoints || '', raw?.objectPreset)
    : 'process_nodes';
  const baseSvgParts = needsObjects ? sanitizeSvgParts(raw?.svgParts || raw?.episodes?.[0]?.svgParts) : [];
  const baseParts3d = needsObjects ? sanitizeParts3d(raw?.parts3d || raw?.episodes?.[0]?.parts3d) : [];

  const cast = isPureObjectMode
    ? []
    : generateCastFromTopic(raw?.cast || raw?.episodes?.[0]?.cast, inputCfg.topic || raw?.researchTitle || '', {
        audience: inputCfg.audience || 'teens',
        visualStyle: inputCfg.visualStyle || KOMIK_STYLE_KEY,
        nonce: inputCfg.nonce,
        useHistory: inputCfg.useHistory !== false
      });
  const mainBg = isPureObjectMode ? 'polos' : pickEnum(srcLines[0]?.bg, BG_KEYS, 'kamar_kos');
  const total = srcLines.length;
  const punchIdx = Math.max(0, total - 2);
  const phaseOrder = ['intake', 'compression', 'power', 'exhaust'];

  const scenes = srcLines.map((l, i) => {
    const defaultSceneMode = isPureObjectMode
      ? 'object'
      : (isHybridMode ? (i === 0 || i === total - 1 ? 'actor' : 'object') : 'actor');
    const sceneMode = isPureObjectMode
      ? 'object'
      : (subjectMode === 'character_acting'
          ? (SCENE_MODES.includes(l.sceneMode) ? l.sceneMode : 'actor')
          : pickEnum(l.sceneMode, SCENE_MODES, defaultSceneMode));
    const lineHasObject = sceneMode === 'object' || sceneMode === 'actor_and_object';
    const linePureObject = sceneMode === 'object';

    const speaker = linePureObject ? 'narrator' : pickEnum(l.speaker, CAST_IDS, i % 2 === 0 ? 'udin' : 'sari');
    const isPunch = i === punchIdx || String(l.beat || '').toUpperCase().includes('PUNCH');
    const mood = pickEnum(l.mood, MOOD_KEYS, isPunch ? 'kaget_melotot' : 'normal');
    const pose = pickEnum(l.pose, POSE_KEYS, isPunch ? 'pegang_kepala' : 'nunjuk');
    const listenerMood = pickEnum(l.listenerMood, MOOD_KEYS, 'datar');
    const listenerPose = pickEnum(l.listenerPose, POSE_KEYS, 'diam');
    const action = pickEnum(l.action, ACTION_KEYS, i === 0 ? 'walk_in' : (isPunch ? 'stumble_back' : 'idle_alive'));
    const listenerAction = pickEnum(l.listenerAction, ACTION_KEYS, 'idle_alive');
    let camera = pickEnum(l.camera, CAMERA_KEYS, i === 0 ? 'snap_zoom' : 'two_shot');
    let sfxCue = pickEnum(l.sfxCue, SFX_KEYS, 'none');
    const rawBg = pickEnum(l.bg, BG_KEYS, mainBg);
    const bg = linePureObject ? 'kantor' : (rawBg === 'polos' || l.camera === 'whip' ? rawBg : mainBg);

    const spokenLine = String(l.spokenLine || l.line || '...').trim();
    const rawVisualDemo = linePureObject && l.visualDemo?.type === 'fingers' ? null : l.visualDemo;
    const visualDemo = sanitizeVisualDemo(rawVisualDemo, spokenLine, inputCfg.audience || 'teens');
    const fingerCount = linePureObject ? 0 : Math.max(0, Math.min(5, Number(l.fingerCount) || (visualDemo?.type === 'fingers' ? visualDemo.left : 0)));

    if (isPunch && !visualDemo && !linePureObject) {
      if (camera === 'two_shot') camera = 'snap_zoom_shake';
      if (sfxCue === 'none') sfxCue = 'vine_boom';
    }
    const pauseBeforeMs = linePureObject ? 0 : Math.max(0, Math.min(1200, Number(l.pauseBeforeMs) || (isPunch ? 400 : 0)));

    const rawStep = l.objectStep || l.mechanismStep || {};
    const stepSvgParts = lineHasObject ? sanitizeSvgParts(l.svgParts || baseSvgParts) : [];
    const stepParts3d = lineHasObject ? sanitizeParts3d(l.parts3d || baseParts3d) : [];
    const objectStep = lineHasObject
      ? {
          preset: pickEnum(rawStep.preset, OBJECT_PRESETS, objectPreset),
          phase: String(rawStep.phase || phaseOrder[i % phaseOrder.length]).slice(0, 20),
          activePart: String(rawStep.activePart || l.onScreenText || `${marketLang === 'en' ? 'STEP' : 'TAHAP'} ${i + 1}`).toUpperCase().slice(0, 26),
          flowLabel: String(rawStep.flowLabel || '').slice(0, 28),
          accentColor: /^#[0-9a-fA-F]{3,6}$/.test(String(rawStep.accentColor || '')) ? rawStep.accentColor : '#38BDF8',
          stepOrder: Number(rawStep.stepOrder) || (i + 1),
          svgParts: stepSvgParts,
          parts3d: stepParts3d
        }
      : null;

    return {
      sceneNumber: i + 1,
      sceneMode,
      sectionLabel: String(l.beat || l.sectionLabel || (i === 0 ? 'HOOK' : (i === total - 1 ? 'CLOSING' : (linePureObject ? `STEP ${i + 1}` : 'DIALOG')))).toUpperCase().slice(0, 20),
      continuityBridge: linePureObject
        ? `${marketLang === 'en' ? 'Continuing mechanism step' : 'Lanjut tahap kerja'} #${i + 1}`
        : `Melanjutkan dialog ke ${(cast.find((c) => c.id === speaker)?.name || speaker).toUpperCase()}`,
      sameLocationAsPrev: bg === mainBg,
      speaker,
      spokenLine,
      mood,
      pose,
      action,
      listenerMood,
      listenerPose,
      listenerAction,
      fingerCount,
      visualDemo,
      objectStep,
      camera,
      bg,
      sfxCue,
      textFx: String(l.textFx || '').toUpperCase().slice(0, 14),
      pauseBeforeMs,
      onScreenText: String(l.onScreenText || l.textFx || objectStep?.activePart || '').toUpperCase().slice(0, 36),
      closingQuestion: i === total - 1 ? String(raw.closingQuestion || labels.closingQuestion) : ''
    };
  });

  const closingQuestion = String(raw.closingQuestion || raw.factSheet?.practicalTakeaway || labels.closingQuestion).trim();
  const title = String(raw.episodeTitle || raw.researchTitle || inputCfg.topic || (isPureObjectMode ? 'OBJECT MECHANISM' : 'SKETSA')).trim();
  const subjectBible = String(raw.subjectBible || `${title} — animated ${objectPreset} cutaway mechanism, NO humans, NO hands`).trim();

  return {
    subjectMode,
    objectPreset,
    svgParts: baseSvgParts,
    parts3d: baseParts3d,
    researchTitle: String(raw.researchTitle || title),
    sourceInsight: String(raw.sourceInsight || title),
    cast,
    factSheet: raw.factSheet || {
      coreConcept: String(raw.sourceInsight || title),
      detailedSteps: scenes.slice(0, 4).map((s) => s.sceneMode === 'object' ? s.spokenLine : `${(cast.find((c) => c.id === s.speaker)?.name || s.speaker)}: ${s.spokenLine}`),
      concreteExample: scenes[punchIdx]?.spokenLine || '',
      practicalTakeaway: closingQuestion
    },
    characterBible: isPureObjectMode
      ? subjectBible
      : cast.map((c) => `${c.name} (${c.bodyType}, ${c.headShape}, ${c.outfitType}, ${c.hairStyle}, ${c.accessory})`).join(' & '),
    worldAnchor: isPureObjectMode ? 'clean studio cutaway diagram background, NO people' : mainBg,
    episodes: [
      {
        episodeNumber: 1,
        episodeTitle: title,
        subjectMode,
        objectPreset,
        svgParts: baseSvgParts,
        parts3d: baseParts3d,
        cast,
        hook: String(raw.hook || scenes[0]?.onScreenText || title),
        closingQuestion,
        fbCaption: String(raw.fbCaption || `${title} #Edukasi`),
        tiktokCaption: String(raw.tiktokCaption || `${title} #HowItWorks`),
        igCaption: String(raw.igCaption || `${title} #Visual`),
        fbFirstComment: String(raw.fbFirstComment || closingQuestion),
        scenes
      }
    ]
  };
}

async function compileKomikVisualDetails({ episode, topic, mustIncludePoints = '', audience = 'teens', generateGeminiJsonSmart }) {
  const scenes = episode?.scenes || [];
  if (!scenes.length || typeof generateGeminiJsonSmart !== 'function') return episode;
  const audGuide = AUDIENCE_VISUAL_GUIDES[audience] || AUDIENCE_VISUAL_GUIDES.general_family;

  const auditInput = scenes.map((s) => ({
    sceneNumber: s.sceneNumber,
    sectionLabel: s.sectionLabel,
    spokenLine: s.spokenLine,
    currentDemo: s.visualDemo || null
  }));

  const prompt = `Kamu adalah VISUAL DETAIL & PROP AUDITOR untuk video Kartun 2D Remotion.
Tugasmu: Memastikan SETIAP poin materi & perintilan yang diminta user benar-benar diperagakan secara visual sesuai Target Audiens!

TOPIK: "${topic}"
TARGET AUDIENS: ${audience} -> ${audGuide.rule}
POIN WAJIB / INSTRUKSI PROMPT MATERI USER: "${mustIncludePoints || 'Tampilkan peragaan detail sesuai setiap langkah/contoh yang diucapkan'}"

DAFTAR BARIS DIALOG:
${JSON.stringify(auditInput, null, 2)}

ATURAN AUDIT:
- Periksa setiap baris. Jika baris menjelaskan berkas/syarat, alat, benda, langkah, perbandingan, angka, atau proses spesifik tapi currentDemo masih kosong atau kurang detail, BERIKAN "visualDemo" yang paling tepat:
  * "doc_card" (BERKAS / FORMULIR / STRUK NYATA) -> {"type":"doc_card","docType":"berkas","title":"...","stamp":"WAJIB!","fields":[{"label":"...","value":"..."}]}
  * "image_card" (FOTO ASLI DARI WEB ATAU ILUSTRASI NYATA) -> {"type":"image_card","title":"...","caption":"...","badges":["..."],"webQuery":"2-4 english keywords for real photo","imagePrompt":"Bold black ink outline 2D comic illustration of [exact object in English], vibrant flat colors, no text"}
  * "checklist" -> {"type":"checklist","title":"...","items":["...","..."]}
  * "timeline" -> {"type":"timeline","title":"...","steps":["...","...","..."]}
  * "compare" -> {"type":"compare","leftTitle":"SALAH","leftText":"...","rightTitle":"BENAR","rightText":"..."}
  * "meter" -> {"type":"meter","title":"...","valueLabel":"...","percent":75,"color":"#339AF0"}
  * "custom_svg" -> {"type":"custom_svg","title":"...","caption":"...","svg":"<g>...vektor SVG bersih viewBox 0 0 420 260...</g>"}
  * "fingers" / "count_objects" / "equation" -> HANYA jika sesuai audiens (${audience === 'kids_tk_sd' ? 'boleh untuk anak' : 'JANGAN pakai fingers ala TK untuk audiens ini!'})

BALAS HANYA JSON VALID:
{ "updates": [ { "sceneNumber": 2, "fingerCount": 0, "visualDemo": { ... } } ] }`;

  const { data } = await generateGeminiJsonSmart(prompt, 'Gemini Komik Visual Detail Auditor', { tier: 'pro' });
  const updates = Array.isArray(data?.updates) ? data.updates : [];
  for (const upd of updates) {
    const target = scenes.find((s) => Number(s.sceneNumber) === Number(upd.sceneNumber));
    if (!target) continue;
    if (upd.visualDemo) {
      const cleanDemo = sanitizeVisualDemo(upd.visualDemo, target.spokenLine, audience);
      if (cleanDemo) target.visualDemo = cleanDemo;
    }
    if (upd.fingerCount !== undefined) {
      target.fingerCount = Math.max(0, Math.min(5, Number(upd.fingerCount) || 0));
    }
  }
  return episode;
}

async function runKomikResearch({
  topic,
  mustIncludePoints = '',
  audience = 'teens',
  visualStyle = KOMIK_STYLE_KEY,
  renderEngine = 'auto',
  subjectMode: requestedSubjectMode = 'auto',
  contentMode = 'single_deep',
  durationSec = 30,
  marketLang = 'id',
  monetizationGoal = 'views',
  affiliateProduct = '',
  remixUrl = '',
  remixNotes = '',
  generateGeminiJsonSmart,
  writeJsonSafe,
  BLUEPRINT_DIR,
  getAudienceProfile,
  getStyleProfile,
  extractViralLinkContext
}) {
  let linkMeta = null;
  if (contentMode === 'remix_link' && remixUrl && typeof extractViralLinkContext === 'function') {
    linkMeta = await extractViralLinkContext(remixUrl);
  }
  const audInfo = getAudienceProfile(audience);
  const styleInfo = typeof getStyleProfile === 'function' ? getStyleProfile(visualStyle) : null;
  const effectiveStyle = visualStyle || KOMIK_STYLE_KEY;
  const styleLabel = styleInfo?.label || (STYLE_3D_SET.has(effectiveStyle) ? `3D Real-Time (${effectiveStyle})` : 'Komik 2D Lucu (Remotion)');
  const resolvedSubjectMode = detectSubjectMode(topic, mustIncludePoints, requestedSubjectMode);
  const objectPreset = resolvedSubjectMode !== 'character_acting' ? detectObjectPreset(topic, mustIncludePoints) : 'process_nodes';

  const prompt = resolvedSubjectMode === 'hybrid'
    ? buildHybridDirectorPrompt({
        topic, mustIncludePoints, audience, audienceDesc: audInfo.scriptTone,
        visualStyle: effectiveStyle, visualStyleLabel: styleLabel, objectPreset,
        durationSec, marketLang, remixUrl, remixNotes, linkMeta
      })
    : (resolvedSubjectMode === 'object_mechanism'
        ? buildObjectMechanismDirectorPrompt({
            topic, mustIncludePoints, audience, audienceDesc: audInfo.scriptTone,
            visualStyle: effectiveStyle, visualStyleLabel: styleLabel, objectPreset,
            durationSec, marketLang, remixUrl, remixNotes, linkMeta
          })
        : buildKomikDirectorPrompt({
            topic, mustIncludePoints, audience, audienceDesc: audInfo.scriptTone,
            visualStyle: effectiveStyle, visualStyleLabel: styleLabel,
            durationSec, marketLang, remixUrl, remixNotes, linkMeta
          }));

  const { data: raw, modelUsed } = await generateGeminiJsonSmart(prompt, resolvedSubjectMode === 'object_mechanism' ? 'Gemini Sutradara Objek & Mekanisme' : 'Gemini Sutradara Komik 2D', { tier: 'pro' });
  const normalized = normalizeKomikBlueprint(raw, {
    topic,
    mustIncludePoints,
    audience,
    visualStyle: effectiveStyle,
    marketLang,
    subjectMode: resolvedSubjectMode,
    nonce: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  });

  // Pass 2: Hanya audit visualDemo tokoh bila mode karakter (mode objek langsung fokus animasi svgParts/parts3d, bukan gambar statis!)
  if (resolvedSubjectMode !== 'object_mechanism') {
    try {
      if (normalized.episodes?.[0]) {
        await compileKomikVisualDetails({
          episode: normalized.episodes[0],
          topic,
          mustIncludePoints,
          audience,
          generateGeminiJsonSmart
        });
      }
    } catch (auditErr) {
      console.warn('[Komik Pass 2 Visual Auditor] dilewati:', auditErr.message);
    }
  }

  const blueprintId = `bp_${Date.now()}`;
  const fullDoc = {
    blueprintId,
    createdAt: new Date().toLocaleString('id-ID'),
    aiModelsUsed: {
      storyDirector: modelUsed || 'gemini-4-neon',
      promptCompiler: resolvedSubjectMode === 'object_mechanism'
        ? 'object-animator-v1'
        : (STYLE_3D_SET.has(effectiveStyle) ? 'remotion-3d-webgl-v3' : 'komik-2d-v3-detail')
    },
    input: {
      topic,
      mustIncludePoints,
      audience,
      audienceLabel: audInfo.label,
      visualStyle: effectiveStyle,
      visualStyleLabel: styleLabel,
      renderEngine: renderEngine || 'auto',
      subjectMode: resolvedSubjectMode,
      objectPreset,
      contentMode,
      durationSec: getLineCountByDuration(durationSec).durationSec,
      marketLang,
      monetizationGoal,
      affiliateProduct,
      remixUrl,
      remixNotes,
      linkMetaTitle: linkMeta?.title || ''
    },
    ...normalized
  };
  writeJsonSafe(path.join(BLUEPRINT_DIR, `${blueprintId}.json`), fullDoc);
  return fullDoc;
}

// ============================================================================
// 5. BUNDLE & RENDER REMOTION DARI NODE.JS (AUTO-REBUILD BILA SOURCE BERUBAH)
// ============================================================================
function getLatestMtime(dir) {
  let max = 0;
  if (!fs.existsSync(dir)) return 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) max = Math.max(max, getLatestMtime(full));
    else max = Math.max(max, fs.statSync(full).mtimeMs);
  }
  return max;
}

let cachedBundlePromise = null;
let cachedBundleMtime = 0;
async function getRemotionBundle() {
  const srcMtime = getLatestMtime(REMOTION_SRC_DIR);
  if (cachedBundlePromise && cachedBundleMtime === srcMtime) return cachedBundlePromise;
  cachedBundleMtime = srcMtime;
  cachedBundlePromise = (async () => {
    const { bundle } = require('@remotion/bundler');
    const { ensureBrowser } = require('@remotion/renderer');
    await ensureBrowser();
    const outDir = await bundle({
      entryPoint: REMOTION_ENTRY,
      outDir: BUNDLE_CACHE_DIR,
      publicDir: path.join(REMOTION_DIR, 'public'),
      onProgress: () => {}
    });
    return outDir;
  })().catch((err) => {
    cachedBundlePromise = null;
    cachedBundleMtime = 0;
    throw err;
  });
  return cachedBundlePromise;
}

function voiceForSpeaker(castMember, marketLang = 'id') {
  const gender = typeof castMember === 'object' ? castMember?.gender : (castMember === 'sari' ? 'female' : 'male');
  return gender === 'female' ? 'Kore' : 'Puck';
}

function pickKomikBgm(bgmDir) {
  if (bgmDir && fs.existsSync(bgmDir)) {
    const files = fs.readdirSync(bgmDir).filter((f) => /\.(mp3|wav|m4a)$/i.test(f) && !f.startsWith('bgm_bawaan_') && !f.startsWith('bgm_v17_'));
    if (files.length > 0) return path.join(bgmDir, files[0]);
  }
  return null;
}

function styleBadgeFromKey(styleKey) {
  const map = {
    pixar_3d: '3D PIXAR',
    cute_3d_chibi: '3D CHIBI',
    real_engine_3d: '3D UE5',
    claymation_3d: 'CLAYMATION 3D',
    anime_comic: 'ANIME 2D',
    classic_cartoon_2d: 'KARTUN 2D',
    flat_2d: 'FLAT 2D',
    storybook_2d: 'STORYBOOK 2D',
    komik_2d: 'KOMIK 2D'
  };
  return map[styleKey] || 'ANIMASI LOKAL';
}

async function renderMediaSmart({ compositionId, inputProps, outputLocation, onProgress }) {
  const hw = await getHardwareProfile();
  const serveUrl = await getRemotionBundle();
  const { selectComposition, renderMedia } = require('@remotion/renderer');
  const propsWithHw = compositionId === 'ThreeEpisode' ? { ...inputProps, shadows3d: hw.shadows3d } : inputProps;
  const composition = await selectComposition({ serveUrl, id: compositionId, inputProps: propsWithHw });

  const tryRender = async (glBackend) => renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    outputLocation,
    inputProps: propsWithHw,
    concurrency: hw.concurrency,
    chromiumOptions: { gl: glBackend },
    onProgress: typeof onProgress === 'function' ? (p) => onProgress({ ...p, hw }) : undefined
  });

  try {
    await tryRender(hw.gl);
  } catch (err) {
    if (err instanceof ReferenceError || err instanceof TypeError || err instanceof SyntaxError) {
      throw err;
    }
    if (hw.gl !== 'swiftshader') {
      console.warn(`[Remotion Hardware Render] WebGL gl="${hw.gl}" gagal (${err.message}), mencoba fallback gl="swiftshader"...`);
      await tryRender('swiftshader');
    } else {
      throw err;
    }
  }
  return { composition, hw };
}

async function renderEpisodeWithRemotion({
  subId,
  jobDir,
  ep,
  inputCfg,
  overlayOpts,
  deps,
  onProgress
}) {
  const {
    generateSceneVoiceover,
    trimAudioSilenceSafe,
    getMediaDurationSec,
    BGM_DIR,
    getPort
  } = deps;

  await ensureComicSfx(deps.runFfmpeg);

  const marketLang = inputCfg.marketLang === 'en' ? 'en' : 'id';
  const labels = getLocalizedLabels(marketLang);
  const subjectMode = detectSubjectMode(
    ep.episodeTitle || inputCfg.topic || '',
    inputCfg.mustIncludePoints || '',
    ep.subjectMode || inputCfg.subjectMode || 'auto'
  );
  const isPureObjectMode = subjectMode === 'object_mechanism';
  const scenes = ep.scenes || [];
  const hasAnyActorScene = !isPureObjectMode || scenes.some((s) => s.sceneMode === 'actor' || s.sceneMode === 'actor_and_object');
  const objectPreset = detectObjectPreset(ep.episodeTitle || inputCfg.topic || '', inputCfg.mustIncludePoints || '', ep.objectPreset || inputCfg.objectPreset);
  const epSvgParts = sanitizeSvgParts(ep.svgParts);
  const epParts3d = sanitizeParts3d(ep.parts3d);

  const cast = !hasAnyActorScene
    ? []
    : (Array.isArray(ep.cast) && ep.cast.length >= 2
        ? ep.cast
        : generateCastFromTopic(null, ep.episodeTitle || inputCfg.topic || '', {
            audience: inputCfg.audience || 'teens',
            visualStyle: inputCfg.visualStyle || KOMIK_STYLE_KEY,
            nonce: `${subId}_${Date.now()}`
          }));
  const port = typeof getPort === 'function' ? getPort() : 3000;
  const ttsEngines = new Set();
  const remotionLines = [];
  const sceneMetaList = [];

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const scNum = i + 1;
    const defaultLineMode = isPureObjectMode ? 'object' : (subjectMode === 'hybrid' && i > 0 && i < scenes.length - 1 ? 'object' : 'actor');
    const lineSceneMode = pickEnum(sc.sceneMode, SCENE_MODES, defaultLineMode);
    const linePureObject = lineSceneMode === 'object';
    const lineHasObject = lineSceneMode === 'object' || lineSceneMode === 'actor_and_object';

    const speaker = linePureObject ? 'narrator' : pickEnum(sc.speaker, CAST_IDS, i % 2 === 0 ? 'udin' : 'sari');
    const speakerObj = linePureObject
      ? { id: 'narrator', name: labels.narratorName, gender: 'male' }
      : (cast.find((c) => c.id === speaker) || cast[0]);
    const rawAudioFile = `scene_${scNum}_raw.mp3`;
    const rawAudioPath = path.join(jobDir, rawAudioFile);

    if (onProgress) {
      onProgress({
        step: 'voice',
        agent: 'karya',
        bubble: linePureObject
          ? `Narator Objek: Rekam audio tahap #${scNum}/${scenes.length}...`
          : `Rekam suara ${speakerObj.name} (${scNum}/${scenes.length})...`,
        progress: Math.round(5 + (i / scenes.length) * 35)
      });
    }

    const ttsUsed = await generateSceneVoiceover(
      sc.spokenLine,
      rawAudioPath,
      marketLang,
      linePureObject ? (overlayOpts?.geminiTtsVoice || 'Puck') : voiceForSpeaker(speakerObj, marketLang),
      inputCfg.audience || 'teens'
    );
    ttsEngines.add(ttsUsed);
    await trimAudioSilenceSafe(rawAudioPath);

    const audDur = Math.max(0.7, await getMediaDurationSec(rawAudioPath));
    const mouth = await analyzeMouthEnvelope(rawAudioPath, 30);
    const audioFrames = Math.max(mouth.length, Math.round(audDur * 30));
    let visualDemo = sanitizeVisualDemo(linePureObject && sc.visualDemo?.type === 'fingers' ? null : sc.visualDemo, sc.spokenLine, inputCfg.audience || 'teens');
    const fingerCount = linePureObject ? 0 : Math.max(0, Math.min(5, Number(sc.fingerCount) || (visualDemo?.type === 'fingers' ? visualDemo.left : 0)));

    const stepObj = lineHasObject
      ? {
          preset: pickEnum(sc.objectStep?.preset, OBJECT_PRESETS, objectPreset),
          phase: String(sc.objectStep?.phase || ['intake', 'compression', 'power', 'exhaust'][i % 4]),
          activePart: String(sc.objectStep?.activePart || sc.onScreenText || `${marketLang === 'en' ? 'STEP' : 'TAHAP'} ${scNum}`).slice(0, 26),
          flowLabel: String(sc.objectStep?.flowLabel || '').slice(0, 28),
          accentColor: sc.objectStep?.accentColor || '#38BDF8',
          stepOrder: Number(sc.objectStep?.stepOrder) || scNum,
          svgParts: sanitizeSvgParts(sc.objectStep?.svgParts || sc.svgParts || epSvgParts),
          parts3d: sanitizeParts3d(sc.objectStep?.parts3d || sc.parts3d || epParts3d)
        }
      : null;

    const hasLiveProceduralObj = Boolean(lineHasObject && (stepObj?.svgParts?.length || stepObj?.parts3d?.length || objectPreset !== 'custom_object'));
    if (!hasLiveProceduralObj && visualDemo?.type === 'image_card' && !visualDemo.imageSrc && (visualDemo.webQuery || visualDemo.imagePrompt)) {
      const propFile = `prop_scene_${scNum}.png`;
      const propPath = path.join(jobDir, propFile);
      try {
        if (onProgress) {
          onProgress({
            step: 'image',
            agent: 'gaya',
            bubble: `Komik 2D: Mengambil foto/ilustrasi perintilan Baris #${scNum}...`,
            progress: Math.round(35 + (i / scenes.length) * 10)
          });
        }
        let ok = false;
        let srcType = 'ai';
        if (visualDemo.webQuery && typeof deps.fetchWebPropImage === 'function') {
          ok = await deps.fetchWebPropImage(visualDemo.webQuery, propPath);
          if (ok) srcType = 'web';
        }
        if (!ok && visualDemo.imagePrompt && typeof deps.generatePropImage === 'function') {
          ok = await deps.generatePropImage(visualDemo.imagePrompt, propPath, (Date.now() % 500000) + scNum * 37);
          if (ok) srcType = 'ai';
        }
        if (ok && fs.existsSync(propPath) && fs.statSync(propPath).size > 2000) {
          visualDemo = { ...visualDemo, source: srcType, imageSrc: `http://127.0.0.1:${port}/output/${subId}/${propFile}` };
        } else {
          visualDemo = { type: 'prop_card', item: 'bintang', title: visualDemo.title || 'DETAIL', value: visualDemo.caption || '' };
        }
      } catch (_) {
        visualDemo = { type: 'prop_card', item: 'bintang', title: visualDemo.title || 'DETAIL', value: visualDemo.caption || '' };
      }
    }

    remotionLines.push({
      speaker,
      sceneMode: lineSceneMode,
      spokenLine: sc.spokenLine,
      mood: pickEnum(sc.mood, MOOD_KEYS, 'normal'),
      pose: pickEnum(sc.pose, POSE_KEYS, 'diam'),
      action: pickEnum(sc.action, ACTION_KEYS, 'idle_alive'),
      listenerMood: pickEnum(sc.listenerMood, MOOD_KEYS, 'normal'),
      listenerPose: pickEnum(sc.listenerPose, POSE_KEYS, 'diam'),
      listenerAction: pickEnum(sc.listenerAction, ACTION_KEYS, 'idle_alive'),
      fingerCount,
      visualDemo,
      objectStep: stepObj,
      camera: pickEnum(sc.camera, CAMERA_KEYS, 'two_shot'),
      bg: linePureObject ? 'kantor' : pickEnum(sc.bg, BG_KEYS, 'kamar_kos'),
      sfx: overlayOpts.enableSfx === false ? 'none' : pickEnum(sc.sfxCue, SFX_KEYS, 'none'),
      textFx: sc.textFx || '',
      pauseBeforeMs: Number(sc.pauseBeforeMs) || 0,
      audioDurSec: audDur,
      audioFrames,
      mouth,
      audioSrc: `http://127.0.0.1:${port}/output/${subId}/${rawAudioFile}`
    });

    sceneMetaList.push({
      ...sc,
      sceneNumber: scNum,
      sceneMode: lineSceneMode,
      speaker,
      fingerCount,
      visualDemo,
      objectStep: stepObj,
      rawAudioFile,
      rawAudDurSec: audDur,
      slotDurSec: Number((audDur + (Number(sc.pauseBeforeMs) || 0) / 1000 + 0.23).toFixed(3)),
      imageEngine: linePureObject ? (STYLE_3D_SET.has(inputCfg.visualStyle) ? '3D Procedural WebGL' : '2D Animated Object SVG') : 'Remotion SVG'
    });
  }

  let bgmSrc = 'sfx/bgm_komik_bouncy.wav';
  const customBgm = pickKomikBgm(BGM_DIR);
  if (customBgm) {
    const bgmName = `bgm_custom${path.extname(customBgm)}`;
    fs.copyFileSync(customBgm, path.join(jobDir, bgmName));
    bgmSrc = `http://127.0.0.1:${port}/output/${subId}/${bgmName}`;
  }

  const effectiveStyle = inputCfg.visualStyle || KOMIK_STYLE_KEY;
  const is3DStyle = STYLE_3D_SET.has(effectiveStyle) || overlayOpts?.renderEngine === 'remotion_3d' || inputCfg.renderEngine === 'remotion_3d';
  const compositionId = is3DStyle ? 'ThreeEpisode' : 'KomikEpisode';
  const styleKicker = isPureObjectMode ? labels.kickerObject : (is3DStyle ? styleBadgeFromKey(effectiveStyle) : labels.kickerActor);

  const inputProps = {
    title: String(ep.episodeTitle || inputCfg.topic || 'STUDIO ANIMASI').toUpperCase().slice(0, 40),
    kicker: styleKicker,
    topCaption: overlayOpts.showTopTitle ? (ep.hook || '') : '',
    visualStyle: effectiveStyle,
    audience: inputCfg.audience || 'teens',
    lang: marketLang,
    subjectMode,
    objectPreset,
    svgParts: epSvgParts,
    parts3d: epParts3d,
    closingQuestion: ep.closingQuestion || labels.closingQuestion,
    cta: labels.cta,
    follow: labels.follow,
    showSubtitles: overlayOpts.showSubtitles !== false,
    openingSfx: overlayOpts.enableSfx !== false,
    sfxBase: 'sfx/',
    bgm: { src: bgmSrc, volume: 0.22 },
    cast,
    lines: remotionLines
  };

  if (onProgress) {
    onProgress({
      step: 'assemble',
      agent: 'gaya',
      bubble: is3DStyle ? `Menyiapkan Engine 3D WebGL (${effectiveStyle})...` : `Menyiapkan Remotion Renderer (${effectiveStyle})...`,
      progress: 45
    });
  }

  const outMp4 = path.join(jobDir, 'output_v11_final.mp4');
  const { composition, hw } = await renderMediaSmart({
    compositionId,
    inputProps,
    outputLocation: outMp4,
    onProgress: ({ progress, hw: activeHw }) => {
      if (onProgress) {
        const hwLabel = activeHw?.tier === 'iris_xe'
          ? 'Iris Xe'
          : (activeHw?.tier === 'dedicated_gpu' ? 'GPU' : 'CPU');
        onProgress({
          step: 'assemble',
          agent: 'lobi',
          bubble: `Render ${styleBadgeFromKey(effectiveStyle)} (${hwLabel}): ${Math.round(progress * 100)}%`,
          progress: 48 + Math.round(progress * 49)
        });
      }
    }
  });

  fs.writeFileSync(path.join(jobDir, 'komik_props.json'), JSON.stringify({ ...inputProps, compositionId, hardware: hw }, null, 2), 'utf8');

  return { outMp4, sceneMetaList, ttsEngines, totalFrames: composition.durationInFrames, cast, compositionId, hw, effectiveStyle, subjectMode, objectPreset };
}

async function executeKomikRender({ blueprint, jobId, sourceType = 'KOMIK_2D', overlayOpts = {}, deps }) {
  const { OUTPUT_ROOT, sendEvent, addItemToQcQueue, getStyleProfile } = deps;
  const inputCfg = { ...(blueprint.input || {}) };
  if (overlayOpts.overrideMarketLang) inputCfg.marketLang = overlayOpts.overrideMarketLang;
  if (overlayOpts.overrideSubjectMode) inputCfg.subjectMode = overlayOpts.overrideSubjectMode;
  const episodes = blueprint.episodes || [];
  const producedItems = [];

  for (let epIdx = 0; epIdx < episodes.length; epIdx++) {
    const ep = episodes[epIdx];
    if (!ep.cast && blueprint.cast) ep.cast = blueprint.cast;
    if (!ep.subjectMode && blueprint.subjectMode) ep.subjectMode = blueprint.subjectMode;
    if (!ep.objectPreset && blueprint.objectPreset) ep.objectPreset = blueprint.objectPreset;
    if (!ep.svgParts && blueprint.svgParts) ep.svgParts = blueprint.svgParts;
    if (!ep.parts3d && blueprint.parts3d) ep.parts3d = blueprint.parts3d;
    const subId = episodes.length > 1 ? `${jobId}_ep${epIdx + 1}` : jobId;
    const jobDir = path.join(OUTPUT_ROOT, subId);
    fs.mkdirSync(jobDir, { recursive: true });
    fs.writeFileSync(path.join(jobDir, 'blueprint_snapshot.json'), JSON.stringify({
      factSheet: blueprint.factSheet,
      characterBible: blueprint.characterBible,
      cast: ep.cast || blueprint.cast || null,
      input: inputCfg,
      episode: ep
    }, null, 2), 'utf8');

    const { sceneMetaList, ttsEngines, totalFrames, cast, compositionId, hw, effectiveStyle, subjectMode, objectPreset } = await renderEpisodeWithRemotion({
      subId,
      jobDir,
      ep,
      inputCfg,
      overlayOpts,
      deps,
      onProgress: (ev) => {
        if (jobId && typeof sendEvent === 'function') sendEvent(jobId, ev);
      }
    });

    const totalDurSec = Math.round(totalFrames / 30);
    const styleLabel = (typeof getStyleProfile === 'function' ? getStyleProfile(effectiveStyle)?.label : '') || inputCfg.visualStyleLabel || effectiveStyle;
    const modeTag = compositionId === 'ThreeEpisode' ? `Remotion 3D WebGL (${hw.tier})` : 'Remotion 2D Luwes';
    const subjectDesc = subjectMode === 'object_mechanism'
      ? `Fokus Objek: ${objectPreset}`
      : (cast.map((c) => `${c.name}:${c.bodyType}`).join(' & ') || 'Cast');

    // Bersihkan gambar sementara & audio per-adegan agar tidak menumpuk di folder output setelah MP4 jadi
    const cleanStats = cleanupJobIntermediateFiles(jobDir, { keepFinalVideo: 'output_v11_final.mp4', keepSnapshot: true });
    const cleanedScenesMeta = sceneMetaList.map((sm) => ({ ...sm, imageUrl: null, propsCleaned: cleanStats.removedCount > 0 }));

    const itemObj = {
      subJobId: subId,
      part: epIdx + 1,
      topic: ep.episodeTitle || inputCfg.topic || 'Animasi Studio',
      episodeBadge: styleBadgeFromKey(effectiveStyle),
      durationSec: totalDurSec,
      visualStyle: effectiveStyle,
      visualStyleLabel: styleLabel,
      audience: inputCfg.audience || 'teens',
      audienceLabel: inputCfg.audienceLabel || 'Remaja / Gen Z',
      marketLang: inputCfg.marketLang || 'id',
      subjectMode,
      objectPreset,
      sourceType,
      sourceReference: inputCfg.remixUrl || null,
      isAiGenerated: true,
      hasSceneThumbs: false,
      cleanedTempFiles: cleanStats.removedCount,
      cast,
      engineSummary: `${modeTag} (${subjectDesc}) • ${Array.from(ttsEngines).join('/')} • ${totalDurSec}s`,
      factSheet: blueprint.factSheet,
      characterBible: blueprint.characterBible,
      worldAnchor: blueprint.worldAnchor || '',
      closingQuestion: ep.closingQuestion || '',
      scenesMeta: cleanedScenesMeta,
      package: {
        hook: ep.hook,
        voiceoverScript: cleanedScenesMeta.map((s) => subjectMode === 'object_mechanism' ? s.spokenLine : `${(cast.find((c) => c.id === s.speaker)?.name || s.speaker)}: ${s.spokenLine}`).join(' '),
        fbCaption: ep.fbCaption,
        tiktokCaption: ep.tiktokCaption,
        igCaption: ep.igCaption,
        fbFirstComment: ep.fbFirstComment
      },
      videoUrl: `/output/${subId}/output_v11_final.mp4`
    };
    await addItemToQcQueue(itemObj);
    producedItems.push(itemObj);
  }
  return producedItems;
}

async function renderCinemaWithRemotion({
  subId,
  jobDir,
  sceneMetaList,
  outVideoPath,
  hookTitle = '',
  closingQuestion = '',
  visualStyle = 'real_engine_3d',
  audience = 'teens',
  marketLang = 'id',
  showSubtitles = true,
  bgmAbsPath = null,
  port = 3000,
  onProgress
}) {
  const labels = getLocalizedLabels(marketLang);
  await ensureComicSfx();
  let bgmSrc = 'sfx/bgm_komik_bouncy.wav';
  if (bgmAbsPath && fs.existsSync(bgmAbsPath)) {
    const bgmName = `cinema_bgm${path.extname(bgmAbsPath)}`;
    fs.copyFileSync(bgmAbsPath, path.join(jobDir, bgmName));
    bgmSrc = `http://127.0.0.1:${port}/output/${subId}/${bgmName}`;
  }

  const scenes = (sceneMetaList || []).map((sc) => {
    const hasVideo = sc.isTrueMotion && sc.clipFile && fs.existsSync(path.join(jobDir, sc.clipFile));
    const hasImg = sc.imageFile && fs.existsSync(path.join(jobDir, sc.imageFile));
    const beatImages = [];
    if (hasImg) {
      beatImages.push(`http://127.0.0.1:${port}/output/${subId}/${sc.imageFile}`);
      const b2 = sc.imageFile.replace(/\.png$/i, '_beat2.png');
      const b3 = sc.imageFile.replace(/\.png$/i, '_beat3.png');
      if (fs.existsSync(path.join(jobDir, b2))) beatImages.push(`http://127.0.0.1:${port}/output/${subId}/${b2}`);
      if (fs.existsSync(path.join(jobDir, b3))) beatImages.push(`http://127.0.0.1:${port}/output/${subId}/${b3}`);
    }
    return {
      spokenLine: sc.spokenLine || '',
      onScreenText: sc.onScreenText || '',
      cameraMotion: sc.cameraMotion || 'zoom_in',
      slotDurSec: Number(sc.slotDurSec || sc.rawAudDurSec || 3.5),
      audioDurSec: Number(sc.rawAudDurSec || sc.slotDurSec || 3.2),
      videoSrc: hasVideo ? `http://127.0.0.1:${port}/output/${subId}/${sc.clipFile}` : '',
      imageSrc: hasImg ? `http://127.0.0.1:${port}/output/${subId}/${sc.imageFile}` : '',
      beatImages,
      visualDemo: sc.visualDemo || null,
      audioSrc: sc.rawAudioFile ? `http://127.0.0.1:${port}/output/${subId}/${sc.rawAudioFile}` : '',
      sfxSrc: sc.sfxCue && sc.sfxCue !== 'none' ? `sfx/${sc.sfxCue === 'boom_impact' ? 'vine_boom' : (sc.sfxCue === 'ding_chime' ? 'ding' : 'pop')}.wav` : ''
    };
  });

  const inputProps = {
    title: String(hookTitle || '').toUpperCase().slice(0, 42),
    hookTitle: String(hookTitle || '').toUpperCase().slice(0, 42),
    closingQuestion: String(closingQuestion || ''),
    cta: labels.cta,
    lang: labels.lang,
    visualStyle,
    audience,
    showSubtitles,
    bgm: { src: bgmSrc, volume: 0.24 },
    scenes
  };

  await renderMediaSmart({
    compositionId: 'CinemaEpisode',
    inputProps,
    outputLocation: outVideoPath,
    onProgress: ({ progress }) => {
      if (onProgress) onProgress(progress);
    }
  });
  return { hasBgm: Boolean(bgmSrc), hasSfx: true };
}

module.exports = {
  KOMIK_STYLE_KEY,
  STYLE_2D_SET,
  STYLE_3D_SET,
  CAST_IDS,
  HAIR_STYLES,
  ACCESSORIES,
  SHIRT_PATTERNS,
  BODY_TYPES,
  HEAD_SHAPES,
  OUTFIT_TYPES,
  EYE_SHAPES,
  NOSE_STYLES,
  AGE_GROUPS,
  MOOD_KEYS,
  POSE_KEYS,
  ACTION_KEYS,
  CAMERA_KEYS,
  BG_KEYS,
  SFX_KEYS,
  DEMO_TYPES,
  DEMO_ITEMS,
  SUBJECT_MODES,
  SCENE_MODES,
  OBJECT_PRESETS,
  getLocalizedLabels,
  detectSubjectMode,
  detectObjectPreset,
  sanitizeSvgParts,
  sanitizeParts3d,
  cleanupJobIntermediateFiles,
  generateCastFromTopic,
  buildCharacterVariationDirective,
  sanitizeSvgMarkup,
  detectAutoVisualDemo,
  sanitizeVisualDemo,
  ensureComicSfx,
  analyzeMouthEnvelope,
  buildObjectMechanismDirectorPrompt,
  buildHybridDirectorPrompt,
  buildKomikDirectorPrompt,
  compileKomikVisualDetails,
  normalizeKomikBlueprint,
  runKomikResearch,
  renderMediaSmart,
  renderEpisodeWithRemotion,
  renderCinemaWithRemotion,
  executeKomikRender,
  getRemotionBundle,
  getHardwareProfile
};
