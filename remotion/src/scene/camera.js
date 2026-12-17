// Kamera komedi: snap zoom, shake, closeup, slow push, whip pan
import { clamp, easeInOut, easeOutCubic, lerp, rand } from '../lib/util.js';

export const CAMERA_KEYS = ['two_shot', 'closeup', 'snap_zoom', 'snap_zoom_shake', 'shake', 'slow_push', 'whip'];

const FACE_TARGET = [540, 760];

// return { z, fx, fy, tx, ty, blur } ; focus = titik wajah pembicara di koordinat panggung
export function computeCamera(line, f, focus, center) {
  const cam = line?.camera || 'two_shot';
  const tLine = f - (line?.start ?? 0);
  const tAudio = f - (line?.audioStart ?? 0);
  const dur = Math.max(1, line?.duration ?? 60);
  let z = 1;
  let p = 0; // 0 = fokus tengah dua tokoh, 1 = fokus wajah pembicara
  let shake = 0;
  let whipX = 0;
  let blur = 0;

  switch (cam) {
    case 'closeup':
      z = 1.62;
      p = 1;
      break;
    case 'snap_zoom':
    case 'snap_zoom_shake': {
      if (tAudio >= 0) {
        const k = easeOutCubic(tAudio / 3);
        z = 1 + 0.78 * k;
        p = k;
        if (cam === 'snap_zoom_shake' && tAudio < 12) shake = 30 * (1 - tAudio / 12);
      } else {
        // jeda hening sebelum punchline: kamera diam total (deadpan)
        z = 1.0;
      }
      break;
    }
    case 'shake':
      z = 1.05;
      if (tAudio >= 0 && tAudio < 14) shake = 24 * (1 - tAudio / 14);
      break;
    case 'slow_push': {
      const k = easeInOut(tLine / dur);
      z = 1 + 0.3 * k;
      p = 0.7 * k;
      break;
    }
    case 'whip':
      if (tLine < 7) {
        const k = easeOutCubic(tLine / 7);
        whipX = lerp(900, 0, k);
        blur = lerp(18, 0, k);
      }
      z = 1.02;
      break;
    case 'two_shot':
    default:
      z = 1 + 0.025 * easeInOut(tLine / dur);
      break;
  }

  const fx = lerp(center[0], focus[0], p);
  const fy = lerp(center[1], focus[1], p);
  // posisi di layar tempat titik fokus diletakkan
  const pz = clamp((z - 1) / 0.6, 0, 1);
  const sx = lerp(fx, FACE_TARGET[0], pz);
  const sy = lerp(fy, FACE_TARGET[1], pz);
  const sxShake = shake ? (rand(Math.floor(f) * 13 + 1) - 0.5) * 2 * shake : 0;
  const syShake = shake ? (rand(Math.floor(f) * 17 + 5) - 0.5) * 2 * shake : 0;
  return { z, fx, fy, sx: sx + sxShake + whipX, sy: sy + syShake, blur };
}

export const cameraTransform = (c, depth = 1) => {
  const z = 1 + (c.z - 1) * depth;
  const sx = lerp(c.fx, c.sx, depth);
  const sy = lerp(c.fy, c.sy, depth);
  return `translate(${sx.toFixed(2)} ${sy.toFixed(2)}) scale(${z.toFixed(4)}) translate(${(-c.fx).toFixed(2)} ${(-c.fy).toFixed(2)})`;
};
