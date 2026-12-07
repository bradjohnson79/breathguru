import { useFrame, useThree } from '@react-three/fiber';
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

import { GURU_PRESETS } from '../characters';
import type { MudraName } from '../data/types';
import type { SessionState } from '../engine/timeline';
import { disposeHandPair, makeHandPair, mudraCenter, mudraScale, poseMudra } from './mudraHands';

// The mudra close-up: a glowing circle just below the guru's navel, with a 3D pair of hands
// forming the mudra and turning slowly so every finger can be seen. The circle is the same for
// all three gurus; the hands take the speaking guru's skin tone.
//
// It lives in the main scene, held a short way in front of the camera, so it needs no second
// GL view (which would not clip to a circle on Android).

const DEPTH = 0.6; // in front of the camera, nearer than anything else in the scene
const FORM_CYCLE = 12; // seconds: while the guru explains how, the hands open and close again, slowly

const DISC_VERT = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const DISC_FRAG = `
uniform vec3 accent;
uniform float opacity;
varying vec2 vUv;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  if (r > 1.0) discard;
  vec3 c = mix(mix(vec3(0.16, 0.13, 0.2), accent, 0.28), vec3(0.06, 0.05, 0.09), smoothstep(0.0, 1.0, r));
  float rim = smoothstep(0.9, 0.94, r) * (1.0 - smoothstep(0.97, 1.0, r));
  c = mix(c, accent * 1.25 + 0.1, rim);
  gl_FragColor = vec4(c, opacity * (0.9 + 0.1 * rim));
}`;

interface Props {
  guruId: string;
  accent: THREE.Color;
  sample: () => SessionState;
}

export function MudraInset({ guruId, accent, sample }: Props) {
  const { camera, scene } = useThree();
  const holder = useRef<THREE.Group>(null);
  const spinner = useRef<THREE.Group>(null);
  const skin = (GURU_PRESETS[guruId]?.skin as number | undefined) ?? 0xb27650;
  const pair = useMemo(() => makeHandPair(skin), [skin]);
  useEffect(() => () => disposeHandPair(pair), [pair]);
  const disc = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: DISC_VERT,
        fragmentShader: DISC_FRAG,
        uniforms: { accent: { value: accent.clone() }, opacity: { value: 0 } },
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    [accent],
  );
  const show = useRef(0);
  const form = useRef(0);
  const mudra = useRef<MudraName | null>(null);
  const stageStart = useRef(0);
  const lastStage = useRef('');
  const navel = useRef<THREE.Object3D | null>(null);
  const v = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, dt) => {
    const g = holder.current;
    if (!g) return;
    const s = sample();
    const want = s.step.mudra ?? null;
    if (want && want !== mudra.current) {
      mudra.current = want;
      form.current = 0;
      // Centre the formed mudra in the circle.
      pair.root.position.set(0, 0, 0);
      pair.root.position.sub(mudraCenter(pair, want));
    }
    show.current += ((want ? 1 : 0) - show.current) * Math.min(1, dt * 3);
    disc.uniforms.opacity.value = show.current;
    g.visible = show.current > 0.01 && !!mudra.current;
    if (!g.visible || !mudra.current) return;

    // Forming: open and close slowly while the guru explains it, then hold it formed.
    const stage = s.step.stage ?? '';
    if (stage !== lastStage.current) {
      lastStage.current = stage;
      stageStart.current = s.stepElapsed;
    }
    let target = 1;
    if (stage === 'How') {
      const ph = Math.max(0, s.stepElapsed) % FORM_CYCLE;
      target = ph < 0.8 ? 0 : ph < FORM_CYCLE - 1.6 ? 1 : 0;
    }
    form.current += Math.sign(target - form.current) * Math.min(Math.abs(target - form.current), dt / 3.6); // slow, so every finger can be followed
    poseMudra(pair, mudra.current, form.current);
    if (spinner.current) {
      const t = state.clock.elapsedTime;
      spinner.current.rotation.y = Math.sin(t * 0.32) * 0.55;
      spinner.current.scale.setScalar(mudraScale(mudra.current) * (0.92 + 0.08 * show.current));
    }

    // Place the circle just below the guru's navel, as seen from the camera.
    if (!navel.current) navel.current = scene.getObjectByName('guru-hips') ?? null;
    const cam = camera as THREE.PerspectiveCamera;
    const halfH = DEPTH * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const halfW = halfH * cam.aspect;
    const r = Math.min(halfW * 0.4, halfH * 0.21);
    let nx = 0;
    let ny = -0.1;
    if (navel.current) {
      navel.current.getWorldPosition(v);
      v.y += 0.12;
      v.project(cam);
      nx = v.x;
      ny = v.y;
    }
    const cy = Math.max(ny * halfH - r - halfH * 0.03, -halfH * 0.45 + r * 0.2);
    g.position.set(nx * halfW, cy, -DEPTH).applyMatrix4(cam.matrixWorld);
    g.quaternion.copy(cam.quaternion);
    g.scale.setScalar(r);
  });

  return (
    <group ref={holder} visible={false}>
      <mesh material={disc} renderOrder={10}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      {/* Light of its own, so the hands read clearly in every world. */}
      <pointLight position={[-0.6, 1.2, 1.6]} intensity={1} distance={6} decay={1} color="#fff1e0" />
      <group position={[0, 0, 0.6]}>
        <group ref={spinner}>
          {/* hand units -> circle units (radius 1) */}
          <group scale={4.2}>
            <primitive object={pair.root} />
          </group>
        </group>
      </group>
    </group>
  );
}
