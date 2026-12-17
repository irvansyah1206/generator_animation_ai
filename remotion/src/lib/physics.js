// Mesin Fisika Kinematika Manusia 30fps (Hierarchical Overlapping Action, Damped Spring, Arcs, Speech Subtext)
import { clamp, easeOutBack, easeOutCubic } from './util.js';

export const ACTION_KEYS = [
  'idle_alive',
  'walk_in',
  'run_in',
  'jump_excited',
  'stumble_back',
  'lean_in',
  'wiggle_fun',
  'pace_panic'
];

// Damped spring curve deterministik (0 -> 1 dengan overshoot alami seperti sendi manusia)
export function dampedSpring(tFrames, stiffness = 0.28, damping = 0.22) {
  if (tFrames <= 0) return 0;
  if (tFrames >= 24) return 1;
  const decay = Math.exp(-damping * tFrames);
  return 1 - decay * Math.cos(Math.sqrt(stiffness) * tFrames * 1.45);
}

// Evaluasi posisi & kemiringan dasar tubuh pada frame f (dipakai ulang untuk hierarchical lag!)
function evalCore(action, fRaw, facing, seed, maxJump) {
  const f = Math.max(0, fRaw);
  let dx = 0;
  let dy = 0;
  let leanDeg = 0;
  let scaleY = 1;
  let armSwing = 0;
  let dust = false;
  let legL = { hip: 0, knee: 0 };
  let legR = { hip: 0, knee: 0 };

  switch (action) {
    case 'walk_in': {
      const dur = 24;
      const p = clamp(f / dur, 0, 1);
      const k = easeOutCubic(p);
      dx = -facing * 380 * (1 - k);
      const stride = p < 1 ? Math.sin(clamp((1 - p) * 4, 0, 1) * Math.PI * 0.5) : 0;
      const phase = f * 0.38;
      legL = { hip: Math.sin(phase) * 30 * stride, knee: Math.max(0, -Math.cos(phase)) * 42 * stride };
      legR = { hip: Math.sin(phase + Math.PI) * 30 * stride, knee: Math.max(0, -Math.cos(phase + Math.PI)) * 42 * stride };
      dy = -Math.abs(Math.sin(phase)) * 16 * stride;
      leanDeg = facing * 6.5 * stride;
      armSwing = Math.sin(phase) * 26 * stride;
      break;
    }

    case 'run_in': {
      const dur = 16;
      const p = clamp(f / dur, 0, 1);
      const k = easeOutBack(p, 1.25);
      dx = -facing * 460 * (1 - k);
      const active = p < 0.94 ? 1 : clamp((1.08 - p) / 0.14, 0, 1);
      const phase = f * 0.64;
      legL = { hip: Math.sin(phase) * 46 * active, knee: Math.max(0, -Math.cos(phase)) * 64 * active };
      legR = { hip: Math.sin(phase + Math.PI) * 46 * active, knee: Math.max(0, -Math.cos(phase + Math.PI)) * 64 * active };
      dy = -Math.abs(Math.sin(phase)) * 24 * active;
      leanDeg = facing * (p < 0.88 ? 14 : -5 * clamp(1 - (f - 14) / 8, 0, 1));
      armSwing = Math.sin(phase) * 44 * active;
      dust = f >= 3 && f <= 19;
      if (f >= 13 && f < 21) scaleY = 1 - 0.09 * Math.sin(((f - 13) / 8) * Math.PI);
      break;
    }

    case 'jump_excited': {
      const jumpH = Math.min(110, maxJump);
      if (f < 5) {
        const p = f / 5;
        scaleY = 1 - 0.12 * Math.sin(p * Math.PI * 0.5);
        legL = { hip: -18 * p, knee: 36 * p };
        legR = { hip: -18 * p, knee: 36 * p };
        dy = 10 * p;
      } else if (f < 19) {
        const p = (f - 5) / 14;
        const arc = Math.sin(p * Math.PI);
        dy = -jumpH * arc;
        scaleY = 1 + 0.10 * arc;
        legL = { hip: -14 * arc, knee: 32 * arc };
        legR = { hip: 10 * arc, knee: 24 * arc };
        if (f < 9) dust = true;
      } else if (f < 27) {
        const p = (f - 19) / 8;
        const sq = Math.sin(p * Math.PI);
        scaleY = 1 - 0.11 * sq;
        legL = { hip: -14 * sq, knee: 28 * sq };
        legR = { hip: -14 * sq, knee: 28 * sq };
        dy = 8 * sq;
        if (f < 23) dust = true;
      }
      break;
    }

    case 'stumble_back': {
      const p = clamp(f / 18, 0, 1);
      const hop = Math.sin(clamp(f / 12, 0, 1) * Math.PI);
      dx = -facing * 64 * easeOutCubic(clamp(f / 10, 0, 1)) * (1 - clamp((f - 14) / 14, 0, 1));
      dy = -Math.min(42, maxJump * 0.6) * hop;
      leanDeg = -facing * 14 * (1 - easeOutCubic(p));
      scaleY = f < 10 ? 1 + 0.06 * hop : (f < 18 ? 1 - 0.08 * Math.sin(((f - 10) / 8) * Math.PI) : 1);
      legL = { hip: 24 * hop, knee: 34 * hop };
      legR = { hip: -14 * hop, knee: 22 * hop };
      dust = f >= 2 && f <= 13;
      break;
    }

    case 'lean_in': {
      const p = dampedSpring(f, 0.25, 0.24);
      dx = facing * 28 * p;
      leanDeg = facing * 9 * p + Math.sin(f * 0.14) * 1.4;
      scaleY = 1 - 0.02 * p;
      break;
    }

    case 'wiggle_fun': {
      const w = Math.sin(f * 0.34);
      dx = w * 14;
      dy = -Math.abs(Math.cos(f * 0.34)) * 9;
      leanDeg = w * 7;
      scaleY = 1 + Math.cos(f * 0.68) * 0.035;
      legL = { hip: w * 11, knee: Math.max(0, w) * 14 };
      legR = { hip: -w * 11, knee: Math.max(0, -w) * 14 };
      armSwing = w * 18;
      break;
    }

    case 'pace_panic': {
      const p = Math.sin(f * 0.42);
      const dir = Math.cos(f * 0.42) >= 0 ? 1 : -1;
      dx = p * 58;
      const step = f * 0.58;
      legL = { hip: Math.sin(step) * 28, knee: Math.max(0, -Math.cos(step)) * 38 };
      legR = { hip: Math.sin(step + Math.PI) * 28, knee: Math.max(0, -Math.cos(step + Math.PI)) * 38 };
      dy = -Math.abs(Math.sin(step)) * 12;
      leanDeg = dir * 8;
      armSwing = Math.sin(step) * 26;
      dust = Math.floor(f) % 9 < 3;
      break;
    }

    case 'idle_alive':
    default: {
      // Micro-sway alami manusia (gabungan 2 frekuensi agar tidak terasa mekanis)
      const sway = Math.sin(f * 0.065 + seed) * 0.7 + Math.sin(f * 0.13 + seed * 2) * 0.3;
      dx = sway * 4.5;
      leanDeg = sway * 1.6;
      scaleY = 1 + Math.sin(f * 0.09 + seed) * 0.012;
      break;
    }
  }
  return { dx, dy, leanDeg, scaleY, armSwing, dust, legL, legR };
}

