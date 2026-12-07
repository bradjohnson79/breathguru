import { useFrame, useThree } from '@react-three/fiber';
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

import { GURUS, type GuruTheme } from '../data/gurus';
import type { SessionState } from '../engine/timeline';
import { GuruFigure, type GuruLive } from './GuruFigure';
import { MudraInset } from './MudraInset';
import { WORLD_SPACING, WORLDS, buildPath, buildWorlds, pathY, rand } from './journey/worlds';

// The session scene. The gurus sit on a floating lotus with the breath orb
// behind them, and the six worlds (temple, fields, mountains, forest, river,
// astral plane) flow past behind them over the course of the session, with a
// slow drifting camera. Sky, fog and light blend from one world to the next.

export interface JourneySceneProps {
  theme: GuruTheme;
  guruId: string;
  sample: () => SessionState;
  totalSeconds: number;
  live?: React.MutableRefObject<GuruLive>;
  onGuruTap?: () => void;
  /** All three gurus demonstrate together (Bellows, alternate nostril). */
  technique?: 'bellows' | 'nadi';
  /** Posture lesson: no lotus seat; the guru stands, sits or lies on a simple platform. */
  lesson?: boolean;
  /** Walking meditation: the guru walks along stepping stones and the worlds pass by at walking pace. */
  walk?: boolean;
  /** Stay in one world (its index) instead of journeying through them all. */
  world?: number | null;
}

// Camera framing per posture: [look-at height, camera height, distance]
const FRAMING: Record<string, [number, number, number]> = {
  standing: [0.3, 1.1, 5.2],
  chair: [0.15, 0.95, 4.6],
  sukhasana: [0.0, 0.85, 4.1],
  seiza: [0.02, 0.85, 4.1],
  lotus: [0.0, 0.85, 4.1],
  savasana: [-0.45, 2.3, 5.6],
  anjali: [0.05, 0.85, 4.1],
  dhyana: [0.0, 0.85, 4.1],
  nadi: [0.1, 0.85, 4.1],
  walking: [0.45, 1.35, 5.8],
};

/** Walking pace: how fast the worlds pass while the guru walks (units per second). */
const WALK_SPEED = 0.3;

const OUTER_PETALS = 9;
const INNER_PETALS = 7;
const MAX_SPEED = 2; // world units per second

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SKY_FRAG = `
uniform vec3 top;
uniform vec3 horizon;
uniform vec3 bottom;
varying vec3 vDir;
void main() {
  float y = vDir.y;
  vec3 c = y > 0.0 ? mix(horizon, top, pow(smoothstep(0.0, 0.7, y), 0.8)) : mix(horizon, bottom, smoothstep(0.0, -0.25, y));
  gl_FragColor = vec4(c, 1.0);
}`;

