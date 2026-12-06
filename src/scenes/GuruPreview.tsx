import { useThree } from '@react-three/fiber';
import React, { useLayoutEffect, useRef } from 'react';
import { View } from 'react-native';
import * as THREE from 'three';

import type { Guru } from '../data/gurus';
import { GuruFigure, type GuruLive } from './GuruFigure';
import { SceneCanvas } from './SceneCanvas';

function Frame({ sky }: { sky: string }) {
  const { camera, scene } = useThree();
  useLayoutEffect(() => {
    camera.position.set(0, 0.72, 1.95);
    camera.lookAt(0, 0.47, 0);
    scene.background = new THREE.Color(sky);
  }, [camera, scene, sky]);
  return null;
}

/** A small stage showing the chosen guru in 3D. Drag to turn them, tap to hear a greeting. */
export function GuruPreview({ guru, height = 300, onTap }: { guru: Guru; height?: number; onTap?: () => void }) {
  const live = useRef<GuruLive>({ tappedAt: -1e9 });
  return (
    <View style={{ height, borderRadius: 24, overflow: 'hidden', backgroundColor: guru.theme.sky }}>
      <SceneCanvas>
        <Frame sky={guru.theme.sky} />
        <hemisphereLight args={[0x9fb4ff, 0x2a2030, 0.6]} />
        <directionalLight position={[-2.4, 4.2, 3.4]} intensity={2.2} color={0xffe4c4} />
        <directionalLight position={[3, 1.6, 2.5]} intensity={0.9} color={0x9fbcff} />
        <directionalLight position={[3, 2.6, -3.5]} intensity={2.0} color={0x7fe9f2} />
        <directionalLight position={[-3.2, 2.2, -3]} intensity={1.6} color={guru.theme.accent} />
        <GuruFigure key={guru.id} guruId={guru.id} live={live} onTap={onTap} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <circleGeometry args={[0.9, 48]} />
          <meshStandardMaterial color={guru.theme.fog} roughness={0.8} />
        </mesh>
      </SceneCanvas>
    </View>
  );
}
