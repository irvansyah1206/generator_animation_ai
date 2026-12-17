// Membuat aset audio sample 15 detik (sketsa Udin & Sari) + jadwal mulut -> remotion/sample-props.json
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { ensureComicSfx, analyzeMouthEnvelope } = require('../../komik/engine');

const ROOT = path.resolve(__dirname, '../..');
const SAMPLE_DIR = path.join(ROOT, 'remotion', 'public', 'sample');
const PROPS_PATH = path.join(ROOT, 'remotion', 'sample-props.json');

let FFMPEG_BIN = 'ffmpeg';
let FFPROBE_BIN = 'ffprobe';
try { FFMPEG_BIN = require('ffmpeg-static') || FFMPEG_BIN; } catch (_) {}
try { FFPROBE_BIN = require('ffprobe-static')?.path || FFPROBE_BIN; } catch (_) {}

function getDuration(file) {
  return new Promise((resolve) => {
    execFile(FFPROBE_BIN, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file], (err, out) => {
      const v = parseFloat(String(out || '').trim());
      resolve(Number.isFinite(v) && v > 0.2 ? v : 1.8);
    });
  });
}

async function synthEdgeOrTone(text, voice, outMp3, fallbackFreq) {
  try {
    const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, { rate: '+8%' });
    await new Promise((resolve, reject) => {
      let done = false;
      const timer = setTimeout(() => { if (!done) { done = true; reject(new Error('timeout')); } }, 15000);
      const ws = fs.createWriteStream(outMp3);
      audioStream.pipe(ws);
      ws.on('finish', () => { if (!done) { done = true; clearTimeout(timer); resolve(); } });
      ws.on('error', (e) => { if (!done) { done = true; clearTimeout(timer); reject(e); } });
      audioStream.on('error', (e) => { if (!done) { done = true; clearTimeout(timer); reject(e); } });
    });
    if (fs.existsSync(outMp3) && fs.statSync(outMp3).size > 500) return 'edge';
  } catch (e) {
    console.warn(`Edge TTS fallback (${voice}):`, e.message);
  }
  await new Promise((resolve, reject) => {
    execFile(FFMPEG_BIN, ['-y', '-f', 'lavfi', '-i', `sine=frequency=${fallbackFreq}:duration=1.6`, '-af', 'tremolo=f=7:d=0.6', '-c:a', 'libmp3lame', outMp3], (err) => err ? reject(err) : resolve());
  });
  return 'tone';
}

const SCRIPT = [
  {
    speaker: 'udin',
    spokenLine: 'Lho, kok saldo tinggal dua ribu?!',
    mood: 'kaget_melotot',
    pose: 'pegang_kepala',
    listenerMood: 'datar',
    listenerPose: 'diam',
    camera: 'snap_zoom_shake',
    bg: 'kamar_kos',
    sfx: 'vine_boom',
    textFx: 'LHO?!',
    pauseBeforeMs: 0
  },
  {
    speaker: 'sari',
    spokenLine: 'Lah, bukannya kemarin baru gajian?',
    mood: 'curiga',
    pose: 'tangan_pinggang',
    listenerMood: 'panik',
    listenerPose: 'angkat_bahu',
    camera: 'two_shot',
    bg: 'kamar_kos',
    sfx: 'pop',
    textFx: '',
    pauseBeforeMs: 0
  },
  {
    speaker: 'udin',
    spokenLine: 'Iya, habis buat checkout flash sale.',
    mood: 'bingung',
    pose: 'angkat_bahu',
    listenerMood: 'curiga',
    listenerPose: 'tangan_pinggang',
    camera: 'closeup',
    bg: 'kamar_kos',
    sfx: 'none',
    textFx: '',
    pauseBeforeMs: 0
  },
  {
    speaker: 'sari',
    spokenLine: 'Beli apa emangnya sampai ludes?',
    mood: 'marah',
    pose: 'nunjuk',
    listenerMood: 'panik',
    listenerPose: 'diam',
    camera: 'two_shot',
    bg: 'kamar_kos',
    sfx: 'whoosh',
    textFx: 'APA?!',
    pauseBeforeMs: 0
  },
  {
    speaker: 'udin',
    spokenLine: 'Beli panci padahal gak punya kompor.',
    mood: 'datar',
    pose: 'nunjuk_diri',
    listenerMood: 'kaget_melotot',
    listenerPose: 'pegang_kepala',
    camera: 'snap_zoom_shake',
    bg: 'kamar_kos',
    sfx: 'jangkrik',
    textFx: 'HAH?!',
    pauseBeforeMs: 550
  },
  {
    speaker: 'sari',
    spokenLine: 'Besok makan angin aja ya Din!',
    mood: 'ngakak',
    pose: 'nunjuk',
    listenerMood: 'sedih_nangis',
    listenerPose: 'pegang_kepala',
    camera: 'shake',
    bg: 'kamar_kos',
    sfx: 'bonk',
    textFx: 'WKWK',
    pauseBeforeMs: 150
  }
];

async function main() {
  fs.mkdirSync(SAMPLE_DIR, { recursive: true });
  await ensureComicSfx();

  const lines = [];
  for (let i = 0; i < SCRIPT.length; i++) {
    const item = SCRIPT[i];
    const file = `line_${i + 1}.mp3`;
    const outPath = path.join(SAMPLE_DIR, file);
    const voice = item.speaker === 'udin' ? 'id-ID-ArdiNeural' : 'id-ID-GadisNeural';
    const engine = await synthEdgeOrTone(item.spokenLine, voice, outPath, item.speaker === 'udin' ? 180 : 320);
    const dur = await getDuration(outPath);
    const mouth = await analyzeMouthEnvelope(outPath, 30);
    console.log(`Baris ${i + 1} (${item.speaker}, ${engine}): ${dur.toFixed(2)}s, frames=${mouth.length}`);
    lines.push({
      ...item,
      audioDurSec: dur,
      audioFrames: Math.max(mouth.length, Math.round(dur * 30)),
      mouth,
      audioSrc: `sample/${file}`
    });
  }

  const props = {
    title: 'SALDO TINGGAL 2 RIBU',
    kicker: 'SKETSA KOMIK 2D',
    topCaption: 'POV: tanggal tua anak kos',
    closingQuestion: 'Pernah kalap flash sale juga? Tulis barang paling random!',
    cta: 'TULIS DI KOMENTAR!',
    follow: 'IKUTI BUAT PART 2',
    showSubtitles: true,
    openingSfx: true,
    sfxBase: 'sfx/',
    bgm: { src: 'sfx/bgm_komik_bouncy.wav', volume: 0.22 },
    cast: [{ id: 'udin', side: 'left' }, { id: 'sari', side: 'right' }],
    lines
  };

  fs.writeFileSync(PROPS_PATH, JSON.stringify(props, null, 2), 'utf8');
  console.log('Selesai ->', PROPS_PATH);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
