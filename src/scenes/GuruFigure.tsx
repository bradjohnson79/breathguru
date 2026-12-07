import { useFrame, type ThreeEvent } from '@react-three/fiber';
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

import { breathe, buildGuruCharacter, pose, setAura, setFace, type Expression, type PoseName } from '../characters';
import { poseBlend } from '../characters/blend';
import type { PostureProp } from '../data/types';
import type { SessionState } from '../engine/timeline';
import { voiceState } from '../engine/voice';

export interface GuruLive {
  /** Time (performance.now ms) of the last tap, for the greeting reaction. */
  tappedAt: number;
}

interface Props {
  guruId: string;
  /** Session sampler. Without one the guru breathes on their own (previews). */
  sample?: () => SessionState;
  live?: React.MutableRefObject<GuruLive>;
  position?: [number, number, number];
  scale?: number;
  /** Slowly turn to show the character from all sides (guru picker). */
  turntable?: boolean;
  onTap?: () => void;
  /** Lip-sync to the guru voice (only the guru who is speaking). Default true. */
  speaks?: boolean;
  /** Technique the guru demonstrates with their body. */
  technique?: 'bellows' | 'nadi';
  /** Small time offset so a row of gurus doesn't move in perfect lockstep. */
  lag?: number;
}

const DRAG_SPEED = 0.012;
/** Walking meditation: seconds per step when not counting, and how far the guru turns to walk along the path. */
export const WALK_STEP = 1.5;
const WALK_YAW = 0.8;

/**
 * A Prime Mentor character, seated in lotus, breathing with the session.
 * Drag to turn the guru around; tap for a smile and a word of encouragement.
 */
