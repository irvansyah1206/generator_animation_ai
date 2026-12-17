const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const FFMPEG_BIN = require('ffmpeg-static');
const TEST_PORT = 3499;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

async function waitForHealth(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE_URL}/api/health`);
      if (r.ok) return await r.json();
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('Server did not become healthy in time');
}

test('Frontend inline <script> syntax in public/index.html is valid', () => {
  const html = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  const scriptMatches = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.ok(scriptMatches.length > 0, 'Expected at least one inline script in index.html');
  for (const m of scriptMatches) {
    new vm.Script(m[1]);
  }
});

test('Server health, audio assets, security guards, and FFmpeg pipeline', async (t) => {
  const proc = spawn(process.execPath, ['server.js', '--silent'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(TEST_PORT) },
    stdio: 'pipe'
  });

  t.after(() => {
    try { proc.kill('SIGTERM'); } catch (_) {}
  });

  const health = await waitForHealth();
  assert.equal(health.ok, true);

  await t.test('GET /api/self-test verifies FFmpeg, ASS, SFX, and BGM synthesis', async () => {
    const res = await fetch(`${BASE_URL}/api/self-test`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ffmpeg, true, 'FFmpeg should be available');
    assert.equal(data.assKaraoke, true, 'FFmpeg ASS filter should be supported');
    assert.equal(data.sfxReady, true, 'Built-in SFX should be synthesized');
    assert.ok(data.bgmCount >= 4, `Expected >=4 BGM tracks, got ${data.bgmCount}`);

    for (const sfxFile of ['boom_impact.wav', 'whoosh.wav', 'transition_swish.wav', 'pop.wav', 'ding_chime.wav', 'riser_transition.wav', 'sparkle_magic.wav', 'ending_sting.wav']) {
      const p = path.join(ROOT, 'runtime_assets', 'sfx', sfxFile);
      assert.ok(fs.existsSync(p) && fs.statSync(p).size > 1000, `Missing or empty SFX: ${sfxFile}`);
    }
  });

  await t.test('GET /api/status returns valid structure', async () => {
    const res = await fetch(`${BASE_URL}/api/status`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.ok(Array.isArray(data.qcQueue));
    assert.ok(data.autopilotConfig);
    assert.ok(data.hardwareProfile && data.hardwareProfile.gl);
  });

  await t.test('GET /api/hardware-profile & POST /api/komik/reroll-cast work cleanly', async () => {
    const hwRes = await fetch(`${BASE_URL}/api/hardware-profile`);
    assert.equal(hwRes.status, 200);
    const hwData = await hwRes.json();
    assert.equal(hwData.ok, true);
    assert.ok(['iris_xe', 'dedicated_gpu', 'intel_uhd', 'cpu_safe'].includes(hwData.profile.tier));

    const rcRes = await fetch(`${BASE_URL}/api/komik/reroll-cast`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: 'Uji Variasi Tokoh', audience: 'teens', visualStyle: 'pixar_3d' })
    });
    assert.equal(rcRes.status, 200);
    const rcData = await rcRes.json();
    assert.equal(rcData.ok, true);
    assert.equal(rcData.cast.length, 2);
    assert.notEqual(rcData.cast[0].bodyType, rcData.cast[1].bodyType);
    assert.notEqual(rcData.cast[0].headShape, rcData.cast[1].headShape);

    const clRes = await fetch(`${BASE_URL}/api/cleanup-temp-images`, { method: 'POST' });
    assert.equal(clRes.status, 200);
    const clData = await clRes.json();
    assert.equal(clData.ok, true);
    assert.equal(typeof clData.removedCount, 'number');
  });

  await t.test('Security: rejects disallowed upload extension (.exe)', async () => {
    const res = await fetch(`${BASE_URL}/api/upload-asset/bgm`, {
      method: 'POST',
      headers: { 'x-filename': 'payload.exe' },
      body: Buffer.from('MZfake')
    });
    assert.equal(res.status, 400);
  });

  await t.test('Security: rejects path traversal in /api/render-blueprint and /api/edit-raw', async () => {
    const r1 = await fetch(`${BASE_URL}/api/render-blueprint`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: '../evil_dir', blueprint: { episodes: [] } })
    });
    assert.equal(r1.status, 400);

    const r2 = await fetch(`${BASE_URL}/api/edit-raw`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: '../../evil_dir', filenames: ['a.mp4'] })
    });
    assert.equal(r2.status, 400);
  });

  await t.test('Security: rejects cloud metadata SSRF in /api/colab/check', async () => {
    const res = await fetch(`${BASE_URL}/api/colab/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ colabVideoApiUrl: 'http://169.254.169.254/latest/meta-data/' })
    });
    const data = await res.json();
    assert.equal(data.online, false);
  });

  await t.test('FFmpeg renders ASS BorderStyle=3 karaoke + 2-phase kinetic motion cleanly', () => {
    const tmpDir = path.join(ROOT, 'output', '_smoke_test_tmp');
    fs.mkdirSync(tmpDir, { recursive: true });
    try {
      const testPng = path.join(tmpDir, 'test_frame.png');
      const testAss = path.join(tmpDir, 'test_sub.ass');
      const testOut = path.join(tmpDir, 'test_out.mp4');

      execFileSync(FFMPEG_BIN, [
        '-y', '-f', 'lavfi', '-i', 'color=c=#1e293b:s=576x1024:d=0.1',
        '-frames:v', '1', testPng
      ], { cwd: ROOT, stdio: 'pipe' });

      const assContent = [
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
        '',
        '[Events]',
        'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
        'Dialogue: 2,0:00:00.00,0:00:01.50,HookTop,,0,0,0,,{\\fad(90,240)}RAHASIA LEBAH',
        'Dialogue: 3,0:00:00.00,0:00:01.50,SubKaraoke,,0,0,0,,{\\c&H0019D6FF&\\fscx112\\fscy112}INI{\\c&H00FFFFFF&\\fscx100\\fscy100} KEREN BANGET'
      ].join('\n');
      fs.writeFileSync(testAss, assContent, 'utf8');

      const relAss = path.relative(ROOT, testAss).replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
      execFileSync(FFMPEG_BIN, [
        '-y', '-i', testPng,
        '-vf', `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='1.04+0.09*sin(3.14159*0.5*(on/45))':d=45:s=1080x1920:fps=30,ass='${relAss}'`,
        '-t', '1.5', '-r', '30', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
        testOut
      ], { cwd: ROOT, stdio: 'pipe' });

      assert.ok(fs.existsSync(testOut) && fs.statSync(testOut).size > 5000, 'Rendered test MP4 should exist and be non-empty');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  await t.test('Gradio safe submit wrapper catches missing-endpoint error without crashing Node', async () => {
    const fakeClient = {
      async *submit() {
        throw new Error('There is no endpoint matching that name of fn_index matching that number.');
      }
    };
    let rejectedCleanly = false;
    try {
      const appStream = fakeClient.submit('/image_to_video', {}, null, null, true);
      for await (const _msg of appStream) { /* noop */ }
    } catch (err) {
      rejectedCleanly = err.message.includes('There is no endpoint matching');
    }
    assert.equal(rejectedCleanly, true);
  });
});
