// Rig Objek & Mekanisme 3D Real-Time (@remotion/three) — 100% Tanpa Karakter Orang!
// Mendukung objek bebas apapun via `parts3d` (box, sphere, cylinder, cone, torus, capsule + animasi 30fps)
// serta rig mekanik khusus (Piston 4-Tak Cutaway, Gear 3D, Turbin 3D, Aliran 3D).
import React from 'react';

function renderShapeGeom(shape) {
  switch (shape) {
    case 'sphere': return <sphereGeometry args={[0.5, 22, 18]} />;
    case 'cylinder': return <cylinderGeometry args={[0.5, 0.5, 1, 22]} />;
    case 'cone': return <coneGeometry args={[0.5, 1, 20]} />;
    case 'torus': return <torusGeometry args={[0.45, 0.14, 12, 26]} />;
    case 'capsule': return <capsuleGeometry args={[0.35, 0.6, 10, 16]} />;
    case 'box':
    default: return <boxGeometry args={[1, 1, 1]} />;
  }
}

function animatePart3d(p, f) {
  const pos = [...(p.pos || [0, 1.2, 0])];
  const rot = [...(p.rot || [0, 0, 0])];
  const sc = [...(p.scale || [0.6, 0.6, 0.6])];
  const spd = Number(p.speed) || 1;
  const rng = Number(p.range) || 0.25;
  const a = p.anim || 'none';

  if (a === 'spin_y') rot[1] += f * 0.08 * spd;
  else if (a === 'spin_z') rot[2] += f * 0.08 * spd;
  else if (a === 'spin_x') rot[0] += f * 0.08 * spd;
  else if (a === 'bob_y') pos[1] += Math.sin(f * 0.16 * spd) * rng;
  else if (a === 'pump_y') pos[1] += Math.abs(Math.sin(f * 0.22 * spd)) * rng;
  else if (a === 'flow_x') pos[0] += ((f * 0.06 * spd) % (rng * 4)) - rng * 2;
  else if (a === 'flow_y') pos[1] += ((f * 0.06 * spd) % (rng * 4)) - rng * 2;
  else if (a === 'pulse') {
    const k = 1 + Math.sin(f * 0.22 * spd) * 0.14;
    sc[0] *= k; sc[1] *= k; sc[2] *= k;
  } else if (a === 'orbit') {
    const ang = f * 0.08 * spd;
    pos[0] += Math.cos(ang) * rng * 1.6;
    pos[2] += Math.sin(ang) * rng * 1.6;
  }
  return { pos, rot, sc };
}

const PistonEngine3D = ({ frame, phase = 'power', threeTheme }) => {
  const theta = frame * (phase === 'power' ? 0.26 : 0.18);
  const pistonY = 1.65 + Math.cos(theta) * 0.34;
  const rodTilt = Math.sin(theta) * 0.24;
  const sparkOn = phase === 'power' || Math.cos(theta) > 0.72;
  const rough = threeTheme?.clothRoughness ?? 0.4;

  return (
    <group position={[0, 0.15, 0]}>
      {/* Alas Dudukan Mesin */}
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <boxGeometry args={[2.1, 0.24, 1.3]} />
        <meshStandardMaterial color="#334155" roughness={0.65} metalness={0.35} />
      </mesh>
      {/* Blok Silinder Cutaway Kaca */}
      <mesh position={[0, 1.65, 0]}>
        <cylinderGeometry args={[0.62, 0.62, 1.45, 24]} />
        <meshStandardMaterial color="#94A3B8" transparent opacity={0.28} roughness={0.15} metalness={0.6} />
      </mesh>
      {/* Flywheel & Crankshaft Berputar */}
      <mesh position={[0, 0.68, -0.35]} rotation={[Math.PI / 2, theta, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.52, 0.18, 24]} />
        <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.75} />
      </mesh>
      {/* Connecting Rod */}
      <mesh position={[Math.sin(theta) * 0.12, (pistonY + 0.68) / 2, 0]} rotation={[0, 0, rodTilt]} castShadow>
        <boxGeometry args={[0.14, 0.92, 0.14]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.3} metalness={0.8} />
      </mesh>
      {/* Kepala Piston Metalik */}
      <mesh position={[0, pistonY, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.52, 0.42, 24]} />
        <meshStandardMaterial color="#E2E8F0" roughness={rough * 0.6} metalness={0.75} />
      </mesh>
      {/* Busi & Kilatan Pembakaran */}
      <mesh position={[0, 2.55, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.42, 14]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
      </mesh>
      {sparkOn && (
        <group position={[0, pistonY + 0.34, 0]}>
          <mesh>
            <sphereGeometry args={[0.32, 16, 14]} />
            <meshStandardMaterial color="#FF922B" emissive="#FF6B00" emissiveIntensity={1.6} transparent opacity={0.85} />
          </mesh>
          <pointLight color="#FFA94D" intensity={2.2} distance={3.5} />
        </group>
      )}
    </group>
  );
};

