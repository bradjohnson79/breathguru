import * as THREE from 'three';

import type { MudraName } from '../data/types';

// An articulated pair of hands for the mudra close-up. Each finger has three joints that curl
// toward the palm; the thumb is placed by a small two-bone solver so its tip can meet a fingertip
// (Chin, Jnana, Prana), the other thumb (Dhyana) or tuck into the palm (Adi).
//
// Hand space: the wrist is at the origin, the fingers point along +Y, the palm faces +Z, and the
// thumb is on the -side*X edge. side = +1 is the guru's left hand, -1 the right (pm-kit's sx).
// Pair space is the guru's frame: +X the guru's left (the viewer's right), +Y up, +Z toward the viewer.

type Curl = [number, number, number];
interface FingerRig {
  joints: [THREE.Group, THREE.Group, THREE.Group];
  tip: THREE.Object3D;
}
export interface HandRig {
  side: 1 | -1;
  root: THREE.Group;
  fingers: FingerRig[]; // index, middle, ring, little
  thumb: { base: THREE.Vector3; segs: THREE.Mesh[]; nail: THREE.Mesh };
}
export interface HandPair {
  root: THREE.Group;
  left: HandRig;
  right: HandRig;
  mats: THREE.Material[];
}

const FINGER_X = [-0.027, -0.009, 0.009, 0.026];
const FINGER_Y = [0.1, 0.103, 0.1, 0.091];
const FINGER_LEN: Curl[] = [
  [0.04, 0.025, 0.02],
  [0.044, 0.028, 0.021],
  [0.041, 0.026, 0.02],
  [0.032, 0.02, 0.018],
];
const FINGER_R = [0.0088, 0.009, 0.0086, 0.0076];
const THUMB_BASE = new THREE.Vector3(-0.026, 0.02, 0.008);
const THUMB_LEN = [0.038, 0.03, 0.026];
const THUMB_R = 0.0102;

const Y = new THREE.Vector3(0, 1, 0);

function capsule(r: number, len: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - r * 0.2), 6, 16), mat);
  return m;
}

function makeHand(side: 1 | -1, skin: THREE.Material, nailMat: THREE.Material): HandRig {
  const root = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), skin);
  palm.scale.set(0.044, 0.056, 0.017);
  palm.position.set(0, 0.052, 0);
  root.add(palm);
  // Heel of the hand and the thumb's pad, so the palm reads as a palm and not a paddle.
  const heel = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), skin);
  heel.scale.set(0.034, 0.03, 0.017);
  heel.position.set(0, 0.016, 0.001);
  root.add(heel);
  const pad = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), skin);
  pad.scale.set(0.017, 0.03, 0.014);
  pad.position.set(-side * 0.022, 0.03, 0.006);
  pad.rotation.z = side * -0.5;
  root.add(pad);
  const wrist = capsule(0.024, 0.05, skin);
  wrist.scale.z = 0.65;
  wrist.position.y = -0.018;
  root.add(wrist);

  const fingers: FingerRig[] = FINGER_X.map((x, i) => {
    const lens = FINGER_LEN[i];
    const j0 = new THREE.Group();
    j0.position.set(side * x, FINGER_Y[i], 0.003);
    root.add(j0);
    const joints: THREE.Group[] = [j0];
    let parent = j0;
    lens.forEach((len, k) => {
      const seg = capsule(FINGER_R[i] * (1 - k * 0.07), len, skin);
      seg.position.y = len / 2;
      parent.add(seg);
      if (k === 2) {
        const nail = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), nailMat);
        nail.scale.set(FINGER_R[i] * 0.75, len * 0.32, FINGER_R[i] * 0.3);
        nail.position.set(0, len * 0.62, -FINGER_R[i] * 0.78);
        parent.add(nail);
      }
      if (k < 2) {
        const next = new THREE.Group();
        next.position.y = len;
        parent.add(next);
        joints.push(next);
        parent = next;
      }
    });
    const tip = new THREE.Object3D();
    tip.position.set(0, lens[2] * 0.82, FINGER_R[i] * 0.55); // the pad of the fingertip
    parent.add(tip);
    return { joints: joints as FingerRig['joints'], tip };
  });

  const segs = THUMB_LEN.map((len, k) => {
    const m = capsule(THUMB_R * (1.12 - k * 0.1), len, skin);
    root.add(m);
    return m;
  });
  const nail = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), nailMat);
  root.add(nail);
  return { side, root, fingers, thumb: { base: new THREE.Vector3(side * THUMB_BASE.x, THUMB_BASE.y, THUMB_BASE.z), segs, nail } };
}

