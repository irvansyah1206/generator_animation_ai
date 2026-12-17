// Panggung 3D Real-Time (@remotion/three) untuk latar kamar_kos, kantor, kelas, warung, taman, dapur, polos
// Termasuk kamera 3D dinamis mengikuti pembicara dan aksi adegan!
import React from 'react';
import { clamp, easeOutCubic } from '../lib/util.js';

const BG_PALETTES = {
  kamar_kos: { wall: '#BAC8FF', floor: '#D9A066', accent: '#F783AC' },
  kantor: { wall: '#DEE2E6', floor: '#868E96', accent: '#1C7ED6' },
  kelas: { wall: '#FFF3BF', floor: '#C9A27E', accent: '#2B8A3E' },
  warung: { wall: '#FFE8CC', floor: '#ADB5BD', accent: '#E03131' },
  taman: { wall: '#8CE99A', floor: '#69DB7C', accent: '#37B24D' },
  dapur: { wall: '#F8F9FA', floor: '#FFC9C9', accent: '#63E6BE' },
  polos: { wall: '#FFE066', floor: '#FCC419', accent: '#339AF0' }
};

const CameraRig3D = ({ line, frame, speakerSide, hasDemo, isObjectMode }) => {
  const fLocal = Math.max(0, frame - (line?.start ?? 0));
  const camType = hasDemo ? 'two_shot' : (line?.camera || 'two_shot');
  const spX = isObjectMode ? 0 : (speakerSide === 'left' ? -0.95 : 0.95);

  let camX = isObjectMode ? Math.sin(frame * 0.025) * 0.45 : 0;
  let camY = isObjectMode ? 1.85 : (hasDemo ? 1.55 : 1.38);
  let camZ = isObjectMode ? 4.9 : (hasDemo ? 6.8 : 5.4);
  let lookX = 0;
  let lookY = isObjectMode ? 1.35 : (hasDemo ? 1.25 : 1.15);

  if (camType === 'closeup') {
    camX = isObjectMode ? Math.sin(frame * 0.03) * 0.55 : spX * 0.65;
    camY = isObjectMode ? 1.65 : 1.48;
    camZ = isObjectMode ? 3.8 : 3.55;
    lookX = spX * 0.9;
    lookY = isObjectMode ? 1.38 : 1.32;
  } else if (camType === 'snap_zoom' || camType === 'snap_zoom_shake') {
    const p = easeOutCubic(clamp(fLocal / 6, 0, 1));
    camX = spX * 0.62 * p;
    camY = isObjectMode ? 1.68 : 1.46;
    camZ = (isObjectMode ? 4.9 : 5.4) - 1.35 * p;
    lookX = spX * 0.85 * p;
    lookY = isObjectMode ? 1.36 : 1.30;
    if (camType === 'snap_zoom_shake' && fLocal < 14) {
      const amp = (1 - fLocal / 14) * 0.08;
      camX += Math.sin(fLocal * 2.7) * amp;
      camY += Math.cos(fLocal * 3.1) * amp;
    }
  } else if (camType === 'shake') {
    if (fLocal < 16) {
      const amp = (1 - fLocal / 16) * 0.09;
      camX += Math.sin(fLocal * 2.9) * amp;
      camY += Math.cos(fLocal * 3.3) * amp;
    }
  } else if (camType === 'slow_push') {
    const p = clamp(fLocal / 90, 0, 1);
    camZ = (isObjectMode ? 5.1 : 5.6) - 0.7 * p;
    camX = spX * 0.25 * p;
  } else if (camType === 'whip') {
    const p = easeOutCubic(clamp(fLocal / 8, 0, 1));
    camX = isObjectMode ? Math.cos(p * Math.PI) * 0.8 : -spX * (1 - p) * 1.4;
  }

  // @remotion/three mengekspos camera via group? Kita gunakan primitive ref-less atau lookAt via rotation!
  const dx = lookX - camX;
  const dz = -camZ;
  const yaw = Math.atan2(-dx, -dz);
  const pitch = Math.atan2(lookY - camY, Math.sqrt(dx * dx + dz * dz));

  return (
    <perspectiveCamera
      makeDefault
      position={[camX, camY, camZ]}
      rotation={[pitch, yaw, 0]}
      fov={40}
      near={0.1}
      far={60}
    />
  );
};

