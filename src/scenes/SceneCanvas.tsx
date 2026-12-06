import { Canvas } from '@react-three/fiber';
import React from 'react';

/** Web canvas, so the app can be previewed in a browser with `npm run web`. */
export function SceneCanvas({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <Canvas camera={{ position: [0, 0.85, 4.1], fov: 50 }} dpr={[1, 2]}>
        {children}
      </Canvas>
    </div>
  );
}