export function GuruFigure({ guruId, sample, live, position = [0, 0, 0], scale = 1, turntable, onTap, speaks = true, technique, lag = 0 }: Props) {
  const pump = useRef(0);
  const side = useRef(0);
  const posture = useRef<{ from: PoseName; to: PoseName; at: number }>({ from: 'lotus', to: 'lotus', at: -99 });
  const props = useRef<Partial<Record<PostureProp, THREE.Group | null>>>({});
  const c = useMemo(() => buildGuruCharacter(guruId), [guruId]);
  // The mudra close-up finds the speaking guru's navel by name.
  useEffect(() => {
    if (speaks) c.j.hips.name = 'guru-hips';
  }, [c, speaks]);
  const holder = useRef<THREE.Group>(null);
  const yaw = useRef(0);
  const drag = useRef<{ x: number; moved: number } | null>(null);
  const breath = useRef(0.4);
  const walk = useRef({ phase: 0, on: 0 });

  useEffect(() => () => {
    c.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.geometry.dispose();
    });
  }, [c]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const s = sample?.();
    const target = s ? s.breathLevel : 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 6);
    breath.current += (target - breath.current) * Math.min(1, dt * 5);

    const kind = s?.step.kind;
    const nostrilPractice = !!s?.step.nostril && s.step.nostril !== 'both' && (kind === 'inhale' || kind === 'exhale' || kind === 'hold');
    const step = s?.step;
    // Bellows: arms pump up on each in-breath and pull down on each out-breath.
    let pumpTarget = 0;
    if (technique === 'bellows' && step && step.kind === 'rapid' && step.beatSeconds) {
      const ph = (((s!.stepElapsed - lag) % step.beatSeconds) + step.beatSeconds) % step.beatSeconds / step.beatSeconds;
      pumpTarget = 0.5 - 0.5 * Math.cos(2 * Math.PI * ph);
    } else if (technique === 'bellows' && step && (step.kind === 'inhale' || step.kind === 'hold')) {
      pumpTarget = step.kind === 'hold' ? 1 : s!.stepProgress;
    }
    pump.current += (pumpTarget - pump.current) * Math.min(1, dt * 14);
    const sideTarget = nostrilPractice ? (step!.nostril === 'left' ? -1 : 1) : 0;
    side.current += (sideTarget - side.current) * Math.min(1, dt * 6);
    c.pump = pump.current;
    c.nadiSide = side.current;
    const bellowsActive = technique === 'bellows' && pump.current > 0.02;
    // Walking: the stride advances one step per count, with foot strikes landing on the counts.
    const walking = step?.pose === 'walking';
    const w = walk.current;
    w.on += ((walking ? 1 : 0) - w.on) * Math.min(1, dt * 2);
    if (walking && s) {
      const cs = step!.countSeconds ?? WALK_STEP;
      w.phase += (dt * Math.PI) / cs;
      if (step!.countSeconds) {
        const want = (Math.PI * s.stepElapsed) / cs + Math.PI / 2;
        let err = (want - w.phase) % Math.PI;
        if (err > Math.PI / 2) err -= Math.PI;
        if (err < -Math.PI / 2) err += Math.PI;
        w.phase += err * Math.min(1, dt * 1.5);
      }
    }
    c.walkPhase = w.phase;
    c.walkStride = 0.34;
    if (step?.pose) {
      // Posture lessons: glide from the last posture into this one over a couple of seconds.
      const target: PoseName = step.pose;
      const p = posture.current;
      if (p.at < 0) Object.assign(p, { from: target, to: target, at: t });
      else if (target !== p.to) Object.assign(p, { from: p.to, to: target, at: t });
      // Getting down to the floor or back up goes through a seated posture, like a person would.
      const via = (p.from === 'standing' && p.to === 'savasana') || (p.from === 'savasana' && p.to === 'standing') ? 'sukhasana' : null;
      if (via) {
        const u = Math.min(1, (t - p.at) / 4.2);
        if (u < 0.5) poseBlend(c, p.from, via, u * 2);
        else poseBlend(c, via, p.to, (u - 0.5) * 2);
      } else poseBlend(c, p.from, p.to, Math.min(1, (t - p.at) / 2.4));
    } else {
      pose(c, bellowsActive ? 'bellows' : nostrilPractice || (technique === 'nadi' && !!step && step.kind !== 'guided') ? 'nadi' : 'lotus');
    }
    for (const [k, g] of Object.entries(props.current)) if (g) g.visible = step?.prop === k;
    const deep = kind === 'rapid' ? 1.2 : 1.7;
    breathe(c, t, { b: breath.current, depth: deep });

    // Face: eyes softly closed while practising, a warm open smile when greeting or tapped.
    const sinceTap = live ? (performance.now() - live.current.tappedAt) / 1000 : 99;
    const greeting = sinceTap < 2.5 || !s || s.step.role === 'intro' || s.step.role === 'outro' || s.done;
    const expr: Expression = greeting ? 'smile' : 'serene';
    const talking = speaks ? voiceState.mouth(t) : 0;
    const blink = greeting && Math.sin(t * 0.9) > 0.985 ? 1 : 0;
    setFace(c, expr, talking, blink);

    // Aura swells with the breath, and flares on a tap.
    setAura(c, 0.05 + 0.1 * breath.current + (sinceTap < 1.2 ? 0.5 * (1 - sinceTap / 1.2) : 0), t);

    // Turning: drag, gentle turntable, or ease back to face the user.
    if (!drag.current) {
      if (turntable) yaw.current += dt * 0.35;
      else yaw.current += (WALK_YAW * w.on - wrapAngle(yaw.current)) * Math.min(1, dt * 1.5);
    }
    if (holder.current) holder.current.rotation.y = yaw.current;
  });

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    drag.current = { x: e.clientX ?? e.nativeEvent?.clientX ?? 0, moved: 0 };
  };
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!drag.current) return;
    const x = e.clientX ?? e.nativeEvent?.clientX ?? 0;
    const dx = x - drag.current.x;
    drag.current.x = x;
    drag.current.moved += Math.abs(dx);
    yaw.current += dx * DRAG_SPEED;
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d && d.moved < 6) {
      if (live) live.current.tappedAt = performance.now();
      onTap?.();
    }
  };

  return (
    <group position={position} scale={scale}>
      <group ref={holder}>
        <primitive object={c.root} />
        <PostureProps refs={props.current} />
      </group>
      {/* Invisible touch target around the guru, so dragging works anywhere near them. */}
      <mesh position={[0, 0.55, 0.3]} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp}>
        <planeGeometry args={[1.6, 1.4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function wrapAngle(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

const wood = '#7a5236';
const cloth = '#5a3a7a';

/** Chair, cushion, bench and mat for the posture lessons, in the character's own space. */
function PostureProps({ refs }: { refs: Partial<Record<PostureProp, THREE.Group | null>> }) {
  return (
    <>
      <group ref={(g) => { refs.chair = g; }} visible={false}>
        <mesh position={[0, 0.44, 0.02]}>
          <boxGeometry args={[0.48, 0.05, 0.46]} />
          <meshStandardMaterial color={wood} roughness={0.7} />
        </mesh>
        {[[-0.21, -0.19], [0.21, -0.19], [-0.21, 0.23], [0.21, 0.23]].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x, 0.21, z]}>
            <cylinderGeometry args={[0.022, 0.022, 0.44, 8]} />
            <meshStandardMaterial color={wood} roughness={0.7} />
          </mesh>
        ))}
        <mesh position={[0, 0.78, -0.2]}>
          <boxGeometry args={[0.48, 0.42, 0.04]} />
          <meshStandardMaterial color={wood} roughness={0.7} />
        </mesh>
        {/* Small lumbar cushion: low on the back, so the chest stays free. */}
        <mesh position={[0, 0.6, -0.13]} scale={[1, 0.55, 0.5]}>
          <sphereGeometry args={[0.17, 20, 14]} />
          <meshStandardMaterial color={cloth} roughness={0.95} />
        </mesh>
      </group>
      <group ref={(g) => { refs.cushion = g; }} visible={false}>
        <mesh position={[0, 0.14, -0.02]}>
          <cylinderGeometry args={[0.26, 0.28, 0.13, 28]} />
          <meshStandardMaterial color={cloth} roughness={0.95} />
        </mesh>
      </group>
      <group ref={(g) => { refs.bench = g; }} visible={false}>
        <mesh position={[0, 0.26, -0.06]}>
          <boxGeometry args={[0.36, 0.04, 0.18]} />
          <meshStandardMaterial color={wood} roughness={0.7} />
        </mesh>
        {[-0.15, 0.15].map((x) => (
          <mesh key={x} position={[x, 0.13, -0.06]}>
            <boxGeometry args={[0.03, 0.24, 0.16]} />
            <meshStandardMaterial color={wood} roughness={0.7} />
          </mesh>
        ))}
      </group>
      <group ref={(g) => { refs.mat = g; }} visible={false}>
        <mesh position={[0.1, 0.01, 0]}>
          <boxGeometry args={[1.95, 0.02, 0.62]} />
          <meshStandardMaterial color="#3d7a6a" roughness={0.9} />
        </mesh>
      </group>
    </>
  );
}