export const Stage3D = ({ bg = 'kamar_kos', threeTheme, line, frame, speakerSide, hasDemo, isObjectMode = false, children }) => {
  const pal = isObjectMode ? { wall: '#0F172A', floor: '#1E293B', accent: '#38BDF8' } : (BG_PALETTES[bg] || BG_PALETTES.kamar_kos);

  return (
    <>
      <color attach="background" args={[isObjectMode ? '#0F172A' : (bg === 'taman' ? '#74C0FC' : threeTheme.skyColor)]} />
      <CameraRig3D line={line} frame={frame} speakerSide={speakerSide} hasDemo={hasDemo} isObjectMode={isObjectMode} />

      {/* Pencahayaan 3-Titik + Rim Light */}
      <ambientLight intensity={threeTheme.ambientIntensity} />
      <directionalLight
        position={[3.5, 6.2, 4.5]}
        intensity={threeTheme.keyIntensity}
        color={threeTheme.keyColor}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-4.0, 3.5, -2.5]} intensity={threeTheme.rimIntensity} color={threeTheme.rimColor} />

      {/* Lantai 3D */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color={pal.floor} roughness={threeTheme.clothRoughness} />
      </mesh>

      {/* Dinding belakang (kecuali taman/polos terbuka) */}
      {bg !== 'taman' && bg !== 'polos' && (
        <mesh position={[0, 3.5, -2.6]} receiveShadow>
          <planeGeometry args={[18, 9]} />
          <meshStandardMaterial color={pal.wall} roughness={0.85} />
        </mesh>
      )}

      {/* Properti 3D khas lokasi */}
      {bg === 'kelas' && (
        <mesh position={[0, 2.25, -2.52]}>
          <boxGeometry args={[3.8, 1.65, 0.08]} />
          <meshStandardMaterial color="#2B8A3E" roughness={0.7} />
        </mesh>
      )}
      {!isObjectMode && bg === 'kantor' && (
        <mesh position={[0, 2.35, -2.52]}>
          <boxGeometry args={[3.2, 1.4, 0.06]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
        </mesh>
      )}
      {bg === 'kamar_kos' && (
        <group position={[1.45, 2.2, -2.52]}>
          <mesh>
            <boxGeometry args={[1.4, 1.2, 0.06]} />
            <meshStandardMaterial color="#A5D8FF" roughness={0.2} />
          </mesh>
        </group>
      )}
      {bg === 'taman' && (
        <group>
          {[-2.4, 2.4].map((tx, i) => (
            <group key={i} position={[tx, 0, -2.4]}>
              <mesh position={[0, 1.1, 0]} castShadow>
                <cylinderGeometry args={[0.18, 0.24, 2.2, 10]} />
                <meshStandardMaterial color="#8B5A2B" roughness={0.9} />
              </mesh>
              <mesh position={[0, 2.4, 0]} castShadow>
                <sphereGeometry args={[0.92, 16, 14]} />
                <meshStandardMaterial color="#37B24D" roughness={0.78} />
              </mesh>
            </group>
          ))}
        </group>
      )}
      {bg === 'dapur' && (
        <mesh position={[0, 0.55, -2.0]} castShadow receiveShadow>
          <boxGeometry args={[5.2, 1.1, 0.8]} />
          <meshStandardMaterial color="#63E6BE" roughness={0.5} />
        </mesh>
      )}
      {bg === 'warung' && (
        <mesh position={[0, 2.9, -2.1]} rotation={[0.4, 0, 0]}>
          <boxGeometry args={[5.4, 0.16, 1.1]} />
          <meshStandardMaterial color="#E03131" roughness={0.65} />
        </mesh>
      )}

      {children}
    </>
  );
};
