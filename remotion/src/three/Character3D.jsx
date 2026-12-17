// Rig Karakter 3D Prosedural Berartikulasi Penuh (@remotion/three)
// Mendukung 6 bodyType, 5 headShape, 6 outfitType, 12 hairStyle, 8 accessory,
// kedip mata, lip-sync 3D, gerak lengan 2-segmen, kaki melangkah, serta 1-5 jari!
import React from 'react';
import { clamp, rand } from '../lib/util.js';
import { computeCharacterPhysics, dampedSpring } from '../lib/physics.js';
import { bodyShapeMetrics } from '../lib/theme.js';
import { getCast } from '../characters/cast.js';
import { getMood, getPose } from '../characters/presets.js';

const DEG = Math.PI / 180;

const Hair3D = ({ style, hairColor, detailColor, facing, hairRoughness, hairLag }) => {
  const hairMat = <meshStandardMaterial color={hairColor} roughness={hairRoughness} metalness={0.05} />;
  const detMat = <meshStandardMaterial color={detailColor} roughness={0.5} metalness={0.08} />;

  switch (style) {
    case 'jabrik':
      return (
        <group position={[0, 0.24, 0]}>
          <mesh position={[0, 0.02, -0.02]} castShadow>
            <sphereGeometry args={[0.37, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            {hairMat}
          </mesh>
          {[-0.18, -0.06, 0.08, 0.2].map((sx, i) => (
            <mesh key={i} position={[sx, 0.22 + (i % 2) * 0.04, 0.04]} rotation={[0.1, 0, -sx * 1.4]} castShadow>
              <coneGeometry args={[0.09, 0.26, 8]} />
              {hairMat}
            </mesh>
          ))}
        </group>
      );
    case 'kribo':
      return (
        <group position={[0, 0.18, -0.02]}>
          {[
            [0, 0.22, 0, 0.24],
            [-0.24, 0.12, 0.02, 0.18],
            [0.24, 0.12, 0.02, 0.18],
            [-0.22, 0.24, -0.1, 0.17],
            [0.22, 0.24, -0.1, 0.17],
            [0, 0.2, -0.22, 0.20]
          ].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <sphereGeometry args={[r, 14, 14]} />
              {hairMat}
            </mesh>
          ))}
        </group>
      );
    case 'kuncir':
      return (
        <group>
          <mesh position={[0, 0.12, -0.02]} castShadow>
            <sphereGeometry args={[0.365, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            {hairMat}
          </mesh>
          <group position={[-facing * 0.34, 0.14, -0.16]} rotation={[0, 0, hairLag * DEG * 0.5]}>
            <mesh position={[0, -0.02, 0]}>
              <torusGeometry args={[0.07, 0.025, 8, 16]} />
              {detMat}
            </mesh>
            <mesh position={[-facing * 0.08, -0.16, -0.04]} rotation={[0.2, 0, -facing * 0.4]} castShadow>
              <capsuleGeometry args={[0.08, 0.22, 6, 12]} />
              {hairMat}
            </mesh>
          </group>
        </group>
      );
    case 'cepol':
      return (
        <group>
          <mesh position={[0, 0.12, -0.02]} castShadow>
            <sphereGeometry args={[0.365, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            {hairMat}
          </mesh>
          <mesh position={[-facing * 0.06, 0.44, -0.08]} castShadow>
            <sphereGeometry args={[0.16, 16, 14]} />
            {hairMat}
          </mesh>
          <mesh position={[-facing * 0.06, 0.34, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.11, 0.028, 8, 16]} />
            {detMat}
          </mesh>
        </group>
      );
    case 'bob':
    case 'poni_panjang': {
      const hLen = style === 'poni_panjang' ? 0.52 : 0.34;
      return (
        <group>
          <mesh position={[0, 0.12, -0.02]} castShadow>
            <sphereGeometry args={[0.37, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            {hairMat}
          </mesh>
          <mesh position={[0, -0.04, -0.14]} castShadow>
            <cylinderGeometry args={[0.36, 0.40, hLen, 16, 1, false, Math.PI * 0.65, Math.PI * 1.7]} />
            {hairMat}
          </mesh>
        </group>
      );
    }
    case 'topi':
      return (
        <group position={[0, 0.16, 0]} rotation={[0.05, 0, hairLag * DEG * 0.2]}>
          <mesh castShadow>
            <sphereGeometry args={[0.375, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
            {detMat}
          </mesh>
          <mesh position={[facing * 0.16, 0.01, 0.26]} rotation={[0.12, 0, 0]} scale={[1.1, 0.22, 1.35]} castShadow>
            <cylinderGeometry args={[0.25, 0.26, 0.12, 16]} />
            {detMat}
          </mesh>
          <mesh position={[0, 0.38, 0]}>
            <sphereGeometry args={[0.045, 10, 10]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
          </mesh>
        </group>
      );
    case 'peci':
      return (
        <group position={[0, 0.24, 0]}>
          <mesh position={[0, -0.10, -0.02]}>
            <sphereGeometry args={[0.355, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
            {hairMat}
          </mesh>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.31, 0.35, 0.24, 18]} />
            <meshStandardMaterial color="#212529" roughness={0.75} />
          </mesh>
        </group>
      );
    case 'mohawk_lucu':
      return (
        <group position={[0, 0.14, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.352, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
            {hairMat}
          </mesh>
          {[-0.12, 0, 0.12].map((zOff, i) => (
            <mesh key={i} position={[0, 0.32, zOff]} castShadow>
              <coneGeometry args={[0.10, 0.28, 10]} />
              {hairMat}
            </mesh>
          ))}
        </group>
      );
    case 'hijab':
      return (
        <group>
          <mesh position={[0, 0.04, -0.04]} castShadow>
            <sphereGeometry args={[0.39, 20, 18]} />
            {detMat}
          </mesh>
          <mesh position={[0, -0.34, 0]} castShadow>
            <coneGeometry args={[0.42, 0.46, 18]} />
            {detMat}
          </mesh>
        </group>
      );
    case 'belah_tengah':
    case 'undercut':
    default:
      return (
        <group position={[0, 0.12, -0.02]}>
          <mesh castShadow>
            <sphereGeometry args={[0.368, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            {hairMat}
          </mesh>
          <mesh position={[facing * 0.14, 0.08, 0.24]} rotation={[0.35, 0, -facing * 0.3]} castShadow>
            <capsuleGeometry args={[0.11, 0.16, 6, 10]} />
            {hairMat}
          </mesh>
        </group>
      );
  }
};

const Accessory3D = ({ accessory, detailColor, facing }) => {
  if (accessory === 'kacamata' || accessory === 'kacamata_bulat') {
    const isRound = accessory === 'kacamata_bulat';
    return (
      <group position={[0, 0.04, 0.34]}>
        {[-0.12, 0.12].map((ex, i) => (
          <mesh key={i} position={[ex, 0, 0]}>
            {isRound ? <torusGeometry args={[0.085, 0.014, 8, 20]} /> : <boxGeometry args={[0.16, 0.12, 0.02]} />}
            <meshStandardMaterial color="#1A1A1A" roughness={0.3} metalness={0.4} wireframe={!isRound} />
          </mesh>
        ))}
        <mesh position={[0, 0.01, 0]}>
          <boxGeometry args={[0.09, 0.016, 0.016]} />
          <meshStandardMaterial color="#1A1A1A" roughness={0.3} />
        </mesh>
      </group>
    );
  }
  if (accessory === 'headphone') {
    return (
      <group>
        <mesh position={[0, 0.14, 0]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.38, 0.032, 10, 24, Math.PI]} />
          <meshStandardMaterial color={detailColor} roughness={0.35} metalness={0.3} />
        </mesh>
        <mesh position={[-0.38, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.10, 0.10, 0.08, 16]} />
          <meshStandardMaterial color={detailColor} roughness={0.35} />
        </mesh>
        <mesh position={[0.38, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.10, 0.10, 0.08, 16]} />
          <meshStandardMaterial color={detailColor} roughness={0.35} />
        </mesh>
      </group>
    );
  }
  if (accessory === 'kumis') {
    return (
      <group position={[0, -0.10, 0.34]}>
        <mesh position={[-0.06, 0, 0]} rotation={[0, 0, 0.25]}>
          <capsuleGeometry args={[0.025, 0.08, 6, 8]} />
          <meshStandardMaterial color="#1E1E1E" roughness={0.8} />
        </mesh>
        <mesh position={[0.06, 0, 0]} rotation={[0, 0, -0.25]}>
          <capsuleGeometry args={[0.025, 0.08, 6, 8]} />
          <meshStandardMaterial color="#1E1E1E" roughness={0.8} />
        </mesh>
      </group>
    );
  }
  if (accessory === 'pita') {
    return (
      <group position={[-facing * 0.22, 0.32, 0.12]} rotation={[0, 0, -facing * 0.3]}>
        <mesh position={[-0.07, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.065, 0.12, 8]} />
          <meshStandardMaterial color={detailColor} roughness={0.45} />
        </mesh>
        <mesh position={[0.07, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.065, 0.12, 8]} />
          <meshStandardMaterial color={detailColor} roughness={0.45} />
        </mesh>
      </group>
    );
  }
  return null;
};

const Arm3D = ({ side, shoulderX, a1Deg, a2Deg, shirtColor, skinColor, limbScale, clothRough, skinRough, fingerCount = 0 }) => {
  const L1 = 0.27;
  const L2 = 0.25;
  const r1 = a1Deg * DEG;
  const r2 = (a2Deg - a1Deg) * DEG;
  const armR = 0.068 * limbScale;
  const count = Math.max(0, Math.min(5, Number(fingerCount) || 0));

  return (
    <group position={[side * shoulderX, 0.26, 0]} rotation={[0, 0, side * r1]}>
      <mesh position={[0, 0, 0]} castShadow>
        <sphereGeometry args={[armR * 1.15, 12, 12]} />
        <meshStandardMaterial color={shirtColor} roughness={clothRough} />
      </mesh>
      <mesh position={[0, -L1 / 2, 0]} castShadow>
        <capsuleGeometry args={[armR, L1 * 0.65, 8, 12]} />
        <meshStandardMaterial color={shirtColor} roughness={clothRough} />
      </mesh>
      <group position={[0, -L1, 0]} rotation={[0.15, 0, side * r2]}>
        <mesh position={[0, -L2 / 2, 0]} castShadow>
          <capsuleGeometry args={[armR * 0.88, L2 * 0.65, 8, 12]} />
          <meshStandardMaterial color={shirtColor} roughness={clothRough} />
        </mesh>
        <group position={[0, -L2 - 0.04, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[armR * 1.15, 14, 12]} />
            <meshStandardMaterial color={skinColor} roughness={skinRough} />
          </mesh>
          {count > 0 && Array.from({ length: count }).map((_, fi) => (
            <mesh key={fi} position={[(fi - (count - 1) / 2) * 0.036, 0.085, 0.02]}>
              <capsuleGeometry args={[0.014, 0.07, 4, 8]} />
              <meshStandardMaterial color={skinColor} roughness={skinRough} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};

const Leg3D = ({ hipX, hipDeg, kneeDeg, facing, pantsColor, shoesColor, legScale, stretchY, clothRough }) => {
  const L1 = 0.25 * stretchY;
  const L2 = 0.25 * stretchY;
  const rHip = -hipDeg * DEG * 0.55;
  const rKnee = kneeDeg * DEG * 0.55;
  const legR = 0.085 * legScale;

  return (
    <group position={[hipX, 0.54 * stretchY, 0]} rotation={[rHip, 0, 0]}>
      <mesh position={[0, -L1 / 2, 0]} castShadow>
        <capsuleGeometry args={[legR, L1 * 0.65, 8, 12]} />
        <meshStandardMaterial color={pantsColor} roughness={clothRough} />
      </mesh>
      <group position={[0, -L1, 0]} rotation={[rKnee, 0, 0]}>
        <mesh position={[0, -L2 / 2, 0]} castShadow>
          <capsuleGeometry args={[legR * 0.9, L2 * 0.65, 8, 12]} />
          <meshStandardMaterial color={pantsColor} roughness={clothRough} />
        </mesh>
        <group position={[0, -L2 - 0.02, 0.05]}>
          <mesh scale={[0.95, 0.65, 1.45]} castShadow>
            <sphereGeometry args={[legR * 1.35, 14, 12]} />
            <meshStandardMaterial color={shoesColor} roughness={0.45} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export const Character3D = ({
  castId,
  member,
  position = [0, 0, 0],
  facing = 1,
  mood = 'normal',
  prevPose = 'diam',
  pose = 'diam',
  poseT = 1,
  action = 'idle_alive',
  tLine = 0,
  tAudio = 0,
  talkLevel = 0,
  fingerCount = 0,
  threeTheme,
  frame = 0,
  seed = 1
}) => {
  const c = getCast(member || castId);
  const m = getMood(mood);
  const bm = bodyShapeMetrics(c.bodyType, c.ageGroup);

  // Stop-motion stepped frame untuk Claymation 12fps!
  const stepF = threeTheme?.stepFps === 12 ? 2.5 : 1;
  const fAnim = Math.floor(frame / stepF) * stepF;
  const tLineAnim = Math.floor(tLine / stepF) * stepF;
  const tAudioAnim = Math.floor(tAudio / stepF) * stepF;

  const phys = computeCharacterPhysics({
    action,
    tLine: tLineAnim,
    tAudio: tAudioAnim,
    talkLevel,
    facing,
    seed,
    maxJump: 95
  });

  // Konversi piksel physics 2D -> unit dunia 3D (180px ~ 0.6 unit)
  const dx3 = (phys.dx || 0) * 0.0022;
  const dy3 = (-phys.dy || 0) * 0.0028;

  const blinkPeriod = 78 + Math.floor(rand(seed) * 42);
  const blinkPhase = (Math.floor(frame) + Math.floor(rand(seed + 7) * blinkPeriod)) % blinkPeriod;
  const blinking = blinkPhase < 4 && ['normal', 'melotot', 'sipit', 'datar'].includes(m.eyes);

  const effectivePose = fingerCount > 0 ? 'angkat_tangan' : pose;
  const kShoulder = poseT >= 1 ? 1 : dampedSpring(tLineAnim, 0.30, 0.24);
  const kElbow = poseT >= 1 ? 1 : dampedSpring(tLineAnim - 2, 0.28, 0.22);
  const P0 = getPose(prevPose);
  const P1 = getPose(effectivePose);
  const frontA = [
    P0.front[0] + (P1.front[0] - P0.front[0]) * kShoulder + phys.armSwing,
    P0.front[1] + (P1.front[1] - P0.front[1]) * kElbow + phys.armSwing * 0.6
  ];
  const backA = [
    P0.back[0] + (P1.back[0] - P0.back[0]) * kShoulder - phys.armSwing * 0.85,
    P0.back[1] + (P1.back[1] - P0.back[1]) * kElbow - phys.armSwing * 0.5
  ];

  // Proporsi 3D unik per bodyType & headShape
  const torsoRadius = (c.bodyType === 'chubby' ? 0.30 : (c.bodyType === 'slim' || c.bodyType === 'petite' ? 0.19 : 0.23)) * bm.ageScale;
  const torsoLen = 0.38 * bm.bodyStretchY * bm.ageScale;
  const shoulderX = torsoRadius + 0.04;
  const legStretch = bm.bodyStretchY * bm.ageScale;
  const limbScale = c.bodyType === 'chubby' ? 1.15 : (c.bodyType === 'slim' ? 0.84 : 1.0);
  const skinRough = threeTheme?.skinRoughness ?? 0.52;
  const clothRough = threeTheme?.clothRoughness ?? 0.78;
  const hairRough = threeTheme?.hairRoughness ?? 0.55;

  const headScaleX = c.headShape === 'square' ? 1.08 : (c.headShape === 'oval' ? 0.90 : 1.0);
  const headScaleY = c.headShape === 'oval' ? 1.12 : (c.headShape === 'square' ? 0.94 : 1.0);
  const headZ = threeTheme?.headScale ? threeTheme.headScale * bm.ageHeadBoost * 0.88 : 1.0;

  const eyeScaleY = blinking ? 0.12 : (m.eyes === 'melotot' ? 1.32 : (m.eyes === 'sipit' || m.eyes === 'datar' ? 0.45 : 1.0));
  const mouthOpen = clamp(talkLevel / 3, 0, 1);
  const nod = talkLevel > 0 ? Math.sin(fAnim * 0.34 + seed) * 0.06 : Math.sin(fAnim * 0.055 + seed) * 0.025;
  const yawAngle = facing * 0.38 + (phys.leanDeg * 0.008);

  return (
    <group position={[position[0] + dx3, position[1] + dy3, position[2]]} rotation={[0, yawAngle, 0]}>
      {/* Bayangan lembut di lantai */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[torsoRadius * 1.45, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.18} />
      </mesh>

      <group scale={[1, phys.scaleY, 1]}>
        {/* Kaki kiri & kanan */}
        <Leg3D hipX={-torsoRadius * 0.48} hipDeg={phys.legL.hip} kneeDeg={phys.legL.knee} facing={facing} pantsColor={c.pants} shoesColor={c.shoes} legScale={limbScale} stretchY={legStretch} clothRough={clothRough} />
        <Leg3D hipX={torsoRadius * 0.48} hipDeg={phys.legR.hip} kneeDeg={phys.legR.knee} facing={facing} pantsColor={c.pants} shoesColor={c.shoes} legScale={limbScale} stretchY={legStretch} clothRough={clothRough} />

        {/* Pinggul + Torso */}
        <group position={[0, 0.56 * legStretch, 0]} rotation={[0, 0, -phys.leanDeg * DEG * 0.7]}>
          <mesh position={[0, torsoLen * 0.5, 0]} castShadow>
            <capsuleGeometry args={[torsoRadius, torsoLen, 10, 18]} />
            <meshStandardMaterial color={c.shirt} roughness={clothRough} metalness={threeTheme?.metalness || 0.04} />
          </mesh>

          {/* Outfit 3D */}
          {c.outfitType === 'dress' && (
            <mesh position={[0, 0.08, 0]} castShadow>
              <coneGeometry args={[torsoRadius * 1.65, 0.42, 18]} />
              <meshStandardMaterial color={c.shirt} roughness={clothRough} />
            </mesh>
          )}
          {c.outfitType === 'overalls' && (
            <mesh position={[0, torsoLen * 0.36, 0.02]} castShadow>
              <cylinderGeometry args={[torsoRadius * 1.04, torsoRadius * 1.08, torsoLen * 0.88, 16]} />
              <meshStandardMaterial color={c.pants} roughness={clothRough} />
            </mesh>
          )}
          {c.outfitType === 'hoodie' && (
            <mesh position={[0, torsoLen + 0.06, -0.05]} rotation={[0.35, 0, 0]}>
              <torusGeometry args={[torsoRadius * 0.65, 0.065, 10, 18]} />
              <meshStandardMaterial color={c.shirtDetail} roughness={clothRough} />
            </mesh>
          )}
          {c.outfitType === 'collar_shirt' && (
            <mesh position={[0, torsoLen + 0.02, 0.03]} rotation={[0.2, 0, 0]}>
              <torusGeometry args={[torsoRadius * 0.55, 0.035, 8, 16]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.6} />
            </mesh>
          )}
          {(c.accessory === 'dasi' || c.shirtPattern === 'dasi') && (
            <mesh position={[0, torsoLen * 0.55, torsoRadius + 0.01]}>
              <coneGeometry args={[0.045, 0.24, 6]} />
              <meshStandardMaterial color={c.shirtDetail} roughness={0.45} />
            </mesh>
          )}

          {/* Kedua lengan 2-segmen */}
          <Arm3D
            side={facing}
            shoulderX={shoulderX}
            a1Deg={frontA[0]}
            a2Deg={frontA[1]}
            shirtColor={c.shirt}
            skinColor={c.skin}
            limbScale={limbScale}
            clothRough={clothRough}
            skinRough={skinRough}
            fingerCount={fingerCount}
          />
          <Arm3D
            side={-facing}
            shoulderX={shoulderX}
            a1Deg={backA[0]}
            a2Deg={backA[1]}
            shirtColor={c.shirt}
            skinColor={c.skin}
            limbScale={limbScale}
            clothRough={clothRough}
            skinRough={skinRough}
          />

          {/* Leher */}
          <mesh position={[0, torsoLen + 0.14, 0]}>
            <cylinderGeometry args={[0.08, 0.095, 0.18, 12]} />
            <meshStandardMaterial color={c.skin} roughness={skinRough} />
          </mesh>

          {/* Kepala 3D */}
          <group position={[0, torsoLen + 0.44 * headZ, 0]} rotation={[nod, 0, (m.tilt || 0) * DEG + phys.headLagDeg * DEG * 0.6]} scale={[headZ * headScaleX, headZ * headScaleY, headZ]}>
            <mesh castShadow>
              <sphereGeometry args={[0.35, 22, 20]} />
              <meshStandardMaterial color={c.skin} roughness={skinRough} metalness={threeTheme?.metalness || 0.02} />
            </mesh>
            {/* Telinga kiri kanan */}
            <mesh position={[-0.34, 0, 0]} scale={[0.55, 1, 0.7]}>
              <sphereGeometry args={[0.085, 12, 12]} />
              <meshStandardMaterial color={c.skin} roughness={skinRough} />
            </mesh>
            <mesh position={[0.34, 0, 0]} scale={[0.55, 1, 0.7]}>
              <sphereGeometry args={[0.085, 12, 12]} />
              <meshStandardMaterial color={c.skin} roughness={skinRough} />
            </mesh>
            {/* Hidung 3D */}
            <mesh position={[0, -0.02, 0.35]}>
              <sphereGeometry args={[c.noseStyle === 'round' ? 0.055 : 0.042, 12, 12]} />
              <meshStandardMaterial color={c.skin} roughness={skinRough} />
            </mesh>
            {/* Mata kiri kanan + pupil */}
            {[-0.125, 0.125].map((ex, i) => (
              <group key={i} position={[ex, 0.05, 0.30]} scale={[1, eyeScaleY, 0.75]}>
                <mesh>
                  <sphereGeometry args={[0.068, 14, 12]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.18} />
                </mesh>
                <mesh position={[0, 0, 0.048]}>
                  <sphereGeometry args={[0.036, 12, 10]} />
                  <meshStandardMaterial color={c.irisColor || '#2B2D42'} roughness={0.15} />
                </mesh>
                <mesh position={[0, 0, 0.066]}>
                  <sphereGeometry args={[0.018, 10, 8]} />
                  <meshBasicMaterial color="#111111" />
                </mesh>
              </group>
            ))}
            {/* Alis */}
            {[-0.125, 0.125].map((ex, i) => {
              const rotZ = m.brows === 'marah' ? (i === 0 ? -0.35 : 0.35) : (m.brows === 'sedih' ? (i === 0 ? 0.25 : -0.25) : 0);
              return (
                <mesh key={i} position={[ex, 0.15, 0.31]} rotation={[0, 0, rotZ]}>
                  <boxGeometry args={[0.11, 0.022, 0.02]} />
                  <meshStandardMaterial color={c.hair} roughness={hairRough} />
                </mesh>
              );
            })}
            {/* Mulut 3D Lip-Sync */}
            <mesh position={[0, -0.14, 0.315]} scale={[0.9 + mouthOpen * 0.35, 0.25 + mouthOpen * 1.15, 0.7]}>
              <sphereGeometry args={[0.065, 14, 12]} />
              <meshStandardMaterial color={mouthOpen > 0.12 ? '#6B1A1A' : '#8A3030'} roughness={0.6} />
            </mesh>

            <Hair3D style={c.hairStyle} hairColor={c.hair} detailColor={c.shirtDetail} facing={facing} hairRoughness={hairRough} hairLag={phys.hairLag} />
            <Accessory3D accessory={c.accessory} detailColor={c.shirtDetail} facing={facing} />
          </group>
        </group>
      </group>
    </group>
  );
};