const Gear3D = ({ pos, radius, color, rotZ }) => (
  <group position={pos} rotation={[0, 0, rotZ]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[radius, radius, 0.22, 20]} />
      <meshStandardMaterial color={color} roughness={0.35} metalness={0.55} />
    </mesh>
    {Array.from({ length: 10 }).map((_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * (radius + 0.08), Math.sin(a) * (radius + 0.08), 0]} rotation={[0, 0, a]} castShadow>
          <boxGeometry args={[0.18, 0.14, 0.22]} />
          <meshStandardMaterial color={color} roughness={0.35} metalness={0.55} />
        </mesh>
      );
    })}
  </group>
);

const Turbine3D = ({ frame }) => {
  const rot = frame * 0.22;
  return (
    <group position={[0, 1.35, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.92, 0.92, 1.35, 24, 1, true]} />
        <meshStandardMaterial color="#94A3B8" transparent opacity={0.28} roughness={0.15} metalness={0.6} side={2} />
      </mesh>
      <group rotation={[0, 0, rot]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.9, 16]} />
          <meshStandardMaterial color="#FFD43B" roughness={0.3} metalness={0.6} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0]} rotation={[0.35, 0, a]} castShadow>
              <boxGeometry args={[0.58, 0.16, 0.28]} />
              <meshStandardMaterial color="#38D9A9" roughness={0.3} metalness={0.5} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
};

export const Mechanism3D = ({ line, frame = 0, threeTheme, objectPreset = 'process_nodes', parts3d = [] }) => {
  const step = line?.objectStep || {};
  const dynParts = Array.isArray(step.parts3d) && step.parts3d.length > 0 ? step.parts3d : parts3d;
  const preset = step.preset || objectPreset || 'process_nodes';
  const stepF = threeTheme?.stepFps === 12 ? 2.5 : 1;
  const fAnim = Math.floor(frame / stepF) * stepF;

  if (dynParts && dynParts.length > 0) {
    return (
      <group rotation={[0, Math.sin(fAnim * 0.025) * 0.25, 0]}>
        {/* Pedestal Studio Objek */}
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <cylinderGeometry args={[1.6, 1.75, 0.16, 28]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.35} />
        </mesh>
        {dynParts.map((p, idx) => {
          const { pos, rot, sc } = animatePart3d(p, fAnim);
          const isTrans = (p.opacity ?? 1) < 0.99;
          return (
            <mesh key={idx} position={pos} rotation={rot} scale={sc} castShadow={!isTrans}>
              {renderShapeGeom(p.shape)}
              <meshStandardMaterial
                color={p.color || '#4DABF7'}
                emissive={p.emissive || '#000000'}
                emissiveIntensity={p.emissive && p.emissive !== '#000000' ? 1.1 : 0}
                transparent={isTrans}
                opacity={p.opacity ?? 1}
                roughness={p.roughness ?? threeTheme?.clothRoughness ?? 0.45}
                metalness={p.metalness ?? threeTheme?.metalness ?? 0.35}
              />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (preset === 'piston_engine') {
    return <PistonEngine3D frame={fAnim} phase={step.phase} threeTheme={threeTheme} />;
  }
  if (preset === 'gear_system') {
    return (
      <group position={[0, 1.35, 0]} rotation={[0, Math.sin(fAnim * 0.03) * 0.2, 0]}>
        <Gear3D pos={[-0.62, 0.15, 0]} radius={0.58} color="#FFD43B" rotZ={fAnim * 0.12} />
        <Gear3D pos={[0.48, 0.32, 0]} radius={0.42} color="#4DABF7" rotZ={-fAnim * 0.165} />
        <Gear3D pos={[0.45, -0.58, 0]} radius={0.46} color="#51CF66" rotZ={fAnim * 0.15} />
      </group>
    );
  }
  if (preset === 'turbine_rotor') {
    return <Turbine3D frame={fAnim} />;
  }

  // Fallback Objek Universal 3D (Inti + Modul Berputar & Aliran)
  return (
    <group position={[0, 1.35, 0]} rotation={[0, fAnim * 0.025, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.9, 0.9, 0.9]} />
        <meshStandardMaterial color={step.accentColor || '#38BDF8'} roughness={0.35} metalness={0.5} />
      </mesh>
      <mesh rotation={[Math.PI / 3, fAnim * 0.08, 0]}>
        <torusGeometry args={[1.05, 0.08, 12, 28]} />
        <meshStandardMaterial color="#FFD43B" emissive="#F59F00" emissiveIntensity={0.6} roughness={0.3} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const a = fAnim * 0.09 + (i * Math.PI * 2) / 3;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.05, Math.sin(a * 0.7) * 0.4, Math.sin(a) * 1.05]}>
            <sphereGeometry args={[0.16, 14, 12]} />
            <meshStandardMaterial color="#51CF66" emissive="#2F9E44" emissiveIntensity={0.7} />
          </mesh>
        );
      })}
    </group>
  );
};
