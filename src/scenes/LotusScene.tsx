import { useFrame, useThree } from '@react-three/fiber';
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

import type { GuruTheme } from '../data/gurus';
import { GuruFigure, type GuruLive } from './GuruFigure';
import type { SessionState } from '../engine/timeline';

// "Lotus Sanctum": a glowing breath orb above a lotus that opens as you
// inhale and closes as you exhale, floating on still water under the stars.
// Everything is procedural (no textures or model files), so it loads
// instantly and works offline.

export interface LotusSceneProps {
  theme: GuruTheme;
  guruId: string;
  live?: React.MutableRefObject<GuruLive>;
  onGuruTap?: () => void;
  /** Called every frame for the latest session state. */
  sample: () => SessionState;
}

const OUTER_PETALS = 9;
const INNER_PETALS = 7;

export function LotusScene({ theme, guruId, sample, live, onGuruTap }: LotusSceneProps) {
  const colors = useMemo(
    () => ({
      accent: new THREE.Color(theme.accent),
      secondary: new THREE.Color(theme.secondary),
      sky: new THREE.Color(theme.sky),
      fog: new THREE.Color(theme.fog),
    }),
    [theme],
  );

  const level = useRef(0.3);
  const orb = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Sprite>(null);
  const haloMat = useRef<THREE.SpriteMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const ring = useRef<THREE.Mesh>(null);
  const outer = useRef<(THREE.Group | null)[]>([]);
  const inner = useRef<(THREE.Group | null)[]>([]);
  const stars = useRef<THREE.Points>(null);
  const motes = useRef<THREE.Points>(null);
  const leftEye = useRef<THREE.SpriteMaterial>(null);
  const rightEye = useRef<THREE.SpriteMaterial>(null);

  const { camera, scene } = useThree();
  useLayoutEffect(() => {
    camera.lookAt(0, 0.12, 0);
    scene.background = colors.sky;
    scene.fog = new THREE.Fog(colors.fog, 6, 26);
  }, [camera, scene, colors]);

  const starGeo = useMemo(() => pointsGeometry(700, (i, v) => {
    const r = 14 + rand(i) * 18;
    const theta = rand(i + 0.1) * Math.PI * 2;
    const phi = Math.acos(rand(i + 0.2) * 1.6 - 0.6); // mostly upper hemisphere
    v.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
  }), []);
  const moteGeo = useMemo(() => pointsGeometry(140, (i, v) => {
    const r = 0.8 + rand(i + 3) * 3.2;
    const a = rand(i + 4) * Math.PI * 2;
    v.set(Math.cos(a) * r, -1 + rand(i + 5) * 4, Math.sin(a) * r);
  }), []);
  const dot = useMemo(() => dotTexture(), []);

  useFrame((_, dt) => {
    const s = sample();
    // Ease toward the target so phase changes never jump.
    level.current += (s.breathLevel - level.current) * Math.min(1, dt * 5);
    const l = level.current;

    const orbScale = 0.7 + 0.35 * l;
    orb.current?.scale.setScalar(orbScale);
    halo.current?.scale.setScalar(orbScale * (2.6 + 1.2 * l));
    if (haloMat.current) haloMat.current.opacity = 0.35 + 0.4 * l;
    if (light.current) light.current.intensity = 0.4 + 1.4 * l;
    if (ring.current) {
      ring.current.rotation.z += dt * (s.step.kind === 'rapid' ? 2.4 : 0.25);
      ring.current.scale.setScalar(0.9 + 0.35 * l);
    }

    // Petals open from cupped (steep) to spread (flat) with the breath.
    const outerTilt = THREE.MathUtils.lerp(1.15, 0.35, l);
    const innerTilt = THREE.MathUtils.lerp(1.35, 0.7, l);
    outer.current.forEach((g) => g && (g.rotation.x = outerTilt));
    inner.current.forEach((g) => g && (g.rotation.x = innerTilt));

    if (stars.current) stars.current.rotation.y += dt * 0.01;
    if (motes.current) {
      motes.current.rotation.y -= dt * (0.05 + 0.1 * l);
      motes.current.position.y = Math.sin(s.elapsed * 0.2) * 0.15;
    }

    // Nostril guides for alternate-nostril practices.
    const n = s.step.nostril;
    const active = s.step.kind === 'inhale' || s.step.kind === 'exhale';
    if (leftEye.current) leftEye.current.opacity = THREE.MathUtils.lerp(leftEye.current.opacity, active && n === 'left' ? 1 : 0, dt * 6);
    if (rightEye.current) rightEye.current.opacity = THREE.MathUtils.lerp(rightEye.current.opacity, active && n === 'right' ? 1 : 0, dt * 6);
  });

  return (
    <>
      {/* Character lighting from the Prime Mentor kit: warm key, cool fill, cyan and gold rims */}
      <hemisphereLight args={[0x9fb4ff, 0x2a2030, 0.55]} />
      <directionalLight position={[-2.4, 4.2, 3.4]} intensity={2.2} color={0xffe4c4} />
      <directionalLight position={[3, 1.6, 2.5]} intensity={0.9} color={0x9fbcff} />
      <directionalLight position={[3, 2.6, -3.5]} intensity={2.0} color={0x7fe9f2} />
      <directionalLight position={[-3.2, 2.2, -3]} intensity={1.6} color={colors.accent} />
      <pointLight ref={light} position={[0, 1.7, -1.2]} color={colors.accent} distance={12} decay={1} />

      <points ref={stars} geometry={starGeo}>
        <pointsMaterial map={dot} size={0.22} color="#ffffff" transparent opacity={0.85} sizeAttenuation depthWrite={false} fog={false} />
      </points>
      <points ref={motes} geometry={moteGeo}>
        <pointsMaterial map={dot} size={0.12} color={colors.accent} transparent opacity={0.8} sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>

      {/* Still water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 0]}>
        <circleGeometry args={[30, 64]} />
        <meshStandardMaterial color={colors.sky} metalness={0.3} roughness={0.7} />
      </mesh>
      {/* Lily pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.22, 0]}>
        <circleGeometry args={[1.9, 48, 0.3, Math.PI * 2 - 0.6]} />
        <meshStandardMaterial color="#0c2219" roughness={0.95} />
      </mesh>

      {/* The guru, seated on the lotus */}
      <GuruFigure guruId={guruId} sample={sample} live={live} onTap={onGuruTap} position={[0, guruId === 'anadriya' ? -0.02 : -0.1, 0.15]} scale={1.05} />

      {/* Lotus seat */}
      <group position={[0, -0.15, 0.15]} scale={1.6}>
        {Array.from({ length: OUTER_PETALS }, (_, i) => (
          <group key={`o${i}`} rotation={[0, (i / OUTER_PETALS) * Math.PI * 2, 0]}>
            <group ref={(g) => { outer.current[i] = g; }}>
              <mesh position={[0, 0, 0.78]} scale={[0.36, 0.06, 0.82]}>
                <sphereGeometry args={[1, 20, 12]} />
                <meshStandardMaterial color={colors.secondary} emissive={colors.secondary} emissiveIntensity={0.25} roughness={0.5} />
              </mesh>
            </group>
          </group>
        ))}
        {Array.from({ length: INNER_PETALS }, (_, i) => (
          <group key={`i${i}`} rotation={[0, ((i + 0.5) / INNER_PETALS) * Math.PI * 2, 0]}>
            <group ref={(g) => { inner.current[i] = g; }}>
              <mesh position={[0, 0, 0.52]} scale={[0.27, 0.055, 0.58]}>
                <sphereGeometry args={[1, 20, 12]} />
                <meshStandardMaterial color="#fff1e6" emissive={colors.accent} emissiveIntensity={0.3} roughness={0.4} />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      {/* Breath orb */}
      <group position={[0, 1.08, -0.6]}>
        <mesh ref={orb}>
          <sphereGeometry args={[0.38, 48, 32]} />
          <meshStandardMaterial color={colors.accent} emissive={colors.accent} emissiveIntensity={0.55} roughness={0.35} transparent opacity={0.9} />
        </mesh>
        <sprite ref={halo}>
          <spriteMaterial ref={haloMat} map={dot} color={colors.accent} transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
        <mesh ref={ring}>
          <torusGeometry args={[0.72, 0.01, 8, 96, Math.PI * 1.6]} />
          <meshBasicMaterial color={colors.accent} transparent opacity={0.55} fog={false} />
        </mesh>
        {/* Nostril guides */}
        <sprite position={[-0.8, 0, 0.4]} scale={0.7}>
          <spriteMaterial ref={leftEye} map={dot} color={colors.accent} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
        <sprite position={[0.8, 0, 0.4]} scale={0.7}>
          <spriteMaterial ref={rightEye} map={dot} color={colors.accent} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
      </group>
    </>
  );
}

/** Deterministic pseudo-random in [0, 1) so the sky is the same every time. */
function rand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function pointsGeometry(count: number, place: (i: number, v: THREE.Vector3) => void) {
  const arr = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    place(i, v);
    arr.set([v.x, v.y, v.z], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Soft round sprite generated in code (no image files), so points render as glowing dots. */
function dotTexture() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size - 0.5;
      const dy = (y + 0.5) / size - 0.5;
      const d = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 2);
      const a = Math.pow(1 - d, 2.2);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
