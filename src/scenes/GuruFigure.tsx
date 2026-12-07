import { useFrame, type ThreeEvent } from '@react-three/fiber';
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

import { breathe, buildGuruCharacter, pose, setAura, setFace, type Expression } from '../characters';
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

/**
 * A Prime Mentor character, seated in lotus, breathing with the session.
 * Drag to turn the guru around; tap for a smile and a word of encouragement.
 */
export function GuruFigure({ guruId, sample, live, position = [0, 0, 0], scale = 1, turntable, onTap, speaks = true, technique, lag = 0 }: Props) {
  const pump = useRef(0);
  const side = useRef(0);
  const c = useMemo(() => buildGuruCharacter(guruId), [guruId]);
  const holder = useRef<THREE.Group>(null);
  const yaw = useRef(0);
  const drag = useRef<{ x: number; moved: number } | null>(null);
  const breath = useRef(0.4);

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
    pose(c, bellowsActive ? 'bellows' : nostrilPractice || (technique === 'nadi' && !!step && step.kind !== 'guided') ? 'nadi' : 'lotus');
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
      else yaw.current += (0 - wrapAngle(yaw.current)) * Math.min(1, dt * 1.5);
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
