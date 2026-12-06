import { Canvas } from '@react-three/fiber/native';
import React from 'react';
import { StyleSheet } from 'react-native';

/** Native (iOS/Android) canvas, rendered through expo-gl. */
export function SceneCanvas({ children }: { children: React.ReactNode }) {
  return (
    <Canvas style={StyleSheet.absoluteFill} camera={{ position: [0, 0.85, 4.1], fov: 50 }}>
      {children}
    </Canvas>
  );
}
