// Detektor Profil Hardware Otomatis (Intel Iris Xe / Dedicated GPU / Intel UHD / CPU)
// Mengatur akselerasi WebGL ANGLE, concurrency Remotion sesuai RAM, dan profil render 3D.
const os = require('os');
const { execFile } = require('child_process');

let cachedProfile = null;

function classifyHardware({
  gpuNames = [],
  cpuCount = os.cpus()?.length || 4,
  totalRamBytes = os.totalmem(),
  envProfile = process.env.HARDWARE_PROFILE || 'auto',
  envGl = process.env.REMOTION_GL || 'auto'
} = {}) {
  const ramGb = Math.max(1, Math.round(totalRamBytes / (1024 * 1024 * 1024)));
  const names = (Array.isArray(gpuNames) ? gpuNames : [gpuNames]).map((s) => String(s || '').trim()).filter(Boolean);
  const joined = names.join(' | ').toLowerCase();
  const override = String(envProfile || 'auto').toLowerCase().trim();
  const glPref = String(envGl || 'auto').toLowerCase().trim();

  let tier = 'intel_uhd';
  let label = names[0] || 'CPU / Integrated Graphics';

  if (override === 'iris_xe' || override === 'iris') {
    tier = 'iris_xe';
    label = names.find((n) => /iris/i.test(n)) || 'Intel Iris Xe Graphics (Manual)';
  } else if (override === 'dedicated_gpu' || override === 'nvidia' || override === 'amd') {
    tier = 'dedicated_gpu';
    label = names[0] || 'Dedicated GPU (Manual)';
  } else if (override === 'cpu_safe') {
    tier = 'cpu_safe';
    label = 'CPU Safe Mode (SwiftShader)';
  } else if (/\bnvidia\b|\bgeforce\b|\brtx\b|\bgtx\b|\bquadro\b|\bradeon rx\b|\bintel\(r\) arc\b/.test(joined)) {
    tier = 'dedicated_gpu';
    label = names.find((n) => /nvidia|geforce|rtx|gtx|radeon rx|arc/i.test(n)) || names[0];
  } else if (/iris\s*(\(r\))?\s*xe|iris\s*plus|iris\s*graphics/.test(joined)) {
    tier = 'iris_xe';
    label = names.find((n) => /iris/i.test(n)) || 'Intel(R) Iris(R) Xe Graphics';
  } else if (/uhd|hd graphics|radeon\(tm\) graphics|vega/.test(joined)) {
    tier = 'intel_uhd';
    label = names.find((n) => /uhd|hd graphics|radeon|vega/i.test(n)) || names[0];
  }

  // Hitung concurrency aman agar Chrome tidak OOM pada RAM 8 GB, tapi ngebut di 16 GB+ Iris Xe
  const maxByCpu = Math.max(2, Math.min(4, Math.floor(cpuCount / 2) || 2));
  const safeConcurrency = ramGb >= 14 ? Math.max(2, Math.min(4, maxByCpu)) : 2;

  let gl = tier === 'cpu_safe' ? 'swiftshader' : 'angle';
  if (glPref === 'angle' || glPref === 'swiftshader' || glPref === 'egl' || glPref === 'vulkan') {
    gl = glPref;
  }

  return {
    tier,
    label,
    gpuNames: names,
    cpuCount,
    ramGb,
    gl,
    concurrency: tier === 'cpu_safe' ? 2 : safeConcurrency,
    shadows3d: tier === 'iris_xe' || tier === 'dedicated_gpu',
    pixelRatio: 1,
    supports3dRealtime: true,
    recommendHwEncoder: tier === 'iris_xe' || tier === 'dedicated_gpu',
    summary: `${label} • ${ramGb} GB RAM • WebGL=${gl} • Conc=${tier === 'cpu_safe' ? 2 : safeConcurrency}`
  };
}

function queryWindowsGpusAsync(timeoutMs = 3500) {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve([]);
    execFile(
      'powershell',
      ['-NoProfile', '-Command', '(Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name) -join "`n"'],
      { timeout: timeoutMs, windowsHide: true },
      (err, stdout) => {
        if (err || !stdout) return resolve([]);
        const lines = String(stdout).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        resolve(lines);
      }
    );
  });
}

async function getHardwareProfile({ refresh = false } = {}) {
  if (cachedProfile && !refresh) return cachedProfile;
  const gpuNames = await queryWindowsGpusAsync();
  cachedProfile = classifyHardware({ gpuNames });
  return cachedProfile;
}

module.exports = {
  classifyHardware,
  queryWindowsGpusAsync,
  getHardwareProfile
};