export function computeCharacterPhysics({
  action = 'idle_alive',
  tLine = 0,
  tAudio = 0,
  talkLevel = 0,
  facing = 1,
  seed = 1,
  maxJump = 110
}) {
  const f = Math.max(0, tLine);
  const core = evalCore(action, f, facing, seed, maxJump);
  // Hierarchical Overlapping Action: kepala tertinggal 3 frame, rambut tertinggal 5 frame!
  const prevHead = evalCore(action, f - 3, facing, seed, maxJump);
  const prevHair = evalCore(action, f - 5, facing, seed, maxJump);

  const velX = core.dx - prevHead.dx;
  const velY = core.dy - prevHead.dy;
  const headLagDeg = clamp((prevHead.leanDeg - core.leanDeg) * 0.65 - velX * 0.12, -12, 12);
  const hairLag = clamp((prevHair.dx - core.dx) * 0.35 + (prevHair.dy - core.dy) * 0.25, -22, 22);

  // Napas dada + micro-gesture saat bicara (subtext manusia)
  const breath = Math.sin(f * 0.095 + seed) * 3.0;
  const speechPulse = talkLevel > 0 ? Math.sin(f * 0.42 + seed) * (1.2 + talkLevel * 1.1) : 0;
  const speechArmArc = talkLevel > 0 ? Math.sin(f * 0.32 + seed) * (4 + talkLevel * 2.5) : 0;
  const talkBounce = talkLevel > 0 ? Math.abs(Math.sin(f * 0.42)) * (1.5 + talkLevel * 1.6) : 0;

  const scaleX = 1 / Math.max(0.84, core.scaleY);
  const finalDy = Math.max(-maxJump, core.dy - talkBounce);

  return {
    dx: core.dx,
    dy: finalDy,
    breath,
    leanDeg: core.leanDeg + speechPulse * 0.4 * facing,
    scaleX,
    scaleY: core.scaleY,
    headLagDeg: headLagDeg + speechPulse * 0.6,
    hairLag,
    armSwing: core.armSwing + speechArmArc,
    legL: core.legL,
    legR: core.legR,
    dust: core.dust,
    velY
  };
}