export function makeHandPair(skinColor: THREE.ColorRepresentation): HandPair {
  // The scene's lights are bright and close, so the hands take a deeper tone to match the guru's skin.
  const skin = new THREE.MeshStandardMaterial({ color: new THREE.Color(skinColor).multiplyScalar(0.5), roughness: 0.62, metalness: 0 });
  const nailMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(skinColor).multiplyScalar(0.5).lerp(new THREE.Color('#c9a090'), 0.5), roughness: 0.3 });
  for (const m of [skin, nailMat]) m.fog = false;
  const root = new THREE.Group();
  const left = makeHand(1, skin, nailMat);
  const right = makeHand(-1, skin, nailMat);
  root.add(left.root, right.root);
  return { root, left, right, mats: [skin, nailMat] };
}

export function disposeHandPair(p: HandPair) {
  p.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.geometry.dispose();
  });
  p.mats.forEach((m) => m.dispose());
}

// ---- posing ----

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpC = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();

function setFinger(f: FingerRig, c: Curl, spread = 0) {
  f.joints[0].rotation.set(c[0], 0, spread);
  f.joints[1].rotation.set(c[1], 0, 0);
  f.joints[2].rotation.set(c[2], 0, 0);
}

/** A fingertip's pad in the hand's own space (call after the hand's matrices are current). */
function tipIn(h: HandRig, i: number, out: THREE.Vector3) {
  h.fingers[i].tip.getWorldPosition(out);
  return h.root.worldToLocal(out);
}

function placeSeg(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  m.position.copy(a).add(b).multiplyScalar(0.5);
  tmpC.copy(b).sub(a).normalize();
  m.quaternion.setFromUnitVectors(Y, tmpC);
}

/** Two-bone thumb: the metacarpal leans toward the target, the last two bones reach it, bending toward the palm. */
function solveThumb(h: HandRig, target: THREE.Vector3) {
  const { base, segs, nail } = h.thumb;
  const s = h.side;
  const rest = tmpA.set(-s * 0.55, 0.75, 0.38).normalize();
  const toT = tmpB.copy(target).sub(base).normalize();
  const dm = rest.lerp(toT, 0.45).normalize();
  const k = base.clone().addScaledVector(dm, THUMB_LEN[0]);
  const L1 = THUMB_LEN[1];
  const L2 = THUMB_LEN[2];
  const d = target.clone().sub(k);
  let dist = d.length();
  const dir = d.normalize();
  dist = Math.min(dist, L1 + L2 - 1e-4);
  // The bend opens toward the palm (+Z) and the little-finger side.
  const pole = new THREE.Vector3(s * 0.4, 0, 1);
  const axis = new THREE.Vector3().crossVectors(dir, pole).normalize();
  const cosA = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const a = Math.acos(cosA);
  const d1 = dir.clone().applyQuaternion(tmpQ.setFromAxisAngle(axis, -a));
  const j = k.clone().addScaledVector(d1, L1);
  const tip = k.clone().addScaledVector(dir, dist);
  placeSeg(segs[0], base, k);
  placeSeg(segs[1], k, j);
  placeSeg(segs[2], j, tip);
  // Nail on the back of the last bone.
  const d2 = tip.clone().sub(j).normalize();
  nail.position.copy(j).lerp(tip, 0.6);
  nail.quaternion.setFromUnitVectors(Y, d2);
  const back = new THREE.Vector3(0, 0, -1).applyQuaternion(nail.quaternion);
  nail.position.addScaledVector(back, THUMB_R * 0.62);
  nail.scale.set(THUMB_R * 0.75, L2 * 0.32, THUMB_R * 0.3);
}