export function JourneyScene({ theme, guruId, sample, totalSeconds, live, onGuruTap, technique, lesson, walk, world = null }: JourneySceneProps) {
  const frame = useRef<[number, number, number]>([0.12, 0.85, 4.1]);
  const accent = useMemo(() => new THREE.Color(theme.accent), [theme]);
  const secondary = useMemo(() => new THREE.Color(theme.secondary), [theme]);
  const worlds = useMemo(() => buildWorlds(), []);
  const path = useMemo(() => (walk ? buildPath() : null), [walk]);
  useLayoutEffect(() => {
    if (!path) return;
    worlds.add(path);
    return () => {
      worlds.remove(path);
    };
  }, [worlds, path]);
  const walkOn = useRef(0);
  const walker = useRef<THREE.Group>(null);
  const lift = useRef(0);
  const looks = useMemo(
    () =>
      WORLDS.map((w) => ({
        top: new THREE.Color(w.skyTop),
        horizon: new THREE.Color(w.skyHorizon),
        bottom: new THREE.Color(w.skyBottom),
        fog: new THREE.Color(w.fog),
        key: new THREE.Color(w.key),
        w,
      })),
    [],
  );
  const sky = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        uniforms: { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    [],
  );
  const dot = useMemo(() => dotTexture(), []);
  const starGeo = useMemo(
    () =>
      pointsGeometry(900, (i, v) => {
        const r = 60 + rand(i) * 20;
        const theta = rand(i + 0.1) * Math.PI * 2;
        const phi = Math.acos(rand(i + 0.2) * 0.95);
        v.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
      }),
    [],
  );
  const moteGeo = useMemo(
    () =>
      pointsGeometry(140, (i, v) => {
        const r = 0.8 + rand(i + 3) * 3.2;
        const a = rand(i + 4) * Math.PI * 2;
        v.set(Math.cos(a) * r, -0.5 + rand(i + 5) * 3.5, Math.sin(a) * r);
      }),
    [],
  );

  const fog = useMemo(() => new THREE.Fog('#000000', 10, 60), []);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const starMat = useRef<THREE.PointsMaterial>(null);
  const motes = useRef<THREE.Points>(null);
  const level = useRef(0.3);
  // Where the journey starts: the chosen world (walks begin a little before it, so they walk into it).
  const span = WORLD_SPACING * (WORLDS.length - 1);
  const start = world == null ? 0 : Math.max(walk ? -20 : 0, world * WORLD_SPACING - (walk ? 25 : 0));
  const travel = useRef(start);
  const orb = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Sprite>(null);
  const haloMat = useRef<THREE.SpriteMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const ring = useRef<THREE.Mesh>(null);
  const outer = useRef<(THREE.Group | null)[]>([]);
  const inner = useRef<(THREE.Group | null)[]>([]);
  const leftEye = useRef<THREE.SpriteMaterial>(null);
  const rightEye = useRef<THREE.SpriteMaterial>(null);

  const { camera, scene, size, gl } = useThree();
  useLayoutEffect(() => {
    scene.fog = fog;
    scene.background = null;
    return () => {
      scene.fog = null;
    };
  }, [scene, fog]);

  const group = !!technique;
  const others = GURUS.filter((g) => g.id !== guruId).map((g) => g.id);
  const camZ = group ? 5.2 : 4.1;

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const s = sample();

    if (walk) {
      // Walking meditation: the worlds pass at walking pace while the guru walks, and stop when they stand.
      walkOn.current += ((s.step.pose === 'walking' ? 1 : 0) - walkOn.current) * Math.min(1, dt * 2);
      travel.current = Math.min(span + 30, travel.current + dt * WALK_SPEED * walkOn.current);
    } else if (world == null) {
      // Continuous flow: the worlds slide past behind the gurus over the session.
      const target = Math.min(span * Math.min(1, s.elapsed / Math.max(1, totalSeconds)), s.elapsed * MAX_SPEED);
      travel.current += (target - travel.current) * Math.min(1, dt * 0.8);
    } else travel.current = start;
    // The walker follows the path up and down; the camera follows them.
    if (walk) {
      lift.current += (pathY(travel.current) + 0.04 + 0.16 - lift.current) * Math.min(1, dt * 4);
      walker.current?.position.setY(lift.current);
    }
    worlds.position.x = -travel.current;

    // Blend sky, fog and light between the two nearest worlds.
    const w = travel.current / WORLD_SPACING;
    const i0 = Math.min(WORLDS.length - 1, Math.floor(w));
    const i1 = Math.min(WORLDS.length - 1, i0 + 1);
    const f = smooth(0.25, 0.75, w - i0);
    const a = looks[i0];
    const b = looks[i1];
    const u = sky.uniforms;
    (u.top.value as THREE.Color).copy(a.top).lerp(b.top, f);
    (u.horizon.value as THREE.Color).copy(a.horizon).lerp(b.horizon, f);
    (u.bottom.value as THREE.Color).copy(a.bottom).lerp(b.bottom, f);
    fog.color.copy(a.fog).lerp(b.fog, f);
    fog.near = THREE.MathUtils.lerp(a.w.fogNear, b.w.fogNear, f);
    fog.far = THREE.MathUtils.lerp(a.w.fogFar, b.w.fogFar, f);
    if (key.current) {
      key.current.color.copy(a.key).lerp(b.key, f);
      key.current.intensity = THREE.MathUtils.lerp(a.w.keyIntensity, b.w.keyIntensity, f);
    }
    if (hemi.current) hemi.current.intensity = THREE.MathUtils.lerp(a.w.ambient, b.w.ambient, f);
    if (starMat.current) starMat.current.opacity = 0.15 + 0.85 * THREE.MathUtils.lerp(a.w.night, b.w.night, f);

    // Gentle animation in the worlds: crystals bob, rings turn.
    const pxScale = (size.height * gl.getPixelRatio()) / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));
    worlds.traverse((o) => {
      if (o.userData.spin) o.rotation.z += dt * o.userData.spin;
      if (o.userData.float) o.position.y = Math.sin(t * 0.6 + o.id) * 0.3;
      if (o.userData.twinkle) {
        const u = ((o as THREE.Points).material as THREE.ShaderMaterial).uniforms;
        u.uTime.value = t;
        u.uScale.value = pxScale * 0.7;
      }
      if (o.userData.pulse) ((o as THREE.Sprite).material as THREE.SpriteMaterial).opacity = o.userData.pulse * (0.75 + 0.25 * Math.sin(t * 0.7 + o.id * 1.7));
    });

    // Slow drifting camera, always framing the gurus.
    const want: [number, number, number] = lesson && s.step.pose && FRAMING[s.step.pose] ? FRAMING[s.step.pose] : [group ? 0.25 : 0.12, 0.85, camZ];
    const fr = frame.current;
    for (let k = 0; k < 3; k++) fr[k] += (want[k] - fr[k]) * Math.min(1, dt * 1.2);
    const ly = walk ? lift.current : 0;
    camera.position.set(Math.sin(t * 0.045) * 0.7, fr[1] + ly + Math.sin(t * 0.07) * 0.12, fr[2] + Math.sin(t * 0.03) * 0.25);
    camera.lookAt(0, fr[0] + ly, 0);

    // Breath orb and lotus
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
    const outerTilt = THREE.MathUtils.lerp(1.15, 0.35, l);
    const innerTilt = THREE.MathUtils.lerp(1.35, 0.7, l);
    outer.current.forEach((g) => g && (g.rotation.x = outerTilt));
    inner.current.forEach((g) => g && (g.rotation.x = innerTilt));
    if (motes.current) {
      motes.current.rotation.y -= dt * (0.05 + 0.1 * l);
      motes.current.position.y = Math.sin(s.elapsed * 0.2) * 0.15;
    }
    const n = s.step.nostril;
    const active = s.step.kind === 'inhale' || s.step.kind === 'exhale';
    if (leftEye.current) leftEye.current.opacity = THREE.MathUtils.lerp(leftEye.current.opacity, active && n === 'left' ? 1 : 0, dt * 6);
    if (rightEye.current) rightEye.current.opacity = THREE.MathUtils.lerp(rightEye.current.opacity, active && n === 'right' ? 1 : 0, dt * 6);
  });

  const seat = (key: string, pos: [number, number, number], scale: number) => (
    <group key={key} position={pos} scale={scale}>
      {Array.from({ length: OUTER_PETALS }, (_, i) => (
        <group key={`o${i}`} rotation={[0, (i / OUTER_PETALS) * Math.PI * 2, 0]}>
          <group ref={(g) => { if (key === 'main') outer.current[i] = g; else if (g) g.rotation.x = 0.6; }}>
            <mesh position={[0, 0, 0.78]} scale={[0.36, 0.06, 0.82]}>
              <sphereGeometry args={[1, 20, 12]} />
              <meshStandardMaterial color={secondary} emissive={secondary} emissiveIntensity={0.25} roughness={0.5} />
            </mesh>
          </group>
        </group>
      ))}
      {Array.from({ length: INNER_PETALS }, (_, i) => (
        <group key={`i${i}`} rotation={[0, ((i + 0.5) / INNER_PETALS) * Math.PI * 2, 0]}>
          <group ref={(g) => { if (key === 'main') inner.current[i] = g; else if (g) g.rotation.x = 0.9; }}>
            <mesh position={[0, 0, 0.52]} scale={[0.27, 0.055, 0.58]}>
              <sphereGeometry args={[1, 20, 12]} />
              <meshStandardMaterial color="#fff1e6" emissive={accent} emissiveIntensity={0.3} roughness={0.4} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );

  const yFor = (id: string) => (id === 'anadriya' ? -0.02 : -0.1);

  return (
    <>
      <mesh material={sky} scale={90} renderOrder={-1}>
        <sphereGeometry args={[1, 32, 16]} />
      </mesh>
      <points geometry={starGeo}>
        <pointsMaterial ref={starMat} map={dot} size={0.6} color="#ffffff" transparent opacity={0.6} sizeAttenuation depthWrite={false} fog={false} />
      </points>

      <hemisphereLight ref={hemi} args={[0x9fb4ff, 0x2a2030, 0.6]} />
      <directionalLight ref={key} position={[-2.4, 4.2, 3.4]} intensity={2.2} color={0xffe4c4} />
      <directionalLight position={[3, 1.6, 2.5]} intensity={0.8} color={0x9fbcff} />
      <directionalLight position={[3, 2.6, -3.5]} intensity={1.8} color={0x7fe9f2} />
      <directionalLight position={[-3.2, 2.2, -3]} intensity={1.4} color={accent} />
      <pointLight ref={light} position={[0, 1.7, -1.2]} color={accent} distance={12} decay={1} />

      <primitive object={worlds} />

      <points ref={motes} geometry={moteGeo}>
        <pointsMaterial map={dot} size={0.12} color={accent} transparent opacity={0.8} sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>

      {/* The chosen guru in front, on the lotus that breathes with you */}
      {lesson ? (
        <>
          <group ref={walker}>
            <GuruFigure guruId={guruId} sample={sample} live={live} onTap={onGuruTap} position={[0, -0.16, 0.15]} scale={1.05} />
          </group>
          {!walk && (
            <mesh position={[0, -0.2, 0.15]}>
              <cylinderGeometry args={[1.25, 1.35, 0.08, 48]} />
              <meshStandardMaterial color="#d8c3a5" roughness={0.8} />
            </mesh>
          )}
          <MudraInset guruId={guruId} accent={accent} sample={sample} />
        </>
      ) : (
        <>
          <GuruFigure guruId={guruId} sample={sample} live={live} onTap={onGuruTap} position={[0, yFor(guruId), 0.15]} scale={1.05} technique={technique} />
          {seat('main', [0, -0.15, 0.15], 1.6)}
        </>
      )}

      {/* For the demonstrated practices, the other two gurus join in on either side */}
      {group &&
        others.map((id, k) => {
          const x = k === 0 ? -0.92 : 0.92;
          return (
            <group key={id}>
              <GuruFigure guruId={id} sample={sample} position={[x, yFor(id) * 0.85 + 0.02, -0.6]} scale={0.88} technique={technique} speaks={false} lag={0.05 * (k + 1)} />
              {seat(id, [x, -0.12, -0.6], 1.25)}
            </group>
          );
        })}

      {/* Breath orb */}
      <group position={[0, 1.08, -0.6]}>
        <mesh ref={orb}>
          <sphereGeometry args={[0.38, 48, 32]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.55} roughness={0.35} transparent opacity={0.9} />
        </mesh>
        <sprite ref={halo}>
          <spriteMaterial ref={haloMat} map={dot} color={accent} transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
        <mesh ref={ring}>
          <torusGeometry args={[0.72, 0.01, 8, 96, Math.PI * 1.6]} />
          <meshBasicMaterial color={accent} transparent opacity={0.55} fog={false} />
        </mesh>
        <sprite position={[-0.8, 0, 0.4]} scale={0.7}>
          <spriteMaterial ref={leftEye} map={dot} color={accent} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
        <sprite position={[0.8, 0, 0.4]} scale={0.7}>
          <spriteMaterial ref={rightEye} map={dot} color={accent} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
      </group>
    </>
  );
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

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

/** Soft round sprite generated in code, so points render as glowing dots. */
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
