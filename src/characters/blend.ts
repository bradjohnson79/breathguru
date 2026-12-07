import * as THREE from 'three';

import { pose, type Character, type PoseName } from './pm-kit';

// Smoothly moves a character from one posture to another: both poses are
// evaluated, and every joint is blended between them.

const snapA = new Map<THREE.Object3D, { q: THREE.Quaternion; p: THREE.Vector3; vis: boolean }>();

export function poseBlend(c: Character, from: PoseName, to: PoseName, w: number) {
  if (w >= 1 || from === to) {
    pose(c, to);
    return;
  }
  pose(c, from);
  for (const j of Object.values(c.j)) {
    let s = snapA.get(j);
    if (!s) snapA.set(j, (s = { q: new THREE.Quaternion(), p: new THREE.Vector3(), vis: true }));
    s.q.copy(j.quaternion);
    s.p.copy(j.position);
    s.vis = j.visible;
  }
  pose(c, to);
  const k = w * w * (3 - 2 * w);
  for (const j of Object.values(c.j)) {
    const s = snapA.get(j)!;
    j.quaternion.slerpQuaternions(s.q, j.quaternion.clone(), k);
    j.position.lerpVectors(s.p, j.position.clone(), k);
    if (k < 0.5) j.visible = s.vis;
  }
}