/** Orient a hand: fingers along `f`, palm facing `n` (both in pair space). */
function orient(h: HandRig, pos: THREE.Vector3, f: THREE.Vector3, n: THREE.Vector3) {
  const y = f.clone().normalize();
  const z = n.clone().addScaledVector(y, -n.dot(y)).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  h.root.matrix.makeBasis(x, y, z);
  h.root.quaternion.setFromRotationMatrix(h.root.matrix);
  h.root.position.copy(pos);
}

const RELAXED: Curl[] = [
  [0.16, 0.2, 0.1],
  [0.2, 0.24, 0.12],
  [0.24, 0.28, 0.14],
  [0.28, 0.3, 0.16],
];
const lerpCurl = (a: Curl, b: Curl, k: number): Curl => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

interface Layout {
  /** How the composition is tilted toward the viewer (radians about X), and its scale. */
  tilt: number;
  scale: number;
  /** Shown hands. */
  hands: ('left' | 'right')[];
  place: (h: HandRig, k: number) => void;
  curls: (h: HandRig) => Curl[];
  /** Where the thumb tip goes when formed, in hand space (after the fingers are posed). */
  thumb: (h: HandRig, pair: HandPair) => THREE.Vector3;
}

const thumbRest = (h: HandRig) => v(-h.side * 0.062, 0.088, 0.03);
const flat: Curl[] = [
  [0.04, 0.04, 0.02],
  [0.04, 0.04, 0.02],
  [0.04, 0.04, 0.02],
  [0.05, 0.05, 0.03],
];

const kneeHands = (palmUp: boolean, spread = 0.03) => (h: HandRig) => {
  const s = h.side;
  orient(h, v(s * spread, 0, 0), v(s * 0.75, -0.15, 0.65), palmUp ? v(0, 1, 0) : v(0, -1, 0));
};

