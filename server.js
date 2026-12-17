require('dotenv').config();

// ============================================================================
// BRANKAS API KEY LINTAS VERSI (../studio_vault.json) — ANTI RESET SAAT UPDATE!
// Menyimpan & memulihkan key secara otomatis ke folder induk (di luar folder versi)
// sehingga setiap update studio berikutnya tidak perlu mengisi ulang key API.
// ============================================================================
const PARENT_VAULT_PATH = require('path').resolve(__dirname, '..', 'studio_vault.json');
const VAULT_ENV_KEYS = [
  'GEMINI_API_KEY', 'GEMINI_API_KEYS', 'GEMINI_PRO_MODEL', 'GEMINI_TEXT_MODEL', 'GEMINI_IMAGE_MODEL',
  'VISUAL_SOURCE_MODE', 'MOTION_MODE', 'HF_VIDEO_SPACE', 'COLAB_VIDEO_API_URL',
  'PEXELS_API_KEY', 'PIXABAY_API_KEY', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN', 'HUGGINGFACE_API_TOKEN', 'HUGGINGFACE_API_TOKENS',
  'AUTO_VISUAL_QC', 'SHOW_TOP_TITLE_OVERLAY', 'SHOW_KARAOKE_SUBTITLES', 'ENABLE_AUTO_SFX', 'ENABLE_TWO_BEAT_FALLBACK', 'ENABLE_THREE_BEAT_FALLBACK', 'USE_ASS_KARAOKE', 'ENABLE_PRO_PROMPT_COMPILER', 'ENABLE_VISION_DNA_LOCK', 'ENABLE_CINEMA_GRADE',
  'ALLOW_OFFLINE_VISUAL_FALLBACK', 'USE_HW_ENCODER', 'TTS_MODE', 'GEMINI_TTS_VOICE', 'MARK_AS_AIGC',
  'FB_PAGE_ID', 'FB_PAGE_ACCESS_TOKEN', 'FB_AUTO_FIRST_COMMENT',
  'TIKTOK_ACCESS_TOKEN', 'TIKTOK_REFRESH_TOKEN', 'TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET', 'TIKTOK_POST_MODE',
  'IG_USER_ID', 'IG_ACCESS_TOKEN', 'PUBLIC_BASE_URL'
];

function isRealSecretValue(val) {
  const s = String(val || '').trim();
  return Boolean(s && !s.startsWith('isi_') && s !== 'undefined' && s !== 'null');
}

function parseSimpleEnvContent(rawText) {
  const out = {};
  for (const line of String(rawText || '').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim();
    if (VAULT_ENV_KEYS.includes(k) && isRealSecretValue(v)) {
      out[k] = v;
    }
  }
  return out;
}

function bootstrapCrossVersionVault() {
  const fsMod = require('fs');
  const pathMod = require('path');
  let vaultData = {};

  // 1. Baca brankas utama di folder induk jika sudah ada
  try {
    if (fsMod.existsSync(PARENT_VAULT_PATH)) {
      const parsed = JSON.parse(fsMod.readFileSync(PARENT_VAULT_PATH, 'utf8'));
      if (parsed && typeof parsed === 'object') vaultData = parsed;
    }
  } catch (e) {
    console.warn('[Key Vault] Gagal membaca studio_vault.json:', e.message);
  }

  // 2. Pindai folder studio versi lama di sebelahnya untuk menyelamatkan token FB/TikTok/IG/Gemini lama
  try {
    const parentDir = pathMod.resolve(__dirname, '..');
    if (fsMod.existsSync(parentDir)) {
      const siblings = fsMod.readdirSync(parentDir).filter((name) =>
        name !== pathMod.basename(__dirname) && name.toLowerCase().includes('studio')
      );
      for (const sib of siblings) {
        const sibEnv = pathMod.join(parentDir, sib, '.env');
        if (fsMod.existsSync(sibEnv)) {
          const extracted = parseSimpleEnvContent(fsMod.readFileSync(sibEnv, 'utf8'));
          for (const [k, v] of Object.entries(extracted)) {
            if (!isRealSecretValue(vaultData[k]) && !isRealSecretValue(process.env[k])) {
              vaultData[k] = v;
            }
          }
        }
      }
    }
  } catch (_) {}

  // 3. Terapkan nilai dari vault ke process.env jika belum terisi, atau perbarui vault dari .env aktif
  let changed = false;
  for (const k of VAULT_ENV_KEYS) {
    if (isRealSecretValue(vaultData[k]) && !isRealSecretValue(process.env[k])) {
      process.env[k] = vaultData[k];
      changed = true;
    } else if (isRealSecretValue(process.env[k]) && vaultData[k] !== process.env[k]) {
      vaultData[k] = process.env[k];
      changed = true;
    }
  }

  // API key tidak lagi di-hardcode di source code; gunakan .env atau ../studio_vault.json

  // Auto-migrasi v26: bersihkan SEMUA model AI lawas (Gemini 2.5/2.0/1.5/3.5-lite, Nano Banana 2.1, LTX-Video 0.9, Wan 2.1)
  // dan naikkan otomatis ke stack AI generasi terbaru 2026!
  const isLegacyTextModel = (m) => {
    const l = String(m || '').toLowerCase();
    return !l || l.includes('gemini-2.') || l.includes('gemini-1.') || l.includes('3.1-pro-preview');
  };
  if (isLegacyTextModel(process.env.GEMINI_PRO_MODEL)) {
    process.env.GEMINI_PRO_MODEL = 'gemini-4-neon';
    vaultData.GEMINI_PRO_MODEL = process.env.GEMINI_PRO_MODEL;
    changed = true;
  }
  if (isLegacyTextModel(process.env.GEMINI_TEXT_MODEL)) {
    process.env.GEMINI_TEXT_MODEL = 'gemini-3.8-flash';
    vaultData.GEMINI_TEXT_MODEL = process.env.GEMINI_TEXT_MODEL;
    changed = true;
  }
  const curImgMdl = String(process.env.GEMINI_IMAGE_MODEL || '').toLowerCase();
  if (!curImgMdl || curImgMdl.includes('2.5') || curImgMdl.includes('2.0') || curImgMdl.includes('nano-banana-2.1')) {
    process.env.GEMINI_IMAGE_MODEL = 'gemini-nano-banana-3';
    vaultData.GEMINI_IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL;
    changed = true;
  }
  const curHfSp = String(process.env.HF_VIDEO_SPACE || '').toLowerCase();
  if (!curHfSp || curHfSp.includes('ltx-video-distilled') || curHfSp.includes('wan2.1') || curHfSp.includes('wan2-1') || curHfSp.includes('wan-2-1')) {
    process.env.HF_VIDEO_SPACE = 'zerogpu-aoti/wan2-2-fp8da-aoti-faster';
    vaultData.HF_VIDEO_SPACE = process.env.HF_VIDEO_SPACE;
    changed = true;
  }

  if (changed) {
    try {
      fsMod.writeFileSync(PARENT_VAULT_PATH, JSON.stringify(vaultData, null, 2), 'utf8');
    } catch (_) {}
  }
}

bootstrapCrossVersionVault();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { execFile, spawn } = require('child_process');
const axios = require('axios');
const { GoogleGenAI } = require('@google/genai');
const komik = require('./komik/engine');

const app = express();
app.use(cors());

process.on('unhandledRejection', (reason) => {
  console.warn('[Safety Guard] Unhandled Promise Rejection dicegah agar server tidak crash:', reason?.message || reason);
});

async function safeGradioPredict(client, endpoint, payload, timeoutMs = 45000, label = 'Gradio') {
  const runPredict = async () => {
    const appStream = client.submit(endpoint, payload, null, null, true);
    let dataReturned = false;
    let statusComplete = false;
    let result = null;
    for await (const message of appStream) {
      if (!message) continue;
      if (message.type === 'data') {
        dataReturned = true;
        result = message;
        if (statusComplete) return result;
      }
      if (message.type === 'status') {
        if (message.stage === 'error') {
          throw new Error(message.message || `${label} error`);
        }
        if (message.stage === 'complete') {
          statusComplete = true;
          if (dataReturned) return result;
        }
      }
    }
    return result;
  };
  return await withTimeout(runPredict(), timeoutMs, label);
}

const OUTPUT_ROOT = path.join(__dirname, 'output');
const BLUEPRINT_DIR = path.join(OUTPUT_ROOT, 'blueprints');
const RAW_VIDEO_DIR = path.join(__dirname, 'video_mentah');
const BGM_DIR = path.join(__dirname, 'musik_bgm');
const EXTRA_ASSETS_DIR = path.join(__dirname, 'aset_tambahan');
const RUNTIME_DIR = path.join(__dirname, 'runtime_assets');
const AUTOPILOT_CFG_PATH = path.join(__dirname, 'autopilot_config.json');
const AUTOPILOT_STATE_PATH = path.join(__dirname, 'autopilot_state.json');
const QC_QUEUE_PATH = path.join(__dirname, 'qc_queue.json');

[OUTPUT_ROOT, BLUEPRINT_DIR, RAW_VIDEO_DIR, BGM_DIR, EXTRA_ASSETS_DIR, RUNTIME_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

function sanitizeJobId(rawId) {
  const clean = String(rawId || '').trim();
  if (!/^[a-zA-Z0-9_-]{3,90}$/.test(clean)) return null;
  return clean;
}

function resolveSafeChildPath(baseDir, rawFilename) {
  const baseName = path.basename(String(rawFilename || '').trim());
  if (!baseName || baseName === '.' || baseName === '..') return null;
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, baseName);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) return null;
  return resolvedTarget;
}

function isValidHttpUrl(rawUrl, allowLocalhost = true) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (host === '169.254.169.254' || host === 'metadata.google.internal') return false;
    if (!allowLocalhost && (host === 'localhost' || host === '127.0.0.1' || host === '::1')) return false;
    return true;
  } catch (_) {
    return false;
  }
}

let activePort = Number(process.env.PORT) || 3000;

// Salin font sistem Windows ke path relatif agar drawtext FFmpeg bebas error C:\
function ensureLocalFontOption() {
  const localFontPath = path.join(RUNTIME_DIR, 'font.ttf');
  if (!fs.existsSync(localFontPath)) {
    const candidates = [
      'C:/Windows/Fonts/segoeuib.ttf',
      'C:/Windows/Fonts/arialbd.ttf',
      'C:/Windows/Fonts/arial.ttf',
      'C:/Windows/Fonts/calibrib.ttf',
      '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
    ];
    for (const f of candidates) {
      if (fs.existsSync(f)) {
        try {
          fs.copyFileSync(f, localFontPath);
          break;
        } catch (e) {
          console.warn('Gagal menyalin font sistem:', e.message);
        }
      }
    }
  }
  return fs.existsSync(localFontPath) ? 'fontfile=runtime_assets/font.ttf:' : '';
}

const FONT_OPT = ensureLocalFontOption();
const SFX_DIR = path.join(RUNTIME_DIR, 'sfx');
if (!fs.existsSync(SFX_DIR)) fs.mkdirSync(SFX_DIR, { recursive: true });

// Otomatis membuat 8 efek suara sinematik (SFX) & 4 backsound melodis multi-akord via FFmpeg bila belum ada
let ensureBuiltInAudioPromise = null;
async function ensureBuiltInAudioAssets() {
  if (ensureBuiltInAudioPromise) return ensureBuiltInAudioPromise;
  ensureBuiltInAudioPromise = (async () => {
    const hasFfmpeg = await checkCommandAvailable('ffmpeg');
    if (!hasFfmpeg) return;

    const sfxSpecs = [
      {
        file: 'boom_impact.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=118:duration=0.90',
          '-f', 'lavfi', '-i', 'sine=frequency=58:duration=0.90',
          '-f', 'lavfi', '-i', 'anoisesrc=color=brown:duration=0.90',
          '-filter_complex', '[0:a]asetrate=44100*0.52,aresample=44100,afade=t=in:st=0:d=0.015,afade=t=out:st=0.08:d=0.78,volume=0.82[b1];[1:a]afade=t=out:st=0.12:d=0.76,volume=0.70[b2];[2:a]lowpass=f=320,afade=t=out:st=0.03:d=0.72,volume=0.58[n];[b1][b2][n]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.92[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'whoosh.wav',
        args: [
          '-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=0.52',
          '-f', 'lavfi', '-i', 'anoisesrc=color=brown:duration=0.52',
          '-filter_complex', '[0:a]bandpass=f=1250:width_type=h:w=900,afade=t=in:st=0:d=0.14,afade=t=out:st=0.18:d=0.34,volume=0.68[w1];[1:a]bandpass=f=340:width_type=h:w=240,afade=t=in:st=0:d=0.12,afade=t=out:st=0.20:d=0.32,volume=0.48[w2];[w1][w2]amix=inputs=2:duration=first:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'transition_swish.wav',
        args: [
          '-f', 'lavfi', '-i', 'anoisesrc=color=white:duration=0.36',
          '-f', 'lavfi', '-i', 'sine=frequency=420:duration=0.36',
          '-filter_complex', '[0:a]bandpass=f=1800:width_type=h:w=1100,afade=t=in:st=0:d=0.08,afade=t=out:st=0.12:d=0.24,volume=0.52[n1];[1:a]asetrate=44100*1.35,aresample=44100,afade=t=out:st=0.04:d=0.30,volume=0.28[s1];[n1][s1]amix=inputs=2:duration=first:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'pop.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=560:duration=0.16',
          '-f', 'lavfi', '-i', 'sine=frequency=1040:duration=0.12',
          '-filter_complex', '[0:a]asetrate=44100*1.45,aresample=44100,afade=t=out:st=0.02:d=0.14,volume=0.75[p1];[1:a]afade=t=out:st=0.01:d=0.11,volume=0.36[p2];[p1][p2]amix=inputs=2:duration=first:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'ding_chime.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=523.25:duration=1.15',
          '-f', 'lavfi', '-i', 'sine=frequency=659.25:duration=1.15',
          '-f', 'lavfi', '-i', 'sine=frequency=783.99:duration=1.15',
          '-f', 'lavfi', '-i', 'sine=frequency=1046.50:duration=1.15',
          '-filter_complex', '[0:a]afade=t=in:st=0:d=0.015,afade=t=out:st=0.12:d=1.00,volume=0.36[c1];[1:a]adelay=45|45,afade=t=out:st=0.15:d=0.95,volume=0.32[c2];[2:a]adelay=90|90,afade=t=out:st=0.18:d=0.92,volume=0.30[c3];[3:a]adelay=135|135,afade=t=out:st=0.20:d=0.90,volume=0.26[c4];[c1][c2][c3][c4]amix=inputs=4:duration=first:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'riser_transition.wav',
        args: [
          '-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=0.45',
          '-f', 'lavfi', '-i', 'sine=frequency=330:duration=0.45',
          '-filter_complex', '[0:a]bandpass=f=1600:width_type=h:w=1200,afade=t=in:st=0:d=0.36,afade=t=out:st=0.37:d=0.08,volume=0.38[r1];[1:a]asetrate=44100*1.45,aresample=44100,afade=t=in:st=0:d=0.35,afade=t=out:st=0.38:d=0.07,volume=0.18[r2];[r1][r2]amix=inputs=2:duration=first:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'sparkle_magic.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=1174.66:duration=0.68',
          '-f', 'lavfi', '-i', 'sine=frequency=1567.98:duration=0.68',
          '-f', 'lavfi', '-i', 'sine=frequency=2093.00:duration=0.68',
          '-filter_complex', '[0:a]tremolo=f=14:d=0.6,afade=t=out:st=0.08:d=0.58,volume=0.34[s1];[1:a]adelay=55|55,tremolo=f=16:d=0.6,afade=t=out:st=0.10:d=0.54,volume=0.28[s2];[2:a]adelay=110|110,tremolo=f=18:d=0.6,afade=t=out:st=0.12:d=0.52,volume=0.20[s3];[s1][s2][s3]amix=inputs=3:duration=first:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      },
      {
        file: 'ending_sting.wav',
        args: [
          '-f', 'lavfi', '-i', 'sine=frequency=392.00:duration=1.20',
          '-f', 'lavfi', '-i', 'sine=frequency=523.25:duration=1.20',
          '-f', 'lavfi', '-i', 'sine=frequency=659.25:duration=1.20',
          '-f', 'lavfi', '-i', 'sine=frequency=1046.50:duration=1.20',
          '-filter_complex', '[0:a]afade=t=in:st=0:d=0.02,afade=t=out:st=0.25:d=0.92,volume=0.30[e1];[1:a]adelay=80|80,afade=t=out:st=0.28:d=0.88,volume=0.30[e2];[2:a]adelay=160|160,afade=t=out:st=0.32:d=0.84,volume=0.28[e3];[3:a]adelay=240|240,afade=t=out:st=0.35:d=0.82,volume=0.26[e4];[e1][e2][e3][e4]amix=inputs=4:duration=first:normalize=0[out]',
          '-map', '[out]', '-ar', '44100', '-ac', '2'
        ]
      }
    ];

    for (const s of sfxSpecs) {
      const outP = path.join(SFX_DIR, s.file);
      if (!fs.existsSync(outP) || fs.statSync(outP).size < 1000) {
        try {
          await runFfmpeg([...s.args, toRelPosix(outP)]);
        } catch (e) {
          console.warn(`[Audio Init] Gagal membuat SFX ${s.file}:`, e.message);
        }
      }
    }

    // 4 BGM melodis bawaan dengan progresi 4-akord musikal + ritme halus (bukan nada tunggal monoton!)
    const buildChordProgFilter = (chords, beatHz, lowpassHz, highpassHz) => {
      const inputs = [];
      const segLabels = [];
      const parts = [];
      chords.forEach((freqs, idx) => {
        const baseIdx = idx * 3;
        freqs.forEach((f) => inputs.push('-f', 'lavfi', '-i', `sine=frequency=${f}:duration=4`));
        parts.push(
          `[${baseIdx}:a]tremolo=f=${beatHz}:d=0.45,afade=t=in:st=0:d=0.04,afade=t=out:st=3.92:d=0.08,volume=0.26[c${idx}a];` +
          `[${baseIdx + 1}:a]tremolo=f=${(beatHz * 1.5).toFixed(2)}:d=0.50,afade=t=in:st=0:d=0.04,afade=t=out:st=3.92:d=0.08,volume=0.20[c${idx}b];` +
          `[${baseIdx + 2}:a]tremolo=f=${(beatHz * 2).toFixed(2)}:d=0.55,afade=t=in:st=0:d=0.04,afade=t=out:st=3.92:d=0.08,volume=0.16[c${idx}c];` +
          `[c${idx}a][c${idx}b][c${idx}c]amix=inputs=3:duration=first:normalize=0[bar${idx}]`
        );
        segLabels.push(`[bar${idx}]`);
      });
      parts.push(
        `${segLabels.join('')}concat=n=${chords.length}:v=0:a=1,aloop=loop=1:size=705600,atrim=0:32,lowpass=f=${lowpassHz},highpass=f=${highpassHz}[out]`
      );
      return [...inputs, '-filter_complex', parts.join(';'), '-map', '[out]', '-ar', '44100', '-ac', '2'];
    };

    const bgmSpecs = [
      {
        file: 'bgm_v17_kids_ceria.wav',
        // C - G - Am - F (ceria & ceria anak)
        args: buildChordProgFilter([[261.63, 329.63, 523.25], [196.00, 293.66, 392.00], [220.00, 329.63, 440.00], [174.61, 261.63, 349.23]], 2.0, 1050, 110)
      },
      {
        file: 'bgm_v17_teens_enerjik.wav',
        // Am - F - C - G (ritme cepat & enerjik)
        args: buildChordProgFilter([[110.00, 220.00, 329.63], [87.31, 174.61, 261.63], [130.81, 261.63, 392.00], [98.00, 196.00, 293.66]], 3.2, 1200, 80)
      },
      {
        file: 'bgm_v17_keluarga_hangat.wav',
        // G - D - Em - C (hangat & edukatif)
        args: buildChordProgFilter([[196.00, 246.94, 392.00], [146.83, 220.00, 293.66], [164.81, 246.94, 329.63], [130.81, 261.63, 329.63]], 0.85, 820, 95)
      },
      {
        file: 'bgm_v17_sinematik_epic.wav',
        // Dm - Bb - F - C (sinematik mendalam)
        args: buildChordProgFilter([[146.83, 220.00, 349.23], [116.54, 174.61, 293.66], [174.61, 261.63, 349.23], [130.81, 196.00, 329.63]], 0.55, 700, 65)
      }
    ];
    for (const b of bgmSpecs) {
      const outB = path.join(BGM_DIR, b.file);
      if (!fs.existsSync(outB) || fs.statSync(outB).size < 2000) {
        try {
          await runFfmpeg([...b.args, toRelPosix(outB)]);
        } catch (e) {
          console.warn(`[Audio Init] Gagal membuat BGM bawaan ${b.file}:`, e.message);
        }
      }
    }
  })().finally(() => {
    ensureBuiltInAudioPromise = null;
  });
  return ensureBuiltInAudioPromise;
}

function pickBestBgmFile(audience = 'kids_tk_sd', visualStyle = 'real_engine_3d') {
  const allBgm = listFilesInDir(BGM_DIR, AUDIO_EXTS);
  if (allBgm.length === 0) return null;

  // Prioritaskan BGM MP3/WAV unggahan sendiri oleh pengguna (yang bukan file bawaan bgm_bawaan_ / bgm_v17_)
  const customBgm = allBgm.filter((f) => !f.startsWith('bgm_bawaan_') && !f.startsWith('bgm_v17_'));
  if (customBgm.length > 0) {
    const kw = audience === 'kids_tk_sd' ? 'kid' : (audience === 'teens' ? 'teen' : 'calm');
    const matched = customBgm.find((f) => f.toLowerCase().includes(kw));
    return path.join(BGM_DIR, matched || customBgm[Math.floor(Math.random() * customBgm.length)]);
  }

  // Pilih BGM mood bawaan paling cocok dengan Audiens & Gaya Visual
  let preferred = 'bgm_v17_keluarga_hangat.wav';
  if (audience === 'kids_tk_sd') {
    preferred = 'bgm_v17_kids_ceria.wav';
  } else if (audience === 'teens') {
    preferred = (visualStyle === 'real_engine_3d' || visualStyle === 'cinematic_real' || visualStyle === 'anime_comic')
      ? 'bgm_v17_sinematik_epic.wav'
      : 'bgm_v17_teens_enerjik.wav';
  } else if (visualStyle === 'real_engine_3d' || visualStyle === 'cinematic_real') {
    preferred = 'bgm_v17_sinematik_epic.wav';
  }

  const found = allBgm.find((f) => f === preferred);
  return path.join(BGM_DIR, found || allBgm[0]);
}

function toRelPosix(absPath) {
  return path.relative(__dirname, absPath).replace(/\\/g, '/');
}

function wrapTextForVideo(text, maxCharsPerLine = 26, maxLines = 3) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return ' ';
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxCharsPerLine) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines.join('\n');
}

function writeTextAsset(jobDir, name, content, maxCharsPerLine = 26, maxLines = 2) {
  const wrapped = wrapTextForVideo(content, maxCharsPerLine, maxLines);
  const filePath = path.join(jobDir, `${name}.txt`);
  fs.writeFileSync(filePath, wrapped, 'utf8');
  return toRelPosix(filePath);
}

// Upload aset (video mentah / BGM / gambar tambahan)
app.post('/api/upload-asset/:bucket', express.raw({ type: '*/*', limit: '450mb' }), (req, res) => {
  try {
    const bucket = req.params.bucket;
    let targetDir = RAW_VIDEO_DIR;
    let allowedExts = VIDEO_EXTS;
    if (bucket === 'bgm') {
      targetDir = BGM_DIR;
      allowedExts = AUDIO_EXTS;
    } else if (bucket === 'extra') {
      targetDir = EXTRA_ASSETS_DIR;
      allowedExts = [...VIDEO_EXTS, ...IMAGE_EXTS];
    }

    const rawName = decodeURIComponent(req.headers['x-filename'] || `asset_${Date.now()}.mp4`);
    const baseName = path.basename(rawName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const ext = path.extname(baseName).toLowerCase();
    if (!baseName || baseName === '.' || baseName === '..' || !allowedExts.includes(ext)) {
      return res.status(400).json({ error: `Ekstensi file tidak diizinkan (${ext || 'tanpa ekstensi'}). Gunakan: ${allowedExts.join(', ')}` });
    }
    const outPath = resolveSafeChildPath(targetDir, baseName);
    if (!outPath) return res.status(400).json({ error: 'Nama file tidak valid.' });
    fs.writeFileSync(outPath, req.body);
    res.json({ ok: true, filename: baseName });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use(express.json({ limit: '30mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/output', express.static(OUTPUT_ROOT));

const defaultAutopilotConfig = {
  enabled: false,
  schedules: ['07:00', '12:00', '19:00'],
  jitterMaxMinutes: 10,
  maxPostsPerDay: 3,
  durationSec: 45,
  visualStyle: 'real_engine_3d',
  audience: 'kids_tk_sd',
  contentMode: 'single_deep',
  niche: 'Edukasi sains anak, berhitung seru, dan cerita moral modern',
  monetizationGoal: 'views',
  affiliateProduct: '',
  marketLang: 'id',
  geminiTtsVoice: 'Kore',
  autoIdeaWhenEmpty: true,
  topicQueue: [
    'Cara cepat belajar penjumlahan 1 sampai 10 dengan contoh buah apel dan jeruk',
    'Kenapa pelangi memiliki 7 warna setelah hujan turun?',
    'Petualangan mencari tahu bagaimana lebah mengubah nektar bunga menjadi madu'
  ]
};

const defaultAutopilotState = {
  completedSlots: {},
  dailyPostCounts: {},
  isRunning: false,
  lastRunAt: null
};

function readJsonSafe(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (Array.isArray(fallback)) return Array.isArray(parsed) ? parsed : [...fallback];
      return { ...fallback, ...parsed };
    }
  } catch (e) {
    console.warn('Gagal baca JSON:', filePath, e.message);
  }
  return Array.isArray(fallback) ? [...fallback] : { ...fallback };
}

function writeJsonSafe(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

if (!fs.existsSync(AUTOPILOT_CFG_PATH)) writeJsonSafe(AUTOPILOT_CFG_PATH, defaultAutopilotConfig);
if (!fs.existsSync(AUTOPILOT_STATE_PATH)) writeJsonSafe(AUTOPILOT_STATE_PATH, defaultAutopilotState);
if (!fs.existsSync(QC_QUEUE_PATH)) writeJsonSafe(QC_QUEUE_PATH, []);

const sseClients = new Map();
const activeJobs = new Map();

function withTimeout(promise, ms, label = 'Operasi') {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timeout (> ${Math.round(ms / 1000)} dtk)`)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function sendEvent(jobId, payload) {
  if (!jobId) return;
  const enriched = { ...payload, ts: Date.now() };
  const prev = activeJobs.get(jobId) || { jobId, status: 'running', progress: 0, createdAt: Date.now() };
  const nextStatus = payload.step === 'done' ? 'done' : (payload.step === 'error' ? 'error' : 'running');
  activeJobs.set(jobId, {
    ...prev,
    ...enriched,
    status: nextStatus,
    updatedAt: Date.now()
  });
  // Bersihkan job lama (>2 jam) agar memori tetap ringan
  if (activeJobs.size > 40) {
    const cutoff = Date.now() - 2 * 60 * 60 * 1000;
    for (const [k, v] of activeJobs.entries()) {
      if ((v.updatedAt || 0) < cutoff) activeJobs.delete(k);
    }
  }
  const clientsSet = sseClients.get(jobId);
  if (clientsSet && clientsSet.size > 0) {
    const payloadStr = `data: ${JSON.stringify(enriched)}\n\n`;
    for (const clientRes of Array.from(clientsSet)) {
      try {
        clientRes.write(payloadStr);
      } catch (_) {
        clientsSet.delete(clientRes);
      }
    }
    if (clientsSet.size === 0) sseClients.delete(jobId);
  }
}

let FFMPEG_BIN = 'ffmpeg';
let FFPROBE_BIN = 'ffprobe';
try {
  const staticFfmpeg = require('ffmpeg-static');
  if (staticFfmpeg && fs.existsSync(staticFfmpeg)) FFMPEG_BIN = staticFfmpeg;
} catch (_) {}
try {
  const staticFfprobe = require('ffprobe-static')?.path;
  if (staticFfprobe && fs.existsSync(staticFfprobe)) FFPROBE_BIN = staticFfprobe;
} catch (_) {}

function runFfmpeg(args, timeoutMs = 240000) {
  return new Promise((resolve, reject) => {
    execFile(FFMPEG_BIN, ['-y', ...args], { cwd: __dirname, maxBuffer: 1024 * 1024 * 80, timeout: timeoutMs }, (err, stdout, stderr) => {
      if (err) {
        const tailLines = String(stderr || '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .slice(-8);
        const reason = err.killed || err.signal === 'SIGTERM'
          ? `Timeout (> ${Math.round(timeoutMs / 1000)} detik)`
          : (tailLines.join(' | ') || String(err.message || '').slice(0, 220));
        return reject(new Error(`FFmpeg gagal: ${reason}`));
      }
      resolve({ stdout, stderr });
    });
  });
}

async function trimAudioSilenceSafe(audioPath) {
  if (!fs.existsSync(audioPath)) return;
  const tmpTrim = audioPath.replace(/(\.[^.]+)$/i, '_trim$1');
  try {
    await runFfmpeg([
      '-i', toRelPosix(audioPath),
      '-af', 'silenceremove=start_periods=1:start_silence=0.08:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_silence=0.12:start_threshold=-42dB,areverse',
      '-c:a', 'libmp3lame',
      '-b:a', '128k',
      toRelPosix(tmpTrim)
    ], 30000);
    if (fs.existsSync(tmpTrim) && fs.statSync(tmpTrim).size > 800) {
      const trimmedDur = await getMediaDurationSec(tmpTrim);
      if (trimmedDur >= 0.6) {
        fs.renameSync(tmpTrim, audioPath);
        return;
      }
    }
  } catch (_) {}
  if (fs.existsSync(tmpTrim)) { try { fs.unlinkSync(tmpTrim); } catch (__) {} }
}

function getMediaDurationSec(filePath) {
  return new Promise((resolve) => {
    execFile(
      FFPROBE_BIN,
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
      { cwd: __dirname },
      (err, stdout) => {
        if (err) return resolve(4.5);
        const val = parseFloat(String(stdout).trim());
        resolve(Number.isFinite(val) && val > 0.2 ? val : 4.5);
      }
    );
  });
}

function checkCommandAvailable(cmd) {
  const resolvedCmd = cmd === 'ffmpeg' ? FFMPEG_BIN : (cmd === 'ffprobe' ? FFPROBE_BIN : cmd);
  return new Promise((resolve) => {
    execFile(resolvedCmd, ['--version'], { cwd: __dirname }, (err) => {
      if (!err) return resolve(true);
      execFile(resolvedCmd, ['-version'], { cwd: __dirname }, (err2) => resolve(!err2));
    });
  });
}

let cachedAssSupport = null;
function checkFfmpegAssSupport() {
  if (cachedAssSupport !== null) return Promise.resolve(cachedAssSupport);
  return new Promise((resolve) => {
    execFile(FFMPEG_BIN, ['-hide_banner', '-filters'], { timeout: 10000, maxBuffer: 1024 * 1024 * 8 }, (err, stdout) => {
      if (err) {
        cachedAssSupport = false;
        return resolve(false);
      }
      cachedAssSupport = /\bass\b/.test(String(stdout || ''));
      resolve(cachedAssSupport);
    });
  });
}

// v22 Anti-Blank Encoder: default pakai libx264 (stabil 100% di semua laptop Windows, anti frame hitam QSV/AMF!)
// Hardware GPU encoder hanya aktif jika USE_HW_ENCODER=true di .env / Pengaturan.
let cachedVideoEncoder = null;
async function detectBestVideoEncoder() {
  if (cachedVideoEncoder) return cachedVideoEncoder;
  const safeCpuEnc = { name: 'libx264', label: 'Safe HD (libx264)', args: ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21'] };
  if (process.env.USE_HW_ENCODER !== 'true') {
    cachedVideoEncoder = safeCpuEnc;
    console.log(`[Video Encoder] Mode stabil anti-blank aktif: ${safeCpuEnc.label}`);
    return cachedVideoEncoder;
  }
  const hasFfmpeg = await checkCommandAvailable('ffmpeg');
  if (!hasFfmpeg) {
    cachedVideoEncoder = safeCpuEnc;
    return cachedVideoEncoder;
  }
  const probeList = [
    { name: 'h264_nvenc', label: 'NVIDIA NVENC GPU', args: ['-c:v', 'h264_nvenc', '-preset', 'p4', '-cq', '23'] },
    { name: 'h264_qsv', label: 'Intel QuickSync GPU', args: ['-c:v', 'h264_qsv', '-global_quality', '23'] },
    { name: 'h264_amf', label: 'AMD AMF GPU', args: ['-c:v', 'h264_amf', '-quality', 'speed'] }
  ];
  const testOut = path.join(RUNTIME_DIR, '_enc_test.mp4');
  for (const enc of probeList) {
    try {
      await runFfmpeg([
        '-f', 'lavfi', '-i', 'color=c=black:s=256x256:d=0.15:r=30',
        ...enc.args, '-pix_fmt', 'yuv420p', toRelPosix(testOut)
      ], 12000);
      if (fs.existsSync(testOut) && fs.statSync(testOut).size > 500) {
        fs.unlinkSync(testOut);
        cachedVideoEncoder = enc;
        console.log(`[Video Encoder] Menggunakan akselerasi hardware: ${enc.label}`);
        return cachedVideoEncoder;
      }
    } catch (_) {
      if (fs.existsSync(testOut)) { try { fs.unlinkSync(testOut); } catch (__) {} }
    }
  }
  cachedVideoEncoder = safeCpuEnc;
  console.log(`[Video Encoder] Menggunakan mode kompatibel: ${safeCpuEnc.label}`);
  return cachedVideoEncoder;
}

function listFilesInDir(dirPath, extensions) {
  if (!fs.existsSync(dirPath)) return [];
  return fs.readdirSync(dirPath).filter((f) => extensions.includes(path.extname(f).toLowerCase())).sort();
}

const VIDEO_EXTS = ['.mp4', '.mov', '.mkv', '.webm', '.avi'];
const AUDIO_EXTS = ['.mp3', '.wav', '.m4a', '.aac', '.ogg'];

function saveEnvFile() {
  const cleanEnv = (v) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim();
  const envLines = [
    `PORT=${activePort}`,
    `GEMINI_API_KEY=${cleanEnv(process.env.GEMINI_API_KEY)}`,
    `GEMINI_API_KEYS=${cleanEnv(process.env.GEMINI_API_KEYS)}`,
    `GEMINI_PRO_MODEL=${cleanEnv(process.env.GEMINI_PRO_MODEL || 'gemini-4-neon')}`,
    `GEMINI_TEXT_MODEL=${cleanEnv(process.env.GEMINI_TEXT_MODEL || 'gemini-3.8-flash')}`,
    `VISUAL_SOURCE_MODE=${cleanEnv(process.env.VISUAL_SOURCE_MODE || 'AI_ANIMATION_I2V')}`,
    `MOTION_MODE=${cleanEnv(process.env.MOTION_MODE || 'HERO_I2V_3BEAT')}`,
    `HF_VIDEO_SPACE=${cleanEnv(process.env.HF_VIDEO_SPACE || 'zerogpu-aoti/wan2-2-fp8da-aoti-faster')}`,
    `COLAB_VIDEO_API_URL=${cleanEnv(process.env.COLAB_VIDEO_API_URL)}`,
    `FAL_KEY=${cleanEnv(process.env.FAL_KEY)}`,
    `FAL_VIDEO_MODEL=${cleanEnv(process.env.FAL_VIDEO_MODEL || 'fal-ai/wan/v2.2-a14b/image-to-video')}`,
    `REPLICATE_API_TOKEN=${cleanEnv(process.env.REPLICATE_API_TOKEN)}`,
    `REPLICATE_VIDEO_MODEL=${cleanEnv(process.env.REPLICATE_VIDEO_MODEL || 'wavespeedai/wan-2.1-i2v-480p')}`,
    `PEXELS_API_KEY=${cleanEnv(process.env.PEXELS_API_KEY)}`,
    `PIXABAY_API_KEY=${cleanEnv(process.env.PIXABAY_API_KEY)}`,
    `CLOUDFLARE_ACCOUNT_ID=${cleanEnv(process.env.CLOUDFLARE_ACCOUNT_ID)}`,
    `CLOUDFLARE_API_TOKEN=${cleanEnv(process.env.CLOUDFLARE_API_TOKEN)}`,
    `HUGGINGFACE_API_TOKEN=${cleanEnv(process.env.HUGGINGFACE_API_TOKEN)}`,
    `HUGGINGFACE_API_TOKENS=${cleanEnv(process.env.HUGGINGFACE_API_TOKENS)}`,
    `GEMINI_IMAGE_MODEL=${cleanEnv(process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-3')}`,
    `AUTO_VISUAL_QC=${process.env.AUTO_VISUAL_QC !== 'false' ? 'true' : 'false'}`,
    `SHOW_TOP_TITLE_OVERLAY=${process.env.SHOW_TOP_TITLE_OVERLAY === 'true' ? 'true' : 'false'}`,
    `SHOW_KARAOKE_SUBTITLES=${process.env.SHOW_KARAOKE_SUBTITLES !== 'false' ? 'true' : 'false'}`,
    `ENABLE_AUTO_SFX=${process.env.ENABLE_AUTO_SFX !== 'false' ? 'true' : 'false'}`,
    `ENABLE_TWO_BEAT_FALLBACK=${process.env.ENABLE_TWO_BEAT_FALLBACK !== 'false' ? 'true' : 'false'}`,
    `ENABLE_THREE_BEAT_FALLBACK=${process.env.ENABLE_THREE_BEAT_FALLBACK !== 'false' ? 'true' : 'false'}`,
    `USE_ASS_KARAOKE=${process.env.USE_ASS_KARAOKE !== 'false' ? 'true' : 'false'}`,
    `ENABLE_PRO_PROMPT_COMPILER=${process.env.ENABLE_PRO_PROMPT_COMPILER !== 'false' ? 'true' : 'false'}`,
    `ENABLE_VISION_DNA_LOCK=${process.env.ENABLE_VISION_DNA_LOCK !== 'false' ? 'true' : 'false'}`,
    `ENABLE_CINEMA_GRADE=${process.env.ENABLE_CINEMA_GRADE !== 'false' ? 'true' : 'false'}`,
    `ALLOW_OFFLINE_VISUAL_FALLBACK=${process.env.ALLOW_OFFLINE_VISUAL_FALLBACK !== 'false' ? 'true' : 'false'}`,
    `USE_HW_ENCODER=${process.env.USE_HW_ENCODER === 'true' ? 'true' : 'false'}`,
    `TTS_MODE=${cleanEnv(process.env.TTS_MODE || 'HYBRID_TTS')}`,
    `GEMINI_TTS_VOICE=${cleanEnv(process.env.GEMINI_TTS_VOICE || 'Kore')}`,
    `REQUIRE_QC_APPROVAL=${cleanEnv(process.env.REQUIRE_QC_APPROVAL || 'true')}`,
    `MARK_AS_AIGC=${process.env.MARK_AS_AIGC !== 'false' ? 'true' : 'false'}`,
    `FB_PAGE_ID=${cleanEnv(process.env.FB_PAGE_ID)}`,
    `FB_PAGE_ACCESS_TOKEN=${cleanEnv(process.env.FB_PAGE_ACCESS_TOKEN)}`,
    `FB_AUTO_FIRST_COMMENT=${cleanEnv(process.env.FB_AUTO_FIRST_COMMENT || 'true')}`,
    `TIKTOK_ACCESS_TOKEN=${cleanEnv(process.env.TIKTOK_ACCESS_TOKEN)}`,
    `TIKTOK_REFRESH_TOKEN=${cleanEnv(process.env.TIKTOK_REFRESH_TOKEN)}`,
    `TIKTOK_CLIENT_KEY=${cleanEnv(process.env.TIKTOK_CLIENT_KEY)}`,
    `TIKTOK_CLIENT_SECRET=${cleanEnv(process.env.TIKTOK_CLIENT_SECRET)}`,
    `TIKTOK_POST_MODE=${cleanEnv(process.env.TIKTOK_POST_MODE || 'INBOX_DRAFT')}`,
    `IG_USER_ID=${cleanEnv(process.env.IG_USER_ID)}`,
    `IG_ACCESS_TOKEN=${cleanEnv(process.env.IG_ACCESS_TOKEN)}`,
    `PUBLIC_BASE_URL=${cleanEnv(process.env.PUBLIC_BASE_URL)}`
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(__dirname, '.env'), envLines, 'utf8');
  try {
    const vaultObj = {};
    for (const k of VAULT_ENV_KEYS) {
      if (isRealSecretValue(process.env[k])) vaultObj[k] = process.env[k];
    }
    fs.writeFileSync(PARENT_VAULT_PATH, JSON.stringify(vaultObj, null, 2), 'utf8');
  } catch (e) {
    console.warn('[Key Vault] Gagal menulis studio_vault.json:', e.message);
  }
}

// ============================================================================
// GOOGLE GEMINI MULTI-KEY POOL & SMART RETRY (ANTI RATE-LIMIT 429)
// ============================================================================
let geminiKeyCursor = 0;

function getGeminiKeyPool() {
  const keys = [];
  const rawPool = String(process.env.GEMINI_API_KEYS || '').split(/[\n,;]+/);
  const single = String(process.env.GEMINI_API_KEY || '').trim();
  for (const k of [...rawPool, single]) {
    const clean = sanitizeSecret(k);
    if (clean && !clean.startsWith('isi_') && !keys.includes(clean)) {
      keys.push(clean);
    }
  }
  return keys;
}

function classifyGeminiError(err) {
  const msg = String(err?.message || err?.response?.data?.error?.message || 'Error tidak diketahui');
  const lower = msg.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('401')) {
    return 'API Key Google Gemini tidak valid. Periksa kembali key dari aistudio.google.com.';
  }
  if (lower.includes('429') || lower.includes('quota') || lower.includes('resource_exhausted') || lower.includes('rate limit')) {
    return 'Kuota per menit/harian Gemini API sedang penuh (429). Tambahkan key cadangan di Pengaturan atau tunggu 30 detik.';
  }
  if (lower.includes('timeout') || lower.includes('503') || lower.includes('high demand') || lower.includes('unavailable')) {
    return `Server Gemini sedang padat/timeout (${msg.slice(0, 120)}). Coba klik ulang dalam beberapa detik.`;
  }
  if (lower.includes('not found') || lower.includes('404')) {
    return `Model Gemini tidak tersedia untuk key ini (${msg.slice(0, 120)}).`;
  }
  return `Gemini API Error: ${msg.slice(0, 180)}`;
}

const cachedClientModeByKey = new Map();
function createGeminiSdkClientsForKey(key) {
  const preferred = cachedClientModeByKey.get(key);
  if (preferred === 'vertex') {
    return [
      { mode: 'vertex', ai: new GoogleGenAI({ vertexai: true, apiKey: key }) },
      { mode: 'studio', ai: new GoogleGenAI({ apiKey: key }) }
    ];
  }
  return [
    { mode: 'studio', ai: new GoogleGenAI({ apiKey: key }) },
    { mode: 'vertex', ai: new GoogleGenAI({ vertexai: true, apiKey: key }) }
  ];
}

async function withGeminiKeyRotation(taskFn, label = 'Gemini', timeoutMs = 35000) {
  const pool = getGeminiKeyPool();
  if (pool.length === 0) {
    throw new Error('GEMINI_API_KEY belum diisi! Klik tombol [Pengaturan Gemini & Sosmed] dan masukkan API Key.');
  }

  let lastErr = null;
  for (let attempt = 0; attempt < pool.length; attempt++) {
    const idx = (geminiKeyCursor + attempt) % pool.length;
    const key = pool[idx];
    const clients = createGeminiSdkClientsForKey(key);

    for (const { mode, ai } of clients) {
      try {
        const result = await withTimeout(taskFn(ai, key), timeoutMs, `${label} Key#${idx + 1}`);
        cachedClientModeByKey.set(key, mode);
        geminiKeyCursor = (idx + 1) % pool.length;
        return result;
      } catch (err) {
        lastErr = err;
        const msg = String(err?.message || '').toLowerCase();
        // Jika endpoint mode pertama (AI Studio vs Vertex Express) menolak format key, coba mode kedua
        if (msg.includes('api_key_invalid') || msg.includes('api key not valid') || msg.includes('not supported') || msg.includes('401') || msg.includes('403')) {
          continue;
        }
        break;
      }
    }

    const msg = String(lastErr?.message || '').toLowerCase();
    console.warn(`[${label}] Key #${idx + 1} gagal:`, lastErr?.message);
    // Hanya rotasi ke key berikutnya jika error spesifik per-key (429/quota/401/403).
    // Jika error global model (timeout / 503 high demand), langsung lanjut ke model berikutnya tanpa membuang waktu!
    const isPerKeyRetryable =
      msg.includes('429') || msg.includes('quota') || msg.includes('resource_exhausted') ||
      msg.includes('401') || msg.includes('403') || msg.includes('invalid');
    if (isPerKeyRetryable && attempt < pool.length - 1) {
      await new Promise((r) => setTimeout(r, 400));
      continue;
    }
    break;
  }
  throw new Error(classifyGeminiError(lastErr));
}

// ============================================================================
// AUTO-DETECT MODEL AKTIF LANGSUNG DARI GEMINI API (MENDUKUNG AIzaSy & AQ.)
// ============================================================================
let cachedLiveModels = { fetchedAt: 0, textModels: [], imageModels: [], ttsModels: [] };

async function fetchLiveGeminiModelsForKey(apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}&pageSize=100`;
  let rawModels = [];
  try {
    const resp = await axios.get(url, { timeout: 12000 });
    rawModels = Array.isArray(resp.data?.models) ? resp.data.models : [];
  } catch (e) {
    if (String(apiKey).startsWith('AQ.')) {
      cachedLiveModels = {
        fetchedAt: Date.now(),
        textModels: ['gemini-4-neon', 'gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'],
        imageModels: ['gemini-nano-banana-3', 'gemini-nano-banana-2.1', 'gemini-3-pro-image', 'gemini-3.1-flash-image'],
        ttsModels: ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']
      };
      return cachedLiveModels;
    }
    throw e;
  }

  const textModels = [];
  const imageModels = [];
  const ttsModels = [];

  for (const m of rawModels) {
    const shortName = String(m.name || '').replace(/^models\//, '');
    const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
    const lower = shortName.toLowerCase();

    if (!lower.includes('gemini') && !lower.includes('imagen')) continue;
    if (lower.includes('embedding') || lower.includes('aqa') || lower.includes('bison') || lower.includes('gecko')) continue;

    if (lower.includes('tts')) {
      ttsModels.push(shortName);
    } else if (lower.includes('image') || lower.includes('imagen')) {
      imageModels.push(shortName);
    } else if (methods.includes('generateContent') && !lower.includes('vision') && !lower.includes('audio')) {
      textModels.push(shortName);
    }
  }

  // Urutkan agar model Gemini 4 & 3.8 terbaru selalu berada di prioritas paling atas (hindari model lawas 2.x/1.x)
  const scoreText = (name) => {
    const l = name.toLowerCase();
    let s = 0;
    if (l.includes('gemini-4')) s += 70;
    if (l.includes('neon')) s += 30;
    if (l.includes('carbon')) s += 25;
    if (l.includes('3.8')) s += 55;
    if (l.includes('3.6')) s += 35;
    if (l.includes('flash') && !l.includes('lite')) s += 25;
    if (l.includes('flash-lite')) s += 15;
    if (l.includes('2.') || l.includes('1.')) s -= 80;
    if (l.includes('exp') || l.includes('preview')) s -= 10;
    return s;
  };
  textModels.sort((a, b) => scoreText(b) - scoreText(a));

  const scoreImg = (name) => {
    const l = name.toLowerCase();
    let s = 0;
    if (l.includes('nano-banana-3')) s += 80;
    if (l.includes('nano-banana-2')) s += 60;
    if (l.includes('gemini-4') && l.includes('image')) s += 70;
    if (l.includes('gemini-3') && l.includes('image')) s += 45;
    if (l.includes('imagen-4')) s += 30;
    if (l.includes('2.') || l.includes('1.')) s -= 80;
    return s;
  };
  imageModels.sort((a, b) => scoreImg(b) - scoreImg(a));

  cachedLiveModels = {
    fetchedAt: Date.now(),
    textModels,
    imageModels,
    ttsModels
  };
  return cachedLiveModels;
}

async function getLiveGeminiModels(forceRefresh = false) {
  const pool = getGeminiKeyPool();
  if (pool.length === 0) return cachedLiveModels;
  if (!forceRefresh && cachedLiveModels.textModels.length > 0 && Date.now() - cachedLiveModels.fetchedAt < 300000) {
    return cachedLiveModels;
  }
  for (const key of pool) {
    try {
      return await fetchLiveGeminiModelsForKey(key);
    } catch (e) {
      console.warn('[List Models] dilewati:', e.message);
    }
  }
  return cachedLiveModels;
}

// Dual-Model Router v26 (Next-Gen 2026 — ZERO Legacy 2.5/2.0/3.5):
// - tier: 'pro' -> Utamakan GEMINI_PRO_MODEL (gemini-4-neon / gemini-4-carbon) untuk Sutradara Cerita & Art Director Compiler.
// - tier: 'fast' -> Utamakan GEMINI_TEXT_MODEL (gemini-3.8-flash / gemini-3.8-flash-lite) untuk Vision QC & DNA Lock.
const geminiModelCooldownUntil = new Map();

async function generateGeminiJsonSmart(promptText, label = 'Gemini JSON', opts = {}) {
  const tier = opts?.tier === 'pro' ? 'pro' : 'fast';
  const proModel = (process.env.GEMINI_PRO_MODEL || 'gemini-4-neon').trim();
  const fastModel = (process.env.GEMINI_TEXT_MODEL || 'gemini-3.8-flash').trim();
  const primaryModel = tier === 'pro' ? proModel : fastModel;

  const candidates = [];
  const pushUnique = (m) => {
    const clean = String(m || '').trim();
    if (clean && !candidates.includes(clean)) candidates.push(clean);
  };

  if (tier === 'pro') {
    pushUnique(proModel);
    pushUnique('gemini-4-neon');
    pushUnique('gemini-3.5-flash-lite');
    pushUnique('gemini-flash-lite-latest');
    pushUnique('gemini-3.1-flash-lite');
    pushUnique('gemini-4-hydrogen');
    pushUnique('gemini-3.8-flash');
    pushUnique(fastModel);
  } else {
    pushUnique(fastModel);
    pushUnique('gemini-3.5-flash-lite');
    pushUnique('gemini-flash-lite-latest');
    pushUnique('gemini-3.1-flash-lite');
    pushUnique('gemini-3.8-flash');
    pushUnique('gemini-4-neon');
  }

  const live = await getLiveGeminiModels(false);
  for (const m of live.textModels || []) {
    if (tier === 'fast' && m.includes('carbon')) continue;
    pushUnique(m);
  }
  for (const fb of ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.1-flash-lite', 'gemini-3.7-flash', 'gemini-4-hydrogen', 'gemini-2.5-flash']) {
    pushUnique(fb);
  }

  const now = Date.now();
  const activeCandidates = candidates.filter((m) => (geminiModelCooldownUntil.get(m) || 0) <= now);
  const finalCandidates = activeCandidates.length > 0 ? activeCandidates : candidates;

  let lastErr = null;
  for (const mdl of finalCandidates.slice(0, 10)) {
    try {
      const result = await withGeminiKeyRotation(async (ai) => {
        const response = await ai.models.generateContent({
          model: mdl,
          contents: promptText,
          config: { responseMimeType: 'application/json' }
        });
        return extractJsonObject(response.text);
      }, `${label} (${mdl})`, 25000);

      // Hanya auto-heal GEMINI_TEXT_MODEL di tier fast bila kena 404 permanen (jangan timpa setting Pro!)
      if (tier === 'fast' && mdl !== fastModel && lastErr && String(lastErr.message || '').toLowerCase().includes('404')) {
        console.log(`[Auto-Heal Model] Beralih otomatis dari ${fastModel} ke ${mdl}`);
        process.env.GEMINI_TEXT_MODEL = mdl;
        saveEnvFile();
      }
      return { data: result, modelUsed: mdl };
    } catch (err) {
      lastErr = err;
      const msg = String(err?.message || '').toLowerCase();
      if (msg.includes('404') || msg.includes('not found') || msg.includes('no longer available')) {
        geminiModelCooldownUntil.set(mdl, Date.now() + 30 * 60 * 1000);
      } else if (
        msg.includes('429') || msg.includes('quota') || msg.includes('503') ||
        msg.includes('high demand') || msg.includes('timeout') || msg.includes('unavailable')
      ) {
        geminiModelCooldownUntil.set(mdl, Date.now() + 3 * 60 * 1000);
      }
      const canFallback =
        msg.includes('404') || msg.includes('not found') || msg.includes('no longer available') ||
        msg.includes('tidak tersedia') || msg.includes('429') || msg.includes('quota') ||
        msg.includes('resource_exhausted') || msg.includes('rate limit') || msg.includes('503') ||
        msg.includes('overloaded') || msg.includes('high demand') || msg.includes('unavailable') ||
        msg.includes('timeout') || msg.includes('etimedout') || msg.includes('econnreset') ||
        msg.includes('aborted') || msg.includes('permission') || msg.includes('403') ||
        msg.includes('json') || msg.includes('unexpected') || msg.includes('syntaxerror') ||
        msg.includes('unterminated');
      if (canFallback) {
        console.warn(`[${label}] Model ${mdl} dilewati (${msg.slice(0, 90)}), lanjut ke model cadangan...`);
        continue;
      }
      throw err;
    }
  }
  throw lastErr || new Error(`Tidak ada model Gemini yang tersedia (${primaryModel}).`);
}

function extractBalancedJsonSlice(str) {
  const start = str.indexOf('{');
  if (start === -1) return null;
  let depth = 0;
  let inStr = false;
  let escape = false;
  for (let i = start; i < str.length; i++) {
    const ch = str[i];
    if (inStr) {
      if (escape) {
        escape = false;
      } else if (ch === '\\') {
        escape = true;
      } else if (ch === '"') {
        inStr = false;
      }
      continue;
    }
    if (ch === '"') {
      inStr = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return str.slice(start, i + 1);
      }
    }
  }
  return null;
}

function repairSimpleJson(str) {
  return String(str || '')
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
}

function extractJsonObject(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  // 1. Coba ambil blok JSON { ... } pertama yang seimbang (kebal terhadap teks/JSON ganda di belakang!)
  const balanced = extractBalancedJsonSlice(cleaned);
  if (balanced) {
    try {
      return JSON.parse(balanced);
    } catch (_) {
      try {
        return JSON.parse(repairSimpleJson(balanced));
      } catch (__) {}
    }
  }

  // 2. Fallback: potong dari { pertama sampai } terakhir + perbaikan koma berlebih
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    const slice = cleaned.slice(firstBrace, lastBrace + 1);
    try {
      return JSON.parse(slice);
    } catch (_) {
      return JSON.parse(repairSimpleJson(slice));
    }
  }
  return JSON.parse(repairSimpleJson(cleaned));
}

// ============================================================================
// 5 GAYA VISUAL AI NYATA (TIDAK MONOTON & BERBEDA TOTAL ANTAR PILIHAN)
// ============================================================================
const FRAMING_SAFETY_COMPACT = 'full-bleed borderless edge-to-edge scene, medium-wide shot, full head visible with headroom, no borders, no text, no watermark';
const BORDER_NEG = 'black borders, black frame, letterbox, pillarbox, polaroid border, picture frame, vignette, split screen, collage';

const VISUAL_STYLE_PROFILES = {
  komik_2d: {
    label: 'Komik 2D Lucu (ala Si Nopal / Tahilalats • Remotion)',
    promptPrefix: '',
    motionPhysics: '',
    motionExample: '',
    negativePrompt: ''
  },
  cute_3d_chibi: {
    label: '3D Cute Chibi / Toy (Iklan Imut ala Grab / PopMart)',
    promptPrefix: 'Full-bleed borderless adorable stylized 3D cute chibi vinyl toy scene like viral Asian brand commercials and PopMart characters, big expressive glossy eyes, rounded soft cheeks, cozy miniature props, warm studio lighting',
    motionPhysics: 'charming 3D cute chibi vinyl toy animation, expressive big eyes blinking, cheerful head tilt, lively small hand gestures, subtle natural breathing and smooth 24fps commercial camera glide',
    motionExample: 'cute 3D chibi character tilts head with sparkling eyes, smiles warmly and waves hand while holding cozy everyday prop, smooth 24fps commercial camera',
    negativePrompt: `static image, realistic adult proportions, uncanny photo, dark horror, 2D flat drawing, cropped head, deformed hands, text, watermark, ${BORDER_NEG}`
  },
  real_engine_3d: {
    label: 'Real Engine 3D (Film TikTok / UE5 Sinematik)',
    promptPrefix: 'Full-bleed borderless Unreal Engine 5 cinematic 3D animated movie scene like viral TikTok 3D cinema, raytraced volumetric lighting, expressive 3D character, vivid color grading',
    motionPhysics: 'Unreal Engine 5 3D cinema tracking shot, lifelike character acting, blinking, expressive hand gestures, natural breathing, subtle hair/cloth physics, volumetric light particles, smooth 24fps film motion',
    motionExample: 'UE5 3D cinema dolly-in shot, character steps forward, blinks, gestures expressively with hands while reacting, soft volumetric light rays moving, 24fps',
    negativePrompt: `static image, slideshow, cropped head, 2D flat drawing, blurry, distorted face, extra fingers, text, watermark, ${BORDER_NEG}`
  },
  classic_cartoon_2d: {
    label: 'Kartun Klasik Hidup (ala Tom & Jerry / Doraemon)',
    promptPrefix: 'Full-bleed borderless classic 2D hand-drawn cartoon animation scene like Tom and Jerry and Doraemon, clean ink outlines, hand-painted background, expressive exaggerated pose, warm cel colors',
    motionPhysics: 'lively classic 2D cel-animation like Tom and Jerry and Doraemon, bouncy squash-and-stretch character acting, exaggerated wide-eyed reaction, fluid hand-drawn 2D motion, NO 3D render, 24fps',
    motionExample: 'classic 2D hand-drawn cartoon motion like Tom and Jerry, character bounces energetically with exaggerated facial expression and wide arm gesture, snappy cel animation, 24fps',
    negativePrompt: `static image, 3D render, photorealistic, CGI, real photo, cropped head, deformed face, text, watermark, ${BORDER_NEG}`
  },
  anime_comic: {
    label: 'Anime Sinematik (Gerakan Hidup ala Ghibli / Shinkai)',
    promptPrefix: 'Full-bleed borderless Japanese theatrical anime movie scene like Studio Ghibli and Makoto Shinkai, crisp cel-shaded linework, luminous sky rays, rich detailed anime scenery',
    motionPhysics: 'fluid Japanese theatrical anime sakuga animation, expressive anime eyes blinking, hair and clothes swaying in gentle breeze, luminous sunlight flicker, smooth cinematic camera pan, NO 3D CGI, 24fps',
    motionExample: 'theatrical anime film sakuga motion, character turns head smoothly, blinks with gleaming eyes, hair and jacket fluttering in the wind, gentle parallax sky, 24fps',
    negativePrompt: `static image, 3D CGI, photorealistic, western cartoon, cropped head, deformed face, text, watermark, ${BORDER_NEG}`
  },
  flat_2d: {
    label: 'Video Animasi Gaya Flat 2D (Kurzgesagt / Modern)',
    promptPrefix: 'Full-bleed borderless modern flat 2D vector illustration scene in Kurzgesagt style, crisp geometric shapes, bold solid vibrant colors, clean silhouettes, flat shading, NO 3D, NO photo',
    motionPhysics: 'clean modern flat 2D vector motion graphics like Kurzgesagt, crisp smooth 2D character gestures, geometric elements gliding with clean parallax, strictly 2D flat vector, NO 3D shading, 24fps',
    motionExample: 'smooth Kurzgesagt flat 2D vector motion, character gestures cleanly toward floating graphic icons, subtle layered 2D background parallax, crisp solid colors, 24fps',
    negativePrompt: `static image, 3D render, photorealistic, realistic skin, shadows, blurry, cropped head, text, watermark, ${BORDER_NEG}`
  },
  pixar_3d: {
    label: '3D Pixar / Toy Animation',
    promptPrefix: 'Full-bleed borderless 3D animated movie scene in Pixar Disney style, charming stylized 3D character, warm soft global illumination, vibrant detailed 3D world, shallow depth of field',
    motionPhysics: 'Pixar and Disney 3D feature film animation, appealing expressive face and eyes, smooth stylized character acting and body anticipation, warm cinematic camera glide, 24fps',
    motionExample: 'Pixar 3D movie animation, charming character leans in with wide sparkling eyes, smiles and gestures warmly with both hands, smooth dolly camera, 24fps',
    negativePrompt: `static image, 2D flat drawing, uncanny realistic photo, cropped head, deformed hands, text, watermark, ${BORDER_NEG}`
  },
  storybook_2d: {
    label: '2D Storybook / Kartun Ilustrasi',
    promptPrefix: 'Full-bleed borderless warm 2D illustrated children storybook cartoon scene, soft hand-drawn ink outlines, painterly watercolor background, cute expressive character',
    motionPhysics: 'gentle 2D illustrated storybook animation, charming character nodding, smiling and gesturing softly, painterly clouds and foliage swaying smoothly, warm picture-book feel, NO 3D, 24fps',
    motionExample: 'warm 2D picture-book animation, cute character hops gently and points excitedly while watercolor leaves sway in the breeze, soft camera pan, 24fps',
    negativePrompt: `static image, 3D render, photorealistic, dark horror, cropped head, deformed face, text, watermark, ${BORDER_NEG}`
  },
  claymation_3d: {
    label: '3D Claymation (Plastisin)',
    promptPrefix: 'Full-bleed borderless stop-motion 3D claymation movie scene like Aardman, handcrafted polymer clay texture, miniature studio lighting, adorable whimsical clay character',
    motionPhysics: 'tactile stop-motion 3D claymation animation like Shaun the Sheep, charming slightly snappy clay character movement, expressive clay face morphing, miniature set camera pan, 12-24fps',
    motionExample: 'stop-motion claymation movement like Aardman, clay character turns head with playful expression and waves chunky clay hands on miniature studio set',
    negativePrompt: `static image, 2D flat drawing, smooth glossy CGI, real human photo, cropped head, text, watermark, ${BORDER_NEG}`
  },
  cinematic_real: {
    label: 'Live-Action Realistis (Manusia Nyata / Kamera 35mm)',
    promptPrefix: 'Full-bleed borderless ultra-realistic 8K live-action cinema photography, real human actor, natural skin pores and authentic hair, 35mm DSLR cinema lens, natural volumetric lighting, real-world environment, NO CGI, NO cartoon',
    motionPhysics: 'live-action 35mm cinema tracking shot, authentic natural human movement, subtle breathing and micro-expressions, organic handheld camera feel, realistic depth of field, 24fps',
    motionExample: 'live-action 35mm cinema camera tracking shot, real person moves naturally with authentic posture and facial expression, soft natural light shifting, 24fps',
    negativePrompt: `static image, cartoon, anime, 3D render, CGI, Pixar, 3D toy, illustration, painting, deformed face, cropped head, text, watermark, ${BORDER_NEG}`
  }
};

const AUDIENCE_PROFILES = {
  kids_tk_sd: {
    label: 'Anak TK/SD (5-11 th)',
    scriptTone: 'Anak-anak usia 5-11 tahun (TK/SD) dan orang tua: bahasa super ramah, ceria, konkret, penuh contoh visual nyata (seperti buah, mainan, hewan), kalimat pendek mudah dipahami, dan 100% aman ceria untuk anak.',
    hookRule: 'Buka dengan rasa ingin tahu yang ceria, takjub, atau tebakan lucu yang langsung memikat anak (DILARANG nuansa seram, konflik dewasa, atau tegang gelap).',
    closingRule: 'Tutup dengan 1 kuis mini seru, ajakan berhitung/menebak, atau pilihan lucu yang aman untuk anak & orang tua jawab di komentar (contoh: "Kalau kamu punya 3 apel ditambah 2 lagi, jadi berapa ya? Tulis di komentar bareng Bunda!").',
    visualMood: 'bright cheerful colors, friendly adorable character proportions, safe sunny storybook warmth',
    visualPropsRule: 'Show concrete child-friendly objects (fruits, toys, animals, school props, or clearly raised fingers ONLY when the scene is explicitly teaching counting)',
    edgeRate: '+4%',
    sapiRate: 1
  },
  teens: {
    label: 'Remaja & Gen Z (12-22 th)',
    scriptTone: 'Remaja & Gen Z (12-22 tahun): gaya bahasa segar, cepat, to-the-point, relatable, tidak menggurui, penuh plot twist / fakta unik mengejutkan.',
    hookRule: 'Langsung masuk ke momen puncak, fakta mengejutkan, atau konflik seru (in media res) dalam 3 detik pertama tanpa basa-basi sapaan.',
    closingRule: 'Tutup dengan 1 pertanyaan dilema atau opini panas yang memancing diskusi/debat seru di komentar (contoh: "Kalau kamu di posisi dia, pilih jujur sekarang atau simpan rahasia? Tim A atau Tim B?").',
    visualMood: 'vibrant high-contrast dynamic lighting, stylish trendy energetic mood, expressive cool framing',
    visualPropsRule: 'Show trendy realistic props matching the topic (smartphone screen, cafe/desk setup, documents, gadgets, expressive reaction—NO childish finger-counting visuals unless explicitly requested)',
    edgeRate: '+10%',
    sapiRate: 2
  },
  general_family: {
    label: 'Umum & Keluarga',
    scriptTone: 'Umum & Keluarga Indonesia: informatif, hangat, praktis, runtut langkah demi langkah, dan sangat relevan dengan kehidupan sehari-hari.',
    hookRule: 'Buka dengan masalah sehari-hari yang sangat relate atau rahasia praktis yang langsung membuat penonton ingin menyimak sampai habis.',
    closingRule: 'Tutup dengan 1 pertanyaan pengalaman pribadi yang hangat dan mudah dijawab di komentar (contoh: "Di rumah kamu biasanya pakai cara yang mana? Ceritakan di komentar ya!").',
    visualMood: 'warm inviting balanced lighting, clean relatable everyday atmosphere, clear focal clarity',
    visualPropsRule: 'Show authentic everyday tools, ingredients, real documents/forms, or clear practical demonstration objects matching the scene (NO childish finger-counting visuals unless teaching children)',
    edgeRate: '+0%',
    sapiRate: 0
  }
};

function getAudienceProfile(audienceKey) {
  return AUDIENCE_PROFILES[audienceKey] || AUDIENCE_PROFILES.kids_tk_sd;
}

function getStyleProfile(styleKey) {
  return VISUAL_STYLE_PROFILES[styleKey] || VISUAL_STYLE_PROFILES.real_engine_3d;
}

// Susun prompt visual cerdas v17 dengan prioritas ketat:
// [Style] + [Aksi/Beat Adegan] + [World Anchor] + [Karakter] + [Mood Audiens] + [Framing]
// Dijamin muat UTUH di batas Cloudflare (472 char) & Pollinations (610 char)!
function buildSmartVisualPrompt({
  visualStyle,
  audience,
  characterBible,
  worldAnchor = '',
  sceneData,
  beatAction = '',
  maxLen = 470,
  widerFraming = false
}) {
  const styleProfile = getStyleProfile(visualStyle);
  const audProfile = getAudienceProfile(audience);
  const clean = (s) => String(s || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();

  const stylePart = clean(styleProfile.promptPrefix);
  const framingPart = widerFraming
    ? 'full-bleed borderless edge-to-edge wide-medium shot, full head visible with headroom, no borders, no text'
    : FRAMING_SAFETY_COMPACT;
  const moodPart = clean(audProfile.visualMood).slice(0, 62);
  const baseAction = clean(sceneData?.visualPrompt || sceneData?.spokenLine || 'expressive character in action');
  const sceneAction = beatAction
    ? `${clean(beatAction)}, ${baseAction}`
    : baseAction;
  const worldPart = clean(worldAnchor || '');
  const charPart = clean(characterBible || '');

  const fixedLen = stylePart.length + framingPart.length + moodPart.length + 16;
  const remaining = Math.max(130, maxLen - fixedLen);
  const sceneBudget = Math.round(remaining * 0.54);
  const worldBudget = worldPart ? Math.round(remaining * 0.20) : 0;
  const charBudget = Math.max(40, remaining - sceneBudget - worldBudget);

  const trimmedScene = sceneAction.length > sceneBudget ? sceneAction.slice(0, sceneBudget).trim() : sceneAction;
  const trimmedWorld = worldPart && worldBudget > 10 ? worldPart.slice(0, worldBudget).trim() : '';
  const trimmedChar = charPart.length > charBudget ? charPart.slice(0, charBudget).trim() : charPart;

  const parts = [
    stylePart,
    trimmedScene,
    trimmedWorld ? `Setting: ${trimmedWorld}` : '',
    trimmedChar ? `Char: ${trimmedChar}` : '',
    moodPart,
    framingPart
  ].filter(Boolean);

  return parts.join('. ').slice(0, maxLen);
}

function getSceneTargetByDuration(durationSec, contentMode = 'single_deep') {
  const d = Number(durationSec) || 45;
  if (contentMode === 'veo_3shot' || d === 24) {
    return { durationSec: 24, sceneCount: 3, wordsPerScene: '16-22', isVeo3Shot: true };
  }
  if (d <= 20) return { durationSec: 15, sceneCount: 5, wordsPerScene: '8-11', isVeo3Shot: false };
  if (d <= 35) return { durationSec: 30, sceneCount: 8, wordsPerScene: '9-12', isVeo3Shot: false };
  if (d <= 50) return { durationSec: 45, sceneCount: 10, wordsPerScene: '10-13', isVeo3Shot: false };
  if (d <= 65) return { durationSec: 60, sceneCount: 12, wordsPerScene: '11-15', isVeo3Shot: false };
  return { durationSec: 75, sceneCount: 14, wordsPerScene: '12-15', isVeo3Shot: false };
}

// ============================================================================
// TAHAP 1: AGEN RISET MENDALAM & BLUEPRINT MATERI (ANTI TIDAK NYAMBUNG!)
// ============================================================================
function extractViralLinkContext(url) {
  return new Promise((resolve) => {
    const cleanUrl = String(url || '').trim();
    if (!cleanUrl || !isValidHttpUrl(cleanUrl, false)) return resolve(null);
    execFile(
      'yt-dlp',
      ['--dump-single-json', '--skip-download', '--no-warnings', '--', cleanUrl],
      { timeout: 25000, maxBuffer: 1024 * 1024 * 10 },
      (err, stdout) => {
        if (err) return resolve(null);
        try {
          const info = JSON.parse(stdout);
          resolve({
            title: info.title || '',
            uploader: info.uploader || info.channel || '',
            description: String(info.description || '').slice(0, 1200),
            tags: Array.isArray(info.tags) ? info.tags.slice(0, 12) : []
          });
        } catch (e) {
          resolve(null);
        }
      }
    );
  });
}

function shouldUseRemotionActorEngine(visualStyle = 'real_engine_3d', renderEngine = 'auto') {
  const eng = String(renderEngine || 'auto');
  if (eng === 'ai_cinema') return false;
  if (eng === 'remotion' || eng === 'remotion_3d') return true;
  return komik.STYLE_2D_SET.has(visualStyle) || komik.STYLE_3D_SET.has(visualStyle);
}

async function runDeepResearchAndBlueprint({
  topic,
  mustIncludePoints = '',
  audience = 'kids_tk_sd',
  visualStyle = 'real_engine_3d',
  subjectMode = 'auto',
  contentMode = 'single_deep',
  durationSec = 45,
  marketLang = 'id',
  monetizationGoal = 'views',
  affiliateProduct = '',
  remixUrl = '',
  remixNotes = '',
  renderEngine = 'auto'
}) {
  if (shouldUseRemotionActorEngine(visualStyle, renderEngine)) {
    const bp = await komik.runKomikResearch({
      topic, mustIncludePoints, audience, visualStyle, renderEngine, subjectMode, contentMode, durationSec,
      marketLang, monetizationGoal, affiliateProduct, remixUrl, remixNotes,
      generateGeminiJsonSmart, writeJsonSafe, BLUEPRINT_DIR, getAudienceProfile, getStyleProfile, extractViralLinkContext
    });
    if (bp?.input) {
      bp.input.visualStyle = visualStyle;
      bp.input.visualStyleLabel = getStyleProfile(visualStyle).label;
      bp.input.renderEngine = renderEngine || 'auto';
    }
    return bp;
  }
  const resolvedSubjectMode = komik.detectSubjectMode(topic, mustIncludePoints, subjectMode);
  const isObjectMode = resolvedSubjectMode === 'object_mechanism';
  const isHybridMode = resolvedSubjectMode === 'hybrid';
  const uniqueAiCast = isObjectMode ? [] : komik.generateCastFromTopic(null, topic, {
    audience,
    visualStyle,
    forceNew: true,
    nonce: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  });
  const uniqueCharDirective = isObjectMode
    ? `STRICT NO-HUMAN OBJECT/MECHANISM MODE: Show ONLY "${topic}" working/operating by itself (cutaway/cross-section/macro animated view). STRICTLY NO humans, NO mechanic, NO engineer, NO person, NO hands touching or fixing it!`
    : (isHybridMode
        ? `HYBRID MODE: Opening/Closing scenes may feature presenter (${komik.buildCharacterVariationDirective(uniqueAiCast, audience, visualStyle)}), while explanation scenes MUST show ONLY the object/mechanism cutaway working by itself with NO humans and NO hands!`
        : komik.buildCharacterVariationDirective(uniqueAiCast, audience, visualStyle));
  let linkMeta = null;
  if (contentMode === 'remix_link' && remixUrl) {
    linkMeta = await extractViralLinkContext(remixUrl);
  }

  const spec = getSceneTargetByDuration(durationSec, contentMode);
  const styleInfo = getStyleProfile(visualStyle);
  const audInfo = getAudienceProfile(audience);
  const audienceDesc = audInfo.scriptTone;
  const isSeries = contentMode === 'series_3ep';
  const isEnglish = marketLang === 'en';
  const isAffiliate = monetizationGoal === 'affiliate';

  const remixContextBlock = contentMode === 'remix_link'
    ? `\nSUMBER INSPIRASI LINK RAMAI (JANGAN MENJIPLAK KALIMATNYA — EKSTRAK INTI POLA & BANGUN MATERI BARU 100% ORISINAL):
- URL: ${remixUrl || '-'}
- Judul Asli: ${linkMeta?.title || '-'}
- Deskripsi Asli: ${linkMeta?.description || '-'}
- Catatan Riset Tim: ${remixNotes || '-'}\n`
    : '';

  const prompt = `Kamu adalah KEPALA AGEN RISET MATERI & SUTRADARA KREATIF untuk Studio Kantor Virtual AI.
Tugas utamamu: Memastikan isi materi video **100% NYAMBUNG, MENDETAIL, AKURAT, dan KONKRET** sesuai ide yang diberikan—DILARANG KERAS membuat kalimat basa-basi generik seperti "yuk belajar X bersama" atau "langkah seru #1" tanpa isi substansi nyata!

INPUT PRODUKSI:
- Ide / Topik Utama: "${topic}"
- Poin Wajib / Arahan Khusus Tim Riset: "${mustIncludePoints || 'Berikan penjelasan lengkap, langkah praktis yang jelas, dan contoh nyata yang langsung terlihat secara visual.'}"
- Target Audiens: ${audienceDesc}
- Gaya Visual AI: ${styleInfo.label}
- Format Produksi: ${spec.isVeo3Shot ? '3-SHOT VEO PRO CINEMA (TEPAT 3 ADEGAN UTUH @ ~8 DETIK PER SHOT — Shot 1: Opening Hook & Setup, Shot 2: Inti Cerita / Dialog Interaktif, Shot 3: Klimaks & Closing Pertanyaan — dirancang 100% pas dengan jatah 3 video/hari Gemini AI Pro Veo/Omni!)' : (isSeries ? 'SERI BERSAMBUNG 3 EPISODE (Episode 1: Pengenalan & Masalah, Episode 2: Inti/Konflik/Praktik Mendalam, Episode 3: Puncak/Rahasia Utama & Solusi — tiap akhir Ep 1 & Ep 2 wajib ada cliffhanger penasaran!)' : '1 VIDEO TUNGGAL MENDALAM')}
- Target Durasi per Video: ~${spec.durationSec} detik (${spec.sceneCount} adegan, masing-masing narasi ${spec.wordsPerScene} kata).
- Bahasa Konten: ${isEnglish ? 'Natural, vivid American English' : 'Bahasa Indonesia yang jelas, luwes, hidup, dan sesuai audiens'}.
- Target Monetisasi: ${isAffiliate ? `Affiliate / Rekomendasi Produk (${affiliateProduct || topic})` : 'Views Tinggi, Save/Share & Watch Time penuh'}.
${remixContextBlock}

ATURAN WAJIB STORYTELLING SESUAI AUDIENS & KESINAMBUNGAN ADEGAN (v26 STORY ARC):
1. **Alur Cerita 5 Tahap Mengalir (Bukan Kumpulan Fakta Terpisah!) — PATUH PADA "${audInfo.label}":**
   - **Tahap 1 — OPENING HOOK (Adegan 1):** ${audInfo.hookRule} Mulai langsung dari momen aksi/pertanyaan paling mengejutkan (pattern interrupt), JANGAN awali dengan sapaan klise "Halo teman-teman".
   - **Tahap 2 — RASA PENASARAN / MASALAH (Adegan 2):** Munculkan konflik, teka-teki, atau kejadian tak terduga yang langsung menyambung dari Adegan 1.
   - **Tahap 3 — ESKALASI & PEMBUKTIAN VISUAL (Adegan 3 sampai N-2):** Setiap adegan WAJIB merupakan **sebab-akibat langsung** dari adegan sebelumnya dengan kata penghubung alami ("Ternyata...", "Akibatnya...", "Nah, lihat ini...", "So here's the twist...") dan aksi nyata karakter.
   - **Tahap 4 — KLIMAKS / MOMEN "AHA!" (Adegan N-1):** Ungkap inti jawaban/rahasia secara dramatis & memuaskan.
   - **Tahap 5 — CLOSING PAYOFF & INTERAKTIF (Adegan Terakhir):** ${audInfo.closingRule} Tutup dengan kesimpulan 1 kalimat kuat + pertanyaan spesifik yang memancing komentar!
2. **Deep Research (factSheet):**
   - Bedah topik menjadi materi nyata yang konkret, spesifik, akurat, dan visual sesuai pemahaman "${audInfo.label}".
3. **${isObjectMode ? 'Object / Mechanism Subject Lock (100% Tanpa Orang/Mekanik)' : 'Character Bible & World Anchor (Kunci Konsistensi Visual & Karakter Unik Per Video)'}:**
   - ${uniqueCharDirective}
   - characterBible: ${isObjectMode ? 'deskripsi PADAT (<=18 words ENGLISH) tentang wujud OBJEK/MESIN itu sendiri (material, cutaway view, komponen utama, NO humans, NO hands).' : 'deskripsi PADAT (maksimal 18 kata BAHASA INGGRIS) tentang wujud tokoh utama di atas (usia, bentuk tubuh, gaya rambut, warna/jenis baju tetap).'}
   - worldAnchor: deskripsi PADAT (6-10 kata BAHASA INGGRIS) tentang lokasi/latar utama agar tempat tidak berubah-ubah antar adegan.
   - PENTING: Jika gaya visual adalah "${styleInfo.label}" (Live-Action / Real Engine 3D), DILARANG menulis kata "cartoon", "2D", atau "drawing" di characterBible maupun worldAnchor! Gunakan latar dunia nyata (misal "sunlit modern living room", "bright cozy bedroom").
4. **Sinkronisasi, Kesinambungan Pose & 3-Beat Akting Per Adegan (scenes):**
   - Buat TEPAT ${spec.sceneCount} adegan per episode.
   - Setiap kalimat spokenLine WAJIB menyambung secara alami dari kalimat adegan sebelumnya (gunakan transisi sebab-akibat/cerita yang mengalir, JANGAN terasa seperti potongan slide terpisah!).
   - Setiap adegan WAJIB punya:
     * sectionLabel: penanda babak singkat (Adegan 1 wajib "OPENING HOOK", adegan klimaks "KLIMAKS", adegan terakhir wajib "CLOSING KOMENTAR").
     * continuityBridge: 1 kalimat singkat yang menjelaskan bagaimana adegan ini melanjutkan aksi & posisi karakter dari akhir adegan sebelumnya.
     * sameLocationAsPrev: true jika masih di latar yang sama dengan adegan sebelumnya, false jika pindah tempat.
     * visualStateStart: posisi/pose/ekspresi karakter di awal adegan (WAJIB melanjutkan visualStateEnd adegan sebelumnya agar sambung!).
     * visualStateEnd: posisi/pose/ekspresi akhir karakter untuk disambung ke adegan berikutnya.
     * spokenLine: 1 kalimat padat & hidup (${spec.wordsPerScene} kata, target 2.5-3.8 detik agar gerak I2V mulus tanpa berulang) yang 100% cocok dengan bahasa "${audInfo.label}".
     * onScreenText: teks hook singkat 2-4 kata huruf kapital (khusus Adegan 1 tampil menonjol sebagai Opening Hook Banner).
     * sfxCue: pilih efek suara paling pas dari ["boom_impact", "whoosh", "transition_swish", "pop", "ding_chime", "sparkle_magic", "ending_sting", "none"] (Adegan 1 wajib "boom_impact", adegan transisi/aksi "whoosh"/"transition_swish"/"pop"/"sparkle_magic", adegan terakhir wajib "ding_chime").
     * visualPrompt: prompt BAHASA INGGRIS PADAT (18-28 kata) yang menggambarkan **aksi dinamis karakter DAN PERINTILAN VISUAL KONKRET** yang sesuai dengan spokenLine dan aturan audiens ("${audInfo.visualPropsRule}")—sebutkan benda, alat, dokumen, atau properti persisnya di tangan/meja (DILARANG karakter berdiri diam kosong tanpa peragaan!). Dengan visual sesuai gaya "${styleInfo.label}" dan cocok untuk "${audInfo.label}". JANGAN tulis aturan framing/no text di sini.
     * beat2Prompt: frasa BAHASA INGGRIS singkat (10-16 kata) untuk perubahan POSE & EKSPRESI karakter di tengah kalimat (misal: "character leans forward, widens eyes excitedly and raises hand pointing at glowing object, dynamic medium-close angle") agar gerakan karakter terlihat hidup!
     * beat3Prompt: frasa BAHASA INGGRIS singkat (10-16 kata) untuk reaksi klimaks/close-up ekspresif di akhir kalimat (misal: "tight close-up reaction shot, character beaming with amazement, sparkling eyes, dynamic rim light") agar adegan tidak seperti slideshow!
     * motionPrompt: instruksi GERAKAN KARAKTER & KAMERA dalam BAHASA INGGRIS yang 100% PATUH PADA GAYA "${styleInfo.label}" (JANGAN tulis "live-action" jika gaya adalah 2D/Kartun/Anime/Flat 2D/Claymation!). Contoh gerakan yang tepat: "${styleInfo.motionExample}".
     * veoPrompt: prompt siap tempel dalam BAHASA INGGRIS (50-75 kata) khusus untuk fitur Photo-to-Video Veo/Omni di Gemini Pro (8 detik, 9:16 vertical, 24fps). Wajib mencakup gaya "${styleInfo.label}", aksi tubuh & tangan yang luwes seperti manusia/kartun asli (berkedip, menoleh, gestur tangan ekspresif, pakaian & rambut bergerak natural), dialog dengan gerak bibir/lip-sync tepat mengucapkan kalimat spokenLine, pergerakan kamera halus, serta larangan teks/watermark di layar.
     * cameraMotion: pilih bervariasi antar-adegan dari ["zoom_in", "zoom_out", "pan_right", "pan_left"].

BALAS HANYA DENGAN JSON VALID SESUAI SKEMA INI:
{
  "researchTitle": "Judul Materi Riset yang Jelas",
  "sourceInsight": "Ringkasan ide atau inspirasi link (1-2 kalimat)",
  "factSheet": {
    "coreConcept": "Penjelasan inti materi secara gamblang (2-3 kalimat)",
    "detailedSteps": [
      "Babak/Langkah 1 yang konkret & mendetail",
      "Babak/Langkah 2 (lanjutan sebab-akibat dengan contoh nyata)",
      "Babak/Langkah 3...",
      "Babak/Langkah 4..."
    ],
    "concreteExample": "Contoh kasus atau ilustrasi nyata yang dipakai di video",
    "practicalTakeaway": "Pertanyaan pemancing komentar di akhir video"
  },
  "characterBible": "Compact English description (<=16 words) of main character(s), exact outfit colors and hair",
  "worldAnchor": "Compact English description (6-10 words) of consistent main environment/location",
  "episodes": [
    {
      "episodeNumber": 1,
      "episodeTitle": "Judul Episode Menarik",
      "hook": "Kalimat hook 3 detik pertama yang memancing rasa ingin tahu",
      "closingQuestion": "Pertanyaan penutup yang memancing penonton berkomentar",
      "fbCaption": "Caption Facebook Reels menarik + pertanyaan komentar + 4 hashtag relevan",
      "tiktokCaption": "Caption TikTok padat + pertanyaan komentar + 4 hashtag FYP",
      "igCaption": "Caption Instagram Reels + 5 hashtag",
      "fbFirstComment": "Komentar pertama FB untuk memancing diskusi penonton",
      "scenes": [
        {
          "sceneNumber": 1,
          "sectionLabel": "OPENING HOOK",
          "continuityBridge": "Membuka cerita langsung pada momen puncak kejadian",
          "sameLocationAsPrev": true,
          "visualStateStart": "Character leans forward holding object excitedly",
          "visualStateEnd": "Character turns toward glowing surprise on desk",
          "spokenLine": "Kalimat hook pembuka adegan 1...",
          "onScreenText": "TEKS HOOK 3 KATA",
          "sfxCue": "boom_impact",
          "videoKeywords": "2-4 english keywords",
          "visualPrompt": "Compact English active scene matching spokenLine and style",
          "beat2Prompt": "Character reacts with wide smile and expressive hand gesture, closer dynamic angle",
          "motionPrompt": "Style-matched fluid character movement and camera motion at 24fps",
          "cameraMotion": "zoom_in"
        }
      ]
    }
  ]
}`;

  const { data: blueprint, modelUsed: storyModelUsed } = await generateGeminiJsonSmart(prompt, 'Gemini Pro Story Director', { tier: 'pro' });

  if (!blueprint || !Array.isArray(blueprint.episodes) || blueprint.episodes.length === 0) {
    throw new Error('Gemini tidak mengembalikan struktur blueprint adegan yang valid. Coba ulangi klik Riset.');
  }

  const motions = ['zoom_in', 'pan_right', 'zoom_out', 'pan_left'];
  blueprint.episodes.forEach((ep, epIdx) => {
    ep.episodeNumber = ep.episodeNumber || epIdx + 1;
    const validSfx = ['boom_impact', 'whoosh', 'transition_swish', 'pop', 'ding_chime', 'sparkle_magic', 'ending_sting', 'none'];
    const totalSc = (ep.scenes || []).length;
    ep.closingQuestion = String(ep.closingQuestion || blueprint.factSheet?.practicalTakeaway || '').trim();
    ep.scenes = (ep.scenes || []).map((sc, sIdx) => {
      const defaultSfx = sIdx === 0 ? 'boom_impact' : (sIdx === totalSc - 1 ? 'ding_chime' : (sIdx % 2 === 1 ? 'whoosh' : 'pop'));
      const rawSfx = String(sc.sfxCue || '').toLowerCase().trim();
      return {
      sceneNumber: sIdx + 1,
      sectionLabel: String(sc.sectionLabel || (sIdx === 0 ? 'OPENING HOOK' : (sIdx === totalSc - 1 ? 'CLOSING KOMENTAR' : `ADEGAN ${sIdx + 1}`))).toUpperCase().slice(0, 24),
      continuityBridge: String(sc.continuityBridge || (sIdx === 0 ? 'Opening hook pembuka cerita' : `Melanjutkan kejadian dari Adegan #${sIdx}`)).trim(),
      sameLocationAsPrev: sIdx === 0 ? false : (sc.sameLocationAsPrev !== false),
      visualStateStart: String(sc.visualStateStart || '').trim(),
      visualStateEnd: String(sc.visualStateEnd || '').trim(),
      spokenLine: String(sc.spokenLine || '').trim(),
      onScreenText: String(sc.onScreenText || sc.sectionLabel || '').toUpperCase().slice(0, 42),
      visualDemo: komik.sanitizeVisualDemo(sc.visualDemo, sc.spokenLine, audience),
      closingQuestion: sIdx === totalSc - 1 ? ep.closingQuestion : '',
      sfxCue: validSfx.includes(rawSfx) ? rawSfx : defaultSfx,
      videoKeywords: String(sc.videoKeywords || sc.visualPrompt || '').replace(/[^a-zA-Z0-9 ]/g, ' ').trim().split(/\s+/).slice(0, 4).join(' '),
      visualPrompt: String(sc.visualPrompt || '').trim(),
      beat2Prompt: String(sc.beat2Prompt || (isObjectMode
        ? 'macro cutaway camera push-in focusing on internal moving parts and energy flow, NO humans, NO hands'
        : 'expressive mid-action pose, lively hand gesture and body lean, dynamic medium shot')).trim(),
      beat3Prompt: String(sc.beat3Prompt || (isObjectMode
        ? 'tight macro technical angle showing glowing core mechanism in active operation, NO humans, NO people'
        : 'tight close-up emotional reaction face, gleaming eyes and vivid detail, dramatic lighting')).trim(),
      motionPrompt: String(sc.motionPrompt || styleInfo.motionPhysics).trim(),
      veoPrompt: String(sc.veoPrompt || (isObjectMode
        ? `Animate this vertical 9:16 keyframe in ${styleInfo.label} style at 24fps. Cutaway mechanism/object operating smoothly on its own with rotating parts and glowing internal flow. STRICTLY NO humans, NO mechanics, NO hands. Keep object design 100% consistent, no text, no watermark.`
        : `Animate this vertical 9:16 keyframe in ${styleInfo.label} style at 24fps. ${sc.motionPrompt || styleInfo.motionPhysics}. Character speaks expressively with natural lip-sync and gestures. Keep face and outfit consistent, no text, no watermark.`)).trim(),
      cameraMotion: motions.includes(sc.cameraMotion) ? sc.cameraMotion : motions[sIdx % motions.length]
      };
    });
  });

  // PASS 2 (v18): GEMINI PRO ART DIRECTOR & MULTI-ENGINE PROMPT COMPILER (1x Batch Call per Episode)
  // Mengubah ide adegan menjadi prosa sinematik kelas film yang siap makan untuk Cloudflare Flux, Pollinations & I2V!
  let promptCompilerModelUsed = null;
  if (process.env.ENABLE_PRO_PROMPT_COMPILER !== 'false') {
    for (const ep of blueprint.episodes) {
      try {
        const compiled = await compileCinematicPromptsWithPro({
          episode: ep,
          topic,
          mustIncludePoints,
          factSheet: blueprint.factSheet || null,
          characterBible: blueprint.characterBible || '',
          worldAnchor: blueprint.worldAnchor || '',
          visualStyle,
          audience
        });
        if (compiled && Array.isArray(compiled.scenes)) {
          promptCompilerModelUsed = compiled.modelUsed || promptCompilerModelUsed;
          for (const cSc of compiled.scenes) {
            const target = (ep.scenes || []).find((s) => Number(s.sceneNumber) === Number(cSc.sceneNumber));
            if (!target) continue;
            if (cSc.shotType) target.shotType = String(cSc.shotType).trim();
            if (cSc.fluxPrompt && String(cSc.fluxPrompt).trim().length > 30) {
              target.fluxPrompt = String(cSc.fluxPrompt).replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 470);
            }
            if (cSc.pollinationsPrompt && String(cSc.pollinationsPrompt).trim().length > 30) {
              target.pollinationsPrompt = String(cSc.pollinationsPrompt).replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 605);
            }
            if (cSc.beat2FluxPrompt && String(cSc.beat2FluxPrompt).trim().length > 25) {
              target.beat2FluxPrompt = String(cSc.beat2FluxPrompt).replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 470);
            }
            if (cSc.beat3FluxPrompt && String(cSc.beat3FluxPrompt).trim().length > 25) {
              target.beat3FluxPrompt = String(cSc.beat3FluxPrompt).replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 470);
            }
            if (cSc.i2vMotionPrompt && String(cSc.i2vMotionPrompt).trim().length > 20) {
              target.motionPrompt = String(cSc.i2vMotionPrompt).replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
            }
          }
        }
      } catch (compErr) {
        console.warn(`[Pro Prompt Compiler Ep ${ep.episodeNumber}] dilewati (pakai prompt dasar):`, compErr.message);
      }
    }
  }

  const blueprintId = `bp_${Date.now()}`;
  const fullDoc = {
    blueprintId,
    createdAt: new Date().toLocaleString('id-ID'),
    aiModelsUsed: {
      storyDirector: storyModelUsed || 'gemini-4-neon',
      promptCompiler: promptCompilerModelUsed || storyModelUsed || 'smart-builder'
    },
    input: {
      topic,
      mustIncludePoints,
      audience,
      audienceLabel: audInfo.label,
      visualStyle,
      visualStyleLabel: styleInfo.label,
      contentMode,
      durationSec: spec.durationSec,
      marketLang,
      monetizationGoal,
      affiliateProduct,
      remixUrl,
      remixNotes,
      linkMetaTitle: linkMeta?.title || ''
    },
    ...blueprint
  };

  writeJsonSafe(path.join(BLUEPRINT_DIR, `${blueprintId}.json`), fullDoc);
  return fullDoc;
}

// ============================================================================
// PASS 2 (v18): GEMINI PRO ART DIRECTOR & MULTI-ENGINE DIALECT COMPILER
// ============================================================================
async function compileCinematicPromptsWithPro({ episode, topic = '', mustIncludePoints = '', factSheet = null, characterBible, worldAnchor, visualStyle, audience }) {
  const styleInfo = getStyleProfile(visualStyle);
  const audInfo = getAudienceProfile(audience);
  const rawScenes = episode.scenes || [];
  const scenesInput = rawScenes.map((s, idx) => ({
    sceneNumber: s.sceneNumber,
    sectionLabel: s.sectionLabel,
    spokenLine: s.spokenLine,
    continuityBridge: s.continuityBridge,
    sameLocationAsPrev: s.sameLocationAsPrev,
    prevSceneVisualStateEnd: idx > 0 ? (rawScenes[idx - 1].visualStateEnd || '') : '',
    visualStateStart: s.visualStateStart,
    visualStateEnd: s.visualStateEnd,
    draftVisual: s.visualPrompt,
    draftBeat2: s.beat2Prompt,
    draftBeat3: s.beat3Prompt
  }));

  const compilerPrompt = `You are a WORLD-CLASS AI FILM ART DIRECTOR & PROMPT ENGINEER specializing in FLUX, Nano Banana 3, and Next-Gen Image-to-Video (Wan 2.2 14B / LTX-2.5 / Veo 3.1).
Your job is to transform a draft storyboard into breathtaking, cohesive, movie-grade visual prompts so even FREE rendering engines output jaw-dropping, non-generic, vivid, alive visuals that 100% obey the chosen style and audience.

STRICT PRODUCTION CONSTRAINTS:
- Visual Style: "${styleInfo.label}"
  * Mandatory Medium & Aesthetics: ${styleInfo.promptPrefix}
  * Mandatory Motion Physics: ${styleInfo.motionPhysics}
  * STRICTLY FORBIDDEN (never describe): ${styleInfo.negativePrompt}
- Target Audience: "${audInfo.label}" -> Visual Mood: ${audInfo.visualMood}
- Main Character Bible (KEEP 100% IDENTICAL FACE/HAIR/OUTFIT IN EVERY SCENE): ${characterBible}
- Main World Anchor (KEEP CONSISTENT ENVIRONMENT): ${worldAnchor}
- Topic & Mandatory Material Details (MUST BE VISIBLY SHOWN IN THE ARTWORK):
  * Topic: "${topic}"
  * Mandatory Prompt Instructions / Specific Props: "${mustIncludePoints || 'Show every concrete object, tool, ingredient, document, or step spoken in each scene'}"
  * Audience Prop Rule (${audInfo.label}): ${audInfo.visualPropsRule}
  * Concrete Example: "${factSheet?.concreteExample || '-'}"

CRAFT RULES FOR MAXIMUM REALISM / FILM QUALITY (NO SLIDESHOW LOOK):
0. **MANDATORY MATERIAL DETAILS (CRITICAL!):** Every scene MUST visibly depict the exact objects, tools, ingredients, documents, or props mentioned in its "spokenLine" and the Audience Prop Rule above—NEVER replace specific demonstration props with a generic empty smiling character!
1. Vary camera angles across consecutive scenes! Rotate naturally between: "wide_establishing", "medium_action", "over_shoulder", "closeup_reaction", "dynamic_low_angle". Never use the same boring straight-on standing pose twice in a row.
2. Write NATURAL CINEMATIC PROSE (not broken tag lists). Specify exact lighting (e.g., golden volumetric rim light, soft key light, cinematic depth of field), tactile material textures (cloth folds, gleaming eyes, atmospheric dust/sparks), and mid-action body posture (leaning, pointing, turning, laughing, grasping).
3. Every image MUST be FULL-BLEED EDGE-TO-EDGE BORDERLESS artwork filling 100% of the canvas (NEVER write "film frame", "picture frame", "letterbox", "black bars", "vignette", or "9:16 frame" because that makes AI draw black borders!). Keep FULL HEAD + GENEROUS HEADROOM safely inside the view, with ZERO text, letters, logos, or speech bubbles.
4. For EVERY scene, output 5 engine-calibrated prompts for 3-BEAT CINEMATIC MICRO-CUT editing (each beat lasts only ~1.1-1.3 seconds so the video NEVER looks like a slideshow!):
   - "fluxPrompt": Beat #1 (Setup / Wide-Medium) COMPLETE borderless cinematic prose strictly <= 440 characters for Cloudflare Flux-1-Schnell. Include style, character appearance, setting, dynamic opening action, lighting, and end with "full-bleed borderless edge-to-edge, full head visible, no borders, no text".
   - "pollinationsPrompt": Richer Beat #1 borderless prose strictly <= 580 characters with deeper atmosphere and background storytelling details.
   - "beat2FluxPrompt": Beat #2 (Mid-Action Peak, ~1.2s later) COMPLETE borderless prose strictly <= 440 characters in the SAME setting with a clearly DIFFERENT dynamic pose/camera angle (leaning in, gesturing, turning, holding object) ending with "full-bleed borderless, full head visible, no borders, no text".
   - "beat3FluxPrompt": Beat #3 (Tight Emotional Reaction / Visual Payoff, ~2.4s later) COMPLETE borderless prose strictly <= 440 characters showing an expressive close-up/medium-close reaction (eyes wide, bright smile, surprise, or vivid detail) ending with "full-bleed borderless, full head visible, no borders, no text".
   - "i2vMotionPrompt": Temporal video motion choreography (<= 340 characters) obeying "${styleInfo.label}" physics—describe what moves first (eyes blinking, head turn, hand gesture, hair/clothes physics) + smooth camera movement at 24fps.

SCENES TO COMPILE:
${JSON.stringify(scenesInput, null, 2)}

REPLY ONLY VALID JSON:
{
  "scenes": [
    {
      "sceneNumber": 1,
      "shotType": "dynamic_low_angle",
      "fluxPrompt": "...",
      "pollinationsPrompt": "...",
      "beat2FluxPrompt": "...",
      "beat3FluxPrompt": "...",
      "i2vMotionPrompt": "..."
    }
  ]
}`;

  const { data, modelUsed } = await generateGeminiJsonSmart(compilerPrompt, 'Gemini Pro Art Director Compiler', { tier: 'pro' });
  return { ...(data || {}), modelUsed };
}

function mergeVisionDnaIntoPrompt(basePrompt, visionDnaLock, maxLen = 472) {
  const cleanBase = String(basePrompt || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  const cleanDna = String(visionDnaLock || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleanDna) return cleanBase.slice(0, maxLen);
  const dnaTag = `Same character: ${cleanDna.slice(0, 125)}`;
  if (cleanBase.length + dnaTag.length + 2 <= maxLen) {
    return `${cleanBase}. ${dnaTag}`;
  }
  const allowedBase = Math.max(200, maxLen - dnaTag.length - 3);
  return `${cleanBase.slice(0, allowedBase).trim()}. ${dnaTag}`.slice(0, maxLen);
}

// ============================================================================
// MESIN VISUAL GRATIS v12.1 (PEXELS VIDEO/PHOTO + CLOUDFLARE + HF ROUTER + GEMINI + OFFLINE)
// Perbaikan tuntas:
// 1. Sanitasi key otomatis (hapus spasi, kutip, prefix "Bearer ")
// 2. Perbaikan payload Cloudflare Flux-1-Schnell ({ prompt, steps }) + fallback SDXL Lightning
// 3. Migrasi endpoint Hugging Face lama (api-inference) -> router.huggingface.co/hf-inference
// 4. Filter model Gemini Image agar tidak memanggil imagen-* via generateContent
// 5. Fallback otomatis ke Pexels Photo HD, aset lokal (aset_tambahan/), & Motion Card FFmpeg
// ============================================================================
function sanitizeSecret(val) {
  return String(val || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/^Bearer\s+/i, '')
    .trim();
}

function sanitizeCloudflareAccountId(val) {
  const raw = sanitizeSecret(val);
  // Jika user tidak sengaja menempel URL dashboard Cloudflare, ekstrak 32-char hex Account ID-nya
  const hexMatch = raw.match(/\b([a-f0-9]{32})\b/i);
  return hexMatch ? hexMatch[1] : raw;
}

function formatAxiosErr(prefix, err) {
  const status = err?.response?.status;
  let detail = '';
  if (err?.response?.data) {
    if (Buffer.isBuffer(err.response.data)) {
      const b = err.response.data;
      const isBinaryImg = (b.length >= 4 && ((b[0] === 0xff && b[1] === 0xd8) || (b[0] === 0x89 && b[1] === 0x50)));
      if (isBinaryImg) {
        detail = 'Server mengembalikan banner gambar error';
      } else {
        const rawTxt = b.toString('utf8');
        detail = rawTxt.replace(/[^\x20-\x7E\u00A0-\u024F]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
      }
    } else if (typeof err.response.data === 'string') {
      detail = err.response.data.replace(/[^\x20-\x7E\u00A0-\u024F]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
    } else {
      detail = JSON.stringify(err.response.data).slice(0, 180);
    }
  }
  if (status === 402) {
    return `${prefix}: Jalur anonim butuh kredit/API key (HTTP 402).`;
  }
  if (status === 410) {
    return `${prefix}: Model sudah dihentikan penyedia (HTTP 410).`;
  }
  if (status === 429) {
    return `${prefix}: Kuota harian/per menit penuh (HTTP 429).`;
  }
  if (status === 401 || status === 403) {
    return `${prefix}: Key/Token ditolak atau izin kurang (HTTP ${status}).${detail ? ` Detail: ${detail}` : ''}`;
  }
  if (status === 400) {
    return `${prefix}: Permintaan ditolak (HTTP 400).${detail ? ` Detail: ${detail}` : ''}`;
  }
  if (err?.code === 'EAI_AGAIN' || err?.code === 'ENOTFOUND') {
    return `${prefix}: Gagal DNS/koneksi ke server (${err.code}). Cek internet/DNS (1.1.1.1 / 8.8.8.8).`;
  }
  return `${prefix}: ${err?.message || 'Gagal'}${detail ? ` (${detail})` : ''}`;
}

async function downloadPexelsVideoClip(keywords, clipDurSec, outMp4Path, sceneIndex = 0) {
  const apiKey = sanitizeSecret(process.env.PEXELS_API_KEY);
  if (!apiKey || apiKey.startsWith('isi_')) {
    throw new Error('Pexels: PEXELS_API_KEY belum diisi (daftar gratis di pexels.com/api).');
  }

  const rawWords = String(keywords || 'lifestyle education')
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const queryAttempts = [
    rawWords.slice(0, 4).join(' '),
    rawWords.slice(0, 2).join(' '),
    rawWords[0] || 'nature',
    'lifestyle'
  ].filter((q, i, arr) => q && arr.indexOf(q) === i);

  let videos = [];
  let matchedQuery = queryAttempts[0];
  for (const q of queryAttempts) {
    try {
      const resp = await axios.get(
        `https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&orientation=portrait&size=medium&per_page=8`,
        {
          headers: { Authorization: apiKey },
          timeout: 20000
        }
      );
      if (Array.isArray(resp.data?.videos) && resp.data.videos.length > 0) {
        videos = resp.data.videos;
        matchedQuery = q;
        break;
      }
    } catch (err) {
      throw new Error(formatAxiosErr('Pexels Video', err));
    }
  }

  if (videos.length === 0) {
    throw new Error(`Pexels Video: Tidak ditemukan klip untuk "${keywords}".`);
  }

  const chosenVideo = videos[sceneIndex % videos.length];
  const files = Array.isArray(chosenVideo.video_files) ? chosenVideo.video_files : [];
  const mp4Candidates = files.filter((f) => String(f.file_type || '').includes('mp4') && f.link);
  // Pilih resolusi paling dekat dengan 1280px agar tajam dan cepat diunduh
  mp4Candidates.sort((a, b) => Math.abs((a.height || 1280) - 1280) - Math.abs((b.height || 1280) - 1280));
  const bestFile = mp4Candidates[0] || files[0];
  if (!bestFile || !bestFile.link) {
    throw new Error('Pexels Video: URL file video tidak tersedia.');
  }

  const dlResp = await axios.get(bestFile.link, { responseType: 'arraybuffer', timeout: 45000 });
  const tmpRaw = outMp4Path.replace(/\.mp4$/i, '_pexels_raw.mp4');
  fs.writeFileSync(tmpRaw, Buffer.from(dlResp.data));

  try {
    await runFfmpeg([
      '-stream_loop', '-1',
      '-i', toRelPosix(tmpRaw),
      '-t', clipDurSec.toFixed(3),
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:(iw-1080)/2:(ih-1920)*0.18,fps=30,format=yuv420p',
      '-an',
      '-r', '30',
      '-video_track_timescale', '30000',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      toRelPosix(outMp4Path)
    ]);
  } finally {
    if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
  }

  return `Pexels Stock Video (${matchedQuery})`;
}

async function tryPexelsPhotoFallback(keywords, outPngPath, sceneIndex = 0) {
  const apiKey = sanitizeSecret(process.env.PEXELS_API_KEY);
  if (!apiKey || apiKey.startsWith('isi_')) {
    throw new Error('Pexels Photo: PEXELS_API_KEY belum diisi.');
  }

  const rawWords = String(keywords || 'lifestyle').replace(/[^a-zA-Z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean);
  const queryAttempts = [
    rawWords.slice(0, 3).join(' '),
    rawWords[0] || 'lifestyle',
    'lifestyle'
  ].filter((q, i, arr) => q && arr.indexOf(q) === i);

  for (const q of queryAttempts) {
    try {
      const resp = await axios.get(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&orientation=portrait&per_page=8`,
        { headers: { Authorization: apiKey }, timeout: 20000 }
      );
      const photos = Array.isArray(resp.data?.photos) ? resp.data.photos : [];
      if (photos.length === 0) continue;
      const chosen = photos[sceneIndex % photos.length];
      const imgUrl = chosen?.src?.large2x || chosen?.src?.portrait || chosen?.src?.original;
      if (!imgUrl) continue;

      const dl = await axios.get(imgUrl, { responseType: 'arraybuffer', timeout: 30000 });
      const tmpJpg = outPngPath.replace(/\.png$/i, '_px.jpg');
      fs.writeFileSync(tmpJpg, Buffer.from(dl.data));
      try {
        await runFfmpeg(['-i', toRelPosix(tmpJpg), toRelPosix(outPngPath)]);
      } finally {
        if (fs.existsSync(tmpJpg)) fs.unlinkSync(tmpJpg);
      }
      if (fs.existsSync(outPngPath) && fs.statSync(outPngPath).size > 4000) {
        return `Pexels Photo HD (${q})`;
      }
    } catch (err) {
      throw new Error(formatAxiosErr('Pexels Photo', err));
    }
  }
  throw new Error(`Pexels Photo: Tidak ditemukan foto untuk "${keywords}".`);
}

async function downloadPixabayVideoClip(keywords, clipDurSec, outMp4Path, sceneIndex = 0) {
  const apiKey = sanitizeSecret(process.env.PIXABAY_API_KEY);
  if (!apiKey || apiKey.startsWith('isi_')) {
    throw new Error('Pixabay Video: PIXABAY_API_KEY belum diisi.');
  }
  const rawWords = String(keywords || 'happy kids').replace(/[^a-zA-Z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean);
  const queryAttempts = [
    rawWords.slice(0, 3).join(' '),
    rawWords[0] || 'education',
    'happy'
  ].filter((q, i, arr) => q && arr.indexOf(q) === i);

  for (const q of queryAttempts) {
    try {
      const resp = await axios.get(
        `https://pixabay.com/api/videos/?key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(q)}&safesearch=true&per_page=8`,
        { timeout: 20000 }
      );
      const hits = Array.isArray(resp.data?.hits) ? resp.data.hits : [];
      if (hits.length === 0) continue;
      const chosen = hits[sceneIndex % hits.length];
      const vObj = chosen?.videos || {};
      const vidUrl = vObj.medium?.url || vObj.small?.url || vObj.large?.url || vObj.tiny?.url;
      if (!vidUrl) continue;

      const dlResp = await axios.get(vidUrl, { responseType: 'arraybuffer', timeout: 45000 });
      const tmpRaw = outMp4Path.replace(/\.mp4$/i, '_pixabay_raw.mp4');
      fs.writeFileSync(tmpRaw, Buffer.from(dlResp.data));
      try {
        await runFfmpeg([
          '-stream_loop', '-1',
          '-i', toRelPosix(tmpRaw),
          '-t', clipDurSec.toFixed(3),
          '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:(iw-1080)/2:(ih-1920)*0.18,fps=30,format=yuv420p',
          '-an', '-r', '30', '-video_track_timescale', '30000',
          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p',
          toRelPosix(outMp4Path)
        ]);
      } finally {
        if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
      }
      return `Pixabay Video HD (${q})`;
    } catch (err) {
      if (err?.response?.status === 429 || err?.response?.status === 400) {
        throw new Error(formatAxiosErr('Pixabay Video', err));
      }
    }
  }
  throw new Error(`Pixabay Video: Tidak ditemukan klip untuk "${keywords}".`);
}

async function tryPixabayPhotoFallback(keywords, outPngPath, sceneIndex = 0, visualStyle = 'real_engine_3d') {
  const apiKey = sanitizeSecret(process.env.PIXABAY_API_KEY);
  if (!apiKey || apiKey.startsWith('isi_')) {
    throw new Error('Pixabay Photo: PIXABAY_API_KEY belum diisi.');
  }
  const isCartoonLike = ['classic_cartoon_2d', 'anime_comic', 'flat_2d', 'storybook_2d'].includes(visualStyle);
  const imageType = isCartoonLike ? 'illustration' : 'all';
  const rawWords = String(keywords || 'education').replace(/[^a-zA-Z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean);
  const queryAttempts = [
    rawWords.slice(0, 3).join(' '),
    rawWords[0] || 'education',
    'colorful'
  ].filter((q, i, arr) => q && arr.indexOf(q) === i);

  for (const q of queryAttempts) {
    try {
      const resp = await axios.get(
        `https://pixabay.com/api/?key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(q)}&image_type=${imageType}&orientation=vertical&safesearch=true&per_page=8`,
        { timeout: 20000 }
      );
      let hits = Array.isArray(resp.data?.hits) ? resp.data.hits : [];
      if (hits.length === 0 && imageType !== 'all') {
        const resp2 = await axios.get(
          `https://pixabay.com/api/?key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(q)}&image_type=all&safesearch=true&per_page=8`,
          { timeout: 20000 }
        );
        hits = Array.isArray(resp2.data?.hits) ? resp2.data.hits : [];
      }
      if (hits.length === 0) continue;
      const chosen = hits[sceneIndex % hits.length];
      const imgUrl = chosen?.largeImageURL || chosen?.webformatURL;
      if (!imgUrl) continue;

      const dl = await axios.get(imgUrl, { responseType: 'arraybuffer', timeout: 30000 });
      const tmpJpg = outPngPath.replace(/\.png$/i, '_pix.jpg');
      fs.writeFileSync(tmpJpg, Buffer.from(dl.data));
      try {
        await runFfmpeg(['-i', toRelPosix(tmpJpg), toRelPosix(outPngPath)]);
      } finally {
        if (fs.existsSync(tmpJpg)) fs.unlinkSync(tmpJpg);
      }
      if (fs.existsSync(outPngPath) && fs.statSync(outPngPath).size > 4000) {
        return `Pixabay ${isCartoonLike ? 'Illustration' : 'Photo'} (${q})`;
      }
    } catch (err) {
      throw new Error(formatAxiosErr('Pixabay Photo', err));
    }
  }
  throw new Error(`Pixabay Photo: Tidak ditemukan gambar untuk "${keywords}".`);
}

async function tryCloudflareFluxFreeImage(fullPrompt, outPngPath, visualStyle = 'real_engine_3d', sceneSeed = null) {
  if (global.__cfCooldownUntil && Date.now() < global.__cfCooldownUntil) {
    throw new Error('Cloudflare: Sedang cooldown sementara (kuota/limit baru saja penuh).');
  }
  const accountId = sanitizeCloudflareAccountId(process.env.CLOUDFLARE_ACCOUNT_ID);
  const apiToken = sanitizeSecret(process.env.CLOUDFLARE_API_TOKEN);
  if (!accountId || !apiToken) {
    throw new Error('Cloudflare: CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN belum diisi.');
  }
  if (!/^[a-f0-9]{32}$/i.test(accountId)) {
    throw new Error('Cloudflare: Format Account ID harus 32 karakter hex (lihat di URL dash.cloudflare.com/<ACCOUNT_ID>).');
  }

  // v23: Hapus sdxl-base-1.0 (410 retired 2026-11-20), pertahankan model aktif & catat error tiap model tanpa saling timpa!
  const styleProfile = getStyleProfile(visualStyle);
  const safeCfPrompt = String(fullPrompt || '').replace(/\s+/g, ' ').trim().slice(0, 480);
  const negAnatomy = styleProfile.negativePrompt || 'cropped head, deformed face, extra fingers, text, watermark, black borders';
  // v26 Next-Gen Cloudflare Workers AI: FLUX.1-schnell -> Leonardo Lucid Origin -> SDXL-Lightning (hapus SD1.5 DreamShaper lawas!)
  const cfModels = [
    {
      model: '@cf/black-forest-labs/flux-1-schnell',
      payload: {
        prompt: safeCfPrompt,
        steps: 4
      },
      responseType: 'json'
    },
    {
      model: '@cf/leonardo/lucid-origin',
      payload: {
        prompt: safeCfPrompt,
        width: 576,
        height: 1024,
        ...(Number.isFinite(Number(sceneSeed)) ? { seed: Math.abs(Math.floor(Number(sceneSeed))) } : {})
      },
      responseType: 'json'
    },
    {
      model: '@cf/bytedance/stable-diffusion-xl-lightning',
      payload: { prompt: safeCfPrompt, negative_prompt: negAnatomy, width: 576, height: 1024, num_steps: 4 },
      responseType: 'arraybuffer'
    }
  ];

  const cfErrors = [];
  for (const cfg of cfModels) {
    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${cfg.model}`;
    try {
      const resp = await axios.post(endpoint, cfg.payload, {
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json'
        },
        responseType: cfg.responseType,
        timeout: 45000
      });

      const tmpImg = outPngPath.replace(/\.png$/i, '_cf.bin');
      if (cfg.responseType === 'json') {
        const b64 = resp.data?.result?.image;
        if (!b64) throw new Error('Respons JSON Cloudflare tidak berisi gambar.');
        fs.writeFileSync(tmpImg, Buffer.from(b64, 'base64'));
      } else {
        const buf = Buffer.from(resp.data);
        if (buf.length < 4000) throw new Error('Output gambar biner Cloudflare kosong.');
        fs.writeFileSync(tmpImg, buf);
      }

      try {
        await runFfmpeg(['-i', toRelPosix(tmpImg), toRelPosix(outPngPath)]);
      } finally {
        if (fs.existsSync(tmpImg)) fs.unlinkSync(tmpImg);
      }

      if (fs.existsSync(outPngPath) && fs.statSync(outPngPath).size > 4000) {
        return `Cloudflare AI (${cfg.model.split('/').pop()})`;
      }
    } catch (err) {
      const st = err?.response?.status;
      cfErrors.push(formatAxiosErr(`Cloudflare (${cfg.model.split('/').pop()})`, err));
      if (st === 401 || st === 403 || st === 429) {
        global.__cfCooldownUntil = Date.now() + 3 * 60 * 1000;
        break;
      }
    }
  }
  throw new Error(cfErrors.join(' | ') || 'Cloudflare Workers AI gagal menghasilkan gambar.');
}

async function tryPollinationsFreeImage(fullPrompt, outPngPath, sceneSeed = null) {
  if (global.__pol402CooldownUntil && Date.now() < global.__pol402CooldownUntil) {
    throw new Error('Pollinations: Sedang cooldown (jalur anonim butuh key/402).');
  }
  const cleanPrompt = String(fullPrompt || 'cinematic anime illustration')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 620);
  const seed = Number.isFinite(Number(sceneSeed)) ? Number(sceneSeed) : Math.floor(Math.random() * 900000) + 1000;
  const models = ['flux', 'turbo'];
  let lastErr = null;

  for (const mdl of models) {
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}?width=720&height=1280&model=${mdl}&seed=${seed}&nologo=true&enhance=true`;
    try {
      const resp = await axios.get(url, {
        responseType: 'arraybuffer',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) StudioKantorAI/23.0',
          Accept: 'image/*,*/*;q=0.8'
        },
        timeout: 25000
      });
      const buf = Buffer.from(resp.data);
      const ctype = String(resp.headers?.['content-type'] || '').toLowerCase();
      if (buf.length < 8000 || (!ctype.includes('image') && !ctype.includes('octet-stream'))) {
        throw new Error(`Respons Pollinations (${mdl}) bukan gambar valid (${buf.length} bytes).`);
      }
      const tmpRaw = outPngPath.replace(/\.png$/i, `_pol_${mdl}.bin`);
      fs.writeFileSync(tmpRaw, buf);
      try {
        await runFfmpeg(['-i', toRelPosix(tmpRaw), toRelPosix(outPngPath)]);
      } finally {
        if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
      }
      if (fs.existsSync(outPngPath) && fs.statSync(outPngPath).size > 6000) {
        return `Pollinations AI (${mdl})`;
      }
    } catch (err) {
      lastErr = new Error(formatAxiosErr(`Pollinations (${mdl})`, err));
      if (err?.response?.status === 402 || err?.response?.status === 401) {
        global.__pol402CooldownUntil = Date.now() + 15 * 60 * 1000;
        break;
      }
    }
  }
  throw lastErr || new Error('Pollinations AI gagal menghasilkan gambar.');
}

// v25 Style-Locked HF Gradio Public Image Spaces (FLUX.1-schnell / SD3.5) — anti drift gaya di tengah video!
async function tryHuggingFaceSpaceFreeImage(fullPrompt, outPngPath, sceneSeed = null, visualStyle = 'real_engine_3d') {
  let gradioMod;
  try {
    gradioMod = await import('@gradio/client');
  } catch (_) {
    throw new Error('HF Image Space: @gradio/client belum tersedia.');
  }
  const { Client } = gradioMod;
  const seed = Number.isFinite(Number(sceneSeed)) ? Math.abs(Math.floor(Number(sceneSeed))) % 2147483647 : Math.floor(Math.random() * 900000) + 1000;
  const stylePrefix = getStyleProfile(visualStyle).promptPrefix || '';
  const rawClean = String(fullPrompt || 'colorful cinematic illustration').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  const hasStyleAlready = stylePrefix && rawClean.toLowerCase().includes(stylePrefix.slice(0, 24).toLowerCase());
  const cleanPrompt = (hasStyleAlready ? rawClean : `${stylePrefix}. ${rawClean}`).slice(0, 560);
  const hfToken = pickNextHuggingFaceToken();

  if (!global.__hfImgSpaceCooldown) global.__hfImgSpaceCooldown = new Map();
  const imgSpaces = [
    'black-forest-labs/FLUX.1-schnell',
    'multimodalart/FLUX.1-merged',
    'stabilityai/stable-diffusion-3.5-large-turbo'
  ];

  let lastErr = null;
  for (const sp of imgSpaces) {
    const coolUntil = global.__hfImgSpaceCooldown.get(sp) || 0;
    if (Date.now() < coolUntil) continue;

    try {
      let client;
      try {
        client = await withTimeout(Client.connect(sp, hfToken ? { hf_token: hfToken } : undefined), 12000, `Connect ${sp}`);
      } catch (_) {
        client = await withTimeout(Client.connect(sp), 12000, `Public Connect ${sp}`);
      }

      let resData = null;
      let targetEndpoint = '/infer';
      try {
        const apiInfo = await client.view_api();
        const namedEps = Object.keys(apiInfo?.named_endpoints || {});
        if (namedEps.length > 0 && !namedEps.includes('/infer')) {
          targetEndpoint = namedEps[0];
        }
      } catch (_) {}
      const attempts = [
        { ep: targetEndpoint, payload: { prompt: cleanPrompt, seed, randomize_seed: false, width: 576, height: 1024, num_inference_steps: 4 } },
        { ep: targetEndpoint, payload: [cleanPrompt, seed, false, 576, 1024, 4] }
      ];
      for (const att of attempts) {
        try {
          const r = await safeGradioPredict(client, att.ep, att.payload, 32000, `HF Space Img ${sp}`);
          if (r && Array.isArray(r.data) && r.data.length > 0) {
            resData = r.data;
            break;
          }
        } catch (e) {
          lastErr = e;
        }
      }

      if (resData) {
        let imgUrl = null;
        for (const item of resData) {
          if (!item) continue;
          if (typeof item === 'string' && item.startsWith('http')) { imgUrl = item; break; }
          if (item?.url) { imgUrl = item.url; break; }
          if (item?.image?.url) { imgUrl = item.image.url; break; }
        }
        if (imgUrl) {
          const dl = await axios.get(imgUrl, {
            responseType: 'arraybuffer',
            headers: hfToken ? { Authorization: `Bearer ${hfToken}` } : undefined,
            timeout: 25000
          });
          const tmpRaw = outPngPath.replace(/\.png$/i, '_hfsp.bin');
          fs.writeFileSync(tmpRaw, Buffer.from(dl.data));
          try {
            await runFfmpeg(['-i', toRelPosix(tmpRaw), toRelPosix(outPngPath)]);
          } finally {
            if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
          }
          if (fs.existsSync(outPngPath) && fs.statSync(outPngPath).size > 5000) {
            return `HF Free Space (${sp.split('/').pop()})`;
          }
        }
      }
    } catch (e) {
      lastErr = e;
    }
    global.__hfImgSpaceCooldown.set(sp, Date.now() + 8 * 60 * 1000);
  }
  throw lastErr || new Error('HF Image Space gratis sedang antre.');
}

let hfTokenCursor = 0;
function getHuggingFaceTokenPool() {
  const tokens = [];
  const rawPool = String(process.env.HUGGINGFACE_API_TOKENS || '').split(/[\n,;]+/);
  const single = String(process.env.HUGGINGFACE_API_TOKEN || '').trim();
  for (const t of [...rawPool, single]) {
    const clean = sanitizeSecret(t);
    if (clean && !clean.startsWith('isi_') && !tokens.includes(clean)) {
      tokens.push(clean);
    }
  }
  return tokens;
}

function pickNextHuggingFaceToken() {
  const pool = getHuggingFaceTokenPool();
  if (pool.length === 0) return '';
  const tok = pool[hfTokenCursor % pool.length];
  hfTokenCursor = (hfTokenCursor + 1) % pool.length;
  return tok;
}

async function tryHuggingFaceFreeImage(fullPrompt, outPngPath) {
  const hfToken = pickNextHuggingFaceToken();
  if (!hfToken) {
    throw new Error('HuggingFace: HUGGINGFACE_API_TOKEN belum diisi.');
  }

  // v26 Next-Gen Hugging Face Router Image Models (hapus SDXL 1.0 lawas -> FLUX.1 & SD 3.5 Large Turbo!)
  const hfModels = [
    'black-forest-labs/FLUX.1-schnell',
    'stabilityai/stable-diffusion-3.5-large-turbo',
    'black-forest-labs/FLUX.1-dev'
  ];

  let lastErr = null;
  for (const mdl of hfModels) {
    try {
      const resp = await axios.post(
        `https://router.huggingface.co/hf-inference/models/${mdl}`,
        { inputs: fullPrompt.slice(0, 900) },
        {
          headers: {
            Authorization: `Bearer ${hfToken}`,
            Accept: 'image/png',
            'Content-Type': 'application/json'
          },
          responseType: 'arraybuffer',
          timeout: 60000
        }
      );
      const buf = Buffer.from(resp.data);
      if (buf.length < 4000) throw new Error('Gambar Hugging Face kosong/limit.');
      const tmpRaw = outPngPath.replace(/\.png$/i, '_hf.bin');
      fs.writeFileSync(tmpRaw, buf);
      try {
        await runFfmpeg(['-i', toRelPosix(tmpRaw), toRelPosix(outPngPath)]);
      } finally {
        if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
      }
      if (fs.existsSync(outPngPath) && fs.statSync(outPngPath).size > 4000) {
        return `HuggingFace Router (${mdl.split('/').pop()})`;
      }
    } catch (err) {
      lastErr = new Error(formatAxiosErr(`HuggingFace (${mdl.split('/').pop()})`, err));
      if (err?.response?.status === 401 || err?.response?.status === 403) break;
    }
  }
  throw lastErr || new Error('HuggingFace Router gagal menghasilkan gambar.');
}

async function tryGeminiFreeNativeImage(fullPrompt, outPngPath, referencePngPath = null) {
  const live = await getLiveGeminiModels(false);
  const configured = (process.env.GEMINI_IMAGE_MODEL || '').trim();
  // Hanya pilih model native multimodal Gemini Image (bukan imagen-* yang butuh endpoint predict berbayar)
  const candidates = [configured, ...(live.imageModels || []), 'gemini-nano-banana-3', 'gemini-nano-banana-2.1', 'gemini-3-pro-image', 'gemini-3.1-flash-image']
    .filter((m, idx, arr) => {
      const l = String(m || '').toLowerCase();
      return l && !l.includes('imagen') && (l.includes('image') || l.includes('nano-banana')) && arr.indexOf(m) === idx;
    });

  if (candidates.length === 0) {
    throw new Error('Gemini Image: tidak ada model gambar native aktif untuk key ini.');
  }

  const runGeminiImageOnce = async (ai) => {
    let lastErr = null;
    for (const mdl of candidates.slice(0, 2)) {
      try {
        const reqContents = (referencePngPath && fs.existsSync(referencePngPath))
          ? [
              { inlineData: { mimeType: 'image/png', data: fs.readFileSync(referencePngPath).toString('base64') } },
              `Keep the EXACT SAME main character face, hair, outfit colors, and visual style as this reference character sheet, while depicting this next continuous scene: ${fullPrompt}, vertical 9:16 portrait`
            ]
          : `${fullPrompt}, vertical 9:16 portrait`;
        const resp = await ai.models.generateContent({
          model: mdl,
          contents: reqContents,
          config: { responseModalities: ['TEXT', 'IMAGE'] }
        });
        const parts = resp?.candidates?.[0]?.content?.parts || [];
        for (const p of parts) {
          if (p.inlineData && p.inlineData.data) {
            const rawBytes = Buffer.from(p.inlineData.data, 'base64');
            const mime = String(p.inlineData.mimeType || '').toLowerCase();
            if (mime.includes('png')) {
              fs.writeFileSync(outPngPath, rawBytes);
            } else {
              const tmpImg = outPngPath.replace(/\.png$/i, '_gem.jpg');
              fs.writeFileSync(tmpImg, rawBytes);
              try {
                await runFfmpeg(['-i', toRelPosix(tmpImg), toRelPosix(outPngPath)]);
              } finally {
                if (fs.existsSync(tmpImg)) fs.unlinkSync(tmpImg);
              }
            }
            if (fs.existsSync(outPngPath) && fs.statSync(outPngPath).size > 4000) {
              return `Gemini Image (${mdl})`;
            }
          }
        }
      } catch (e) {
        lastErr = e;
        const m = String(e?.message || '').toLowerCase();
        if (m.includes('429') || m.includes('quota') || m.includes('resource_exhausted')) {
          throw e; // Langsung rotasi ke key berikutnya tanpa mengulang model lain di key yang limit
        }
      }
    }
    throw lastErr || new Error('Kuota gambar Gemini Free sedang penuh/tidak aktif.');
  };

  try {
    return await withGeminiKeyRotation(runGeminiImageOnce, 'Gemini Free Image');
  } catch (firstErr) {
    const m = String(firstErr?.message || '').toLowerCase();
    // Jika kena limit per menit (429), tunggu 14 detik lalu coba 1x lagi otomatis!
    if (m.includes('429') || m.includes('kuota') || m.includes('quota') || m.includes('rate')) {
      console.warn('[Gemini Image 429] Menunggu 14 detik lalu coba ulang otomatis...');
      await new Promise((r) => setTimeout(r, 14000));
      return await withGeminiKeyRotation(runGeminiImageOnce, 'Gemini Free Image (Retry)');
    }
    throw firstErr;
  }
}

async function generateOfflineVisualFallback(outPngPath, sceneIndex = 0, ctx = {}) {
  // Tier A: Jika user menaruh gambar sendiri di folder aset_tambahan/, pakai dulu!
  const localImages = listFilesInDir(EXTRA_ASSETS_DIR, ['.png', '.jpg', '.jpeg', '.webp']);
  if (localImages.length > 0) {
    const picked = path.join(EXTRA_ASSETS_DIR, localImages[sceneIndex % localImages.length]);
    await runFfmpeg([
      '-i', toRelPosix(picked),
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920',
      toRelPosix(outPngPath)
    ]);
    return `Aset Lokal (${localImages[sceneIndex % localImages.length]})`;
  }

  // Tier B: Jika adegan sebelumnya di proyek ini sudah menghasilkan gambar AI nyata, buat variasi framing & warna
  // dari gambar AI asli tersebut agar video tetap berupa ilustrasi nyata dan konsisten (tidak jatuh ke kartu polos)!
  if (ctx.jobDir && fs.existsSync(ctx.jobDir)) {
    const prevRealImgs = fs.readdirSync(ctx.jobDir)
      .filter((f) => /^scene_\d+\.png$/i.test(f) && path.join(ctx.jobDir, f) !== outPngPath)
      .sort()
      .reverse();
    for (const pf of prevRealImgs) {
      const fullPrev = path.join(ctx.jobDir, pf);
      if (fs.existsSync(fullPrev) && fs.statSync(fullPrev).size > 25000) {
        const flip = sceneIndex % 2 === 1 ? 'hflip,' : '';
        await runFfmpeg([
          '-i', toRelPosix(fullPrev),
          '-vf', `${flip}crop=iw*0.86:ih*0.86:iw*0.07:ih*0.05,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,eq=contrast=1.04:saturation=1.08:brightness=0.02`,
          '-frames:v', '1',
          toRelPosix(outPngPath)
        ]);
        if (fs.existsSync(outPngPath) && fs.statSync(outPngPath).size > 8000) {
          return `Continuity Reuse (${pf})`;
        }
      }
    }
  }

  // Tier C: Stylized Vibrant Motion Card (Berwarna cerah sesuai gaya & audiens + teks adegan, TIDAK PERNAH hitam blank!)
  const stylePalettes = {
    cute_3d_chibi: ['0xff6b9d', '0xf59e0b', '0x38bdf8', '0x34d399', '0xa78bfa'],
    kids_tk_sd: ['0x0284c7', '0xd97706', '0x059669', '0xdb2777', '0x7c3aed'],
    teens: ['0x1d4ed8', '0x6d28d9', '0xbe123c', '0x0f766e', '0x4338ca'],
    general_family: ['0x1e40af', '0x0f766e', '0x9a3412', '0x3730a3', '0x065f46']
  };
  const pal = stylePalettes[ctx.visualStyle] || stylePalettes[ctx.audience] || stylePalettes.kids_tk_sd;
  const bgCol = pal[sceneIndex % pal.length];
  const cardFilters = [
    'drawbox=x=0:y=0:w=1080:h=720:color=white@0.12:t=fill',
    'drawbox=x=0:y=1200:w=1080:h=720:color=black@0.22:t=fill',
    'drawbox=x=80:y=560:w=920:h=520:color=white@0.14:t=fill',
    'drawbox=x=105:y=585:w=870:h=470:color=0xfacc15@0.85:t=6'
  ];
  if (ctx.jobDir && ctx.headline) {
    const hlFile = writeTextAsset(ctx.jobDir, `sc${sceneIndex + 1}_card_hl`, String(ctx.headline).toUpperCase(), 18, 3);
    cardFilters.push(
      `drawtext=${FONT_OPT}textfile=${hlFile}:expansion=none:fontcolor=white:fontsize=56:borderw=4:bordercolor=black:line_spacing=12:x=(w-text_w)/2:y=720`
    );
  }
  await runFfmpeg([
    '-f', 'lavfi',
    '-i', `color=c=${bgCol}:s=1080x1920:d=1`,
    '-vf', cardFilters.join(','),
    '-frames:v', '1',
    toRelPosix(outPngPath)
  ]);
  return 'Stylized Motion Card (API Limit)';
}



// ============================================================================
// VISION DNA CHARACTER LOCK (v18): EKSTRAK WUJUD NYATA SCENE #1 UNTUK KUNCI SCENE 2..N
// ============================================================================
async function extractVisionDnaFromAnchor(pngPath, visualStyle = 'real_engine_3d') {
  if (process.env.ENABLE_VISION_DNA_LOCK === 'false') return '';
  if (getGeminiKeyPool().length === 0 || !fs.existsSync(pngPath)) return '';

  try {
    const imgBase64 = fs.readFileSync(pngPath).toString('base64');
    const styleInfo = getStyleProfile(visualStyle);
    const live = await getLiveGeminiModels(false);
    const preferred = (process.env.GEMINI_TEXT_MODEL || '').trim();
    const visionModels = [preferred, 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.7-flash', ...(live.textModels || []).slice(0, 2), 'gemini-3.1-flash-lite']
      .filter((m, i, a) => m && a.indexOf(m) === i);

    let dnaRes = null;
    for (const mdl of visionModels) {
      try {
        dnaRes = await withGeminiKeyRotation(async (ai) => {
          const resp = await ai.models.generateContent({
            model: mdl,
            contents: [
              { inlineData: { mimeType: 'image/png', data: imgBase64 } },
              `Analyze the main character and rendering style in this anchor frame (target style: ${styleInfo.label}). Return a ULTRA-COMPACT English visual identity lock (MAX 18 words) covering exact hair color/style, face/age, exact outfit colors, and art rendering look so future prompts match this exact character. Reply ONLY valid JSON: {"dna": "short <=18 words English visual lock"}`
            ],
            config: { responseMimeType: 'application/json' }
          });
          return extractJsonObject(resp.text);
        }, `Gemini Vision DNA Lock (${mdl})`, 25000);
        if (dnaRes?.dna) break;
      } catch (innerErr) {
        const msg = String(innerErr?.message || '').toLowerCase();
        if (!(msg.includes('404') || msg.includes('not found') || msg.includes('429') || msg.includes('quota') || msg.includes('503') || msg.includes('high demand') || msg.includes('timeout') || msg.includes('unavailable'))) break;
      }
    }

    const dna = String(dnaRes?.dna || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (dna.length >= 12) {
      console.log(`[Vision DNA Lock] Terkunci dari Scene #1: ${dna}`);
      return dna.slice(0, 140);
    }
  } catch (e) {
    console.warn('[Vision DNA Lock] dilewati:', e.message);
  }
  return '';
}

// ============================================================================
// SMART VISION CRITIC & AUTO-REWRITE (v18): CEK KUALITAS, STYLE & REWRITE PROMPT
// ============================================================================
async function verifyKeyframeWithGeminiVision(pngPath, ctx = {}) {
  if (process.env.AUTO_VISUAL_QC === 'false') return { passed: true };
  if (getGeminiKeyPool().length === 0 || !fs.existsSync(pngPath)) return { passed: true };

  try {
    const imgBase64 = fs.readFileSync(pngPath).toString('base64');
    const styleInfo = getStyleProfile(ctx.visualStyle || 'real_engine_3d');
    const audInfo = getAudienceProfile(ctx.audience || 'kids_tk_sd');
    const live = await getLiveGeminiModels(false);
    const preferred = (process.env.GEMINI_TEXT_MODEL || '').trim();
    const visionModels = [preferred, 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.7-flash', ...(live.textModels || []).slice(0, 2), 'gemini-3.1-flash-lite']
      .filter((m, i, a) => m && a.indexOf(m) === i);

    let checkRes = null;
    for (const mdl of visionModels) {
      try {
        checkRes = await withGeminiKeyRotation(async (ai) => {
          const resp = await ai.models.generateContent({
            model: mdl,
            contents: [
              {
                inlineData: {
                  mimeType: 'image/png',
                  data: imgBase64
                }
              },
              `Act as a strict Film Art Director inspecting this 9:16 frame. Expected Style: "${styleInfo.label}". Expected Audience: "${audInfo.label}". Expected Character: "${String(ctx.characterBible || '').slice(0, 140)}".
Check for defects:
(1) Cut-off or cropped main character head/face at edges.
(2) Severe anatomical deformity (melted face, extra heads/limbs) or visible garbled text/watermark.
(3) Major style mismatch (e.g., supposed to be 2D/cartoon/anime/flat2D but looks photorealistic 3D, or supposed to be cinematic 3D/realistic but looks flat/broken).
(4) Major character/outfit mismatch vs Expected Character (e.g., wrong costume like magician hat/suit/hoodie when Expected Character specifies a different outfit).
If passed is false, write a fixed cinematic English prompt (<=420 chars) in "rewrittenPrompt" that MUST start with the Expected Style and Expected Character outfit, preserving the scene ("${String(ctx.sceneAction || '').slice(0, 160)}") with medium-wide 9:16 framing, full head headroom, and no text.
Reply ONLY valid JSON: {"passed": true/false, "reason": "short reason", "rewrittenPrompt": "optional fixed prompt if passed is false"}`
            ],
            config: { responseMimeType: 'application/json' }
          });
          return extractJsonObject(resp.text);
        }, `Gemini Vision Smart Critic (${mdl})`, 25000);
        if (checkRes && typeof checkRes.passed === 'boolean') break;
      } catch (innerErr) {
        const msg = String(innerErr?.message || '').toLowerCase();
        if (!(msg.includes('404') || msg.includes('not found') || msg.includes('429') || msg.includes('quota') || msg.includes('503') || msg.includes('high demand') || msg.includes('timeout') || msg.includes('unavailable'))) break;
      }
    }

    if (checkRes && typeof checkRes.passed === 'boolean') {
      return checkRes;
    }
  } catch (e) {
    console.warn('[Gemini Vision Critic] dilewati:', e.message);
  }
  return { passed: true };
}

function formatAssTime(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const cs = Math.min(99, Math.round((safe - Math.floor(safe)) * 100));
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function escapeAssText(txt) {
  return String(txt || '')
    .replace(/\\/g, '')
    .replace(/[{}]/g, '')
    .replace(/\r?\n/g, '\\N')
    .trim();
}

function buildKaraokeWordGroups(spokenLine, audioDurSec) {
  const words = String(spokenLine || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const groups = [];
  let cur = [];
  for (const w of words) {
    const candidate = [...cur, w].join(' ');
    if (cur.length >= 3 || (cur.length >= 2 && candidate.length > 15)) {
      groups.push(cur);
      cur = [w];
    } else {
      cur.push(w);
    }
  }
  if (cur.length > 0) groups.push(cur);

  const allWords = groups.flat();
  const totalWeight = allWords.reduce((acc, w) => acc + Math.max(3, w.length), 0);
  let cursor = 0;
  return groups.map((grp) => {
    const wordTimings = grp.map((w) => {
      const dur = (Math.max(3, w.length) / totalWeight) * audioDurSec;
      const start = cursor;
      const end = cursor + dur;
      cursor = end;
      return { word: w.toUpperCase(), start, end };
    });
    return { words: wordTimings };
  });
}

function writeSceneAssOverlayFile({
  jobDir,
  sceneIndex,
  totalScenes = 1,
  sceneData,
  audioDurSec,
  clipDurSec = 4.5,
  marketLang = 'id',
  showTopTitle = false,
  showSubtitles = true
}) {
  const header = [
    '[Script Info]',
    'ScriptType: v4.00+',
    'PlayResX: 1080',
    'PlayResY: 1920',
    'ScaledBorderAndShadow: yes',
    'WrapStyle: 2',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    'Style: SubKaraoke,Arial,68,&H00FFFFFF,&H0019D6FF,&HAA0B1220,&H00000000,-1,0,0,0,100,100,1,0,3,16,0,2,60,60,560,1',
    'Style: HookTop,Arial,62,&H0019D6FF,&H00FFFFFF,&HC40B1220,&H00000000,-1,0,0,0,100,100,1,0,3,16,0,8,70,70,235,1',
    'Style: TopTitle,Arial,44,&H00FFFFFF,&H00FFFFFF,&H990B1220,&H00000000,-1,0,0,0,100,100,0,0,3,12,0,8,70,70,165,1',
    'Style: ClosingQ,Arial,52,&H00FFFFFF,&H0019D6FF,&HB80B1220,&H00000000,-1,0,0,0,100,100,0,0,3,15,0,2,70,70,770,1',
    'Style: ClosingCTA,Arial,38,&H000F172A,&H00FFFFFF,&H0019D6FF,&H0019D6FF,-1,0,0,0,100,100,1,0,3,15,0,2,75,75,470,1',
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
  ];

  const events = [];

  // 1. Kinetic Opening Hook Badge (Adegan #1, 0 - 2.95 dtk)
  if (sceneIndex === 0 && sceneData.onScreenText) {
    const hookWrapped = escapeAssText(wrapTextForVideo(sceneData.onScreenText, 18, 2));
    const hookEnd = Math.min(clipDurSec, 2.95);
    events.push(
      `Dialogue: 2,${formatAssTime(0)},${formatAssTime(hookEnd)},HookTop,,0,0,0,,{\\fad(90,240)\\fscx80\\fscy80\\t(0,160,\\fscx108\\fscy108)\\t(160,280,\\fscx100\\fscy100)}${hookWrapped}`
    );
  } else if (showTopTitle && sceneIndex > 0 && sceneData.onScreenText) {
    const titleWrapped = escapeAssText(wrapTextForVideo(sceneData.onScreenText, 24, 2));
    events.push(
      `Dialogue: 1,${formatAssTime(0)},${formatAssTime(clipDurSec)},TopTitle,,0,0,0,,{\\fad(140,140)}${titleWrapped}`
    );
  }

  // 2. Karaoke Subtitle Aktif Per Kata (Zona Aman y~1360, pill gelap kontras tinggi + sorotan emas aktif)
  if (showSubtitles && sceneData.spokenLine) {
    const groups = buildKaraokeWordGroups(sceneData.spokenLine, audioDurSec);
    for (const grp of groups) {
      const ws = grp.words;
      for (let activeIdx = 0; activeIdx < ws.length; activeIdx++) {
        const wStart = ws[activeIdx].start;
        const wEnd = ws[activeIdx].end;
        const lineText = ws.map((item, idx) => {
          const cleanW = escapeAssText(item.word);
          if (idx === activeIdx) {
            return `{\\c&H0019D6FF&\\fscx112\\fscy112}${cleanW}{\\c&H00FFFFFF&\\fscx100\\fscy100}`;
          }
          return cleanW;
        }).join(' ');
        const popTag = activeIdx === 0 ? '{\\fscx95\\fscy95\\t(0,80,\\fscx100\\fscy100)}' : '';
        events.push(
          `Dialogue: 3,${formatAssTime(wStart)},${formatAssTime(wEnd)},SubKaraoke,,0,0,0,,${popTag}${lineText}`
        );
      }
    }
  }

  // 3. Closing Interaktif (Pertanyaan Spesifik + CTA Pill di Zona Aman, muncul animasi pop!)
  if (totalScenes > 1 && sceneIndex === totalScenes - 1) {
    const specificQ = String(sceneData.closingQuestion || '').trim();
    const qStart = Math.max(0.25, audioDurSec - 2.2);
    if (specificQ) {
      const qWrapped = escapeAssText(wrapTextForVideo(specificQ.toUpperCase(), 24, 2));
      events.push(
        `Dialogue: 4,${formatAssTime(qStart)},${formatAssTime(clipDurSec)},ClosingQ,,0,0,0,,{\\fad(150,200)\\fscx88\\fscy88\\t(0,180,\\fscx105\\fscy105)\\t(180,300,\\fscx100\\fscy100)}${qWrapped}`
      );
    }
    const ctaText = marketLang === 'en' ? 'DROP YOUR ANSWER IN COMMENTS!' : 'TULIS JAWABANMU DI KOMENTAR!';
    const ctaStart = Math.max(0.3, audioDurSec - 0.35);
    events.push(
      `Dialogue: 5,${formatAssTime(ctaStart)},${formatAssTime(clipDurSec)},ClosingCTA,,0,0,0,,{\\fad(140,180)\\fscx85\\fscy85\\t(0,180,\\fscx105\\fscy105)\\t(180,280,\\fscx100\\fscy100)}${escapeAssText(ctaText)}`
    );
  }

  if (events.length === 0) return null;
  const assPath = path.join(jobDir, `sc${sceneIndex + 1}_overlay.ass`);
  fs.writeFileSync(assPath, [...header, ...events].join('\n') + '\n', 'utf8');
  return toRelPosix(assPath);
}

function buildCleanOverlayFilters({
  jobDir,
  sceneIndex,
  totalScenes = 1,
  sceneData,
  audioDurSec,
  clipDurSec = 4.5,
  marketLang = 'id',
  showTopTitle = false,
  showSubtitles = true,
  useAss = false
}) {
  const filters = [];

  // Opening Flash Pattern-Interrupt (0.18 dtk di Adegan #1 agar 3 detik pertama langsung menggigit!)
  if (sceneIndex === 0) {
    filters.push('fade=t=in:st=0:d=0.18:color=white');
  }

  // Jalur Utama v17: ASS Karaoke Subtitles + Kinetic Hook + Closing Question (Zona Aman 9:16)
  if (useAss) {
    const relAss = writeSceneAssOverlayFile({
      jobDir, sceneIndex, totalScenes, sceneData, audioDurSec, clipDurSec, marketLang, showTopTitle, showSubtitles
    });
    if (relAss) {
      const safeAssArg = relAss.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
      filters.push(`ass='${safeAssArg}'`);
    }
    return filters;
  }

  // Fallback otomatis ke drawtext Zona Aman (tanpa kotak hitam kaku, outline tebal + drop shadow)
  if (sceneIndex === 0 && sceneData.onScreenText) {
    const hookFile = writeTextAsset(jobDir, 'sc1_opening_hook', sceneData.onScreenText, 18, 2);
    filters.push(
      `drawtext=${FONT_OPT}textfile=${hookFile}:expansion=none:fontcolor=0xfacc15:fontsize=52:borderw=5:bordercolor=black:shadowx=3:shadowy=3:shadowcolor=black@0.85:line_spacing=8:x=(w-text_w)/2:y=245:enable='between(t,0,2.80)'`
    );
  } else if (showTopTitle && sceneIndex > 0 && sceneData.onScreenText) {
    const headTxt = writeTextAsset(jobDir, `sc${sceneIndex + 1}_head`, sceneData.onScreenText, 24, 2);
    filters.push(
      `drawtext=${FONT_OPT}textfile=${headTxt}:expansion=none:fontcolor=white:fontsize=38:borderw=4:bordercolor=black:shadowx=2:shadowy=2:line_spacing=6:x=(w-text_w)/2:y=165`
    );
  }

  if (showSubtitles) {
    const subChunks = buildSubtitleChunksForScene(sceneData.spokenLine, audioDurSec);
    for (let idx = 0; idx < subChunks.length; idx++) {
      const ch = subChunks[idx];
      const subFile = writeTextAsset(jobDir, `sc${sceneIndex + 1}_sub_${idx + 1}`, ch.text, 16, 2);
      filters.push(
        `drawtext=${FONT_OPT}textfile=${subFile}:expansion=none:fontcolor=white:fontsize=54:borderw=6:bordercolor=black:shadowx=3:shadowy=4:shadowcolor=black@0.85:line_spacing=10:x=(w-text_w)/2:y=1240:enable='between(t,${ch.start},${ch.end})'`
      );
    }
  }

  if (totalScenes > 1 && sceneIndex === totalScenes - 1) {
    const specificQ = String(sceneData.closingQuestion || '').trim();
    if (specificQ) {
      const qFile = writeTextAsset(jobDir, `sc${sceneIndex + 1}_closing_q`, specificQ.toUpperCase(), 24, 2);
      const qStart = Math.max(0.25, audioDurSec - 2.1).toFixed(2);
      filters.push(
        `drawtext=${FONT_OPT}textfile=${qFile}:expansion=none:fontcolor=0xfacc15:fontsize=44:borderw=5:bordercolor=black:shadowx=3:shadowy=3:line_spacing=8:x=(w-text_w)/2:y=1040:enable='gte(t,${qStart})'`
      );
    }
    const ctaText = marketLang === 'en' ? 'DROP YOUR ANSWER IN COMMENTS' : 'TULIS JAWABANMU DI KOMENTAR';
    const ctaFile = writeTextAsset(jobDir, `sc${sceneIndex + 1}_closing_cta`, ctaText, 30, 1);
    const ctaStart = Math.max(0.3, audioDurSec - 0.25).toFixed(2);
    filters.push(
      `drawtext=${FONT_OPT}textfile=${ctaFile}:expansion=none:fontcolor=0x0f172a:fontsize=34:box=1:boxcolor=0xfacc15@0.95:boxborderw=14:x=(w-text_w)/2:y=1380:enable='gte(t,${ctaStart})'`
    );
  }

  return filters;
}

async function applySceneOverlaysToVideo({
  jobDir,
  sceneIndex,
  totalScenes = 1,
  sceneData,
  inputVideoPath,
  audioDurSec,
  clipDurSec,
  outMp4Path,
  marketLang = 'id',
  showTopTitle = false,
  showSubtitles = true
}) {
  const canUseAss = process.env.USE_ASS_KARAOKE !== 'false' && (await checkFfmpegAssSupport());
  const runOverlayPass = async (useAssFlag) => {
    const filters = buildCleanOverlayFilters({
      jobDir, sceneIndex, totalScenes, sceneData, audioDurSec, clipDurSec, marketLang, showTopTitle, showSubtitles, useAss: useAssFlag
    });
    const ffArgs = ['-i', toRelPosix(inputVideoPath)];
    if (filters.length > 0) ffArgs.push('-vf', filters.join(','));
    ffArgs.push(
      '-t', clipDurSec.toFixed(3),
      '-r', '30',
      '-video_track_timescale', '30000',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '21',
      '-pix_fmt', 'yuv420p',
      toRelPosix(outMp4Path)
    );
    await runFfmpeg(ffArgs);
  };

  if (canUseAss) {
    try {
      await runOverlayPass(true);
      return;
    } catch (assErr) {
      console.warn('[ASS Overlay Fallback ke drawtext]:', assErr.message.slice(0, 140));
    }
  }
  await runOverlayPass(false);
}

async function normalizeMotionVideoToVertical(rawVideoPath, clipDurSec, outMp4Path) {
  const rawDur = Math.max(0.8, await getMediaDurationSec(rawVideoPath));
  if (rawDur >= clipDurSec - 0.1) {
    await runFfmpeg([
      '-i', toRelPosix(rawVideoPath),
      '-t', clipDurSec.toFixed(3),
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:(iw-1080)/2:(ih-1920)*0.18,fps=30,format=yuv420p',
      '-an',
      '-r', '30',
      '-video_track_timescale', '30000',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      toRelPosix(outMp4Path)
    ]);
    return;
  }

  // v16: HAPUS PING-PONG (REVERSE)! Gunakan forward cinematic slow-motion halus (maks 1.65x)
  // + tpad clone ringan di ujung jika masih kurang agar gerakan karakter SELALU maju natural seperti film/anime asli.
  const slowFactor = Math.min(1.65, Math.max(1.0, clipDurSec / rawDur));
  const stretchedDur = rawDur * slowFactor;
  const padSec = Math.max(0, clipDurSec - stretchedDur + 0.15);
  const padFilter = padSec > 0.05 ? `,tpad=stop_mode=clone:stop_duration=${padSec.toFixed(2)}` : '';

  await runFfmpeg([
    '-i', toRelPosix(rawVideoPath),
    '-t', clipDurSec.toFixed(3),
    '-vf', `setpts=${slowFactor.toFixed(3)}*PTS,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:(iw-1080)/2:(ih-1920)*0.18,fps=30${padFilter},format=yuv420p`,
    '-an',
    '-r', '30',
    '-video_track_timescale', '30000',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    toRelPosix(outMp4Path)
  ]);
}

async function tryDirectHfRouterVideo(keyframePngPath, finalMotionPrompt, clipDurSec, outMp4Path) {
  const hfToken = pickNextHuggingFaceToken();
  if (!hfToken) throw new Error('HF Token belum diisi.');

  const imgB64 = fs.readFileSync(keyframePngPath).toString('base64');
  // v26 Next-Gen Direct Video Models (Wan 2.2 & LTX-2 — hapus Wan 2.1 & LTX 0.9 lawas!)
  const routerModels = [
    { model: 'Wan-AI/Wan2.2-TI2V-5B', payload: { inputs: imgB64, parameters: { prompt: finalMotionPrompt } } },
    { model: 'Wan-AI/Wan2.2-I2V-A14B', payload: { inputs: imgB64, parameters: { prompt: finalMotionPrompt } } },
    { model: 'Lightricks/LTX-2', payload: { inputs: imgB64, parameters: { prompt: finalMotionPrompt } } }
  ];

  let lastErr = null;
  for (const item of routerModels) {
    try {
      const resp = await axios.post(
        `https://router.huggingface.co/hf-inference/models/${item.model}`,
        item.payload,
        {
          headers: {
            Authorization: `Bearer ${hfToken}`,
            Accept: 'video/mp4',
            'Content-Type': 'application/json'
          },
          responseType: 'arraybuffer',
          timeout: 90000
        }
      );
      const buf = Buffer.from(resp.data);
      const ctype = String(resp.headers?.['content-type'] || '').toLowerCase();
      if (buf.length > 15000 && (ctype.includes('video') || ctype.includes('octet-stream'))) {
        const tmpRaw = outMp4Path.replace(/\.mp4$/i, '_router_vid.mp4');
        fs.writeFileSync(tmpRaw, buf);
        try {
          await normalizeMotionVideoToVertical(tmpRaw, clipDurSec, outMp4Path);
        } finally {
          if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
        }
        return `HF Router Direct I2V (${item.model.split('/').pop()})`;
      }
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('HF Router Direct Video belum tersedia untuk model ini.');
}

async function tryFalAiVideo(keyframePngPath, finalMotionPrompt, clipDurSec, outMp4Path) {
  const falKey = sanitizeSecret(process.env.FAL_KEY || '');
  if (!falKey) throw new Error('FAL_KEY belum diisi.');
  const model = (process.env.FAL_VIDEO_MODEL || 'fal-ai/wan/v2.2-a14b/image-to-video').trim();
  const imgB64 = fs.readFileSync(keyframePngPath).toString('base64');
  const dataUri = `data:image/png;base64,${imgB64}`;
  const headers = { Authorization: `Key ${falKey}`, 'Content-Type': 'application/json' };

  const submitRes = await axios.post(
    `https://queue.fal.run/${model}`,
    {
      image_url: dataUri,
      prompt: finalMotionPrompt,
      aspect_ratio: '9:16',
      duration: clipDurSec > 4.2 ? '5' : '5'
    },
    { headers, timeout: 30000 }
  );
  const statusUrl = submitRes.data?.status_url;
  const responseUrl = submitRes.data?.response_url;
  if (!statusUrl || !responseUrl) throw new Error('fal.ai tidak mengembalikan URL antrean.');

  let videoUrl = '';
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2500));
    const st = await axios.get(statusUrl, { headers, timeout: 15000 });
    const status = String(st.data?.status || '').toUpperCase();
    if (status === 'COMPLETED') {
      const done = await axios.get(responseUrl, { headers, timeout: 20000 });
      videoUrl = done.data?.video?.url || done.data?.output?.url || '';
      break;
    }
    if (status === 'FAILED' || status === 'CANCELLED') {
      throw new Error(`fal.ai gagal (${status})`);
    }
  }
  if (!videoUrl) throw new Error('fal.ai timeout atau URL video kosong.');

  const dl = await axios.get(videoUrl, { responseType: 'arraybuffer', timeout: 45000 });
  const tmpRaw = outMp4Path.replace(/\.mp4$/i, '_fal_raw.mp4');
  fs.writeFileSync(tmpRaw, Buffer.from(dl.data));
  try {
    await normalizeMotionVideoToVertical(tmpRaw, clipDurSec, outMp4Path);
  } finally {
    if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
  }
  return `fal.ai (${model.split('/').slice(-2).join('/')})`;
}

async function tryReplicateVideo(keyframePngPath, finalMotionPrompt, clipDurSec, outMp4Path) {
  const repTok = sanitizeSecret(process.env.REPLICATE_API_TOKEN || '');
  if (!repTok) throw new Error('REPLICATE_API_TOKEN belum diisi.');
  const model = (process.env.REPLICATE_VIDEO_MODEL || 'wavespeedai/wan-2.1-i2v-480p').trim();
  const imgB64 = fs.readFileSync(keyframePngPath).toString('base64');
  const dataUri = `data:image/png;base64,${imgB64}`;
  const headers = { Authorization: `Bearer ${repTok}`, 'Content-Type': 'application/json' };

  const pred = await axios.post(
    `https://api.replicate.com/v1/models/${model}/predictions`,
    { input: { image: dataUri, prompt: finalMotionPrompt } },
    { headers, timeout: 30000 }
  );
  const pollUrl = pred.data?.urls?.get;
  if (!pollUrl) throw new Error('Replicate tidak mengembalikan URL prediksi.');

  let videoUrl = '';
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2500));
    const st = await axios.get(pollUrl, { headers, timeout: 15000 });
    if (st.data?.status === 'succeeded') {
      const out = st.data?.output;
      videoUrl = Array.isArray(out) ? out[0] : (typeof out === 'string' ? out : out?.url || '');
      break;
    }
    if (st.data?.status === 'failed' || st.data?.status === 'canceled') {
      throw new Error(`Replicate gagal: ${st.data?.error || st.data?.status}`);
    }
  }
  if (!videoUrl) throw new Error('Replicate timeout atau URL video kosong.');

  const dl = await axios.get(videoUrl, { responseType: 'arraybuffer', timeout: 45000 });
  const tmpRaw = outMp4Path.replace(/\.mp4$/i, '_rep_raw.mp4');
  fs.writeFileSync(tmpRaw, Buffer.from(dl.data));
  try {
    await normalizeMotionVideoToVertical(tmpRaw, clipDurSec, outMp4Path);
  } finally {
    if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
  }
  return `Replicate (${model.split('/').pop()})`;
}

async function animateKeyframeWithFreeAI(keyframePngPath, motionPrompt, visualStyle, clipDurSec, outMp4Path, sceneSeed = null, audioPath = null) {
  const hfToken = pickNextHuggingFaceToken();
  const spaceId = (process.env.HF_VIDEO_SPACE || 'zerogpu-aoti/wan2-2-fp8da-aoti-faster').trim();
  const colabUrl = (process.env.COLAB_VIDEO_API_URL || '').trim().replace(/\/$/, '');
  const seed = Number.isFinite(Number(sceneSeed)) ? Number(sceneSeed) : Math.floor(Math.random() * 100000);

  const styleProfile = getStyleProfile(visualStyle);
  const styleMotionBoost = styleProfile.motionPhysics;
  const finalMotionPrompt = `${motionPrompt || styleMotionBoost}. ${styleMotionBoost}`.slice(0, 680);

  // Jalur 0 (Prioritas Tertinggi — Instan Tanpa Antrean & Tanpa GPU Lokal): fal.ai / Replicate Cloud Video API
  if (sanitizeSecret(process.env.FAL_KEY || '')) {
    try {
      return await tryFalAiVideo(keyframePngPath, finalMotionPrompt, clipDurSec, outMp4Path);
    } catch (falErr) {
      console.warn('[fal.ai I2V] beralih ke jalur berikutnya:', falErr.message);
    }
  }
  if (sanitizeSecret(process.env.REPLICATE_API_TOKEN || '')) {
    try {
      return await tryReplicateVideo(keyframePngPath, finalMotionPrompt, clipDurSec, outMp4Path);
    } catch (repErr) {
      console.warn('[Replicate I2V] beralih ke jalur berikutnya:', repErr.message);
    }
  }

  // Jalur 1 (Opsional bila diisi): Tunnel GPU eksternal
  if (colabUrl) {
    try {
      const imgB64 = fs.readFileSync(keyframePngPath).toString('base64');
      const resp = await axios.post(
        `${colabUrl}/generate-i2v`,
        {
          image_base64: imgB64,
          prompt: finalMotionPrompt,
          style: visualStyle,
          seed,
          duration: Math.min(5, Math.max(2, Math.ceil(clipDurSec)))
        },
        { responseType: 'arraybuffer', timeout: 240000 }
      );
      const tmpRaw = outMp4Path.replace(/\.mp4$/i, '_colab_raw.mp4');
      fs.writeFileSync(tmpRaw, Buffer.from(resp.data));
      try {
        await normalizeMotionVideoToVertical(tmpRaw, clipDurSec, outMp4Path);
      } finally {
        if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
      }
      return 'External GPU Tunnel (I2V)';
    } catch (extErr) {
      console.warn('[External GPU Tunnel] dilewati, lanjut otomatis ke cloud gratis:', extErr.message);
    }
  }

  // Jalur 2 (Otomatis Tanpa Antrean): Hugging Face Router Direct Video Inference
  try {
    return await tryDirectHfRouterVideo(keyframePngPath, finalMotionPrompt, clipDurSec, outMp4Path);
  } catch (_) {}

  // Jalur 3 (Otomatis Dengan Token HF Dafa): Pool Multi-Space ZeroGPU + Dynamic API Introspection
  let gradioMod;
  try {
    gradioMod = await import('@gradio/client');
  } catch (e) {
    throw new Error('Paket @gradio/client belum terpasang. Jalankan "npm install" di folder proyek lalu restart studio.');
  }

  const { Client, handle_file } = gradioMod;
  const durInt = Math.min(5, Math.max(2, Math.round(clipDurSec)));
  const negPrompt = styleProfile.negativePrompt || 'static image, frozen frame, slideshow, cropped head, blurry, distorted face, extra limbs, low quality, watermark, text';

  // v20 Smart ZeroGPU Router: cek status RUNNING (cache 5 mnt) & cooldown 10 mnt untuk Space yang error/antre!
  if (!global.__hfSpaceHealth) global.__hfSpaceHealth = new Map();
  if (!global.__hfSpaceCooldown) global.__hfSpaceCooldown = new Map();

  async function isSpaceHealthyRunning(spName, tok) {
    const coolUntil = global.__hfSpaceCooldown.get(spName) || 0;
    if (Date.now() < coolUntil) return false;
    const cached = global.__hfSpaceHealth.get(spName);
    if (cached && Date.now() - cached.checkedAt < 300000) return cached.running;
    try {
      const r = await axios.get(`https://huggingface.co/api/spaces/${spName}`, {
        headers: tok ? { Authorization: `Bearer ${tok}` } : undefined,
        timeout: 8000
      });
      const stage = String(r.data?.runtime?.stage || '').toUpperCase();
      const running = stage === 'RUNNING';
      global.__hfSpaceHealth.set(spName, { running, checkedAt: Date.now() });
      return running;
    } catch (_) {
      global.__hfSpaceHealth.set(spName, { running: false, checkedAt: Date.now() });
      return false;
    }
  }

  // v26 Next-Gen ZeroGPU I2V Pool: Wan 2.2 (6-Step AOT FP8 & 5B/14B) + LTX-2.5 Audio-Driven (ZERO Wan 2.1 / LTX 0.9 lawas!)
  const candidateSpaces = [
    spaceId,
    'zerogpu-aoti/wan2-2-fp8da-aoti-faster',
    'Lightricks/ltx-2-distilled',
    'Lightricks/LTX-2',
    'Wan-AI/Wan2.2-TI2V-5B',
    'Wan-AI/Wan2.2-I2V-A14B'
  ].filter((s, idx, arr) => {
    const l = String(s || '').toLowerCase();
    return s && !l.includes('wan2.1') && !l.includes('wan2-1') && !l.includes('wan-2-1') && !l.includes('ltx-video-distilled') && arr.indexOf(s) === idx;
  });

  const tokenPool = getHuggingFaceTokenPool();
  const tokenAttempts = tokenPool.length > 0 ? [...tokenPool, ''] : [''];

  let result = null;
  let usedSpace = spaceId;
  let lastErr = null;

  for (const sp of candidateSpaces) {
    const alive = await isSpaceHealthyRunning(sp, hfToken);
    if (!alive) {
      continue;
    }
    let spaceSucceeded = false;
    let winningToken = hfToken;
    for (const activeTok of tokenAttempts) {
      try {
        const client = await withTimeout(
          Client.connect(sp, activeTok ? { hf_token: activeTok } : undefined),
          14000,
          `Connect ${sp}`
        );

      // Introspect API endpoints dynamically if available
      const dynamicAttempts = [];
      try {
        const apiInfo = await client.view_api();
        const named = apiInfo?.named_endpoints || {};
        for (const [epName, epSpec] of Object.entries(named)) {
          const params = Array.isArray(epSpec?.parameters) ? epSpec.parameters : [];
          const hasImageParam = params.some((p) => String(p.python_type?.type || p.component || '').toLowerCase().includes('image') || String(p.parameter_name || '').toLowerCase().includes('image'));
          if (!hasImageParam) continue;
          const payloadObj = {};
          const isFastAotSpace = sp.toLowerCase().includes('aoti') || sp.toLowerCase().includes('faster') || sp.toLowerCase().includes('distilled');
          for (const p of params) {
            const pName = p.parameter_name;
            const pLower = String(pName || '').toLowerCase();
            const pComp = String(p.component || '').toLowerCase();
            if (pComp.includes('image') || pLower.includes('image')) {
              payloadObj[pName] = handle_file(keyframePngPath);
            } else if ((pComp.includes('audio') || pLower.includes('audio')) && audioPath && fs.existsSync(audioPath)) {
              payloadObj[pName] = handle_file(audioPath);
            } else if (pLower.includes('neg')) {
              payloadObj[pName] = negPrompt;
            } else if (pLower.includes('prompt')) {
              payloadObj[pName] = finalMotionPrompt;
            } else if (pLower.includes('step') && isFastAotSpace) {
              payloadObj[pName] = sp.toLowerCase().includes('aoti') ? 6 : 8;
            } else if (pLower.includes('duration')) {
              payloadObj[pName] = durInt;
            } else if (pLower.includes('height')) {
              payloadObj[pName] = 768;
            } else if (pLower.includes('width')) {
              payloadObj[pName] = 448;
            } else if (pLower.includes('seed') && !pLower.includes('random')) {
              payloadObj[pName] = seed;
            } else if (pLower.includes('random')) {
              payloadObj[pName] = false;
            } else if (p.parameter_has_default) {
              payloadObj[pName] = p.parameter_default;
            }
          }
          dynamicAttempts.push({ endpoint: epName, payload: payloadObj });
        }
      } catch (_) {}

      const fallbackAttempts = [];
      if (dynamicAttempts.length === 0) {
        fallbackAttempts.push(
          {
            endpoint: '/image_to_video',
            payload: {
              input_image_filepath: handle_file(keyframePngPath),
              prompt: finalMotionPrompt,
              negative_prompt: negPrompt,
              duration_ui: durInt,
              height_ui: 768,
              width_ui: 448,
              seed_ui: seed,
              randomize_seed: false
            }
          },
          {
            endpoint: '/generate_video',
            payload: [
              handle_file(keyframePngPath),
              finalMotionPrompt,
              negPrompt,
              durInt,
              seed
            ]
          }
        );
      }
      const attempts = [...dynamicAttempts, ...fallbackAttempts];

        for (const att of attempts.slice(0, 4)) {
          try {
            const r = await safeGradioPredict(client, att.endpoint, att.payload, 55000, `I2V Predict ${sp}`);
            if (r && Array.isArray(r.data) && r.data.length > 0) {
              result = r;
              usedSpace = sp;
              winningToken = activeTok;
              spaceSucceeded = true;
              break;
            }
          } catch (e) {
            lastErr = e;
          }
        }
        if (spaceSucceeded) break;
      } catch (connErr) {
        lastErr = connErr;
      }
    }
    if (result) break;
    global.__hfSpaceCooldown.set(sp, Date.now() + 10 * 60 * 1000);
  }

  if (!result || !Array.isArray(result.data)) {
    throw new Error(`Cloud I2V sedang padat (${lastErr?.message || 'antrean sementara'}), otomatis beralih ke Cinema Handheld Motion.`);
  }

  // Ekstrak URL video dari struktur respons Gradio
  let videoUrl = null;
  for (const item of result.data) {
    if (!item) continue;
    if (typeof item === 'string' && item.startsWith('http')) { videoUrl = item; break; }
    if (item?.video?.url) { videoUrl = item.video.url; break; }
    if (item?.url) { videoUrl = item.url; break; }
  }
  if (!videoUrl) {
    throw new Error(`HF Space (${usedSpace}) tidak mengembalikan URL video MP4.`);
  }

  const dl = await axios.get(videoUrl, {
    responseType: 'arraybuffer',
    headers: winningToken ? { Authorization: `Bearer ${winningToken}` } : undefined,
    timeout: 90000
  });
  const tmpRaw = outMp4Path.replace(/\.mp4$/i, '_i2v_raw.mp4');
  fs.writeFileSync(tmpRaw, Buffer.from(dl.data));
  try {
    await normalizeMotionVideoToVertical(tmpRaw, clipDurSec, outMp4Path);
  } finally {
    if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
  }
  return `Cloud ZeroGPU I2V (${usedSpace.split('/').pop()})`;
}

async function generateFreeSceneVisual({
  jobDir,
  sceneIndex,
  totalScenes,
  episodeBadgeText,
  sceneData,
  visualStyle,
  audience = 'kids_tk_sd',
  characterBible,
  worldAnchor = '',
  visionDnaLock = '',
  audioDurSec,
  clipDurSec,
  outMp4Path,
  outPngPath,
  marketLang = 'id',
  referencePngPath = null,
  sceneSeed = null,
  showTopTitle = false,
  showSubtitles = true,
  enableTwoBeat = true,
  enableThreeBeat = true,
  enableCinemaGrade = true,
  motionMode = 'HERO_I2V_3BEAT',
  audioPath = null
}) {
  const sourceMode = (process.env.VISUAL_SOURCE_MODE || 'AI_ANIMATION_I2V').toUpperCase();
  const rawCfBase = (sceneData?.fluxPrompt && sceneData.fluxPrompt.length > 35)
    ? sceneData.fluxPrompt
    : buildSmartVisualPrompt({ visualStyle, audience, characterBible, worldAnchor, sceneData, maxLen: 472, widerFraming: false });
  const rawFullBase = (sceneData?.pollinationsPrompt && sceneData.pollinationsPrompt.length > 35)
    ? sceneData.pollinationsPrompt
    : buildSmartVisualPrompt({ visualStyle, audience, characterBible, worldAnchor, sceneData, maxLen: 610, widerFraming: false });
  const cfPrompt = sceneIndex > 0 && visionDnaLock
    ? mergeVisionDnaIntoPrompt(rawCfBase, visionDnaLock, 472)
    : rawCfBase.slice(0, 472);
  const fullPrompt = sceneIndex > 0 && visionDnaLock
    ? mergeVisionDnaIntoPrompt(rawFullBase, visionDnaLock, 610)
    : rawFullBase.slice(0, 610);
  const keywords = sceneData.videoKeywords || sceneData.visualPrompt || sceneData.spokenLine;
  // v23 Never-Stop: default selalu siap fallback (Aset Lokal -> Continuity Reuse -> Stylized Card) agar render TIDAK PERNAH macet error!
  const allowOffline = process.env.ALLOW_OFFLINE_VISUAL_FALLBACK !== 'false';

  const reasons = [];

  // 1. Utamakan Video HD Gratis Pexels (atau klip lokal .mp4 di aset_tambahan/)
  if (sourceMode === 'AUTO_FREE_VIDEO_FIRST' || sourceMode === 'PEXELS_VIDEO_ONLY') {
    try {
      const stockClip = path.join(jobDir, `stock_base_${sceneIndex + 1}.mp4`);
      let engineLabel = '';
      try {
        engineLabel = await downloadPexelsVideoClip(keywords, clipDurSec, stockClip, sceneIndex);
      } catch (pxErr) {
        engineLabel = await downloadPixabayVideoClip(keywords, clipDurSec, stockClip, sceneIndex);
      }

      await applySceneOverlaysToVideo({
        jobDir,
        sceneIndex,
        totalScenes,
        sceneData,
        inputVideoPath: stockClip,
        audioDurSec,
        clipDurSec,
        outMp4Path,
        marketLang,
        showTopTitle,
        showSubtitles
      });
      if (fs.existsSync(stockClip)) fs.unlinkSync(stockClip);
      return { engine: engineLabel, usedStockVideo: true };
    } catch (e) {
      reasons.push(e.message);
      if (sourceMode === 'PEXELS_VIDEO_ONLY' && !allowOffline) {
        throw new Error(`Mode Stock Video gagal: ${e.message}`);
      }
    }
  }

  // 2. Urutan provider gambar AI gratis v26 (Cloudflare -> HF Free Space -> Gemini Image -> HF Router -> Pexels -> Pixabay)
  let imgProviders = [
    () => tryCloudflareFluxFreeImage(cfPrompt, outPngPath, visualStyle, sceneSeed),
    () => tryHuggingFaceSpaceFreeImage(fullPrompt, outPngPath, sceneSeed, visualStyle),
    () => tryGeminiFreeNativeImage(fullPrompt, outPngPath, referencePngPath),
    () => tryHuggingFaceFreeImage(fullPrompt, outPngPath),
    () => tryPexelsPhotoFallback(keywords, outPngPath, sceneIndex),
    () => tryPixabayPhotoFallback(keywords, outPngPath, sceneIndex, visualStyle)
  ];

  const allowStockPhoto = visualStyle === 'cinematic_real';
  const continuityReuseFallback = async () => {
    if (referencePngPath && fs.existsSync(referencePngPath)) {
      fs.copyFileSync(referencePngPath, outPngPath);
      return 'Continuity Reuse (Konsisten Karakter)';
    }
    return null;
  };
  if (sourceMode === 'GEMINI_IMAGE_FREE') {
    imgProviders = [
      () => tryGeminiFreeNativeImage(fullPrompt, outPngPath, referencePngPath),
      () => tryPollinationsFreeImage(fullPrompt, outPngPath, sceneSeed),
      () => tryHuggingFaceSpaceFreeImage(fullPrompt, outPngPath, sceneSeed, visualStyle),
      () => tryCloudflareFluxFreeImage(cfPrompt, outPngPath, visualStyle, sceneSeed),
      () => tryHuggingFaceFreeImage(fullPrompt, outPngPath),
      ...(allowStockPhoto ? [() => tryPexelsPhotoFallback(keywords, outPngPath, sceneIndex), () => tryPixabayPhotoFallback(keywords, outPngPath, sceneIndex, visualStyle)] : [continuityReuseFallback])
    ];
  } else if (sourceMode === 'CLOUDFLARE_FLUX_FREE') {
    imgProviders = [
      () => tryCloudflareFluxFreeImage(cfPrompt, outPngPath, visualStyle, sceneSeed),
      () => tryPollinationsFreeImage(fullPrompt, outPngPath, sceneSeed),
      () => tryHuggingFaceSpaceFreeImage(fullPrompt, outPngPath, sceneSeed, visualStyle),
      () => tryGeminiFreeNativeImage(fullPrompt, outPngPath, referencePngPath),
      () => tryHuggingFaceFreeImage(fullPrompt, outPngPath),
      ...(allowStockPhoto ? [() => tryPexelsPhotoFallback(keywords, outPngPath, sceneIndex), () => tryPixabayPhotoFallback(keywords, outPngPath, sceneIndex, visualStyle)] : [continuityReuseFallback])
    ];
  } else if (sourceMode === 'AI_ANIMATION_I2V') {
    imgProviders = [
      () => tryCloudflareFluxFreeImage(cfPrompt, outPngPath, visualStyle, sceneSeed),
      () => tryPollinationsFreeImage(fullPrompt, outPngPath, sceneSeed),
      () => tryHuggingFaceSpaceFreeImage(fullPrompt, outPngPath, sceneSeed, visualStyle),
      () => tryGeminiFreeNativeImage(fullPrompt, outPngPath, referencePngPath),
      () => tryHuggingFaceFreeImage(fullPrompt, outPngPath),
      ...(allowStockPhoto ? [() => tryPexelsPhotoFallback(keywords, outPngPath, sceneIndex), () => tryPixabayPhotoFallback(keywords, outPngPath, sceneIndex, visualStyle)] : [continuityReuseFallback])
    ];
  } else if (sourceMode === 'PEXELS_VIDEO_ONLY') {
    imgProviders = [
      () => tryPexelsPhotoFallback(keywords, outPngPath, sceneIndex),
      () => tryPixabayPhotoFallback(keywords, outPngPath, sceneIndex, visualStyle),
      () => tryHuggingFaceSpaceFreeImage(fullPrompt, outPngPath, sceneSeed, visualStyle)
    ];
  }

  let imgEngine = null;
  for (const fn of imgProviders) {
    try {
      imgEngine = await fn();
      if (imgEngine && fs.existsSync(outPngPath)) break;
    } catch (e) {
      reasons.push(e.message);
    }
  }

  // 3. Jaring Pengaman Terakhir: Klip Video Lokal / Gambar Lokal (aset_tambahan/) atau Mode Offline (hanya jika diaktifkan manual)
  if ((!imgEngine || !fs.existsSync(outPngPath)) && allowOffline) {
    console.warn('[Visual Fallback] Semua API visual gagal/limit, beralih ke visual lokal/offline:', reasons.join(' | '));
    const localVideos = listFilesInDir(EXTRA_ASSETS_DIR, VIDEO_EXTS);
    if (localVideos.length > 0) {
      const pickedVid = path.join(EXTRA_ASSETS_DIR, localVideos[sceneIndex % localVideos.length]);
      const localBase = path.join(jobDir, `local_base_${sceneIndex + 1}.mp4`);
      try {
        await runFfmpeg([
          '-stream_loop', '-1',
          '-i', toRelPosix(pickedVid),
          '-t', clipDurSec.toFixed(3),
          '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p',
          '-an', '-r', '30', '-video_track_timescale', '30000',
          '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
          toRelPosix(localBase)
        ]);
        await applySceneOverlaysToVideo({
          jobDir,
          sceneIndex,
          totalScenes,
          sceneData,
          inputVideoPath: localBase,
          audioDurSec,
          clipDurSec,
          outMp4Path,
          marketLang,
          showTopTitle,
          showSubtitles
        });
        if (fs.existsSync(localBase)) fs.unlinkSync(localBase);
        return { engine: `Klip Lokal (${localVideos[sceneIndex % localVideos.length]})`, usedStockVideo: true };
      } catch (locErr) {
        if (fs.existsSync(localBase)) fs.unlinkSync(localBase);
        console.warn('[Local Video Fallback] gagal, lanjut ke gambar/Motion Card:', locErr.message);
      }
    }
    imgEngine = await generateOfflineVisualFallback(outPngPath, sceneIndex, { jobDir, visualStyle, audience, headline: sceneData.onScreenText || sceneData.sectionLabel || sceneData.spokenLine });
  }

  if (!imgEngine || !fs.existsSync(outPngPath)) {
    throw new Error(
      'Semua sumber visual gratis gagal:\n- ' +
      reasons.join('\n- ') +
      '\n\nSolusi Cepat: Klik [Tes Koneksi Visual] di menu Pengaturan untuk melihat detail penyebab tiap kunci API, atau aktifkan Fallback Offline.'
    );
  }

  // Smart Vision Critic & Auto-Rewrite (v18): cek framing, anatomi, & kesesuaian gaya lalu rewrite prompt bila perlu!
  if (fs.existsSync(outPngPath) && !/Offline|Motion Card|Continuity Reuse/i.test(String(imgEngine))) {
    const qcCheck = await verifyKeyframeWithGeminiVision(outPngPath, {
      visualStyle,
      audience,
      characterBible,
      sceneAction: sceneData.visualPrompt || sceneData.spokenLine || ''
    });
    if (!qcCheck.passed) {
      console.warn(`[Smart Vision Critic Adegan #${sceneIndex + 1}] Rewrite & ulangi keyframe (${qcCheck.reason || 'framing/style'})...`);
      const aiRewrite = String(qcCheck.rewrittenPrompt || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
      const lockedRewrite = aiRewrite.length > 40
        ? `${characterBible ? `Char: ${characterBible}. ` : ''}${worldAnchor ? `Setting: ${worldAnchor}. ` : ''}${aiRewrite}`
        : '';
      const widerCfPrompt = lockedRewrite
        ? mergeVisionDnaIntoPrompt(lockedRewrite, sceneIndex > 0 ? visionDnaLock : '', 472)
        : buildSmartVisualPrompt({ visualStyle, audience, characterBible, worldAnchor, sceneData, maxLen: 472, widerFraming: true });
      const widerFullPrompt = lockedRewrite
        ? mergeVisionDnaIntoPrompt(lockedRewrite, sceneIndex > 0 ? visionDnaLock : '', 610)
        : buildSmartVisualPrompt({ visualStyle, audience, characterBible, worldAnchor, sceneData, maxLen: 610, widerFraming: true });
      for (const fnRetry of [
        () => tryCloudflareFluxFreeImage(widerCfPrompt, outPngPath, visualStyle, sceneSeed ? sceneSeed + 77 : null),
        () => tryPollinationsFreeImage(widerFullPrompt, outPngPath, sceneSeed ? sceneSeed + 77 : null),
        () => tryHuggingFaceFreeImage(widerFullPrompt, outPngPath),
        () => tryGeminiFreeNativeImage(widerFullPrompt, outPngPath, referencePngPath)
      ]) {
        try {
          const retriedEng = await fnRetry();
          if (retriedEng && fs.existsSync(outPngPath)) {
            imgEngine = `${retriedEng} (QC-Fixed)`;
            break;
          }
        } catch (_) {}
      }
    }
  }

  // v20 Zero-Colab Smart Motion Routing:
  const activeMotionMode = String(motionMode || process.env.MOTION_MODE || 'HERO_I2V_3BEAT').toUpperCase();
  const midHeroIdx = Math.floor(totalScenes / 2);
  const isHeroShot = (sceneIndex === 0 || sceneIndex === midHeroIdx || sceneIndex === totalScenes - 1);
  const hasFastPaidI2V = Boolean(sanitizeSecret(process.env.FAL_KEY || '') || sanitizeSecret(process.env.REPLICATE_API_TOKEN || '') || (process.env.COLAB_VIDEO_API_URL || '').trim());
  const shouldAttemptI2V =
    sourceMode === 'AI_ANIMATION_I2V' &&
    fs.existsSync(outPngPath) &&
    activeMotionMode !== 'THREE_BEAT_FAST' &&
    (hasFastPaidI2V || activeMotionMode === 'FULL_I2V_ALL' || isHeroShot);

  let i2vFallbackReason = '';
  if (shouldAttemptI2V) {
    const motionBase = path.join(jobDir, `i2v_base_${sceneIndex + 1}.mp4`);
    try {
      const i2vEngine = await withTimeout(
        animateKeyframeWithFreeAI(
          outPngPath,
          sceneData.motionPrompt || sceneData.visualPrompt,
          visualStyle,
          clipDurSec,
          motionBase,
          sceneSeed,
          audioPath
        ),
        105000,
        `I2V Adegan #${sceneIndex + 1}`
      );
      await applySceneOverlaysToVideo({
        jobDir,
        sceneIndex,
        totalScenes,
        sceneData,
        inputVideoPath: motionBase,
        audioDurSec,
        clipDurSec,
        outMp4Path,
        marketLang,
        showTopTitle,
        showSubtitles
      });
      if (fs.existsSync(motionBase)) fs.unlinkSync(motionBase);
      return { engine: `${imgEngine} -> ${i2vEngine}`, usedStockVideo: false, isTrueMotion: true, isThreeBeat: false, isTwoBeat: false, motionNote: isHeroShot ? `Hero Shot ${i2vEngine}` : i2vEngine };
    } catch (i2vErr) {
      if (fs.existsSync(motionBase)) fs.unlinkSync(motionBase);
      i2vFallbackReason = String(i2vErr?.message || 'ZeroGPU sibuk').slice(0, 110);
      console.warn(`[Zero-Colab I2V -> 3-Beat Micro-Cut Adegan #${sceneIndex + 1}]:`, i2vFallbackReason);
    }
  }

  // Anti-Slideshow v26+: 3-Beat Cinematic Micro-Cut Engine (tetap jalan via Pollinations walau Cloudflare sedang limit!)
  const allowMultiBeat = (enableThreeBeat || enableTwoBeat) && process.env.ENABLE_TWO_BEAT_FALLBACK !== 'false' && clipDurSec >= 2.0 && !/Offline|Motion Card|Continuity Reuse/i.test(String(imgEngine));
  if (allowMultiBeat) {
    const genBeatImage = async (outFile, promptCandidate, fallbackBeatAction, seedOffset) => {
      const rawP = (promptCandidate && promptCandidate.length > 35)
        ? promptCandidate
        : buildSmartVisualPrompt({ visualStyle, audience, characterBible, worldAnchor, sceneData, beatAction: fallbackBeatAction, maxLen: 472 });
      const pCf = visionDnaLock ? mergeVisionDnaIntoPrompt(rawP, visionDnaLock, 472) : rawP.slice(0, 472);
      const pFull = visionDnaLock ? mergeVisionDnaIntoPrompt(rawP, visionDnaLock, 610) : rawP.slice(0, 610);
      const bSeed = Number.isFinite(Number(sceneSeed)) ? Number(sceneSeed) + seedOffset : Math.floor(Math.random() * 900000);
      const cfReady = !(global.__cfCooldownUntil && Date.now() < global.__cfCooldownUntil);
      const beatFns = [
        ...(cfReady ? [() => withTimeout(tryCloudflareFluxFreeImage(pCf, outFile, visualStyle, bSeed), 18000, `Beat${seedOffset} CF`)] : []),
        () => withTimeout(tryPollinationsFreeImage(pFull, outFile, bSeed), 24000, `Beat${seedOffset} Pollinations`),
        () => withTimeout(tryHuggingFaceSpaceFreeImage(pFull, outFile, bSeed, visualStyle), 26000, `Beat${seedOffset} HFSpace`)
      ];
      for (const fnB of beatFns) {
        try {
          const eng = await fnB();
          if (eng && fs.existsSync(outFile) && fs.statSync(outFile).size > 4000) return true;
        } catch (_) {}
      }
      return false;
    };

    const beat2PngPath = outPngPath.replace(/\.png$/i, '_beat2.png');
    const beat3PngPath = outPngPath.replace(/\.png$/i, '_beat3.png');
    const wantThreeBeat = enableThreeBeat && process.env.ENABLE_THREE_BEAT_FALLBACK !== 'false' && clipDurSec >= 2.55;

    const [beat2Ok, beat3Ok] = await Promise.all([
      genBeatImage(
        beat2PngPath,
        sceneData?.beat2FluxPrompt,
        sceneData?.beat2Prompt || 'expressive mid-action pose, lively hand gesture and body lean, dynamic medium shot',
        3
      ),
      wantThreeBeat
        ? genBeatImage(
            beat3PngPath,
            sceneData?.beat3FluxPrompt,
            sceneData?.beat3Prompt || 'tight close-up emotional reaction face, gleaming eyes and vivid detail, dramatic lighting',
            7
          )
        : Promise.resolve(false)
    ]);

    if (beat2Ok && beat3Ok) {
      try {
        await renderThreeBeatCinemaClip({
          jobDir, sceneIndex, totalScenes, sceneData, visualStyle,
          image1PngPath: outPngPath,
          image2PngPath: beat2PngPath,
          image3PngPath: beat3PngPath,
          audioDurSec, clipDurSec, outMp4Path, marketLang, showTopTitle, showSubtitles, enableCinemaGrade
        });
        return {
          engine: `${imgEngine} (3-Beat Micro-Cut)`,
          usedStockVideo: false,
          isTrueMotion: false,
          isThreeBeat: true,
          isTwoBeat: false,
          motionNote: i2vFallbackReason || '3-Beat Cinematic Micro-Cut (~1.2s/shot)'
        };
      } catch (b3Err) {
        console.warn(`[3-Beat Fallback ke 2-Beat Adegan #${sceneIndex + 1}]:`, b3Err.message);
      }
    }

    if (beat2Ok) {
      try {
        await renderTwoBeatSceneClip({
          jobDir, sceneIndex, totalScenes, sceneData, visualStyle,
          image1PngPath: outPngPath,
          image2PngPath: beat2PngPath,
          audioDurSec, clipDurSec, outMp4Path, marketLang, showTopTitle, showSubtitles, enableCinemaGrade
        });
        return {
          engine: `${imgEngine} (2-Beat Acting)`,
          usedStockVideo: false,
          isTrueMotion: false,
          isThreeBeat: false,
          isTwoBeat: true,
          motionNote: i2vFallbackReason || '2-Beat Dynamic Acting'
        };
      } catch (b2Err) {
        console.warn(`[2-Beat Fallback Adegan #${sceneIndex + 1}]:`, b2Err.message);
      }
    }
  }

  await renderSingleSceneClip({
    jobDir,
    sceneIndex,
    totalScenes,
    sceneData,
    imagePngPath: outPngPath,
    audioDurSec,
    clipDurSec,
    outMp4Path,
    marketLang,
    showTopTitle,
    showSubtitles,
    enableCinemaGrade
  });

  return { engine: `${imgEngine} (Camera Motion)`, usedStockVideo: false, isTrueMotion: false, isTwoBeat: false, motionNote: i2vFallbackReason || 'Camera Motion' };
}

// ============================================================================
// GOOGLE AI STUDIO FREE TTS PER ADEGAN (SINKRON 100%) + FALLBACKS
// ============================================================================
function writePcmAsWavFile(pcmBuffer, wavPath, sampleRate = 24000, channels = 1, bitDepth = 16) {
  const byteRate = (sampleRate * channels * bitDepth) / 8;
  const blockAlign = (channels * bitDepth) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitDepth, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  fs.writeFileSync(wavPath, Buffer.concat([header, pcmBuffer]));
}

async function tryGeminiAiStudioTts(text, mp3OutPath, voiceName = 'Kore', marketLang = 'id', audience = 'kids_tk_sd') {
  const toneMap = {
    kids_tk_sd: marketLang === 'en'
      ? 'Read warmly, cheerfully, and clearly like an animated children storyteller:'
      : 'Bacakan dengan intonasi ceria, ramah anak, ekspresif, dan pelafalan jelas seperti pendongeng animasi:',
    teens: marketLang === 'en'
      ? 'Read energetically, naturally, and engagingly like a modern short-form creator:'
      : 'Bacakan dengan gaya santai, energik, akrab, dan memikat seperti kreator konten kekinian:',
    general_family: marketLang === 'en'
      ? 'Read clearly, warmly, and authoritatively like an engaging documentary narrator:'
      : 'Bacakan dengan jelas, hangat, meyakinkan, dan enak didengar seperti narator edukasi profesional:'
  };
  const directive = toneMap[audience] || toneMap.kids_tk_sd;

  const ttsModels = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
  let lastTtsErr = null;
  for (const ttsMdl of ttsModels) {
    try {
      return await withGeminiKeyRotation(async (ai) => {
        const cleanSpeech = String(text || '').trim();
        const wordCount = cleanSpeech.split(/\s+/).filter(Boolean).length;
        const expectedMaxSec = Math.max(6.5, wordCount * 0.65 + 2.5);
        const response = await ai.models.generateContent({
          model: ttsMdl,
          contents: cleanSpeech,
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voiceName || 'Kore' }
              }
            }
          }
        });

        const parts = response?.candidates?.[0]?.content?.parts || [];
        for (const part of parts) {
          if (part.inlineData && part.inlineData.data) {
            const rawBytes = Buffer.from(part.inlineData.data, 'base64');
            const mime = String(part.inlineData.mimeType || '').toLowerCase();
            const tempAudio = mp3OutPath.replace(/\.mp3$/i, '_gem.wav');

            try {
              if (mime.includes('wav') || mime.includes('mp3') || mime.includes('ogg')) {
                fs.writeFileSync(tempAudio, rawBytes);
              } else {
                writePcmAsWavFile(rawBytes, tempAudio, 24000, 1, 16);
              }

              await runFfmpeg(['-i', toRelPosix(tempAudio), '-c:a', 'libmp3lame', '-b:a', '128k', toRelPosix(mp3OutPath)]);
            } finally {
              if (fs.existsSync(tempAudio)) { try { fs.unlinkSync(tempAudio); } catch (_) {} }
            }
            if (fs.existsSync(mp3OutPath) && fs.statSync(mp3OutPath).size > 800) {
              const actualDur = await getMediaDurationSec(mp3OutPath);
              if (actualDur > expectedMaxSec) {
                try { fs.unlinkSync(mp3OutPath); } catch (_) {}
                throw new Error(`Durasi Gemini TTS terlalu melar (${actualDur.toFixed(1)}s > ${expectedMaxSec.toFixed(1)}s untuk ${wordCount} kata), beralih ke Edge Neural.`);
              }
              return true;
            }
          }
        }
        throw new Error(`Output audio ${ttsMdl} kosong.`);
      }, `Gemini TTS (${ttsMdl})`);
    } catch (e) {
      lastTtsErr = e;
    }
  }
  throw lastTtsErr || new Error('Gemini TTS 3.8 sedang limit.');
}

function generateWindowsSapiAudio(text, wavOutPath, marketLang = 'id', isMale = false, audience = 'kids_tk_sd') {
  return new Promise((resolve, reject) => {
    const cleanText = String(text || '').replace(/["'`\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    const genderFilter = isMale ? 'Male' : 'Female';
    const cultureHint = marketLang === 'en' ? 'en-' : 'id-';

    const psScript = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voices = $synth.GetInstalledVoices() | Where-Object { $_.Enabled }
$selected = $voices | Where-Object { $_.VoiceInfo.Culture.Name -like '${cultureHint}*' -and $_.VoiceInfo.Gender -eq '${genderFilter}' } | Select-Object -First 1
if (-not $selected) { $selected = $voices | Where-Object { $_.VoiceInfo.Culture.Name -like '${cultureHint}*' } | Select-Object -First 1 }
if (-not $selected) { $selected = $voices | Where-Object { $_.VoiceInfo.Gender -eq '${genderFilter}' } | Select-Object -First 1 }
if ($selected) { $synth.SelectVoice($selected.VoiceInfo.Name) }
$synth.Rate = ${getAudienceProfile(audience).sapiRate}
$synth.SetOutputToWaveFile('${wavOutPath.replace(/'/g, "''")}')
$synth.Speak('${cleanText.replace(/'/g, "''")}')
$synth.Dispose()
`;
    execFile(
      'powershell',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psScript],
      { timeout: 30000 },
      (err) => {
        if (err) return reject(err);
        if (fs.existsSync(wavOutPath) && fs.statSync(wavOutPath).size > 800) return resolve(true);
        reject(new Error('Output WAV Windows SAPI kosong.'));
      }
    );
  });
}

async function generateSceneVoiceover(text, audioOutPath, marketLang = 'id', geminiVoice = 'Kore', audience = 'kids_tk_sd') {
  const ttsMode = (process.env.TTS_MODE || 'HYBRID_TTS').toUpperCase();
  const isMale = ['Puck', 'Fenrir', 'Charon', 'Orus'].includes(geminiVoice);

  if (ttsMode === 'GEMINI_TTS' || ttsMode === 'HYBRID_TTS') {
    try {
      const ok = await tryGeminiAiStudioTts(text, audioOutPath, geminiVoice, marketLang, audience);
      if (ok) return `Gemini TTS (${geminiVoice})`;
    } catch (e) {
      console.warn('Gemini TTS beralih ke cadangan:', e.message);
      if (ttsMode === 'GEMINI_TTS') throw e;
    }
  }

  if (ttsMode !== 'WINDOWS_SAPI') {
    const edgeVoice = marketLang === 'en'
      ? (isMale ? 'en-US-AndrewNeural' : 'en-US-AvaNeural')
      : (isMale ? 'id-ID-ArdiNeural' : 'id-ID-GadisNeural');
    try {
      const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
      const tts = new MsEdgeTTS();
      await tts.setMetadata(edgeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const audProfile = getAudienceProfile(audience);
      const { audioStream } = tts.toStream(text, { rate: audProfile.edgeRate || '+0%' });
      await new Promise((resolve, reject) => {
        let settled = false;
        const done = (fn, arg) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          fn(arg);
        };
        const ws = fs.createWriteStream(audioOutPath);
        const timer = setTimeout(() => {
          try { audioStream.destroy(); } catch (_) {}
          try { ws.destroy(); } catch (_) {}
          done(reject, new Error('Edge TTS timeout (>20 detik)'));
        }, 20000);
        audioStream.pipe(ws);
        ws.on('finish', () => done(resolve));
        ws.on('error', (err) => done(reject, err));
        audioStream.on('error', (err) => done(reject, err));
      });
      if (fs.existsSync(audioOutPath) && fs.statSync(audioOutPath).size > 500) {
        return `Edge Neural (${edgeVoice})`;
      }
    } catch (e) {
      console.warn('Edge TTS fallback ke Windows SAPI:', e.message);
    }
  }

  if (process.platform === 'win32') {
    try {
      const wavTemp = audioOutPath.replace(/\.mp3$/i, '.wav');
      await generateWindowsSapiAudio(text, wavTemp, marketLang, isMale, audience);
      await runFfmpeg(['-i', toRelPosix(wavTemp), '-c:a', 'libmp3lame', '-b:a', '128k', toRelPosix(audioOutPath)]);
      if (fs.existsSync(wavTemp)) fs.unlinkSync(wavTemp);
      if (fs.existsSync(audioOutPath) && fs.statSync(audioOutPath).size > 500) {
        return 'Windows SAPI (Offline)';
      }
    } catch (e) {
      console.warn('Windows SAPI gagal:', e.message);
    }
  }

  await runFfmpeg(['-f', 'lavfi', '-i', 'anullsrc=channel_layout=mono:sample_rate=24000', '-t', '4', '-c:a', 'libmp3lame', toRelPosix(audioOutPath)]);
  return 'Silent Track';
}

// ============================================================================
// PER-SCENE SYNCED FFmpeg MOTION COMPOSITOR (KOMPATIBEL FFMPEG 4, 5, 6, 7 & 8!)
// - Hanya memakai -vf dan -filter_complex standar
// - Dynamic Ken Burns (zoom_in / zoom_out / pan_right / pan_left)
// - Clean Karaoke Subtitles (outline tebal, tanpa kotak hitam besar di tengah)
// - Frame-accurate audio-video sync across xfade transitions
// ============================================================================
function buildSubtitleChunksForScene(spokenLine, audioDurSec) {
  const words = String(spokenLine || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return [];
  // Maksimal 3 kata per tampilan agar singkat, besar, dan sangat mudah dibaca di HP
  const chunkSize = 3;
  const chunks = [];
  for (let i = 0; i < words.length; i += chunkSize) {
    chunks.push(words.slice(i, i + chunkSize).join(' ').toUpperCase());
  }
  // Bobot durasi berdasarkan jumlah karakter agar frasa panjang tidak hilang terlalu cepat
  const weights = chunks.map((c) => Math.max(4, c.length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let cursor = 0;
  return chunks.map((text, idx) => {
    const dur = (weights[idx] / totalWeight) * audioDurSec;
    const start = cursor;
    const end = idx === chunks.length - 1 ? audioDurSec : cursor + dur;
    cursor = end;
    return {
      text,
      start: start.toFixed(2),
      end: end.toFixed(2)
    };
  });
}

function buildZoompanExpression(motion, frames, isOpeningPunch = false, isImpactShake = false) {
  const safeFrames = Math.max(12, frames);
  // Easing & micro-breathing camera drift agar gerak terasa organik (bukan slideshow linier kaku!)
  const breatheX = '0.24*sin(on*0.095)+0.06*cos(on*0.21)';
  const breatheY = '0.09*cos(on*0.075)+0.03*sin(on*0.18)';
  if (isImpactShake) {
    return `zoompan=z='if(lt(on,10),1.20-0.13*(on/10),1.07+0.06*sin(3.14159*0.5*(on-10)/${Math.max(1, safeFrames - 10)}))':x='(iw-iw/zoom)*(0.5+if(lt(on,10),0.36*sin(on*2.3),${breatheX}))':y='(ih-ih/zoom)*(0.18+if(lt(on,10),0.24*cos(on*2.6),${breatheY}))':d=${safeFrames}:s=1080x1920:fps=30`;
  }
  if (isOpeningPunch) {
    return `zoompan=z='if(lt(on,9),1.17-0.11*(on/9),1.06+0.07*sin(3.14159*0.5*(on-9)/${Math.max(1, safeFrames - 9)}))':x='(iw-iw/zoom)*(0.5+${breatheX})':y='(ih-ih/zoom)*(0.18+${breatheY})':d=${safeFrames}:s=1080x1920:fps=30`;
  }
  if (motion === 'zoom_out') {
    return `zoompan=z='1.14-0.08*sin(3.14159*0.5*(on/${safeFrames}))':x='(iw-iw/zoom)*(0.5-${breatheX})':y='(ih-ih/zoom)*(0.18+${breatheY})':d=${safeFrames}:s=1080x1920:fps=30`;
  }
  if (motion === 'pan_right') {
    return `zoompan=z='1.10+0.02*sin(on*0.08)':x='(iw-iw/zoom)*(0.08+0.84*0.5*(1-cos(3.14159*(on/${safeFrames}))))':y='(ih-ih/zoom)*(0.18+${breatheY})':d=${safeFrames}:s=1080x1920:fps=30`;
  }
  if (motion === 'pan_left') {
    return `zoompan=z='1.10+0.02*sin(on*0.08)':x='(iw-iw/zoom)*(0.92-0.84*0.5*(1-cos(3.14159*(on/${safeFrames}))))':y='(ih-ih/zoom)*(0.18+${breatheY})':d=${safeFrames}:s=1080x1920:fps=30`;
  }
  return `zoompan=z='1.04+0.09*sin(3.14159*0.5*(on/${safeFrames}))':x='(iw-iw/zoom)*(0.5+${breatheX})':y='(ih-ih/zoom)*(0.18+${breatheY})':d=${safeFrames}:s=1080x1920:fps=30`;
}

// v22: Hapus vignette gelap di pinggiran agar tidak pernah membentuk bingkai hitam!
function getCinemaPolishFilter(enableCinemaGrade = true, visualStyle = 'real_engine_3d') {
  if (!enableCinemaGrade || process.env.ENABLE_CINEMA_GRADE === 'false') return '';
  if (visualStyle === 'cute_3d_chibi') {
    return ',eq=contrast=1.05:saturation=1.14:brightness=0.02,unsharp=5:5:0.48:5:5:0.0';
  }
  if (visualStyle === 'flat_2d' || visualStyle === 'classic_cartoon_2d' || visualStyle === 'storybook_2d') {
    return ',eq=contrast=1.05:saturation=1.15:brightness=0.02,unsharp=5:5:0.55:5:5:0.0';
  }
  if (visualStyle === 'anime_comic') {
    return ',eq=contrast=1.07:saturation=1.16:brightness=0.015,unsharp=5:5:0.50:5:5:0.0';
  }
  return ',eq=contrast=1.06:saturation=1.10:brightness=0.01,unsharp=5:5:0.45:5:5:0.0';
}

function getStyleBeatTransitions(visualStyle = 'real_engine_3d') {
  if (visualStyle === 'flat_2d') return ['smoothleft', 'smoothup', 'smoothright', 'wipeleft'];
  if (visualStyle === 'classic_cartoon_2d' || visualStyle === 'anime_comic') return ['wipeleft', 'smoothup', 'wiperight', 'fade'];
  return ['smoothleft', 'fade', 'smoothup', 'smoothright'];
}

async function renderSingleSceneClip({
  jobDir,
  sceneIndex,
  totalScenes = 1,
  sceneData,
  imagePngPath,
  audioDurSec,
  clipDurSec,
  outMp4Path,
  marketLang = 'id',
  showTopTitle = false,
  showSubtitles = true,
  enableCinemaGrade = true
}) {
  const motion = sceneData.cameraMotion || 'zoom_in';
  const polish = getCinemaPolishFilter(enableCinemaGrade, sceneData?.visualStyle || 'real_engine_3d');
  const baseMotionPath = outMp4Path.replace(/\.mp4$/i, '_base1.mp4');
  const enc = await detectBestVideoEncoder();

  try {
    if (clipDurSec >= 2.4) {
      // 2-Phase Kinetic Cut pada 1 gambar agar tidak pernah terasa seperti slide statis!
      const cutFade = 0.08;
      const offset = Number((clipDurSec * 0.50).toFixed(3));
      const f1 = Math.max(24, Math.round((offset + cutFade) * 30));
      const f2 = Math.max(24, Math.round((clipDurSec - offset + 0.06) * 30));
      const counterMap = { zoom_in: 'pan_right', zoom_out: 'zoom_in', pan_right: 'zoom_out', pan_left: 'zoom_in' };
      const m2 = counterMap[motion] || 'zoom_out';
      const isBoom = sceneIndex === 0 || String(sceneData.sfxCue || '') === 'boom_impact';
      const zp1 = buildZoompanExpression(motion, f1, sceneIndex === 0, isBoom);
      const zp2 = buildZoompanExpression(m2, f2, true, false);
      const tr = getStyleBeatTransitions(sceneData?.visualStyle || 'real_engine_3d')[sceneIndex % 4];
      await runFfmpeg([
        '-i', toRelPosix(imagePngPath),
        '-filter_complex',
        `[0:v]split=2[in1][in2];` +
        `[in1]crop=iw*0.92:ih*0.92:iw*0.04:ih*0.04,scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560:(iw-1440)/2:(ih-2560)*0.18,${zp1}${polish},fps=30,format=yuv420p,settb=1/30000[b1];` +
        `[in2]crop=iw*0.88:ih*0.88:iw*0.06:ih*0.04,scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560:(iw-1440)/2:(ih-2560)*0.16,${zp2}${polish},fps=30,format=yuv420p,settb=1/30000[b2];` +
        `[b1][b2]xfade=transition=${tr}:duration=${cutFade}:offset=${offset}[vout]`,
        '-map', '[vout]',
        '-t', clipDurSec.toFixed(3),
        '-r', '30',
        '-video_track_timescale', '30000',
        ...enc.args,
        '-pix_fmt', 'yuv420p',
        toRelPosix(baseMotionPath)
      ]);
    } else {
      const frames = Math.max(45, Math.round(clipDurSec * 30));
      const zoompanFilter = buildZoompanExpression(motion, frames, sceneIndex === 0);
      await runFfmpeg([
        '-i', toRelPosix(imagePngPath),
        '-vf', `crop=iw*0.92:ih*0.92:iw*0.04:ih*0.04,scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560:(iw-1440)/2:(ih-2560)*0.18,${zoompanFilter}${polish}`,
        '-t', clipDurSec.toFixed(3),
        '-r', '30',
        '-video_track_timescale', '30000',
        ...enc.args,
        '-pix_fmt', 'yuv420p',
        toRelPosix(baseMotionPath)
      ]);
    }

    await applySceneOverlaysToVideo({
      jobDir, sceneIndex, totalScenes, sceneData,
      inputVideoPath: baseMotionPath,
      audioDurSec, clipDurSec, outMp4Path, marketLang, showTopTitle, showSubtitles
    });
  } finally {
    if (fs.existsSync(baseMotionPath)) fs.unlinkSync(baseMotionPath);
  }
}

async function renderTwoBeatSceneClip({
  jobDir,
  sceneIndex,
  totalScenes = 1,
  sceneData,
  visualStyle = 'real_engine_3d',
  image1PngPath,
  image2PngPath,
  audioDurSec,
  clipDurSec,
  outMp4Path,
  marketLang = 'id',
  showTopTitle = false,
  showSubtitles = true,
  enableCinemaGrade = true
}) {
  // v18 Dynamic Multi-Cut Acting: Beat #1 -> Beat #2 dengan punch-in ritmis & transisi film variatif (anti-slideshow!)
  const cutFade = 0.08;
  const dur1 = Number((clipDurSec * 0.50 + cutFade).toFixed(3));
  const dur2 = Number((clipDurSec - clipDurSec * 0.50 + 0.06).toFixed(3));
  const f1 = Math.max(30, Math.round(dur1 * 30));
  const f2 = Math.max(30, Math.round(dur2 * 30));

  const m1 = sceneData.cameraMotion || 'zoom_in';
  const counterMap = { zoom_in: 'zoom_out', zoom_out: 'zoom_in', pan_right: 'pan_left', pan_left: 'pan_right' };
  const m2 = counterMap[m1] || 'zoom_out';

  const isBoom = sceneIndex === 0 || String(sceneData.sfxCue || '') === 'boom_impact';
  const zp1 = buildZoompanExpression(m1, f1, sceneIndex === 0, isBoom);
  const zp2 = buildZoompanExpression(m2, f2, true, false);
  const polish = getCinemaPolishFilter(enableCinemaGrade, visualStyle);
  const beatTransitions = getStyleBeatTransitions(visualStyle);
  const beatTr = beatTransitions[sceneIndex % beatTransitions.length];
  const offset = Number((clipDurSec * 0.50).toFixed(3));
  const twoBeatBase = outMp4Path.replace(/\.mp4$/i, '_2beat_base.mp4');
  const enc = await detectBestVideoEncoder();

  try {
    await runFfmpeg([
      '-i', toRelPosix(image1PngPath),
      '-i', toRelPosix(image2PngPath),
      '-filter_complex',
      `[0:v]crop=iw*0.92:ih*0.92:iw*0.04:ih*0.04,scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560:(iw-1440)/2:(ih-2560)*0.18,${zp1}${polish},fps=30,format=yuv420p,settb=1/30000[b1];` +
      `[1:v]crop=iw*0.92:ih*0.92:iw*0.04:ih*0.04,scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560:(iw-1440)/2:(ih-2560)*0.18,${zp2}${polish},fps=30,format=yuv420p,settb=1/30000[b2];` +
      `[b1][b2]xfade=transition=${beatTr}:duration=${cutFade}:offset=${offset}[vout]`,
      '-map', '[vout]',
      '-t', clipDurSec.toFixed(3),
      '-r', '30',
      '-video_track_timescale', '30000',
      ...enc.args,
      '-pix_fmt', 'yuv420p',
      toRelPosix(twoBeatBase)
    ]);

    await applySceneOverlaysToVideo({
      jobDir, sceneIndex, totalScenes, sceneData,
      inputVideoPath: twoBeatBase,
      audioDurSec, clipDurSec, outMp4Path, marketLang, showTopTitle, showSubtitles
    });
  } finally {
    if (fs.existsSync(twoBeatBase)) fs.unlinkSync(twoBeatBase);
  }
}

// v20 3-BEAT CINEMATIC MICRO-CUT ENGINE (~1.1-1.3 dtk/shot — Hilangkan Kesan Slideshow Tanpa Colab!)
async function renderThreeBeatCinemaClip({
  jobDir,
  sceneIndex,
  totalScenes = 1,
  sceneData,
  visualStyle = 'real_engine_3d',
  image1PngPath,
  image2PngPath,
  image3PngPath,
  audioDurSec,
  clipDurSec,
  outMp4Path,
  marketLang = 'id',
  showTopTitle = false,
  showSubtitles = true,
  enableCinemaGrade = true
}) {
  const cutFade = 0.08;
  const off1 = Number((clipDurSec * 0.34).toFixed(3));
  const off2 = Number((clipDurSec * 0.68).toFixed(3));
  const dur1 = Number((off1 + cutFade).toFixed(3));
  const dur2 = Number(((off2 - off1) + cutFade).toFixed(3));
  const dur3 = Number((clipDurSec - off2 + 0.08).toFixed(3));

  const f1 = Math.max(24, Math.round(dur1 * 30));
  const f2 = Math.max(24, Math.round(dur2 * 30));
  const f3 = Math.max(24, Math.round(dur3 * 30));

  const m1 = sceneData.cameraMotion || 'zoom_in';
  const m2 = m1 === 'pan_right' ? 'zoom_in' : 'pan_right';
  const m3 = 'zoom_out';

  const isBoom = sceneIndex === 0 || String(sceneData.sfxCue || '') === 'boom_impact';
  const zp1 = buildZoompanExpression(m1, f1, sceneIndex === 0, isBoom);
  const zp2 = buildZoompanExpression(m2, f2, true, false);
  const zp3 = buildZoompanExpression(m3, f3, false, false);

  const polish = getCinemaPolishFilter(enableCinemaGrade, visualStyle);
  const trList = getStyleBeatTransitions(visualStyle);
  const tr1 = trList[sceneIndex % trList.length];
  const tr2 = trList[(sceneIndex + 1) % trList.length];
  const threeBeatBase = outMp4Path.replace(/\.mp4$/i, '_3beat_base.mp4');
  const enc = await detectBestVideoEncoder();

  try {
    await runFfmpeg([
      '-i', toRelPosix(image1PngPath),
      '-i', toRelPosix(image2PngPath),
      '-i', toRelPosix(image3PngPath),
      '-filter_complex',
      `[0:v]crop=iw*0.92:ih*0.92:iw*0.04:ih*0.04,scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560:(iw-1440)/2:(ih-2560)*0.18,${zp1}${polish},fps=30,format=yuv420p,settb=1/30000[b1];` +
      `[1:v]crop=iw*0.92:ih*0.92:iw*0.04:ih*0.04,scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560:(iw-1440)/2:(ih-2560)*0.18,${zp2}${polish},fps=30,format=yuv420p,settb=1/30000[b2];` +
      `[2:v]crop=iw*0.92:ih*0.92:iw*0.04:ih*0.04,scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560:(iw-1440)/2:(ih-2560)*0.18,${zp3}${polish},fps=30,format=yuv420p,settb=1/30000[b3];` +
      `[b1][b2]xfade=transition=${tr1}:duration=${cutFade}:offset=${off1}[v12];` +
      `[v12][b3]xfade=transition=${tr2}:duration=${cutFade}:offset=${off2}[vout]`,
      '-map', '[vout]',
      '-t', clipDurSec.toFixed(3),
      '-r', '30',
      '-video_track_timescale', '30000',
      ...enc.args,
      '-pix_fmt', 'yuv420p',
      toRelPosix(threeBeatBase)
    ]);

    await applySceneOverlaysToVideo({
      jobDir, sceneIndex, totalScenes, sceneData,
      inputVideoPath: threeBeatBase,
      audioDurSec, clipDurSec, outMp4Path, marketLang, showTopTitle, showSubtitles
    });
  } finally {
    if (fs.existsSync(threeBeatBase)) fs.unlinkSync(threeBeatBase);
  }
}

async function assembleEpisodeFromSceneAssets({ jobDir, sceneMetaList, outVideoPath, enableSfx = true, audience = 'kids_tk_sd', visualStyle = 'real_engine_3d' }) {
  await ensureBuiltInAudioAssets();

  // v25 Anti-Slideshow Cinema Cut: hapus cross-fade lambat 0.35s ala PowerPoint!
  const allTrueMotion = sceneMetaList.length > 0 && sceneMetaList.every((s) => s.isTrueMotion);
  const fadeDur = allTrueMotion ? 0.10 : 0.16;
  const clipPaths = sceneMetaList.map((s) => path.join(jobDir, s.clipFile));
  const paddedAudioPaths = sceneMetaList.map((s) => path.join(jobDir, s.paddedAudioFile));

  // v25 Bulletproof Cinema Video Stitching (Chunked Xfade per 4 klip + Instant Concat Fallback):
  const stitchedVideo = path.join(jobDir, 'stitched_video.mp4');
  const stitchSmallXfadeGroup = async (groupClips, groupSlots, outFile, transitionOffset = 0) => {
    if (groupClips.length === 1) {
      fs.copyFileSync(groupClips[0], outFile);
      return await getMediaDurationSec(outFile);
    }
    const transitions = allTrueMotion
      ? ['fade', 'smoothleft', 'fade', 'smoothright']
      : ['smoothleft', 'smoothup', 'wipeleft', 'smoothright'];
    const inputs = [];
    const graphParts = [];
    const realDurs = [];
    for (let i = 0; i < groupClips.length; i++) {
      inputs.push('-i', toRelPosix(groupClips[i]));
      graphParts.push(`[${i}:v]fps=30,format=yuv420p,settb=1/30000[s${i}]`);
      realDurs.push(await getMediaDurationSec(groupClips[i]));
    }

    let prev = 's0';
    let accDur = realDurs[0];
    let targetSlotAcc = 0;
    for (let i = 0; i < groupClips.length - 1; i++) {
      targetSlotAcc += Number(groupSlots[i] || 4.0);
      const maxSafeOffset = Math.max(0.2, accDur - fadeDur - 0.04);
      const desiredOffset = Math.min(targetSlotAcc, maxSafeOffset);
      const finalOffset = Math.max(0.2, Number((Number.isFinite(desiredOffset) ? desiredOffset : maxSafeOffset).toFixed(3)));
      const next = i === groupClips.length - 2 ? 'vout' : `vx${i + 1}`;
      const tr = transitions[(i + transitionOffset) % transitions.length];
      graphParts.push(`[${prev}][s${i + 1}]xfade=transition=${tr}:duration=${fadeDur}:offset=${finalOffset.toFixed(3)}[${next}]`);
      prev = next;
      accDur = finalOffset + realDurs[i + 1];
    }

    await runFfmpeg([
      ...inputs,
      '-filter_complex', graphParts.join(';'),
      '-map', '[vout]',
      '-r', '30',
      '-video_track_timescale', '30000',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '21',
      '-pix_fmt', 'yuv420p',
      toRelPosix(outFile)
    ], 300000);
    return await getMediaDurationSec(outFile);
  };

  if (clipPaths.length === 1) {
    fs.copyFileSync(clipPaths[0], stitchedVideo);
  } else {
    let xfadeSuccess = false;
    const tempChunks = [];
    try {
      const CHUNK_SIZE = 4;
      if (clipPaths.length <= CHUNK_SIZE) {
        await stitchSmallXfadeGroup(
          clipPaths,
          sceneMetaList.map((s) => Number(s.slotDurSec || 4.0)),
          stitchedVideo,
          0
        );
      } else {
        const chunkSlots = [];
        for (let start = 0; start < clipPaths.length; start += CHUNK_SIZE) {
          const subClips = clipPaths.slice(start, start + CHUNK_SIZE);
          const subSlots = sceneMetaList.slice(start, start + CHUNK_SIZE).map((s) => Number(s.slotDurSec || 4.0));
          const chunkOut = path.join(jobDir, `_stitch_chunk_${Math.floor(start / CHUNK_SIZE) + 1}.mp4`);
          const chunkRealDur = await stitchSmallXfadeGroup(subClips, subSlots, chunkOut, start);
          tempChunks.push(chunkOut);
          const isLastChunk = start + CHUNK_SIZE >= clipPaths.length;
          const sumSlot = subSlots.reduce((a, b) => a + b, 0);
          chunkSlots.push(isLastChunk ? chunkRealDur : Math.min(sumSlot, Math.max(1.0, chunkRealDur - fadeDur - 0.04)));
        }
        await stitchSmallXfadeGroup(tempChunks, chunkSlots, stitchedVideo, 2);
      }
      if (fs.existsSync(stitchedVideo) && fs.statSync(stitchedVideo).size > 10000) {
        xfadeSuccess = true;
      }
    } catch (xfErr) {
      console.warn('[Stitch Xfade -> Auto-Fallback ke Fast Concat]:', xfErr.message);
    } finally {
      for (const tc of tempChunks) {
        if (fs.existsSync(tc)) { try { fs.unlinkSync(tc); } catch (_) {} }
      }
    }

    // Fallback instan bila xfade terkendala: potong rapi tiap klip ke slotDurSec lalu concat -c:v copy (<3 detik!)
    if (!xfadeSuccess) {
      const trimmedFiles = [];
      try {
        for (let i = 0; i < clipPaths.length; i++) {
          const tOut = path.join(jobDir, `_concat_part_${i + 1}.mp4`);
          const targetDur = Math.max(0.8, Number(sceneMetaList[i].slotDurSec || 4.0));
          await runFfmpeg([
            '-i', toRelPosix(clipPaths[i]),
            '-t', targetDur.toFixed(3),
            '-r', '30',
            '-video_track_timescale', '30000',
            '-c:v', 'libx264',
            '-preset', 'ultrafast',
            '-crf', '22',
            '-pix_fmt', 'yuv420p',
            '-an',
            toRelPosix(tOut)
          ], 90000);
          trimmedFiles.push(tOut);
        }
        const vListPath = path.join(jobDir, 'video_concat_fallback.txt');
        fs.writeFileSync(vListPath, trimmedFiles.map((p) => `file '${path.basename(p).replace(/'/g, "'\\''")}'`).join('\n'), 'utf8');
        await runFfmpeg([
          '-f', 'concat', '-safe', '0',
          '-i', toRelPosix(vListPath),
          '-c:v', 'copy',
          toRelPosix(stitchedVideo)
        ], 120000);
      } finally {
        for (const tf of trimmedFiles) {
          if (fs.existsSync(tf)) { try { fs.unlinkSync(tf); } catch (_) {} }
        }
      }
    }
  }

  // Lapis 1: Gabung seluruh Voiceover per adegan
  const audioListPath = path.join(jobDir, 'audio_concat.txt');
  fs.writeFileSync(audioListPath, paddedAudioPaths.map((p) => `file '${path.basename(p).replace(/'/g, "'\\''")}'`).join('\n'), 'utf8');
  const mergedVoicePath = path.join(jobDir, 'merged_voice.mp3');
  await runFfmpeg(['-f', 'concat', '-safe', '0', '-i', toRelPosix(audioListPath), '-c:a', 'libmp3lame', '-b:a', '128k', toRelPosix(mergedVoicePath)]);

  const totalVoiceDur = await getMediaDurationSec(mergedVoicePath);
  let activeAudioPath = mergedVoicePath;
  let hasSfx = false;
  let hasBgm = false;

  // Lapis 2: Tambahkan Sound Effect (SFX) tepat di timestamp pembuka, pergantian adegan & penutup
  if (enableSfx && process.env.ENABLE_AUTO_SFX !== 'false') {
    const sfxEvents = [];
    let timeCursorSec = 0;
    for (let i = 0; i < sceneMetaList.length; i++) {
      const sc = sceneMetaList[i];
      const slotDur = Number(sc.slotDurSec || 4.0);
      const cue = String(sc.sfxCue || '').toLowerCase();
      if (cue && cue !== 'none') {
        const sfxFile = path.join(SFX_DIR, `${cue}.wav`);
        if (fs.existsSync(sfxFile)) {
          sfxEvents.push({
            file: sfxFile,
            delayMs: Math.max(0, Math.round(timeCursorSec * 1000)),
            vol: i === 0 ? 0.56 : 0.42
          });
        }
      }
      // Opening layer tambahan (whoosh energi 0.28s setelah boom) agar 3 detik pertama lebih menggigit
      if (i === 0) {
        const openWhoosh = path.join(SFX_DIR, 'whoosh.wav');
        if (fs.existsSync(openWhoosh)) {
          sfxEvents.push({ file: openWhoosh, delayMs: 280, vol: 0.34 });
        }
      }
      // Riser halus 0.35 dtk sebelum pergantian adegan pada transisi utama
      if (i > 0 && i < sceneMetaList.length - 1 && i % 2 === 1) {
        const riserFile = path.join(SFX_DIR, 'riser_transition.wav');
        if (fs.existsSync(riserFile)) {
          sfxEvents.push({
            file: riserFile,
            delayMs: Math.max(0, Math.round((timeCursorSec - 0.35) * 1000)),
            vol: 0.30
          });
        }
      }
      // Closing sting di adegan terakhir sebelum CTA
      if (i === sceneMetaList.length - 1 && sceneMetaList.length > 1) {
        const endingSting = path.join(SFX_DIR, 'ending_sting.wav');
        if (fs.existsSync(endingSting)) {
          sfxEvents.push({
            file: endingSting,
            delayMs: Math.max(0, Math.round((timeCursorSec + Math.max(0.2, slotDur - 1.15)) * 1000)),
            vol: 0.38
          });
        }
      }
      timeCursorSec += slotDur;
    }

    if (sfxEvents.length > 0) {
      const sfxMixedPath = path.join(jobDir, 'merged_voice_sfx.mp3');
      try {
        const ffInputs = ['-i', toRelPosix(mergedVoicePath)];
        const filterNodes = ['[0:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=1.0[vo]'];
        const mixLabels = ['[vo]'];

        sfxEvents.forEach((ev, idx) => {
          const inIdx = idx + 1;
          ffInputs.push('-i', toRelPosix(ev.file));
          filterNodes.push(
            `[${inIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay=${ev.delayMs}|${ev.delayMs},volume=${ev.vol || 0.40}[sfx${idx}]`
          );
          mixLabels.push(`[sfx${idx}]`);
        });

        filterNodes.push(
          `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:dropout_transition=0:normalize=0[aout]`
        );

        await runFfmpeg([
          ...ffInputs,
          '-filter_complex', filterNodes.join(';'),
          '-map', '[aout]',
          '-c:a', 'libmp3lame',
          '-b:a', '128k',
          toRelPosix(sfxMixedPath)
        ]);
        if (fs.existsSync(sfxMixedPath) && fs.statSync(sfxMixedPath).size > 1000) {
          activeAudioPath = sfxMixedPath;
          hasSfx = true;
        }
      } catch (sfxErr) {
        console.warn('[Mix SFX] dilewati:', sfxErr.message);
      }
    }
  }

  // Lapis 3: Campurkan Backsound (BGM) Mood-Matched dengan True Sidechain Auto-Ducking + Fade-Out halus!
  const chosenBgm = pickBestBgmFile(audience, visualStyle);
  if (chosenBgm && fs.existsSync(chosenBgm)) {
    const mixedPath = path.join(jobDir, 'merged_final_audio.mp3');
    const fadeOutStart = Math.max(1.0, totalVoiceDur - 1.25).toFixed(2);
    try {
      await runFfmpeg([
        '-i', toRelPosix(activeAudioPath),
        '-stream_loop', '-1',
        '-i', toRelPosix(chosenBgm),
        '-filter_complex',
        `[0:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=1.0,asplit=2[vo_main][vo_sc];` +
        `[1:a]aformat=sample_rates=44100:channel_layouts=stereo,afade=t=in:st=0:d=0.5,afade=t=out:st=${fadeOutStart}:d=1.25,volume=0.26[bgm_raw];` +
        `[bgm_raw][vo_sc]sidechaincompress=threshold=0.035:ratio=6:attack=35:release=320:makeup=1[bgm_duck];` +
        `[vo_main][bgm_duck]amix=inputs=2:duration=first:dropout_transition=2:normalize=0,alimiter=limit=0.95[aout]`,
        '-map', '[aout]',
        '-c:a', 'libmp3lame',
        '-b:a', '128k',
        toRelPosix(mixedPath)
      ]);
      if (fs.existsSync(mixedPath) && fs.statSync(mixedPath).size > 1000) {
        activeAudioPath = mixedPath;
        hasBgm = true;
      }
    } catch (scErr) {
      console.warn('[Sidechain Ducking fallback ke amix]:', scErr.message.slice(0, 120));
      try {
        await runFfmpeg([
          '-i', toRelPosix(activeAudioPath),
          '-stream_loop', '-1',
          '-i', toRelPosix(chosenBgm),
          '-filter_complex', `[0:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=1.0[vo];[1:a]aformat=sample_rates=44100:channel_layouts=stereo,afade=t=in:st=0:d=0.5,afade=t=out:st=${fadeOutStart}:d=1.25,volume=0.16[bgm];[vo][bgm]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[aout]`,
          '-map', '[aout]',
          '-c:a', 'libmp3lame',
          '-b:a', '128k',
          toRelPosix(mixedPath)
        ]);
        if (fs.existsSync(mixedPath) && fs.statSync(mixedPath).size > 1000) {
          activeAudioPath = mixedPath;
          hasBgm = true;
        }
      } catch (e) {
        console.warn('[Mix BGM] dilewati:', e.message);
      }
    }
  }

  await runFfmpeg([
    '-i', toRelPosix(stitchedVideo),
    '-i', toRelPosix(activeAudioPath),
    '-map', '0:v',
    '-map', '1:a',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-movflags', '+faststart',
    '-shortest',
    toRelPosix(outVideoPath)
  ]);

  return { hasBgm, hasSfx };
}

// ============================================================================
// QC QUEUE MANAGEMENT
// ============================================================================
let qcQueueLock = Promise.resolve();
function withQcQueueLock(fn) {
  const run = qcQueueLock.then(fn, fn);
  qcQueueLock = run.catch(() => {});
  return run;
}

function addItemToQcQueue(item) {
  return withQcQueueLock(() => {
    const queue = readJsonSafe(QC_QUEUE_PATH, []);
    queue.unshift({
      qcId: item.subJobId,
      status: 'PENDING_QC',
      createdAt: new Date().toLocaleString('id-ID'),
      sourceType: item.sourceType || 'GEMINI_V11',
      sourceReference: item.sourceReference || null,
      visualStyle: item.visualStyle || 'real_engine_3d',
      visualStyleLabel: item.visualStyleLabel || getStyleProfile(item.visualStyle).label,
      audience: item.audience || 'kids_tk_sd',
      audienceLabel: item.audienceLabel || getAudienceProfile(item.audience).label,
      marketLang: item.marketLang || 'id',
      topic: item.topic,
      episodeBadge: item.episodeBadge || 'VIDEO',
      durationSec: item.durationSec || 45,
      engineSummary: item.engineSummary || '',
      videoUrl: item.videoUrl,
      isAiGenerated: item.isAiGenerated !== false,
      factSheet: item.factSheet || null,
      characterBible: item.characterBible || '',
      worldAnchor: item.worldAnchor || '',
      visionDnaLock: item.visionDnaLock || '',
      closingQuestion: item.closingQuestion || '',
      scenesMeta: item.scenesMeta || [],
      package: item.package || {},
      publishLog: []
    });
    writeJsonSafe(QC_QUEUE_PATH, queue.slice(0, 60));
  });
}

function recordDailyPostCount() {
  const apState = readJsonSafe(AUTOPILOT_STATE_PATH, defaultAutopilotState);
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  apState.dailyPostCounts = apState.dailyPostCounts || {};
  apState.dailyPostCounts[todayKey] = Number(apState.dailyPostCounts[todayKey] || 0) + 1;
  writeJsonSafe(AUTOPILOT_STATE_PATH, apState);
}

// ============================================================================
// SOCIAL PUBLISHERS (FB PAGE + KOMENTAR PERTAMA, TIKTOK AIGC, IG REELS AI)
// ============================================================================
async function refreshTikTokAccessTokenIfNeeded() {
  const refreshToken = (process.env.TIKTOK_REFRESH_TOKEN || '').trim();
  const clientKey = (process.env.TIKTOK_CLIENT_KEY || '').trim();
  const clientSecret = (process.env.TIKTOK_CLIENT_SECRET || '').trim();
  if (!refreshToken || !clientKey || !clientSecret) return false;

  try {
    const params = new URLSearchParams();
    params.append('client_key', clientKey);
    params.append('client_secret', clientSecret);
    params.append('grant_type', 'refresh_token');
    params.append('refresh_token', refreshToken);

    const resp = await axios.post('https://open.tiktokapis.com/v2/oauth/token/', params.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    if (resp.data?.access_token) {
      process.env.TIKTOK_ACCESS_TOKEN = resp.data.access_token;
      if (resp.data.refresh_token) process.env.TIKTOK_REFRESH_TOKEN = resp.data.refresh_token;
      saveEnvFile();
      return true;
    }
  } catch (e) {
    console.warn('TikTok refresh gagal:', e.message);
  }
  return false;
}

async function uploadToFacebookPage(videoPath, caption, firstComment = '') {
  const pageId = process.env.FB_PAGE_ID;
  const accessToken = process.env.FB_PAGE_ACCESS_TOKEN;
  if (!pageId || pageId.startsWith('isi_') || !accessToken || accessToken.startsWith('isi_')) {
    throw new Error('FB_PAGE_ID atau FB_PAGE_ACCESS_TOKEN belum diisi di Pengaturan.');
  }

  const initRes = await axios.post(`https://graph.facebook.com/v21.0/${pageId}/video_reels`, { upload_phase: 'start', access_token: accessToken });
  const { video_id, upload_url } = initRes.data;

  const videoBuffer = fs.readFileSync(videoPath);
  await axios.post(upload_url, videoBuffer, {
    headers: { Authorization: `OAuth ${accessToken}`, offset: '0', file_size: String(videoBuffer.length), 'Content-Type': 'application/octet-stream' },
    maxBodyLength: Infinity, maxContentLength: Infinity
  });

  const finishRes = await axios.post(`https://graph.facebook.com/v21.0/${pageId}/video_reels`, {
    upload_phase: 'finish', video_id, video_state: 'PUBLISHED', description: caption, access_token: accessToken
  });

  if (firstComment && process.env.FB_AUTO_FIRST_COMMENT !== 'false') {
    try {
      await axios.post(`https://graph.facebook.com/v21.0/${video_id}/comments`, { message: firstComment, access_token: accessToken });
    } catch (e) {
      console.warn('Auto komentar pertama FB dilewati:', e.message);
    }
  }
  return { videoId: video_id, response: finishRes.data };
}

async function uploadToTikTok(videoPath, caption, isAiGenerated = true) {
  let accessToken = process.env.TIKTOK_ACCESS_TOKEN;
  const postMode = process.env.TIKTOK_POST_MODE || 'INBOX_DRAFT';
  const markAigc = isAiGenerated && process.env.MARK_AS_AIGC !== 'false';

  if (!accessToken || accessToken.startsWith('isi_')) {
    throw new Error('TIKTOK_ACCESS_TOKEN belum diisi di Pengaturan.');
  }

  const videoBuffer = fs.readFileSync(videoPath);
  const videoSize = videoBuffer.length;
  const initEndpoint = postMode === 'DIRECT_POST'
    ? 'https://open.tiktokapis.com/v2/post/publish/video/init/'
    : 'https://open.tiktokapis.com/v2/post/publish/inbox/video/init/';

  const payload = postMode === 'DIRECT_POST'
    ? {
        post_info: {
          title: String(caption || '').slice(0, 2200),
          privacy_level: 'PUBLIC_TO_EVERYONE',
          disable_duet: false,
          disable_comment: false,
          disable_stitch: false,
          video_cover_timestamp_ms: 1500,
          is_aigc: markAigc
        },
        source_info: { source: 'FILE_UPLOAD', video_size: videoSize, chunk_size: videoSize, total_chunk_count: 1 }
      }
    : { source_info: { source: 'FILE_UPLOAD', video_size: videoSize, chunk_size: videoSize, total_chunk_count: 1 } };

  let initRes;
  try {
    initRes = await axios.post(initEndpoint, payload, { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json; charset=UTF-8' } });
  } catch (err) {
    if (err.response?.status === 401 && (await refreshTikTokAccessTokenIfNeeded())) {
      accessToken = process.env.TIKTOK_ACCESS_TOKEN;
      initRes = await axios.post(initEndpoint, payload, { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json; charset=UTF-8' } });
    } else {
      throw err;
    }
  }

  const data = initRes.data?.data;
  if (!data || !data.upload_url) throw new Error(`TikTok init gagal: ${JSON.stringify(initRes.data?.error || initRes.data)}`);

  await axios.put(data.upload_url, videoBuffer, {
    headers: { 'Content-Type': 'video/mp4', 'Content-Range': `bytes 0-${videoSize - 1}/${videoSize}` },
    maxBodyLength: Infinity, maxContentLength: Infinity
  });

  return { publishId: data.publish_id, mode: postMode, isAigc: markAigc };
}

function startTemporaryCloudflareTunnel(port) {
  return new Promise((resolve, reject) => {
    const proc = spawn('cloudflared', ['tunnel', '--url', `http://localhost:${port}`], { stdio: ['ignore', 'pipe', 'pipe'] });
    let resolved = false;
    const timer = setTimeout(() => {
      if (!resolved) { proc.kill(); reject(new Error('Timeout Cloudflare Tunnel.')); }
    }, 20000);
    const onOutput = (chunk) => {
      const match = chunk.toString().match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
      if (match && !resolved) { resolved = true; clearTimeout(timer); resolve({ url: match[0], stop: () => proc.kill() }); }
    };
    proc.stdout.on('data', onOutput);
    proc.stderr.on('data', onOutput);
    proc.on('error', (err) => { clearTimeout(timer); reject(new Error(`cloudflared tidak ditemukan: ${err.message}`)); });
  });
}

async function uploadToInstagramReels(relativeVideoUrl, caption, isAiGenerated = true) {
  const igUserId = process.env.IG_USER_ID;
  const igToken = (process.env.IG_ACCESS_TOKEN && process.env.IG_ACCESS_TOKEN.trim() !== '') ? process.env.IG_ACCESS_TOKEN.trim() : process.env.FB_PAGE_ACCESS_TOKEN;
  const markAi = isAiGenerated && process.env.MARK_AS_AIGC !== 'false';
  if (!igUserId || igUserId.startsWith('isi_') || !igToken || igToken.startsWith('isi_')) {
    throw new Error('IG_USER_ID atau Access Token belum diisi.');
  }

  let tunnel = null;
  let baseUrl = (process.env.PUBLIC_BASE_URL || '').trim().replace(/\/$/, '');
  if (!baseUrl) {
    tunnel = await startTemporaryCloudflareTunnel(activePort);
    baseUrl = tunnel.url;
  }

  try {
    const publicVideoUrl = `${baseUrl}${relativeVideoUrl}`;
    const createRes = await axios.post(`https://graph.facebook.com/v21.0/${igUserId}/media`, {
      media_type: 'REELS', video_url: publicVideoUrl, caption: caption || '', share_to_feed: true, is_ai_generated: markAi, access_token: igToken
    });
    const creationId = createRes.data?.id;
    if (!creationId) throw new Error('Gagal membuat container media Instagram.');

    let ready = false;
    for (let i = 0; i < 18; i++) {
      await new Promise((r) => setTimeout(r, 5000));
      const statusRes = await axios.get(`https://graph.facebook.com/v21.0/${creationId}`, { params: { fields: 'status_code,status', access_token: igToken } });
      if (statusRes.data?.status_code === 'FINISHED') { ready = true; break; }
      if (statusRes.data?.status_code === 'ERROR') throw new Error(`Instagram error: ${statusRes.data?.status || 'ERROR'}`);
    }
    if (!ready) throw new Error('Proses video di Instagram timeout.');

    const publishRes = await axios.post(`https://graph.facebook.com/v21.0/${igUserId}/media_publish`, { creation_id: creationId, access_token: igToken });
    return { igMediaId: publishRes.data?.id, isAiGenerated: markAi };
  } finally {
    if (tunnel) tunnel.stop();
  }
}

// ============================================================================
// REST API ENDPOINTS
// ============================================================================
app.get('/api/status', async (req, res) => {
  const hasFfmpeg = await checkCommandAvailable('ffmpeg');
  const hasYtdlp = await checkCommandAvailable('yt-dlp');
  const hasCloudflared = await checkCommandAvailable('cloudflared');
  const apConfig = readJsonSafe(AUTOPILOT_CFG_PATH, defaultAutopilotConfig);
  const apState = readJsonSafe(AUTOPILOT_STATE_PATH, defaultAutopilotState);
  const qcQueue = readJsonSafe(QC_QUEUE_PATH, []);

  const rawVideos = listFilesInDir(RAW_VIDEO_DIR, VIDEO_EXTS);
  const bgmTracks = listFilesInDir(BGM_DIR, AUDIO_EXTS);
  const keyPool = getGeminiKeyPool();

  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const postsToday = Number((apState.dailyPostCounts || {})[todayKey] || 0);
  const pendingQcCount = qcQueue.filter((q) => q.status === 'PENDING_QC').length;

  res.json({
    ok: true,
    activePort,
    ffmpeg: hasFfmpeg,
    ytdlp: hasYtdlp,
    cloudflared: hasCloudflared,
    geminiKeyCount: keyPool.length,
    geminiProModel: process.env.GEMINI_PRO_MODEL || 'gemini-4-neon',
    geminiTextModel: process.env.GEMINI_TEXT_MODEL || 'gemini-3.8-flash',
    hfTokenCount: getHuggingFaceTokenPool().length,
    enableProPromptCompiler: process.env.ENABLE_PRO_PROMPT_COMPILER !== 'false',
    enableVisionDnaLock: process.env.ENABLE_VISION_DNA_LOCK !== 'false',
    enableCinemaGrade: process.env.ENABLE_CINEMA_GRADE !== 'false',
    visualSourceMode: process.env.VISUAL_SOURCE_MODE || 'AI_ANIMATION_I2V',
    motionMode: process.env.MOTION_MODE || 'HERO_I2V_3BEAT',
    hardwareProfile: await komik.getHardwareProfile(),
    videoEncoderLabel: (await detectBestVideoEncoder()).label,
    hfVideoSpace: process.env.HF_VIDEO_SPACE || 'zerogpu-aoti/wan2-2-fp8da-aoti-faster',
    colabVideoApiUrl: process.env.COLAB_VIDEO_API_URL || '',
    hasPexelsKey: Boolean(sanitizeSecret(process.env.PEXELS_API_KEY) && !sanitizeSecret(process.env.PEXELS_API_KEY).startsWith('isi_')),
    hasPixabayKey: Boolean(sanitizeSecret(process.env.PIXABAY_API_KEY) && !sanitizeSecret(process.env.PIXABAY_API_KEY).startsWith('isi_')),
    hasCloudflareFree: Boolean(sanitizeCloudflareAccountId(process.env.CLOUDFLARE_ACCOUNT_ID) && sanitizeSecret(process.env.CLOUDFLARE_API_TOKEN)),
    hasHuggingFaceToken: Boolean(sanitizeSecret(process.env.HUGGINGFACE_API_TOKEN)),
    cloudflareAccountId: sanitizeCloudflareAccountId(process.env.CLOUDFLARE_ACCOUNT_ID),
    geminiImageModel: process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-3',
    autoVisualQc: process.env.AUTO_VISUAL_QC !== 'false',
    allowOfflineVisualFallback: process.env.ALLOW_OFFLINE_VISUAL_FALLBACK !== 'false',
    useHwEncoder: process.env.USE_HW_ENCODER === 'true',
    ttsMode: process.env.TTS_MODE || 'HYBRID_TTS',
    geminiTtsVoice: process.env.GEMINI_TTS_VOICE || 'Kore',
    markAsAigc: process.env.MARK_AS_AIGC !== 'false',
    fbPageId: process.env.FB_PAGE_ID && !process.env.FB_PAGE_ID.startsWith('isi_') ? process.env.FB_PAGE_ID : '',
    igUserId: process.env.IG_USER_ID && !process.env.IG_USER_ID.startsWith('isi_') ? process.env.IG_USER_ID : '',
    tiktokPostMode: process.env.TIKTOK_POST_MODE || 'INBOX_DRAFT',
    rawVideos,
    bgmTracks,
    postsToday,
    pendingQcCount,
    qcQueue,
    autopilotConfig: apConfig
  });
});

app.delete('/api/asset/:bucket/:filename', (req, res) => {
  const { bucket, filename } = req.params;
  const targetDir = bucket === 'bgm' ? BGM_DIR : (bucket === 'extra' ? EXTRA_ASSETS_DIR : RAW_VIDEO_DIR);
  const target = path.join(targetDir, path.basename(filename));
  if (fs.existsSync(target)) fs.unlinkSync(target);
  res.json({ ok: true });
});

app.post('/api/config', (req, res) => {
  const body = req.body || {};
  if (body.geminiApiKey && sanitizeSecret(body.geminiApiKey) !== '') process.env.GEMINI_API_KEY = sanitizeSecret(body.geminiApiKey);
  if (body.geminiApiKeys !== undefined && body.geminiApiKeys.trim() !== '') process.env.GEMINI_API_KEYS = body.geminiApiKeys.trim();
  if (body.geminiProModel) process.env.GEMINI_PRO_MODEL = body.geminiProModel.trim();
  if (body.geminiTextModel) process.env.GEMINI_TEXT_MODEL = body.geminiTextModel.trim();
  if (typeof body.enableProPromptCompiler === 'boolean') process.env.ENABLE_PRO_PROMPT_COMPILER = body.enableProPromptCompiler ? 'true' : 'false';
  if (typeof body.enableVisionDnaLock === 'boolean') process.env.ENABLE_VISION_DNA_LOCK = body.enableVisionDnaLock ? 'true' : 'false';
  if (typeof body.enableCinemaGrade === 'boolean') process.env.ENABLE_CINEMA_GRADE = body.enableCinemaGrade ? 'true' : 'false';
  if (body.visualSourceMode) process.env.VISUAL_SOURCE_MODE = body.visualSourceMode.trim();
  if (body.motionMode) process.env.MOTION_MODE = body.motionMode.trim();
  if (body.hfVideoSpace !== undefined && body.hfVideoSpace.trim() !== '') process.env.HF_VIDEO_SPACE = body.hfVideoSpace.trim();
  if (body.colabVideoApiUrl !== undefined) process.env.COLAB_VIDEO_API_URL = body.colabVideoApiUrl.trim();
  if (body.falKey !== undefined && sanitizeSecret(body.falKey) !== '') process.env.FAL_KEY = sanitizeSecret(body.falKey);
  if (body.falVideoModel !== undefined && body.falVideoModel.trim() !== '') process.env.FAL_VIDEO_MODEL = body.falVideoModel.trim();
  if (body.replicateApiToken !== undefined && sanitizeSecret(body.replicateApiToken) !== '') process.env.REPLICATE_API_TOKEN = sanitizeSecret(body.replicateApiToken);
  if (body.replicateVideoModel !== undefined && body.replicateVideoModel.trim() !== '') process.env.REPLICATE_VIDEO_MODEL = body.replicateVideoModel.trim();
  if (body.pexelsApiKey !== undefined && sanitizeSecret(body.pexelsApiKey) !== '') process.env.PEXELS_API_KEY = sanitizeSecret(body.pexelsApiKey);
  if (body.pixabayApiKey !== undefined && sanitizeSecret(body.pixabayApiKey) !== '') process.env.PIXABAY_API_KEY = sanitizeSecret(body.pixabayApiKey);
  if (body.cloudflareAccountId !== undefined && sanitizeCloudflareAccountId(body.cloudflareAccountId) !== '') process.env.CLOUDFLARE_ACCOUNT_ID = sanitizeCloudflareAccountId(body.cloudflareAccountId);
  if (body.cloudflareApiToken !== undefined && sanitizeSecret(body.cloudflareApiToken) !== '') process.env.CLOUDFLARE_API_TOKEN = sanitizeSecret(body.cloudflareApiToken);
  if (body.huggingfaceApiToken !== undefined && sanitizeSecret(body.huggingfaceApiToken) !== '') process.env.HUGGINGFACE_API_TOKEN = sanitizeSecret(body.huggingfaceApiToken);
  if (body.huggingfaceApiTokens !== undefined && body.huggingfaceApiTokens.trim() !== '') process.env.HUGGINGFACE_API_TOKENS = body.huggingfaceApiTokens.trim();
  if (body.geminiImageModel) process.env.GEMINI_IMAGE_MODEL = body.geminiImageModel.trim();
  if (typeof body.autoVisualQc === 'boolean') process.env.AUTO_VISUAL_QC = body.autoVisualQc ? 'true' : 'false';
  if (typeof body.allowOfflineVisualFallback === 'boolean') process.env.ALLOW_OFFLINE_VISUAL_FALLBACK = body.allowOfflineVisualFallback ? 'true' : 'false';
  if (typeof body.useHwEncoder === 'boolean') { process.env.USE_HW_ENCODER = body.useHwEncoder ? 'true' : 'false'; cachedVideoEncoder = null; }
  if (body.ttsMode) process.env.TTS_MODE = body.ttsMode.trim();
  if (body.geminiTtsVoice) process.env.GEMINI_TTS_VOICE = body.geminiTtsVoice.trim();
  if (typeof body.markAsAigc === 'boolean') process.env.MARK_AS_AIGC = body.markAsAigc ? 'true' : 'false';

  if (body.fbPageId !== undefined) process.env.FB_PAGE_ID = body.fbPageId.trim();
  if (body.fbPageAccessToken && body.fbPageAccessToken.trim() !== '') process.env.FB_PAGE_ACCESS_TOKEN = body.fbPageAccessToken.trim();
  if (body.tiktokAccessToken && body.tiktokAccessToken.trim() !== '') process.env.TIKTOK_ACCESS_TOKEN = body.tiktokAccessToken.trim();
  if (body.tiktokRefreshToken && body.tiktokRefreshToken.trim() !== '') process.env.TIKTOK_REFRESH_TOKEN = body.tiktokRefreshToken.trim();
  if (body.tiktokClientKey && body.tiktokClientKey.trim() !== '') process.env.TIKTOK_CLIENT_KEY = body.tiktokClientKey.trim();
  if (body.tiktokClientSecret && body.tiktokClientSecret.trim() !== '') process.env.TIKTOK_CLIENT_SECRET = body.tiktokClientSecret.trim();
  if (body.tiktokPostMode) process.env.TIKTOK_POST_MODE = body.tiktokPostMode;
  if (body.igUserId !== undefined) process.env.IG_USER_ID = body.igUserId.trim();
  if (body.igAccessToken !== undefined && body.igAccessToken.trim() !== '') process.env.IG_ACCESS_TOKEN = body.igAccessToken.trim();

  saveEnvFile();
  res.json({ ok: true, geminiKeyCount: getGeminiKeyPool().length });
});

app.get('/api/vault/export', (req, res) => {
  const vaultObj = {};
  for (const k of VAULT_ENV_KEYS) {
    if (isRealSecretValue(process.env[k])) vaultObj[k] = process.env[k];
  }
  res.setHeader('Content-Disposition', 'attachment; filename="studio_vault_keys.json"');
  res.json({ exportedAt: new Date().toISOString(), keys: vaultObj });
});

app.post('/api/vault/import', (req, res) => {
  const incoming = req.body?.keys || req.body || {};
  let importedCount = 0;
  for (const k of VAULT_ENV_KEYS) {
    if (isRealSecretValue(incoming[k])) {
      process.env[k] = String(incoming[k]).trim();
      importedCount += 1;
    }
  }
  saveEnvFile();
  res.json({ ok: true, importedCount, geminiKeyCount: getGeminiKeyPool().length });
});

app.get('/api/gemini-models', async (req, res) => {
  try {
    const live = await getLiveGeminiModels(req.query.refresh === '1');
    res.json({ ok: true, ...live });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/test-gemini', async (req, res) => {
  try {
    const pool = getGeminiKeyPool();
    if (pool.length === 0) {
      return res.status(400).json({ ok: false, error: 'Belum ada GEMINI_API_KEY yang disimpan.' });
    }
    const requestedModel = (process.env.GEMINI_PRO_MODEL || 'gemini-4-neon').trim();
    const live = await getLiveGeminiModels(true);
    const { modelUsed } = await generateGeminiJsonSmart('Balas JSON: {"ok":true}', 'Test Gemini', { tier: 'pro' });

    const switchedNote = modelUsed !== requestedModel
      ? ` (Model ${requestedModel} tidak tersedia untuk key baru — otomatis dipindah ke ${modelUsed}!)`
      : '';

    res.json({
      ok: true,
      modelUsed,
      liveModels: live,
      message: `Gemini API AKTIF! (${pool.length} key siap • Model: ${modelUsed})${switchedNote}`
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/test-visual', async (req, res) => {
  const report = {};

  // 1. Test Pexels & Pixabay
  const pexelsKey = sanitizeSecret(process.env.PEXELS_API_KEY);
  if (!pexelsKey || pexelsKey.startsWith('isi_')) {
    report.pexels = { ok: false, message: 'Belum diisi (opsional — pakai Pixabay di bawah)' };
  } else {
    try {
      const r = await axios.get('https://api.pexels.com/videos/search?query=nature&per_page=1', {
        headers: { Authorization: pexelsKey },
        timeout: 15000
      });
      report.pexels = { ok: true, message: `AKTIF (${r.data?.total_results || 0} stok video tersedia)` };
    } catch (e) {
      report.pexels = { ok: false, message: formatAxiosErr('Pexels', e) };
    }
  }

  const pixabayKey = sanitizeSecret(process.env.PIXABAY_API_KEY);
  if (!pixabayKey || pixabayKey.startsWith('isi_')) {
    report.pixabay = { ok: false, message: 'Belum diisi (gratis di pixabay.com/api/docs/)' };
  } else {
    try {
      const r = await axios.get(`https://pixabay.com/api/videos/?key=${encodeURIComponent(pixabayKey)}&q=nature&per_page=3`, { timeout: 15000 });
      report.pixabay = { ok: true, message: `AKTIF (${r.data?.totalHits || 0} stok video & ilustrasi gratis)` };
    } catch (e) {
      report.pixabay = { ok: false, message: formatAxiosErr('Pixabay', e) };
    }
  }

  // 2. Test Cloudflare Workers AI (Flux-1-Schnell)
  const cfAcc = sanitizeCloudflareAccountId(process.env.CLOUDFLARE_ACCOUNT_ID);
  const cfTok = sanitizeSecret(process.env.CLOUDFLARE_API_TOKEN);
  if (!cfAcc || !cfTok) {
    report.cloudflare = { ok: false, message: 'Belum diisi (Account ID + Workers AI Token)' };
  } else if (!/^[a-f0-9]{32}$/i.test(cfAcc)) {
    report.cloudflare = { ok: false, message: 'Account ID salah format (harus 32 karakter hex)' };
  } else {
    try {
      const r = await axios.post(
        `https://api.cloudflare.com/client/v4/accounts/${cfAcc}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
        { prompt: 'minimal blue sky', steps: 1 },
        {
          headers: { Authorization: `Bearer ${cfTok}`, 'Content-Type': 'application/json' },
          timeout: 35000
        }
      );
      if (r.data?.result?.image) {
        report.cloudflare = { ok: true, message: 'AKTIF (Flux-1-Schnell siap dipakai)' };
      } else {
        report.cloudflare = { ok: false, message: 'Respons tidak berisi gambar.' };
      }
    } catch (e) {
      report.cloudflare = { ok: false, message: formatAxiosErr('Cloudflare', e) };
    }
  }

  // 3. Test HuggingFace Router
  const hfTok = sanitizeSecret(process.env.HUGGINGFACE_API_TOKEN);
  if (!hfTok) {
    report.huggingface = { ok: false, message: 'Belum diisi (opsional)' };
  } else {
    try {
      const r = await axios.get('https://huggingface.co/api/whoami-v2', {
        headers: { Authorization: `Bearer ${hfTok}` },
        timeout: 15000
      });
      report.huggingface = { ok: true, message: `Token valid (@${r.data?.name || 'user'}) • Endpoint Router v2 siap` };
    } catch (e) {
      report.huggingface = { ok: false, message: formatAxiosErr('HuggingFace', e) };
    }
  }

  // 4. Test HuggingFace ZeroGPU Video Space (True Motion I2V)
  const spaceId = (process.env.HF_VIDEO_SPACE || 'zerogpu-aoti/wan2-2-fp8da-aoti-faster').trim();
  try {
    const r = await axios.get(`https://huggingface.co/api/spaces/${spaceId}`, {
      headers: hfTok ? { Authorization: `Bearer ${hfTok}` } : undefined,
      timeout: 15000
    });
    const stage = r.data?.runtime?.stage || 'UNKNOWN';
    report.hfVideoSpace = {
      ok: stage === 'RUNNING' || stage === 'RUNNING_BUILDING',
      message: `Space ${spaceId} status: ${stage}${hfTok ? ' (dengan HF Token)' : ' (anonim — isi HF Token agar kuota lebih longgar)'}`
    };
  } catch (e) {
    report.hfVideoSpace = { ok: false, message: formatAxiosErr(`HF Space (${spaceId})`, e) };
  }

  // 5. Test Google Colab GPU T4 Tunnel (jika diisi)
  const colabUrl = (process.env.COLAB_VIDEO_API_URL || '').trim().replace(/\/$/, '');
  if (!colabUrl) {
    report.colabTunnel = { ok: false, message: 'Belum diisi (opsional — pakai notebook di folder colab_gpu_gratis/)' };
  } else {
    try {
      const r = await axios.get(`${colabUrl}/health`, { timeout: 15000 });
      report.colabTunnel = {
        ok: Boolean(r.data?.ok),
        message: `AKTIF • GPU: ${r.data?.gpu || 'Colab GPU'} • Model: ${r.data?.model || 'I2V'}`
      };
    } catch (e) {
      report.colabTunnel = { ok: false, message: formatAxiosErr('Colab Tunnel', e) };
    }
  }

  // 6. Test Hugging Face Free Image Space (FLUX.1-schnell Gratis Tanpa Kuota Router)
  try {
    const rImgSp = await axios.get('https://huggingface.co/api/spaces/black-forest-labs/FLUX.1-schnell', {
      headers: hfTok ? { Authorization: `Bearer ${hfTok}` } : undefined,
      timeout: 15000
    });
    const st = String(rImgSp.data?.runtime?.stage || 'UNKNOWN');
    report.pollinations = {
      ok: st === 'RUNNING' || st === 'RUNNING_BUILDING',
      message: `HF Free Image Space (FLUX.1-schnell) status: ${st}`
    };
  } catch (e) {
    report.pollinations = { ok: false, message: formatAxiosErr('HF Free Image Space', e) };
  }

  const anyOnlineOk = Boolean(report.pollinations.ok || report.pexels.ok || report.cloudflare.ok || report.huggingface.ok || report.hfVideoSpace.ok || report.colabTunnel.ok);
  res.json({ ok: true, anyOnlineOk, report });
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, uptimeSec: Math.round(process.uptime()), activeJobs: activeJobs.size });
});

app.get('/api/self-test', async (req, res) => {
  const hasFfmpeg = await checkCommandAvailable('ffmpeg');
  const hasAss = hasFfmpeg ? await checkFfmpegAssSupport() : false;
  const enc = await detectBestVideoEncoder();
  await ensureBuiltInAudioAssets().catch(() => {});
  await komik.ensureComicSfx(runFfmpeg).catch(() => {});
  const sfxReady = fs.existsSync(path.join(SFX_DIR, 'boom_impact.wav'));
  const komikSfxReady = fs.existsSync(path.join(__dirname, 'runtime_assets', 'sfx_komik', 'vine_boom.wav'));
  const remotionReady = fs.existsSync(path.join(__dirname, 'remotion', 'src', 'index.jsx'));
  const bgmCount = listFilesInDir(BGM_DIR, AUDIO_EXTS).length;
  res.json({
    ok: hasFfmpeg,
    ffmpeg: hasFfmpeg,
    assKaraoke: hasAss,
    videoEncoder: enc.label,
    sfxReady,
    komikSfxReady,
    remotionReady,
    bgmCount,
    geminiKeys: getGeminiKeyPool().length,
    hfTokens: getHuggingFaceTokenPool().length,
    colabConfigured: Boolean((process.env.COLAB_VIDEO_API_URL || '').trim())
  });
});

app.post('/api/colab/check', async (req, res) => {
  try {
    const incomingUrl = String(req.body?.colabVideoApiUrl || process.env.COLAB_VIDEO_API_URL || '').trim().replace(/\/$/, '');
    if (incomingUrl && !isValidHttpUrl(incomingUrl, true)) {
      return res.json({ ok: false, online: false, message: 'URL GPU T4 Colab tidak valid. Gunakan URL https://... dari Cloudflared/Ngrok.' });
    }
    if (req.body?.colabVideoApiUrl !== undefined) {
      process.env.COLAB_VIDEO_API_URL = incomingUrl;
      saveEnvFile();
    }
    if (!incomingUrl) {
      return res.json({ ok: false, online: false, message: 'URL GPU T4 Colab kosong (mode Zero-Colab / Veo Pro aktif).' });
    }
    const r = await axios.get(`${incomingUrl}/health`, { timeout: 12000 });
    res.json({
      ok: Boolean(r.data?.ok),
      online: Boolean(r.data?.ok),
      gpu: r.data?.gpu || 'GPU T4',
      model: r.data?.model || 'Wan 2.2 / LTX-2',
      message: `GPU T4 ONLINE (${r.data?.gpu || 'T4'} • ${r.data?.model || 'Wan 2.2 24fps'})`
    });
  } catch (err) {
    res.json({ ok: false, online: false, message: formatAxiosErr('GPU T4 Colab', err) });
  }
});

app.get('/api/job-status/:jobId', (req, res) => {
  const job = activeJobs.get(req.params.jobId);
  if (!job) return res.json({ ok: true, found: false });
  res.json({ ok: true, found: true, job });
});

app.get('/api/stream/:jobId', (req, res) => {
  const { jobId } = req.params;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  if (!sseClients.has(jobId)) sseClients.set(jobId, new Set());
  sseClients.get(jobId).add(res);

  // Kirim status terakhir segera bila browser reconnect di tengah jalan
  const existing = activeJobs.get(jobId);
  if (existing) {
    try { res.write(`data: ${JSON.stringify(existing)}\n\n`); } catch (_) {}
  }

  // Heartbeat setiap 8 detik agar koneksi SSE tidak pernah putus diam-diam / stuck
  const hb = setInterval(() => {
    try {
      res.write(`data: ${JSON.stringify({ step: 'heartbeat', ts: Date.now() })}\n\n`);
    } catch (_) {
      clearInterval(hb);
      const set = sseClients.get(jobId);
      if (set) {
        set.delete(res);
        if (set.size === 0) sseClients.delete(jobId);
      }
    }
  }, 8000);

  req.on('close', () => {
    clearInterval(hb);
    const set = sseClients.get(jobId);
    if (set) {
      set.delete(res);
      if (set.size === 0) sseClients.delete(jobId);
    }
  });
});

// HARDWARE PROFILE & REROLL KARAKTER UNIK (v26 Iris Xe + Multi-Style)
app.get('/api/hardware-profile', async (_req, res) => {
  try {
    const profile = await komik.getHardwareProfile({ refresh: true });
    res.json({ ok: true, profile });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/komik/reroll-cast', (req, res) => {
  const { topic = '', audience = 'teens', visualStyle = 'komik_2d' } = req.body || {};
  const cast = komik.generateCastFromTopic(null, topic, {
    audience,
    visualStyle,
    forceNew: true,
    nonce: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  });
  res.json({ ok: true, cast });
});

app.post('/api/cleanup-temp-images', (_req, res) => {
  try {
    let foldersCleaned = 0;
    let removedCount = 0;
    let freedBytes = 0;
    if (fs.existsSync(OUTPUT_ROOT)) {
      for (const entry of fs.readdirSync(OUTPUT_ROOT, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name === 'blueprints') continue;
        const jobDir = path.join(OUTPUT_ROOT, entry.name);
        const st = komik.cleanupJobIntermediateFiles(jobDir, { keepFinalVideo: 'output_v11_final.mp4', keepSnapshot: true });
        if (st.removedCount > 0) {
          foldersCleaned += 1;
          removedCount += st.removedCount;
          freedBytes += st.freedBytes;
        }
      }
    }
    res.json({ ok: true, foldersCleaned, removedCount, freedBytes });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// TAHAP 1: RISET MENDALAM & SUSUN BLUEPRINT (BISA DICEK & DIEDIT SEBELUM RENDER!)
app.post('/api/research-blueprint', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.topic && !body.remixUrl) {
      return res.status(400).json({ error: 'Masukkan Ide Topik atau URL Konten Ramai terlebih dahulu.' });
    }
    const blueprint = await runDeepResearchAndBlueprint(body);
    res.json({ ok: true, blueprint });
  } catch (err) {
    console.error('[Deep Research Error]:', err.message);
    res.status(400).json({ error: err.message });
  }
});

async function fetchWebPropImage(query, outPngPath) {
  const q = String(query || '').trim();
  if (!q) return false;
  // 1. Openverse API (Creative Commons resmi, gratis tanpa API key, foto benda/dokumen/tempat asli)
  try {
    const ovUrl = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=6`;
    const ovRes = await axios.get(ovUrl, {
      timeout: 9000,
      headers: { 'User-Agent': 'StudioKantorVirtualAI/26.0' }
    });
    for (const item of (ovRes.data?.results || [])) {
      const imgUrl = item.url || item.thumbnail;
      if (!imgUrl) continue;
      try {
        const imgRes = await axios.get(imgUrl, {
          responseType: 'arraybuffer',
          timeout: 10000,
          headers: { 'User-Agent': 'StudioKantorVirtualAI/26.0' }
        });
        const ct = String(imgRes.headers?.['content-type'] || '').toLowerCase();
        if ((ct.includes('jpeg') || ct.includes('jpg') || ct.includes('png') || ct.includes('webp')) && imgRes.data?.byteLength > 4000) {
          fs.writeFileSync(outPngPath, Buffer.from(imgRes.data));
          return true;
        }
      } catch (_) {}
    }
  } catch (_) {}

  // 2. Wikimedia Commons API (Cadangan tanpa API key)
  try {
    const searchUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(q)}&gsrlimit=6&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=900&format=json`;
    const r = await axios.get(searchUrl, {
      timeout: 9000,
      headers: { 'User-Agent': 'StudioKantorVirtualAI/26.0 (educational-video-tool)' }
    });
    const pages = Object.values(r.data?.query?.pages || {});
    for (const pg of pages) {
      const info = pg?.imageinfo?.[0];
      if (!info) continue;
      const mime = String(info.mime || '').toLowerCase();
      if (!mime.includes('jpeg') && !mime.includes('png') && !mime.includes('webp')) continue;
      const imgUrl = info.thumburl || info.url;
      if (!imgUrl) continue;
      const imgRes = await axios.get(imgUrl, {
        responseType: 'arraybuffer',
        timeout: 12000,
        headers: { 'User-Agent': 'StudioKantorVirtualAI/26.0' }
      });
      if (imgRes.data && imgRes.data.byteLength > 4000) {
        fs.writeFileSync(outPngPath, Buffer.from(imgRes.data));
        return true;
      }
    }
  } catch (_) {}

  // 2. Cadangan Pexels / Pixabay bila API key tersedia di .env
  try {
    if (await tryPexelsPhotoFallback(q, outPngPath, 0)) return true;
  } catch (_) {}
  try {
    if (await tryPixabayPhotoFallback(q, outPngPath, 0, 'cinematic_real')) return true;
  } catch (_) {}
  return false;
}

async function generateKomikPropImage(propPrompt, outPngPath, seed = 42) {
  const full = `${String(propPrompt || '').trim()}, bold black ink outlines, clean vibrant flat 2D comic illustration, centered clear object, no text, no watermark`.slice(0, 460);
  try {
    if (await tryCloudflareFluxFreeImage(full, outPngPath, 'flat_2d', seed)) return true;
  } catch (_) {}
  try {
    if (await tryPollinationsFreeImage(full, outPngPath, seed)) return true;
  } catch (_) {}
  try {
    if (await tryHuggingFaceSpaceFreeImage(full, outPngPath, seed, 'flat_2d')) return true;
  } catch (_) {}
  try {
    if (await tryGeminiFreeNativeImage(full, outPngPath, null)) return true;
  } catch (_) {}
  return false;
}

// TAHAP 2: RENDER VIDEO SINKRON PER ADEGAN DARI BLUEPRINT YANG SUDAH DIKUNCI
async function executeBlueprintRender(blueprint, jobId, geminiTtsVoice, sourceType = 'STUDIO_V16', overlayOpts = {}) {
  const hasFfmpeg = await checkCommandAvailable('ffmpeg');
  if (!hasFfmpeg) {
    throw new Error('FFmpeg belum terpasang di PC Anda. Instal lewat PowerShell: winget install Gyan.FFmpeg');
  }

  const inputCfg = { ...(blueprint.input || {}) };
  if (overlayOpts.overrideVisualStyle && VISUAL_STYLE_PROFILES[overlayOpts.overrideVisualStyle]) {
    inputCfg.visualStyle = overlayOpts.overrideVisualStyle;
    inputCfg.visualStyleLabel = getStyleProfile(inputCfg.visualStyle).label;
  }
  if (overlayOpts.overrideAudience && AUDIENCE_PROFILES[overlayOpts.overrideAudience]) {
    inputCfg.audience = overlayOpts.overrideAudience;
    inputCfg.audienceLabel = getAudienceProfile(inputCfg.audience).label;
  }
  if (overlayOpts.overrideMarketLang === 'id' || overlayOpts.overrideMarketLang === 'en') {
    inputCfg.marketLang = overlayOpts.overrideMarketLang;
  }
  if (overlayOpts.overrideSubjectMode) {
    inputCfg.subjectMode = overlayOpts.overrideSubjectMode;
  }
  const activeEngine = overlayOpts.renderEngine || inputCfg.renderEngine || 'auto';
  if (shouldUseRemotionActorEngine(inputCfg.visualStyle || 'real_engine_3d', activeEngine)) {
    return komik.executeKomikRender({
      blueprint: { ...blueprint, input: { ...inputCfg, renderEngine: activeEngine } },
      jobId,
      sourceType,
      overlayOpts,
      deps: {
        generateSceneVoiceover,
        runFfmpeg,
        getMediaDurationSec,
        trimAudioSilenceSafe,
        sendEvent,
        addItemToQcQueue,
        getStyleProfile,
        OUTPUT_ROOT,
        BGM_DIR,
        fetchWebPropImage,
        generatePropImage: generateKomikPropImage,
        getPort: () => activePort || Number(process.env.PORT) || 3000
      }
    });
  }
  const episodes = blueprint.episodes || [];
  const totalEpisodes = episodes.length;
  const producedItems = [];

  for (let epIdx = 0; epIdx < totalEpisodes; epIdx++) {
    const ep = episodes[epIdx];
    const subId = totalEpisodes > 1 ? `${jobId}_ep${epIdx + 1}` : jobId;
    const jobDir = path.join(OUTPUT_ROOT, subId);
    fs.mkdirSync(jobDir, { recursive: true });
    writeJsonSafe(path.join(jobDir, 'blueprint_snapshot.json'), {
      factSheet: blueprint.factSheet,
      characterBible: blueprint.characterBible,
      input: inputCfg,
      episode: ep
    });

    const epBadge = totalEpisodes > 1 ? `EPISODE ${epIdx + 1}/${totalEpisodes}` : (VISUAL_STYLE_PROFILES[inputCfg.visualStyle]?.label || 'AI STUDIO').split('/')[0].trim().toUpperCase();
    const episodeSeed = ((Date.now() % 700000) + Math.floor(Math.random() * 250000) + (epIdx * 997));
    const anchorPngPath = path.join(jobDir, 'scene_1.png');
    let prevLastFramePath = null;
    let visionDnaLock = '';
    const scenes = ep.scenes || [];
    const sceneMetaList = [];
    const imageEnginesUsed = new Set();
    const ttsEnginesUsed = new Set();
    let trueMotionCount = 0;
    let threeBeatCount = 0;
    let twoBeatCount = 0;

    const basePct = Math.round((epIdx / totalEpisodes) * 100);
    const epSpan = Math.round(100 / totalEpisodes);

    for (let sIdx = 0; sIdx < scenes.length; sIdx++) {
      const sc = scenes[sIdx];
      const scNum = sIdx + 1;
      if (sIdx > 0) await new Promise((r) => setTimeout(r, 600));

      if (jobId) {
        sendEvent(jobId, {
          step: 'voice',
          agent: 'karya',
          bubble: `Ep ${epIdx + 1}: Rekam suara Adegan ${scNum}/${scenes.length}...`,
          progress: basePct + Math.round(epSpan * (0.05 + (sIdx / scenes.length) * 0.78))
        });
      }

      const rawAudioFile = `scene_${scNum}_raw.mp3`;
      const rawAudioPath = path.join(jobDir, rawAudioFile);
      const ttsUsed = await generateSceneVoiceover(
        sc.spokenLine,
        rawAudioPath,
        inputCfg.marketLang || 'id',
        geminiTtsVoice || process.env.GEMINI_TTS_VOICE || 'Kore',
        inputCfg.audience || 'kids_tk_sd'
      );
      ttsEnginesUsed.add(ttsUsed);
      // Pangkas hening awal/akhir berlebih agar durasi adegan tetap padat & sinkron (tidak membengkak jadi 15 dtk!)
      await trimAudioSilenceSafe(rawAudioPath);

      const rawAudDur = Math.max(1.0, await getMediaDurationSec(rawAudioPath));
      const isLastScene = sIdx === scenes.length - 1;
      // Adegan terakhir diberi hold 1.25 dtk agar closing question terbaca & BGM fade-out sinematik
      const breathPad = isLastScene ? 1.25 : 0.25;
      const slotDurSec = Number((rawAudDur + breathPad).toFixed(3));
      const paddedAudioFile = `scene_${scNum}_pad.mp3`;
      const paddedAudioPath = path.join(jobDir, paddedAudioFile);

      await runFfmpeg([
        '-i', toRelPosix(rawAudioPath),
        '-af', `apad=pad_dur=${breathPad}`,
        '-t', slotDurSec.toFixed(3),
        '-c:a', 'libmp3lame',
        '-b:a', '128k',
        toRelPosix(paddedAudioPath)
      ]);

      if (jobId) {
        sendEvent(jobId, {
          step: 'image',
          agent: 'gaya',
          bubble: `Ep ${epIdx + 1}: Melukis visual AI Adegan ${scNum}/${scenes.length}...`,
          progress: basePct + Math.round(epSpan * (0.08 + ((sIdx + 0.45) / scenes.length) * 0.78))
        });
      }

      const imgFile = `scene_${scNum}.png`;
      const imgPath = path.join(jobDir, imgFile);
      const fadeDur = 0.16;
      const clipDurSec = sIdx < scenes.length - 1 ? Number((slotDurSec + fadeDur).toFixed(3)) : slotDurSec;
      const clipFile = `scene_${scNum}.mp4`;
      const clipPath = path.join(jobDir, clipFile);

      const showTopTitle = typeof overlayOpts.showTopTitle === 'boolean'
        ? overlayOpts.showTopTitle
        : (process.env.SHOW_TOP_TITLE_OVERLAY === 'true');
      const showSubtitles = typeof overlayOpts.showSubtitles === 'boolean'
        ? overlayOpts.showSubtitles
        : (process.env.SHOW_KARAOKE_SUBTITLES !== 'false');

      if (isLastScene && !sc.closingQuestion) {
        sc.closingQuestion = ep.closingQuestion || blueprint.factSheet?.practicalTakeaway || '';
      }
      const refForScene = (sc.sameLocationAsPrev !== false && prevLastFramePath && fs.existsSync(prevLastFramePath))
        ? prevLastFramePath
        : (sIdx > 0 && fs.existsSync(anchorPngPath) ? anchorPngPath : null);
      const enableTwoBeat = typeof overlayOpts.enableTwoBeat === 'boolean'
        ? overlayOpts.enableTwoBeat
        : (process.env.ENABLE_TWO_BEAT_FALLBACK !== 'false');
      const enableThreeBeat = typeof overlayOpts.enableThreeBeat === 'boolean'
        ? overlayOpts.enableThreeBeat
        : (process.env.ENABLE_THREE_BEAT_FALLBACK !== 'false');
      const enableCinemaGrade = typeof overlayOpts.enableCinemaGrade === 'boolean'
        ? overlayOpts.enableCinemaGrade
        : (process.env.ENABLE_CINEMA_GRADE !== 'false');
      const activeMotionMode = overlayOpts.motionMode || process.env.MOTION_MODE || 'HERO_I2V_3BEAT';

      const { engine: imgEngine, usedStockVideo, isTrueMotion, isThreeBeat, isTwoBeat, motionNote } = await generateFreeSceneVisual({
        jobDir,
        sceneIndex: sIdx,
        totalScenes: scenes.length,
        episodeBadgeText: epBadge,
        sceneData: sc,
        visualStyle: inputCfg.visualStyle || 'real_engine_3d',
        audience: inputCfg.audience || 'kids_tk_sd',
        characterBible: blueprint.characterBible,
        worldAnchor: blueprint.worldAnchor || '',
        visionDnaLock,
        audioDurSec: rawAudDur,
        clipDurSec,
        outMp4Path: clipPath,
        outPngPath: imgPath,
        marketLang: inputCfg.marketLang || 'id',
        referencePngPath: refForScene,
        sceneSeed: episodeSeed + sIdx * 13,
        showTopTitle,
        showSubtitles,
        enableTwoBeat,
        enableThreeBeat,
        enableCinemaGrade,
        motionMode: activeMotionMode,
        audioPath: rawAudioPath
      });
      // Setelah Adegan #1 jadi, ekstrak Vision DNA Character Lock untuk mengunci wajah & baju di Adegan #2..N!
      if (sIdx === 0 && fs.existsSync(imgPath) && !String(imgEngine).includes('Offline')) {
        visionDnaLock = await extractVisionDnaFromAnchor(imgPath, inputCfg.visualStyle || 'real_engine_3d');
      }
      if (isTrueMotion || usedStockVideo) trueMotionCount += 1;
      if (isThreeBeat) threeBeatCount += 1;
      if (isTwoBeat) twoBeatCount += 1;
      imageEnginesUsed.add(imgEngine);
      if (usedStockVideo && !fs.existsSync(imgPath)) {
        await runFfmpeg(['-i', toRelPosix(clipPath), '-vframes', '1', toRelPosix(imgPath)]);
      }

      // Ekstrak frame terakhir klip ini untuk Last-Frame Chaining adegan berikutnya (jika masih lokasi sama)
      try {
        const lastFrPath = path.join(jobDir, `scene_${scNum}_lastframe.png`);
        await runFfmpeg(['-sseof', '-0.12', '-i', toRelPosix(clipPath), '-vframes', '1', '-q:v', '2', toRelPosix(lastFrPath)], 25000);
        if (fs.existsSync(lastFrPath) && fs.statSync(lastFrPath).size > 3000) {
          prevLastFramePath = lastFrPath;
        }
      } catch (_) {}

      sceneMetaList.push({
        sceneNumber: scNum,
        sectionLabel: sc.sectionLabel,
        continuityBridge: sc.continuityBridge || '',
        sameLocationAsPrev: Boolean(sc.sameLocationAsPrev),
        visualStateStart: sc.visualStateStart || '',
        visualStateEnd: sc.visualStateEnd || '',
        spokenLine: sc.spokenLine,
        onScreenText: sc.onScreenText,
        visualDemo: sc.visualDemo || komik.sanitizeVisualDemo(null, sc.spokenLine, inputCfg.audience || 'kids_tk_sd'),
        closingQuestion: sc.closingQuestion || '',
        sfxCue: sc.sfxCue || 'none',
        videoKeywords: sc.videoKeywords || '',
        shotType: sc.shotType || 'medium_action',
        visualPrompt: sc.visualPrompt,
        fluxPrompt: sc.fluxPrompt || '',
        pollinationsPrompt: sc.pollinationsPrompt || '',
        beat2Prompt: sc.beat2Prompt || '',
        beat2FluxPrompt: sc.beat2FluxPrompt || '',
        beat3Prompt: sc.beat3Prompt || '',
        beat3FluxPrompt: sc.beat3FluxPrompt || '',
        motionPrompt: sc.motionPrompt || '',
        veoPrompt: sc.veoPrompt || '',
        cameraMotion: sc.cameraMotion,
        imageFile: imgFile,
        imageUrl: `/output/${subId}/${imgFile}`,
        rawAudioFile,
        paddedAudioFile,
        clipFile,
        rawAudDurSec: rawAudDur,
        slotDurSec,
        clipDurSec,
        imageEngine: imgEngine,
        isTrueMotion: Boolean(isTrueMotion),
        isThreeBeat: Boolean(isThreeBeat),
        isTwoBeat: Boolean(isTwoBeat),
        motionNote: motionNote || ''
      });
    }

    if (jobId) {
      sendEvent(jobId, {
        step: 'assemble',
        agent: 'lobi',
        bubble: `Merakit transisi xfade & BGM Episode ${epIdx + 1}...`,
        progress: basePct + Math.round(epSpan * 0.92)
      });
    }

    const enableSfx = typeof overlayOpts.enableSfx === 'boolean'
      ? overlayOpts.enableSfx
      : (process.env.ENABLE_AUTO_SFX !== 'false');
    const finalMp4Path = path.join(jobDir, 'output_v11_final.mp4');
    let hasBgm = false;
    let hasSfx = false;
    const useRemotionCinema = overlayOpts.renderEngine === 'ai_cinema' || overlayOpts.renderEngine === 'auto';
    if (useRemotionCinema) {
      try {
        const bgmFile = pickBestBgmFile(inputCfg.audience || 'kids_tk_sd', inputCfg.visualStyle || 'real_engine_3d');
        const cRes = await komik.renderCinemaWithRemotion({
          subId,
          jobDir,
          sceneMetaList,
          outVideoPath: finalMp4Path,
          hookTitle: ep.hook || ep.episodeTitle || '',
          closingQuestion: ep.closingQuestion || '',
          visualStyle: inputCfg.visualStyle || 'real_engine_3d',
          audience: inputCfg.audience || 'kids_tk_sd',
          marketLang: inputCfg.marketLang || 'id',
          showSubtitles: overlayOpts.showSubtitles !== false,
          bgmAbsPath: bgmFile,
          port: activePort || Number(process.env.PORT) || 3000,
          onProgress: (p) => {
            if (jobId) {
              sendEvent(jobId, {
                step: 'assemble',
                agent: 'lobi',
                bubble: `Remotion 2.5D Cinema Polish: ${Math.round(p * 100)}%`,
                progress: basePct + Math.round(epSpan * (0.88 + p * 0.10))
              });
            }
          }
        });
        hasBgm = cRes.hasBgm;
        hasSfx = cRes.hasSfx;
      } catch (cinErr) {
        console.warn('[CinemaEpisode fallback ke FFmpeg]:', cinErr.message);
        const fRes = await assembleEpisodeFromSceneAssets({
          jobDir,
          sceneMetaList,
          outVideoPath: finalMp4Path,
          enableSfx,
          audience: inputCfg.audience || 'kids_tk_sd',
          visualStyle: inputCfg.visualStyle || 'real_engine_3d'
        });
        hasBgm = fRes.hasBgm;
        hasSfx = fRes.hasSfx;
      }
    } else {
      const fRes = await assembleEpisodeFromSceneAssets({
        jobDir,
        sceneMetaList,
        outVideoPath: finalMp4Path,
        enableSfx,
        audience: inputCfg.audience || 'kids_tk_sd',
        visualStyle: inputCfg.visualStyle || 'real_engine_3d'
      });
      hasBgm = fRes.hasBgm;
      hasSfx = fRes.hasSfx;
    }

    const totalDurSec = Math.round(sceneMetaList.reduce((acc, s) => acc + s.slotDurSec, 0));
    const videoUrl = `/output/${subId}/output_v11_final.mp4`;
    const styleLabel = VISUAL_STYLE_PROFILES[inputCfg.visualStyle]?.label || inputCfg.visualStyle;
    const motionBadge = trueMotionCount > 0 && threeBeatCount > 0
      ? `Hero I2V ${trueMotionCount} + 3-Beat ${threeBeatCount}`
      : (trueMotionCount > 0
          ? `True Motion ${trueMotionCount}/${scenes.length}`
          : (threeBeatCount > 0
              ? `3-Beat Micro-Cut ${threeBeatCount}/${scenes.length}`
              : (twoBeatCount > 0 ? `2-Beat Acting ${twoBeatCount}/${scenes.length}` : 'Camera Motion')));
    const audioBadges = [Array.from(ttsEnginesUsed).join('/'), hasSfx ? 'SFX' : null, hasBgm ? 'Auto-Duck BGM' : null].filter(Boolean).join(' + ');
    const summary = `${styleLabel} • ${motionBadge} • ${audioBadges} • ${totalDurSec}s`;

    const itemObj = {
      subJobId: subId,
      part: epIdx + 1,
      topic: ep.episodeTitle || `${inputCfg.topic}${totalEpisodes > 1 ? ` (Ep ${epIdx + 1}/${totalEpisodes})` : ''}`,
      episodeBadge: epBadge,
      durationSec: totalDurSec,
      visualStyle: inputCfg.visualStyle || 'real_engine_3d',
      visualStyleLabel: styleLabel,
      audience: inputCfg.audience || 'kids_tk_sd',
      audienceLabel: getAudienceProfile(inputCfg.audience).label,
      marketLang: inputCfg.marketLang || 'id',
      sourceType,
      sourceReference: inputCfg.remixUrl || null,
      isAiGenerated: true,
      engineSummary: summary,
      factSheet: blueprint.factSheet,
      characterBible: blueprint.characterBible,
      worldAnchor: blueprint.worldAnchor || '',
      visionDnaLock,
      closingQuestion: ep.closingQuestion || '',
      scenesMeta: sceneMetaList,
      package: {
        hook: ep.hook,
        voiceoverScript: scenes.map((s) => s.spokenLine).join(' '),
        fbCaption: ep.fbCaption,
        tiktokCaption: ep.tiktokCaption,
        igCaption: ep.igCaption,
        fbFirstComment: ep.fbFirstComment
      },
      videoUrl
    };

    // Pembersihan otomatis gambar/klip/audio sementara setelah MP4 final terverifikasi sebelum disimpan ke QC
    const cleanStats = komik.cleanupJobIntermediateFiles(jobDir, { keepFinalVideo: 'output_v11_final.mp4', keepSnapshot: true });
    if (cleanStats.removedCount > 0) {
      itemObj.hasSceneThumbs = false;
      itemObj.cleanedTempFiles = cleanStats.removedCount;
      itemObj.scenesMeta = (itemObj.scenesMeta || []).map((sm) => ({ ...sm, imageUrl: null }));
    }
    await addItemToQcQueue(itemObj);
    producedItems.push(itemObj);
  }

  return producedItems;
}

app.post('/api/render-blueprint', async (req, res) => {
  const {
    jobId,
    blueprint,
    geminiTtsVoice = 'Kore',
    showTopTitle = false,
    showSubtitles = true,
    enableSfx = true,
    enableTwoBeat = true,
    enableThreeBeat = true,
    enableCinemaGrade = true,
    motionMode = '',
    renderEngine = 'auto',
    overrideVisualStyle = '',
    overrideAudience = '',
    overrideMarketLang = '',
    overrideSubjectMode = ''
  } = req.body || {};
  const cleanJobId = sanitizeJobId(jobId);
  if (!cleanJobId || !blueprint || !Array.isArray(blueprint.episodes)) {
    return res.status(400).json({ error: 'Blueprint atau Job ID tidak valid. Jalankan Tahap 1 (Riset Materi) terlebih dahulu.' });
  }
  activeJobs.set(cleanJobId, { jobId: cleanJobId, status: 'running', progress: 2, agent: 'lobi', bubble: 'Memulai render studio v26 (Next-Gen AI 2026: Gemini 4 + Wan 2.2 + LTX-2.5)...', createdAt: Date.now(), updatedAt: Date.now() });
  res.json({ ok: true, jobId: cleanJobId });

  try {
    const results = await executeBlueprintRender(
      blueprint,
      cleanJobId,
      geminiTtsVoice,
      blueprint.input?.contentMode === 'remix_link' ? 'REMIX_LINK_V26' : 'STUDIO_V26',
      {
        showTopTitle: Boolean(showTopTitle),
        showSubtitles: showSubtitles !== false,
        enableSfx: enableSfx !== false,
        enableTwoBeat: enableTwoBeat !== false,
        enableThreeBeat: enableThreeBeat !== false,
        enableCinemaGrade: enableCinemaGrade !== false,
        motionMode: motionMode || process.env.MOTION_MODE || 'HERO_I2V_3BEAT',
        renderEngine: renderEngine || 'auto',
        overrideVisualStyle,
        overrideAudience,
        overrideMarketLang,
        overrideSubjectMode
      }
    );
    sendEvent(cleanJobId, {
      step: 'done',
      agent: 'qc',
      bubble: `Selesai! ${results.length} video + Fact Sheet masuk Meja QC!`,
      progress: 100,
      results
    });
  } catch (err) {
    console.error('[Render Blueprint Error]:', err);
    sendEvent(cleanJobId, {
      step: 'error',
      agent: 'lobi',
      bubble: 'Render dihentikan karena kendala!',
      error: err.message
    });
  }
});

// ============================================================================
// MEJA QC v11: REROLL 1 ADEGAN (GAMBAR / TEKS) & RAKIT ULANG MP4 CEPAT
// ============================================================================
app.post('/api/qc/reroll-scene', async (req, res) => {
  try {
    const { qcId, sceneNumber, newVisualPrompt, newMotionPrompt, newOnScreenText, newCameraMotion } = req.body || {};
    const queue = readJsonSafe(QC_QUEUE_PATH, []);
    const qIdx = queue.findIndex((q) => q.qcId === qcId);
    if (qIdx === -1) return res.status(404).json({ error: 'Item QC tidak ditemukan.' });

    const item = queue[qIdx];
    if (item.visualStyle === komik.KOMIK_STYLE_KEY) {
      const sIdx = (item.scenesMeta || []).findIndex((s) => Number(s.sceneNumber) === Number(sceneNumber));
      if (sIdx === -1) return res.status(404).json({ error: `Adegan #${sceneNumber} tidak ditemukan.` });
      const sc = item.scenesMeta[sIdx];
      if (newOnScreenText !== undefined && newOnScreenText.trim() !== '') sc.textFx = newOnScreenText.trim().toUpperCase().slice(0, 12);
      if (newCameraMotion) sc.camera = newCameraMotion;
      const jobDir = path.join(OUTPUT_ROOT, qcId);
      const { sceneMetaList, totalFrames } = await komik.renderEpisodeWithRemotion({
        subId: qcId,
        jobDir,
        ep: { episodeTitle: item.topic, hook: item.package?.hook, closingQuestion: item.closingQuestion, scenes: item.scenesMeta },
        inputCfg: { audience: item.audience, marketLang: item.marketLang },
        overlayOpts: { showSubtitles: true, enableSfx: true },
        deps: {
          generateSceneVoiceover, runFfmpeg, getMediaDurationSec, trimAudioSilenceSafe, BGM_DIR,
          fetchWebPropImage, generatePropImage: generateKomikPropImage,
          getPort: () => activePort || Number(process.env.PORT) || 3000
        }
      });
      item.scenesMeta = sceneMetaList;
      item.durationSec = Math.round(totalFrames / 30);
      await withQcQueueLock(() => {
        const latestQ = readJsonSafe(QC_QUEUE_PATH, []);
        const idx = latestQ.findIndex((q) => q.qcId === qcId);
        if (idx !== -1) { latestQ[idx] = item; writeJsonSafe(QC_QUEUE_PATH, latestQ); }
      });
      return res.json({ ok: true, message: `Baris #${sceneNumber} Komik 2D di-render ulang via Remotion!`, item });
    }
    const sIdx = (item.scenesMeta || []).findIndex((s) => Number(s.sceneNumber) === Number(sceneNumber));
    if (sIdx === -1) return res.status(404).json({ error: `Adegan #${sceneNumber} tidak ditemukan.` });

    const jobDir = path.join(OUTPUT_ROOT, qcId);
    const sc = item.scenesMeta[sIdx];
    if (newVisualPrompt !== undefined && newVisualPrompt.trim() !== '') {
      sc.visualPrompt = newVisualPrompt.trim();
      delete sc.fluxPrompt;
      delete sc.pollinationsPrompt;
    }
    if (newMotionPrompt !== undefined && newMotionPrompt.trim() !== '') sc.motionPrompt = newMotionPrompt.trim();
    if (newOnScreenText !== undefined && newOnScreenText.trim() !== '') sc.onScreenText = newOnScreenText.trim().toUpperCase();
    if (newCameraMotion) sc.cameraMotion = newCameraMotion;

    const imgPath = path.join(jobDir, sc.imageFile);
    const clipPath = path.join(jobDir, sc.clipFile);

    const freshSeed = (Date.now() % 700000) + Math.floor(Math.random() * 250000);
    const { engine: imgEngine, usedStockVideo, isTrueMotion, isThreeBeat, isTwoBeat, motionNote } = await generateFreeSceneVisual({
      jobDir,
      sceneIndex: sIdx,
      totalScenes: item.scenesMeta.length,
      episodeBadgeText: item.episodeBadge || 'VIDEO',
      sceneData: sc,
      visualStyle: item.visualStyle || 'real_engine_3d',
      audience: item.audience || 'kids_tk_sd',
      characterBible: item.characterBible || '',
      worldAnchor: item.worldAnchor || '',
      visionDnaLock: item.visionDnaLock || '',
      audioDurSec: sc.rawAudDurSec || 4.0,
      clipDurSec: sc.clipDurSec || 4.5,
      outMp4Path: clipPath,
      outPngPath: imgPath,
      marketLang: item.marketLang || 'id',
      sceneSeed: freshSeed,
      showTopTitle: process.env.SHOW_TOP_TITLE_OVERLAY === 'true',
      showSubtitles: process.env.SHOW_KARAOKE_SUBTITLES !== 'false'
    });
    sc.imageEngine = imgEngine;
    sc.isTrueMotion = Boolean(isTrueMotion);
    sc.isThreeBeat = Boolean(isThreeBeat);
    sc.isTwoBeat = Boolean(isTwoBeat);
    sc.motionNote = motionNote || '';
    if (usedStockVideo) {
      await runFfmpeg(['-i', toRelPosix(clipPath), '-vframes', '1', toRelPosix(imgPath)]);
    }

    const finalMp4Path = path.join(jobDir, 'output_v11_final.mp4');
    await assembleEpisodeFromSceneAssets({
      jobDir,
      sceneMetaList: item.scenesMeta,
      outVideoPath: finalMp4Path,
      audience: item.audience || 'kids_tk_sd',
      visualStyle: item.visualStyle || 'real_engine_3d'
    });

    item.scenesMeta[sIdx] = sc;
    await withQcQueueLock(() => {
      const latestQ = readJsonSafe(QC_QUEUE_PATH, []);
      const idx = latestQ.findIndex((q) => q.qcId === qcId);
      if (idx !== -1) {
        latestQ[idx] = item;
        writeJsonSafe(QC_QUEUE_PATH, latestQ);
      }
    });

    res.json({
      ok: true,
      message: `Gambar Adegan #${sceneNumber} berhasil diganti (${imgEngine}) & video MP4 dirakit ulang!`,
      item
    });
  } catch (err) {
    console.error('[Reroll Scene Error]:', err);
    res.status(500).json({ error: err.message });
  }
});


// MEJA QC v15: REROLL SEMUA ADEGAN SEKALIGUS (TANPA ULANG RISET & TTS!)
app.post('/api/qc/reroll-all', async (req, res) => {
  try {
    const { qcId } = req.body || {};
    const queue = readJsonSafe(QC_QUEUE_PATH, []);
    const qIdx = queue.findIndex((q) => q.qcId === qcId);
    if (qIdx === -1) return res.status(404).json({ error: 'Item QC tidak ditemukan.' });

    const item = queue[qIdx];
    const scenes = item.scenesMeta || [];
    if (scenes.length === 0) return res.status(400).json({ error: 'Tidak ada daftar adegan untuk di-reroll.' });

    const jobDir = path.join(OUTPUT_ROOT, qcId);
    const baseSeed = Math.floor(Math.random() * 800000) + 100000;
    const anchorPngPath = path.join(jobDir, 'scene_1.png');
    let visionDnaLock = '';
    let trueMotionCount = 0;
    const enginesUsed = new Set();

    for (let sIdx = 0; sIdx < scenes.length; sIdx++) {
      const sc = scenes[sIdx];
      const imgPath = path.join(jobDir, sc.imageFile);
      const clipPath = path.join(jobDir, sc.clipFile);

      const { engine: imgEngine, usedStockVideo, isTrueMotion, isThreeBeat, isTwoBeat, motionNote } = await generateFreeSceneVisual({
        jobDir,
        sceneIndex: sIdx,
        totalScenes: scenes.length,
        episodeBadgeText: item.episodeBadge || 'VIDEO',
        sceneData: sc,
        visualStyle: item.visualStyle || 'real_engine_3d',
        audience: item.audience || 'kids_tk_sd',
        characterBible: item.characterBible || '',
        worldAnchor: item.worldAnchor || '',
        visionDnaLock,
        audioDurSec: sc.rawAudDurSec || 4.0,
        clipDurSec: sc.clipDurSec || 4.5,
        outMp4Path: clipPath,
        outPngPath: imgPath,
        marketLang: item.marketLang || 'id',
        referencePngPath: sIdx > 0 && fs.existsSync(anchorPngPath) ? anchorPngPath : null,
        sceneSeed: baseSeed + sIdx * 17,
        showTopTitle: process.env.SHOW_TOP_TITLE_OVERLAY === 'true',
        showSubtitles: process.env.SHOW_KARAOKE_SUBTITLES !== 'false'
      });

      if (sIdx === 0 && fs.existsSync(imgPath) && !String(imgEngine).includes('Offline')) {
        visionDnaLock = await extractVisionDnaFromAnchor(imgPath, item.visualStyle || 'real_engine_3d');
        item.visionDnaLock = visionDnaLock;
      }
      sc.imageEngine = imgEngine;
      sc.isTrueMotion = Boolean(isTrueMotion);
      sc.isThreeBeat = Boolean(isThreeBeat);
      sc.isTwoBeat = Boolean(isTwoBeat);
      sc.motionNote = motionNote || '';
      enginesUsed.add(imgEngine);
      if (isTrueMotion || usedStockVideo) trueMotionCount += 1;
      if (usedStockVideo && !fs.existsSync(imgPath)) {
        await runFfmpeg(['-i', toRelPosix(clipPath), '-vframes', '1', toRelPosix(imgPath)]);
      }
      scenes[sIdx] = sc;
    }

    const finalMp4Path = path.join(jobDir, 'output_v11_final.mp4');
    const { hasBgm, hasSfx } = await assembleEpisodeFromSceneAssets({
      jobDir,
      sceneMetaList: scenes,
      outVideoPath: finalMp4Path,
      enableSfx: process.env.ENABLE_AUTO_SFX !== 'false',
      audience: item.audience || 'kids_tk_sd',
      visualStyle: item.visualStyle || 'real_engine_3d'
    });

    const motionBadge = trueMotionCount > 0 ? `True Motion ${trueMotionCount}/${scenes.length}` : 'Camera Motion';
    item.scenesMeta = scenes;
    item.engineSummary = `${item.visualStyleLabel || 'AI Studio'} • ${motionBadge} • ${Array.from(enginesUsed).slice(0, 2).join('/')} • ${hasSfx ? 'SFX + ' : ''}${hasBgm ? 'BGM • ' : ''}${item.durationSec || 30}s`;
    await withQcQueueLock(() => {
      const latestQ = readJsonSafe(QC_QUEUE_PATH, []);
      const idx = latestQ.findIndex((q) => q.qcId === qcId);
      if (idx !== -1) {
        latestQ[idx] = item;
        writeJsonSafe(QC_QUEUE_PATH, latestQ);
      }
    });

    res.json({
      ok: true,
      message: `Seluruh ${scenes.length} adegan berhasil di-render ulang (${Array.from(enginesUsed).slice(0, 2).join(', ')})!`,
      item
    });
  } catch (err) {
    console.error('[Reroll All Error]:', err);
    res.status(500).json({ error: err.message });
  }
});

function checkMediaHasAudioStream(filePath) {
  return new Promise((resolve) => {
    execFile(
      FFPROBE_BIN,
      ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=codec_type', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
      { cwd: __dirname, timeout: 10000 },
      (err, stdout) => {
        if (err) return resolve(false);
        resolve(String(stdout || '').trim().toLowerCase().includes('audio'));
      }
    );
  });
}

// MEJA QC v21: UPLOAD KLIP VEO PRO (.MP4) PER ADEGAN + PERTAHANKAN AUDIO & LIP-SYNC ASLI VEO!
app.post('/api/qc/replace-scene-video/:qcId/:sceneNumber', express.raw({ type: '*/*', limit: '250mb' }), async (req, res) => {
  try {
    const { qcId, sceneNumber } = req.params;
    const keepAudioRequested = String(req.query.keepAudio || '1') !== '0';
    const queue = readJsonSafe(QC_QUEUE_PATH, []);
    const qIdx = queue.findIndex((q) => q.qcId === qcId);
    if (qIdx === -1) return res.status(404).json({ error: 'Item QC tidak ditemukan.' });

    const item = queue[qIdx];
    const sIdx = (item.scenesMeta || []).findIndex((s) => Number(s.sceneNumber) === Number(sceneNumber));
    if (sIdx === -1) return res.status(404).json({ error: `Adegan #${sceneNumber} tidak ditemukan.` });
    if (!req.body || req.body.length < 5000) return res.status(400).json({ error: 'File MP4 tidak valid atau kosong.' });

    const jobDir = path.join(OUTPUT_ROOT, qcId);
    const sc = item.scenesMeta[sIdx];
    const imgPath = path.join(jobDir, sc.imageFile);
    const clipPath = path.join(jobDir, sc.clipFile);
    const paddedAudioPath = path.join(jobDir, sc.paddedAudioFile);
    const ttsBackupPath = path.join(jobDir, `scene_${sceneNumber}_tts_backup.mp3`);
    const rawUploadPath = path.join(jobDir, `veo_raw_${sceneNumber}_${Date.now()}.mp4`);
    const normPath = path.join(jobDir, `veo_norm_${sceneNumber}.mp4`);

    fs.writeFileSync(rawUploadPath, req.body);
    let usedNativeAudio = false;
    try {
      const hasAudioTrack = keepAudioRequested && (await checkMediaHasAudioStream(rawUploadPath));
      const rawUploadDur = await getMediaDurationSec(rawUploadPath);

      // Jika audio & lip-sync asli Veo dipakai, sesuaikan durasi adegan agar dialog 8-10s Veo tidak terpotong!
      let targetSlotDur = sc.slotDurSec || 4.25;
      let targetClipDur = sc.clipDurSec || 4.5;
      const fadeDur = 0.16;
      if (hasAudioTrack && rawUploadDur >= 1.8) {
        targetSlotDur = Number(Math.min(12.0, Math.max(2.2, rawUploadDur)).toFixed(3));
        targetClipDur = sIdx < item.scenesMeta.length - 1 ? Number((targetSlotDur + fadeDur).toFixed(3)) : targetSlotDur;
      }

      await normalizeMotionVideoToVertical(rawUploadPath, targetClipDur, normPath);

      if (hasAudioTrack) {
        if (fs.existsSync(paddedAudioPath) && !fs.existsSync(ttsBackupPath)) {
          fs.copyFileSync(paddedAudioPath, ttsBackupPath);
        }
        await runFfmpeg([
          '-i', toRelPosix(rawUploadPath),
          '-af', `apad=pad_dur=2,atrim=0:${targetSlotDur.toFixed(3)},aresample=24000,aformat=channel_layouts=mono`,
          '-c:a', 'libmp3lame',
          '-b:a', '128k',
          toRelPosix(paddedAudioPath)
        ]);
        sc.rawAudDurSec = targetSlotDur;
        sc.slotDurSec = targetSlotDur;
        sc.clipDurSec = targetClipDur;
        usedNativeAudio = true;
      } else if (fs.existsSync(ttsBackupPath)) {
        // Kembalikan audio TTS asli jika user memilih pakai TTS saja
        fs.copyFileSync(ttsBackupPath, paddedAudioPath);
        const restoredDur = await getMediaDurationSec(paddedAudioPath);
        sc.slotDurSec = Number(restoredDur.toFixed(3));
        sc.rawAudDurSec = Math.max(1.0, Number((restoredDur - 0.25).toFixed(3)));
        sc.clipDurSec = sIdx < item.scenesMeta.length - 1 ? Number((sc.slotDurSec + fadeDur).toFixed(3)) : sc.slotDurSec;
        targetClipDur = sc.clipDurSec;
      }

      await applySceneOverlaysToVideo({
        jobDir,
        sceneIndex: sIdx,
        totalScenes: item.scenesMeta.length,
        sceneData: sc,
        inputVideoPath: normPath,
        audioDurSec: sc.rawAudDurSec || 4.0,
        clipDurSec: targetClipDur,
        outMp4Path: clipPath,
        marketLang: item.marketLang || 'id',
        showTopTitle: process.env.SHOW_TOP_TITLE_OVERLAY === 'true',
        showSubtitles: process.env.SHOW_KARAOKE_SUBTITLES !== 'false'
      });
      await runFfmpeg(['-i', toRelPosix(normPath), '-vframes', '1', toRelPosix(imgPath)]);
    } finally {
      if (fs.existsSync(rawUploadPath)) fs.unlinkSync(rawUploadPath);
      if (fs.existsSync(normPath)) fs.unlinkSync(normPath);
    }

    sc.isTrueMotion = true;
    sc.isThreeBeat = false;
    sc.isTwoBeat = false;
    sc.hasVeoNativeAudio = usedNativeAudio;
    sc.motionNote = usedNativeAudio ? 'Veo Pro + Native Lip-Sync Audio' : 'Veo Pro Clip (TTS Audio)';
    sc.imageEngine = usedNativeAudio ? 'Veo Pro (Lip-Sync Audio)' : 'Veo Pro Clip (9:16)';
    item.scenesMeta[sIdx] = sc;
    item.durationSec = Math.round(item.scenesMeta.reduce((acc, s) => acc + Number(s.slotDurSec || 4), 0));

    const skipAssemble = String(req.query.skipAssemble || '0') === '1';
    if (!skipAssemble) {
      const finalMp4Path = path.join(jobDir, 'output_v11_final.mp4');
      await assembleEpisodeFromSceneAssets({
        jobDir,
        sceneMetaList: item.scenesMeta,
        outVideoPath: finalMp4Path,
        audience: item.audience || 'kids_tk_sd',
        visualStyle: item.visualStyle || 'real_engine_3d'
      });
    }

    await withQcQueueLock(() => {
      const latestQ = readJsonSafe(QC_QUEUE_PATH, []);
      const idx = latestQ.findIndex((q) => q.qcId === qcId);
      if (idx !== -1) {
        latestQ[idx] = item;
        writeJsonSafe(QC_QUEUE_PATH, latestQ);
      }
    });
    const modeMsg = usedNativeAudio
      ? 'dengan Audio & Lip-Sync asli Veo dipertahankan'
      : 'dengan suara narator Gemini TTS';
    res.json({
      ok: true,
      message: skipAssemble
        ? `Klip Veo Adegan #${sceneNumber} tersimpan (${modeMsg}). Klik [Rakit Film Final] setelah semua klip masuk.`
        : `Klip Veo Pro berhasil dipasang ke Adegan #${sceneNumber} (${modeMsg})!`,
      item
    });
  } catch (err) {
    console.error('[Replace Scene Veo Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// MEJA QC v25: RAKIT ULANG FILM FINAL 1x PASS (SETELAH UPLOAD 3 KLIP VEO PRO SEKALIGUS)
app.post('/api/qc/reassemble/:qcId', async (req, res) => {
  try {
    const { qcId } = req.params;
    const queue = readJsonSafe(QC_QUEUE_PATH, []);
    const qIdx = queue.findIndex((q) => q.qcId === qcId);
    if (qIdx === -1) return res.status(404).json({ error: 'Item QC tidak ditemukan.' });
    const item = queue[qIdx];
    const jobDir = path.join(OUTPUT_ROOT, qcId);
    if (item.visualStyle === komik.KOMIK_STYLE_KEY) {
      const { sceneMetaList, totalFrames } = await komik.renderEpisodeWithRemotion({
        subId: qcId,
        jobDir,
        ep: { episodeTitle: item.topic, hook: item.package?.hook, closingQuestion: item.closingQuestion, scenes: item.scenesMeta || [] },
        inputCfg: { audience: item.audience, marketLang: item.marketLang },
        overlayOpts: { showSubtitles: true, enableSfx: true },
        deps: {
          generateSceneVoiceover, runFfmpeg, getMediaDurationSec, trimAudioSilenceSafe, BGM_DIR,
          fetchWebPropImage, generatePropImage: generateKomikPropImage,
          getPort: () => activePort || Number(process.env.PORT) || 3000
        }
      });
      item.scenesMeta = sceneMetaList;
      item.durationSec = Math.round(totalFrames / 30);
      await withQcQueueLock(() => {
        const latestQ = readJsonSafe(QC_QUEUE_PATH, []);
        const idx = latestQ.findIndex((q) => q.qcId === qcId);
        if (idx !== -1) { latestQ[idx] = item; writeJsonSafe(QC_QUEUE_PATH, latestQ); }
      });
      return res.json({ ok: true, message: `Episode Komik 2D berhasil di-render ulang via Remotion (${item.durationSec}s)!`, item });
    }
    const finalMp4Path = path.join(jobDir, 'output_v11_final.mp4');

    await assembleEpisodeFromSceneAssets({
      jobDir,
      sceneMetaList: item.scenesMeta || [],
      outVideoPath: finalMp4Path,
      audience: item.audience || 'kids_tk_sd',
      visualStyle: item.visualStyle || 'real_engine_3d'
    });
    item.durationSec = Math.round((item.scenesMeta || []).reduce((acc, s) => acc + Number(s.slotDurSec || 4), 0));
    const veoCount = (item.scenesMeta || []).filter((s) => s.isTrueMotion).length;
    item.engineSummary = `${item.visualStyleLabel || item.visualStyle} • True Motion/Veo ${veoCount}/${(item.scenesMeta || []).length} • ${item.durationSec}s`;
    await withQcQueueLock(() => {
      const latestQ = readJsonSafe(QC_QUEUE_PATH, []);
      const idx = latestQ.findIndex((q) => q.qcId === qcId);
      if (idx !== -1) {
        latestQ[idx] = item;
        writeJsonSafe(QC_QUEUE_PATH, latestQ);
      }
    });
    res.json({ ok: true, message: `Film final berhasil dirakit ulang (${veoCount}/${(item.scenesMeta || []).length} klip gerak nyata)!`, item });
  } catch (err) {
    console.error('[Reassemble Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// MEJA QC v16: HIDUPKAN 1 ADEGAN DENGAN I2V SAJA (TANPA UBAH GAMBAR & SUARA)
app.post('/api/qc/animate-scene', async (req, res) => {
  try {
    const { qcId, sceneNumber } = req.body || {};
    const queue = readJsonSafe(QC_QUEUE_PATH, []);
    const qIdx = queue.findIndex((q) => q.qcId === qcId);
    if (qIdx === -1) return res.status(404).json({ error: 'Item QC tidak ditemukan.' });

    const item = queue[qIdx];
    if (item.visualStyle === komik.KOMIK_STYLE_KEY) {
      return res.status(400).json({ error: 'Mode Komik 2D sudah dirender penuh via Remotion (tidak memakai AI I2V gambar).' });
    }
    const sIdx = (item.scenesMeta || []).findIndex((s) => Number(s.sceneNumber) === Number(sceneNumber));
    if (sIdx === -1) return res.status(404).json({ error: `Adegan #${sceneNumber} tidak ditemukan.` });

    const jobDir = path.join(OUTPUT_ROOT, qcId);
    const sc = item.scenesMeta[sIdx];
    const imgPath = path.join(jobDir, sc.imageFile);
    const clipPath = path.join(jobDir, sc.clipFile);
    if (!fs.existsSync(imgPath)) return res.status(404).json({ error: 'Gambar keyframe adegan tidak ditemukan.' });

    const motionBase = path.join(jobDir, `i2v_reanim_${sceneNumber}.mp4`);
    const freshSeed = (Date.now() % 700000) + Math.floor(Math.random() * 250000);
    let i2vEngine = '';
    try {
      i2vEngine = await withTimeout(
        animateKeyframeWithFreeAI(
          imgPath,
          sc.motionPrompt || sc.visualPrompt,
          item.visualStyle || 'real_engine_3d',
          sc.clipDurSec || 4.5,
          motionBase,
          freshSeed,
          sc.rawAudioFile ? path.join(jobDir, sc.rawAudioFile) : null
        ),
        130000,
        `Re-Animate I2V Adegan #${sceneNumber}`
      );

      await applySceneOverlaysToVideo({
        jobDir,
        sceneIndex: sIdx,
        totalScenes: item.scenesMeta.length,
        sceneData: sc,
        inputVideoPath: motionBase,
        audioDurSec: sc.rawAudDurSec || 4.0,
        clipDurSec: sc.clipDurSec || 4.5,
        outMp4Path: clipPath,
        marketLang: item.marketLang || 'id',
        showTopTitle: process.env.SHOW_TOP_TITLE_OVERLAY === 'true',
        showSubtitles: process.env.SHOW_KARAOKE_SUBTITLES !== 'false'
      });
    } finally {
      if (fs.existsSync(motionBase)) { try { fs.unlinkSync(motionBase); } catch (_) {} }
    }

    sc.isTrueMotion = true;
    sc.motionNote = i2vEngine;
    sc.imageEngine = `${String(sc.imageEngine || 'Keyframe').split(' -> ')[0].replace(' (Camera Motion)', '')} -> ${i2vEngine}`;
    item.scenesMeta[sIdx] = sc;

    const finalMp4Path = path.join(jobDir, 'output_v11_final.mp4');
    await assembleEpisodeFromSceneAssets({
      jobDir,
      sceneMetaList: item.scenesMeta,
      outVideoPath: finalMp4Path,
      audience: item.audience || 'kids_tk_sd',
      visualStyle: item.visualStyle || 'real_engine_3d'
    });

    await withQcQueueLock(() => {
      const latestQ = readJsonSafe(QC_QUEUE_PATH, []);
      const idx = latestQ.findIndex((q) => q.qcId === qcId);
      if (idx !== -1) {
        latestQ[idx] = item;
        writeJsonSafe(QC_QUEUE_PATH, latestQ);
      }
    });
    res.json({ ok: true, message: `Adegan #${sceneNumber} berhasil dihidupkan via ${i2vEngine}!`, item });
  } catch (err) {
    console.error('[Animate Scene I2V Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/qc/approve', async (req, res) => {
  const { qcId, platforms = [], editedFbCaption, editedTiktokCaption, editedIgCaption, editedFirstComment } = req.body || {};
  const queue = readJsonSafe(QC_QUEUE_PATH, []);
  const idx = queue.findIndex((q) => q.qcId === qcId);
  if (idx === -1) return res.status(404).json({ error: 'Item QC tidak ditemukan.' });

  const item = queue[idx];
  if (editedFbCaption !== undefined) item.package.fbCaption = editedFbCaption;
  if (editedTiktokCaption !== undefined) item.package.tiktokCaption = editedTiktokCaption;
  if (editedIgCaption !== undefined) item.package.igCaption = editedIgCaption;
  if (editedFirstComment !== undefined) item.package.fbFirstComment = editedFirstComment;

  const v11Path = path.join(OUTPUT_ROOT, item.qcId, 'output_v11_final.mp4');
  const editedPath = path.join(OUTPUT_ROOT, item.qcId, 'output_edited_video.mp4');
  const videoPath = fs.existsSync(editedPath) ? editedPath : v11Path;

  if (!fs.existsSync(videoPath)) {
    return res.status(404).json({ error: 'File MP4 tidak ditemukan di folder output.' });
  }

  const logs = [];
  let anySuccess = false;

  if (platforms.includes('fb')) {
    try {
      const fbRes = await uploadToFacebookPage(videoPath, item.package.fbCaption, item.package.fbFirstComment);
      logs.push(`FB Page: Tayang (ID: ${fbRes.videoId})`);
      anySuccess = true;
    } catch (e) {
      logs.push(`FB Page Gagal: ${e.message}`);
    }
  }
  if (platforms.includes('tiktok')) {
    try {
      const ttRes = await uploadToTikTok(videoPath, item.package.tiktokCaption, item.isAiGenerated);
      logs.push(`TikTok: Terkirim (${ttRes.mode}${ttRes.isAigc ? ', Label AIGC' : ''})`);
      anySuccess = true;
    } catch (e) {
      logs.push(`TikTok Gagal: ${e.message}`);
    }
  }
  if (platforms.includes('ig')) {
    try {
      const igRes = await uploadToInstagramReels(item.videoUrl, item.package.igCaption || item.package.fbCaption, item.isAiGenerated);
      logs.push(`IG Reels: Tayang (ID: ${igRes.igMediaId})`);
      anySuccess = true;
    } catch (e) {
      logs.push(`IG Reels Gagal: ${e.message}`);
    }
  }
  if (platforms.length === 0) {
    logs.push('Lolos QC (Disimpan untuk Unduh / Upload Manual)');
    anySuccess = true;
  }

  await withQcQueueLock(() => {
    const latestQ = readJsonSafe(QC_QUEUE_PATH, []);
    const latestIdx = latestQ.findIndex((q) => q.qcId === qcId);
    if (latestIdx !== -1) {
      latestQ[latestIdx].package = item.package;
      if (anySuccess) {
        latestQ[latestIdx].status = 'APPROVED_PUBLISHED';
        latestQ[latestIdx].approvedAt = new Date().toLocaleString('id-ID');
      }
      latestQ[latestIdx].publishLog = logs;
      writeJsonSafe(QC_QUEUE_PATH, latestQ);
    }
  });
  if (anySuccess && platforms.length > 0) recordDailyPostCount();
  res.json({ ok: true, logs, item });
});

app.post('/api/qc/reject', async (req, res) => {
  const { qcId, reason = 'Perlu revisi materi/visual' } = req.body || {};
  let found = false;
  await withQcQueueLock(() => {
    const queue = readJsonSafe(QC_QUEUE_PATH, []);
    const idx = queue.findIndex((q) => q.qcId === qcId);
    if (idx !== -1) {
      queue[idx].status = 'REJECTED';
      queue[idx].rejectReason = reason;
      writeJsonSafe(QC_QUEUE_PATH, queue);
      found = true;
    }
  });
  if (!found) return res.status(404).json({ error: 'Item QC tidak ditemukan.' });
  res.json({ ok: true });
});

// ============================================================================
// AUTO-EDITOR VIDEO HP (MAKEUP / REVIEW PRODUK / VLOG) -> MEJA QC
// ============================================================================
app.post('/api/edit-raw', async (req, res) => {
  const {
    jobId,
    filenames,
    topic,
    affiliateProduct = '',
    colorPreset = 'makeup_glow',
    speedFactor = 1.15,
    audioMode = 'ai_voiceover',
    audience = 'general_family',
    marketLang = 'id',
    geminiTtsVoice = 'Kore'
  } = req.body || {};

  const cleanJobId = sanitizeJobId(jobId);
  if (!cleanJobId || !Array.isArray(filenames) || filenames.length === 0) {
    return res.status(400).json({ error: 'Job ID tidak valid atau belum ada file video rekaman HP yang dipilih.' });
  }
  activeJobs.set(cleanJobId, { jobId: cleanJobId, status: 'running', progress: 5, agent: 'lobi', bubble: 'Memulai Auto-Editor Video HP...', createdAt: Date.now(), updatedAt: Date.now() });
  res.json({ ok: true, jobId: cleanJobId });

  const hasFfmpeg = await checkCommandAvailable('ffmpeg');
  if (!hasFfmpeg) {
    sendEvent(cleanJobId, { step: 'error', agent: 'lobi', bubble: 'FFmpeg belum terpasang!', error: 'FFmpeg tidak ditemukan.' });
    return;
  }

  const jobDir = path.join(OUTPUT_ROOT, cleanJobId);
  fs.mkdirSync(jobDir, { recursive: true });

  try {
    sendEvent(cleanJobId, { step: 'producer', agent: 'produser', bubble: `Menganalisis ${filenames.length} video HP via Gemini...`, progress: 18 });

    const prompt = `Kamu adalah editor & penulis naskah video pendek profesional.
Topik rekaman HP user: "${topic || 'Tutorial & Review Produk'}".
Produk Affiliate (jika ada): "${affiliateProduct}".
Bahasa: ${marketLang === 'en' ? 'American English' : 'Bahasa Indonesia natural & persuasif'}.
Balas HANYA JSON valid:
{
  "hook": "kalimat pembuka 3 detik pertama",
  "voiceoverScript": "naskah narasi 65-85 kata yang nyambung dengan topik",
  "stepLabels": ["LANGKAH 1", "LANGKAH 2", "LANGKAH 3", "HASIL AKHIR"],
  "fbCaption": "caption FB Reels + 4 hashtag",
  "tiktokCaption": "caption TikTok + 4 hashtag",
  "igCaption": "caption IG Reels + 5 hashtag",
  "fbFirstComment": "komentar pertama FB untuk link affiliate"
}`;

    const { data: pkg } = await generateGeminiJsonSmart(prompt, 'Gemini Edit HP');

    sendEvent(cleanJobId, { step: 'editing', agent: 'karya', bubble: 'Jump-cut, color grading, takarir & audio...', progress: 55 });

    const colorFilterMap = {
      makeup_glow: 'eq=brightness=0.04:contrast=1.06:saturation=1.14,unsharp=5:5:0.45:5:5:0.0',
      vivid_product: 'eq=brightness=0.02:contrast=1.12:saturation=1.22,unsharp=5:5:0.6:5:5:0.0',
      natural_clean: 'eq=brightness=0.02:contrast=1.03:saturation=1.05'
    };
    const eqFilter = colorFilterMap[colorPreset] || colorFilterMap.makeup_glow;
    const spd = Math.max(1.0, Math.min(1.6, Number(speedFactor) || 1.15));
    const preparedClips = [];

    for (let i = 0; i < filenames.length; i++) {
      const srcPath = resolveSafeChildPath(RAW_VIDEO_DIR, filenames[i]);
      if (!srcPath || !fs.existsSync(srcPath)) continue;
      const outClip = path.join(jobDir, `raw_part_${i + 1}.mp4`);
      const vf = `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,${eqFilter},setpts=PTS/${spd}`;
      const af = `silenceremove=start_periods=1:start_duration=0.3:start_threshold=-38dB:stop_periods=-1:stop_duration=0.45:stop_threshold=-38dB,atempo=${spd}`;
      try {
        await runFfmpeg(['-i', toRelPosix(srcPath), '-vf', vf, '-af', af, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', toRelPosix(outClip)]);
      } catch (e) {
        await runFfmpeg(['-i', toRelPosix(srcPath), '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100', '-vf', vf, '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', toRelPosix(outClip)]);
      }
      preparedClips.push(outClip);
    }

    if (preparedClips.length === 0) throw new Error('File video HP tidak ditemukan.');

    const concatPath = path.join(jobDir, 'raw_concat.txt');
    fs.writeFileSync(concatPath, preparedClips.map((p) => `file '${path.basename(p).replace(/'/g, "'\\''")}'`).join('\n'), 'utf8');
    const stitchedPath = path.join(jobDir, 'stitched_raw.mp4');
    await runFfmpeg(['-f', 'concat', '-safe', '0', '-i', toRelPosix(concatPath), '-c', 'copy', toRelPosix(stitchedPath)]);

    const totalDur = await getMediaDurationSec(stitchedPath);
    const steps = Array.isArray(pkg.stepLabels) && pkg.stepLabels.length > 0 ? pkg.stepLabels : ['LANGKAH 1', 'LANGKAH 2', 'LANGKAH 3', 'HASIL AKHIR'];
    const segDur = totalDur / steps.length;
    const vfOverlays = steps.map((lbl, idx) => {
      const fTxt = writeTextAsset(jobDir, `raw_lbl_${idx + 1}`, lbl, 24, 1);
      return `drawtext=${FONT_OPT}textfile=${fTxt}:expansion=none:fontcolor=0xfacc15:fontsize=42:borderw=5:bordercolor=black:x=(w-text_w)/2:y=220:enable='between(t,${(idx * segDur).toFixed(2)},${((idx + 1) * segDur).toFixed(2)})'`;
    });

    const titledPath = path.join(jobDir, 'titled_raw.mp4');
    await runFfmpeg(['-i', toRelPosix(stitchedPath), '-vf', vfOverlays.join(','), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'copy', toRelPosix(titledPath)]);

    const finalEditedPath = path.join(jobDir, 'output_edited_video.mp4');
    if (audioMode === 'original_audio') {
      fs.copyFileSync(titledPath, finalEditedPath);
    } else {
      const voPath = path.join(jobDir, 'raw_vo.mp3');
      await generateSceneVoiceover(pkg.voiceoverScript, voPath, marketLang, geminiTtsVoice, audience || 'general_family');
      if (audioMode === 'mix_both') {
        await runFfmpeg([
          '-i', toRelPosix(titledPath), '-i', toRelPosix(voPath),
          '-filter_complex', '[0:a]volume=0.22[o];[1:a]volume=1.0[v];[o][v]amix=inputs=2:duration=first:dropout_transition=2[aout]',
          '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', toRelPosix(finalEditedPath)
        ]);
      } else {
        await runFfmpeg(['-i', toRelPosix(titledPath), '-i', toRelPosix(voPath), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', toRelPosix(finalEditedPath)]);
      }
    }

    const videoUrl = `/output/${cleanJobId}/output_edited_video.mp4`;
    const itemObj = {
      subJobId: cleanJobId,
      topic: topic || filenames[0],
      durationSec: Math.round(totalDur),
      visualStyleLabel: 'Auto-Editor Video HP',
      marketLang,
      sourceType: 'EDIT_HP',
      isAiGenerated: audioMode === 'ai_voiceover',
      engineSummary: `Edit Video HP (${colorPreset}, ${speedFactor}x)`,
      package: pkg,
      videoUrl
    };
    await addItemToQcQueue(itemObj);

    sendEvent(cleanJobId, { step: 'done', agent: 'qc', bubble: 'Video HP selesai diedit & masuk Meja QC!', progress: 100, results: [itemObj] });
  } catch (err) {
    console.error('[Edit HP Error]:', err);
    sendEvent(cleanJobId, { step: 'error', agent: 'lobi', bubble: 'Gagal mengedit video HP!', error: err.message });
  }
});

// ============================================================================
// AUTO-PILOT HARIAN v11 (DEEP RESEARCH + REAL AI VISUALS -> MASUK MEJA QC!)
// ============================================================================
// Reset isRunning saat server startup agar tidak deadlock jika sebelumnya crash di tengah render
try {
  const bootApState = readJsonSafe(AUTOPILOT_STATE_PATH, defaultAutopilotState);
  if (bootApState.isRunning) {
    bootApState.isRunning = false;
    writeJsonSafe(AUTOPILOT_STATE_PATH, bootApState);
  }
} catch (_) {}

app.post('/api/autopilot', (req, res) => {
  const current = readJsonSafe(AUTOPILOT_CFG_PATH, defaultAutopilotConfig);
  const body = req.body || {};
  const updated = {
    ...current,
    enabled: typeof body.enabled === 'boolean' ? body.enabled : current.enabled,
    schedules: Array.isArray(body.schedules) ? body.schedules.map((s) => s.trim()).filter((s) => /^\d{2}:\d{2}$/.test(s)) : current.schedules,
    jitterMaxMinutes: body.jitterMaxMinutes !== undefined ? Math.max(0, Math.min(60, Number(body.jitterMaxMinutes) || 0)) : current.jitterMaxMinutes,
    maxPostsPerDay: body.maxPostsPerDay !== undefined ? Math.max(1, Math.min(12, Number(body.maxPostsPerDay) || 3)) : current.maxPostsPerDay,
    visualStyle: body.visualStyle || current.visualStyle,
    audience: body.audience || current.audience,
    durationSec: body.durationSec ? Number(body.durationSec) : current.durationSec,
    marketLang: body.marketLang || current.marketLang,
    geminiTtsVoice: body.geminiTtsVoice || current.geminiTtsVoice,
    autoIdeaWhenEmpty: typeof body.autoIdeaWhenEmpty === 'boolean' ? body.autoIdeaWhenEmpty : current.autoIdeaWhenEmpty,
    niche: typeof body.niche === 'string' ? body.niche.trim() : current.niche,
    topicQueue: Array.isArray(body.topicQueue) ? body.topicQueue.map((t) => t.trim()).filter(Boolean) : current.topicQueue
  };
  writeJsonSafe(AUTOPILOT_CFG_PATH, updated);
  res.json({ ok: true, autopilotConfig: updated });
});

app.post('/api/autopilot/run-now', (req, res) => {
  const apState = readJsonSafe(AUTOPILOT_STATE_PATH, defaultAutopilotState);
  if (apState.isRunning) return res.status(409).json({ error: 'Auto-Pilot sedang memproduksi video.' });
  res.json({ ok: true, message: 'Auto-Pilot v11 mulai meriset & merender 1 video ke Meja QC.' });
  executeAutopilotSlot('MANUAL_TEST');
});

const slotJitterOffsets = {};

async function executeAutopilotSlot(slotLabel) {
  const apConfig = readJsonSafe(AUTOPILOT_CFG_PATH, defaultAutopilotConfig);
  const apState = readJsonSafe(AUTOPILOT_STATE_PATH, defaultAutopilotState);
  if (apState.isRunning) return;
  if (!(await checkCommandAvailable('ffmpeg')) || getGeminiKeyPool().length === 0) return;

  apState.isRunning = true;
  writeJsonSafe(AUTOPILOT_STATE_PATH, apState);

  try {
    let chosenTopic = '';
    if (Array.isArray(apConfig.topicQueue) && apConfig.topicQueue.length > 0) {
      chosenTopic = apConfig.topicQueue.shift();
      writeJsonSafe(AUTOPILOT_CFG_PATH, apConfig);
    } else if (apConfig.autoIdeaWhenEmpty) {
      const recent = readJsonSafe(QC_QUEUE_PATH, []).slice(0, 10).map((q) => q.topic).join('; ');
      const { data: ideaRes } = await generateGeminiJsonSmart(
        `Berikan 1 topik edukasi/cerita spesifik & menarik untuk niche "${apConfig.niche}". Hindari topik: [${recent}]. Balas JSON: {"topic":"..."}`,
        'AutoPilot Idea'
      );
      chosenTopic = ideaRes?.topic || `Rahasia unik seputar ${apConfig.niche}`;
    } else {
      apState.isRunning = false;
      writeJsonSafe(AUTOPILOT_STATE_PATH, apState);
      return;
    }

    const bp = await runDeepResearchAndBlueprint({
      topic: chosenTopic,
      audience: apConfig.audience || 'kids_tk_sd',
      visualStyle: apConfig.visualStyle || 'real_engine_3d',
      contentMode: 'single_deep',
      durationSec: apConfig.durationSec || 45,
      marketLang: apConfig.marketLang || 'id'
    });

    await executeBlueprintRender(
      bp,
      `ap_${Date.now()}`,
      apConfig.geminiTtsVoice || 'Kore',
      `AUTO_PILOT (${slotLabel})`,
      { showTopTitle: false, showSubtitles: true, enableSfx: true }
    );
  } catch (err) {
    console.error('[Auto-Pilot v11 Error]:', err.message);
  } finally {
    const latest = readJsonSafe(AUTOPILOT_STATE_PATH, defaultAutopilotState);
    latest.isRunning = false;
    latest.lastRunAt = new Date().toISOString();
    writeJsonSafe(AUTOPILOT_STATE_PATH, latest);
  }
}

setInterval(() => {
  const apConfig = readJsonSafe(AUTOPILOT_CFG_PATH, defaultAutopilotConfig);
  if (!apConfig.enabled) return;
  const apState = readJsonSafe(AUTOPILOT_STATE_PATH, defaultAutopilotState);
  if (apState.isRunning) return;

  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const doneToday = Array.isArray(apState.completedSlots[todayKey]) ? apState.completedSlots[todayKey] : [];
  const maxPosts = Math.max(1, Number(apConfig.maxPostsPerDay) || 3);
  if (doneToday.length >= maxPosts) return;
  const maxJitter = Math.max(0, Number(apConfig.jitterMaxMinutes) || 0);

  // Bersihkan offset jitter hari-hari sebelumnya agar memori tidak bocor
  for (const k of Object.keys(slotJitterOffsets)) {
    if (!k.startsWith(`${todayKey}_`)) delete slotJitterOffsets[k];
  }

  for (const slot of apConfig.schedules || []) {
    const [hh, mm] = slot.split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) continue;
    const jKey = `${todayKey}_${slot}`;
    if (slotJitterOffsets[jKey] === undefined) {
      slotJitterOffsets[jKey] = maxJitter > 0 ? Math.floor(Math.random() * (maxJitter + 1)) : 0;
    }
    const targetMin = hh * 60 + mm + slotJitterOffsets[jKey];
    // Hanya jalankan slot jika masih dalam jendela 20 menit setelah jadwal (mencegah badai catch-up saat server baru dinyalakan)
    if (nowMin >= targetMin && nowMin <= targetMin + 20 && !doneToday.includes(slot)) {
      apState.completedSlots[todayKey] = [...doneToday, slot];
      writeJsonSafe(AUTOPILOT_STATE_PATH, apState);
      executeAutopilotSlot(`${slot} (+${slotJitterOffsets[jKey]}m)`);
      break;
    }
  }
}, 30000);

function openBrowserOnce(url) {
  if (process.argv.includes('--silent') || process.platform !== 'win32') return;
  try {
    spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
  } catch (e) {}
}

function startServer(portToTry, attemptsLeft = 20) {
  const server = http.createServer(app);
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      startServer(portToTry + 1, attemptsLeft - 1);
    } else {
      console.error('[Server Start Error]:', err.message);
      process.exit(1);
    }
  });
  server.listen(portToTry, '0.0.0.0', () => {
    activePort = portToTry;
    const url = `http://localhost:${portToTry}`;
    fs.writeFileSync(path.join(__dirname, 'ACTIVE_URL.txt'), url + '\n', 'utf8');
    console.log(`\n====================================================================`);
    ensureBuiltInAudioAssets().catch(() => {});
    detectBestVideoEncoder().catch(() => {});
    console.log(` Studio Kantor Virtual AI v26 — Next-Gen AI 2026: Gemini 4 Neon/Carbon, Nano Banana 3, TTS 3.8, Wan 2.2 (6-Step) & LTX-2.5 Audio-Driven`);
    console.log(` Deep Research + True Motion I2V Gratis + Real Engine 3D & Flat 2D + Meja QC`);
    console.log(` Buka di browser: ${url}`);
    console.log(`====================================================================\n`);
    openBrowserOnce(url);
  });
}

startServer(Number(process.env.PORT) || 3000);