const LAYOUTS: Record<MudraName, Layout> = {
  chin: {
    tilt: 0.75, scale: 1.25, hands: ['right'],
    place: kneeHands(false),
    curls: () => [[0.72, 0.95, 0.55], [0.14, 0.12, 0.08], [0.18, 0.14, 0.08], [0.22, 0.16, 0.1]],
    thumb: (h) => tipIn(h, 0, new THREE.Vector3()),
  },
  jnana: {
    tilt: 0.75, scale: 1.25, hands: ['right'],
    place: kneeHands(true),
    curls: () => [[0.72, 0.95, 0.55], [0.14, 0.12, 0.08], [0.18, 0.14, 0.08], [0.22, 0.16, 0.1]],
    thumb: (h) => tipIn(h, 0, new THREE.Vector3()),
  },
  prana: {
    tilt: 0.75, scale: 1.25, hands: ['right'],
    place: kneeHands(true),
    curls: () => [[0.06, 0.06, 0.03], [0.08, 0.08, 0.04], [0.95, 1.0, 0.5], [1.0, 1.0, 0.5]],
    thumb: (h) => {
      const a = tipIn(h, 2, new THREE.Vector3());
      const b = tipIn(h, 3, new THREE.Vector3());
      return a.add(b).multiplyScalar(0.5);
    },
  },
  adi: {
    tilt: 0.75, scale: 1.25, hands: ['right'],
    place: kneeHands(false, 0.08),
    curls: () => [[1.25, 1.35, 0.9], [1.3, 1.4, 0.9], [1.35, 1.4, 0.9], [1.4, 1.35, 0.85]],
    thumb: (h) => v(h.side * 0.012, 0.072, 0.024),
  },
  anjali: {
    tilt: 0.12, scale: 0.95, hands: ['left', 'right'],
    // The palms come together from a little apart, at the heart.
    place: (h, k) => {
      const s = h.side;
      const open = 1 - k;
      orient(h, v(s * (0.0175 + 0.06 * open), -0.08, 0), v(-s * 0.05 * open, 1, 0.12), v(-s, 0, 0.35 * open));
    },
    curls: () => flat,
    thumb: (h) => v(-h.side * 0.034, 0.088, -0.004),
  },
  dhyana: {
    tilt: 0.9, scale: 1.3, hands: ['left', 'right'],
    // Left hand beneath, right hand settles on top, fingers overlapping, thumbs meeting above.
    place: (h, k) => {
      if (h.side > 0) orient(h, v(0.07, 0, -0.01), v(-1, 0, 0.12), v(0, 1, 0));
      else orient(h, v(-0.07, 0.024 + 0.07 * (1 - k), 0.006), v(1, 0, 0.12), v(0, 1, 0));
    },
    curls: () => [
      [0.08, 0.06, 0.03],
      [0.08, 0.06, 0.03],
      [0.1, 0.08, 0.04],
      [0.12, 0.1, 0.05],
    ],
    // Thumb tips raised off the palms and meeting in front, forming the oval.
    thumb: (h) => (h.side > 0 ? v(-0.05, 0.07, 0.062) : v(0.05, 0.07, 0.036)),
  },
  vishnu: {
    tilt: 0.1, scale: 1.05, hands: ['right'],
    // The right hand raised, palm turned a little to the viewer so the folded fingers show.
    place: (h) => orient(h, v(0, -0.09, 0), v(0.05, 1, -0.1), v(0.45, 0, 1)),
    curls: () => [[1.45, 1.5, 0.95], [1.5, 1.5, 0.95], [0.04, 0.05, 0.03], [0.1, 0.08, 0.05]],
    thumb: (h) => v(-h.side * 0.078, 0.1, 0.022),
  },
};

export const mudraScale = (m: MudraName) => LAYOUTS[m].scale;

/** Pose the pair for a mudra; k runs 0 (relaxed hands) to 1 (mudra formed). */
export function poseMudra(pair: HandPair, m: MudraName, k: number) {
  const L = LAYOUTS[m];
  const e = k * k * (3 - 2 * k);
  pair.root.rotation.x = L.tilt;
  for (const key of ['left', 'right'] as const) {
    const h = pair[key];
    h.root.visible = L.hands.includes(key);
    if (!h.root.visible) continue;
    L.place(h, e);
    const formed = L.curls(h);
    // Fingers lead, the thumb follows a moment later, so the closing reads clearly.
    const fk = THREE.MathUtils.clamp(e * 1.25, 0, 1);
    h.fingers.forEach((f, i) => setFinger(f, lerpCurl(RELAXED[i], formed[i], fk), h.side * (1.5 - i) * 0.04 * (1 - fk)));
    pair.root.updateMatrixWorld(true);
    const tk = THREE.MathUtils.clamp(e * 1.25 - 0.25, 0, 1);
    const target = thumbRest(h).lerp(L.thumb(h, pair), tk);
    solveThumb(h, target);
  }
}

const box = new THREE.Box3();
/** The centre of the formed mudra, in the pair's parent space, so the close-up can centre it. */
export function mudraCenter(pair: HandPair, m: MudraName) {
  poseMudra(pair, m, 1);
  pair.root.updateMatrixWorld(true);
  box.makeEmpty();
  const inv = pair.root.parent ? pair.root.parent.matrixWorld.clone().invert() : new THREE.Matrix4();
  pair.root.traverseVisible((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.computeBoundingBox();
    const b = mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(inv);
    box.union(b);
  });
  return box.getCenter(new THREE.Vector3());
}
