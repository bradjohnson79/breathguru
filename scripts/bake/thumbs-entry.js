// Browser entry for the exercise thumbnails: a small looping 3D scene per exercise, rendered
// frame by frame in headless Chrome by scripts/bake/bake-thumbs.mjs.
//   breath  - the guru seated in lotus, breathing (Bellows pumps, alternate nostril switches hands)
//   pose    - the guru in the lesson's posture, with its chair, cushion, bench or mat
//   mudra   - the hands close-up forming the mudra
//   mantra  - the guru chanting, with sound rings rising
import * as THREE from 'three';
import { ANADRIYA_YOGINI, MONK, YOGI, TEX, breathe, makeChar, pose, setAura, setFace } from '../../src/characters/pm-kit.js';
import { makeHandPair, mudraCenter, mudraScale, poseMudra } from '../../src/scenes/mudraHands.ts';

TEX.mode = 'canvas';
const PRESETS = { anadriya: ANADRIYA_YOGINI, rishi: YOGI, anand: MONK };
// Orb colour per category, so practices read apart at a glance.
const TINT = { calming: 0x7fa8ff, energizing: 0xff9a4a, balancing: 0xc49bff, cooling: 0x7fe6ef, focus: 0xffd36b, nidra: 0x8f86ff, posture: 0xffc58a, mudra: 0xffb86b, mantra: 0xff8fb8 };

const S = Number(new URLSearchParams(location.search).get('size') || 192);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(S, S);
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.style.margin = '0';
document.body.appendChild(renderer.domElement);

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
function backdrop(tint) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const col = new THREE.Color(tint);
  const grd = g.createRadialGradient(128, 100, 10, 128, 128, 200);
  grd.addColorStop(0, `rgb(${(col.r * 90 + 30) | 0},${(col.g * 70 + 22) | 0},${(col.b * 90 + 48) | 0})`);
  grd.addColorStop(1, '#0b0a1a');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const WOOD = 0x7a5236, CLOTH = 0x5a3a7a;
const std = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
function prop(name) {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, sc) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (sc) m.scale.set(...sc); g.add(m); };
  if (name === 'chair') {
    add(new THREE.BoxGeometry(0.48, 0.05, 0.46), std(WOOD), 0, 0.44, 0.02);
    for (const [x, z] of [[-0.21, -0.19], [0.21, -0.19], [-0.21, 0.23], [0.21, 0.23]]) add(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 8), std(WOOD), x, 0.21, z);
    add(new THREE.BoxGeometry(0.48, 0.42, 0.04), std(WOOD), 0, 0.78, -0.2);
    add(new THREE.SphereGeometry(0.17, 20, 14), std(CLOTH), 0, 0.6, -0.13, [1, 0.55, 0.5]);
  } else if (name === 'cushion') add(new THREE.CylinderGeometry(0.26, 0.28, 0.13, 28), std(CLOTH), 0, 0.14, -0.02);
  else if (name === 'bench') {
    add(new THREE.BoxGeometry(0.36, 0.04, 0.18), std(WOOD), 0, 0.26, -0.06);
    for (const x of [-0.15, 0.15]) add(new THREE.BoxGeometry(0.03, 0.24, 0.16), std(WOOD), x, 0.13, -0.06);
  } else if (name === 'mat') add(new THREE.BoxGeometry(1.95, 0.02, 0.62), std(0x3d7a6a), 0.1, 0.01, 0);
  return g;
}

// Camera per posture: [look-at height, camera height, distance, look-at x]
const FRAME = {
  lotus: [0.5, 0.62, 2.55, 0], sukhasana: [0.5, 0.62, 2.55, 0], seiza: [0.55, 0.7, 2.7, 0], chair: [0.72, 0.85, 3.3, 0],
  standing: [0.88, 1.0, 4.1, 0],
  walking: [0.88, 1.0, 4.1, 0], savasana: [0.0, 1.9, 2.4, 0.1], nadi: [0.5, 0.62, 2.55, 0],
};

/** Builds the scene for one thumbnail; returns render(u) for loop phase u in [0, 1). */
window.setup = (spec, guruId, accentHex) => {
  const scene = new THREE.Scene();
  const tint = TINT[spec.category] ?? 0xffb86b;
  scene.background = backdrop(tint);
  scene.add(new THREE.HemisphereLight(0x9fb4ff, 0x2a2030, 0.6));
  const key = new THREE.DirectionalLight(0xffe4c4, 2.4); key.position.set(-2.4, 4.2, 3.4); scene.add(key);
  const fill = new THREE.DirectionalLight(0x9fbcff, 1.0); fill.position.set(3, 1.6, 2.5); scene.add(fill);
  const rim = new THREE.DirectionalLight(0x7fe9f2, 1.8); rim.position.set(3, 2.6, -3.5); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(tint, 1.6); rim2.position.set(-3.2, 2.2, -3); scene.add(rim2);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.02, 50);
  const glow = glowTexture();
  const accent = new THREE.Color(accentHex);

  if (spec.kind === 'mudra') {
    const pair = makeHandPair(PRESETS[guruId].skin);
    const spin = new THREE.Group(); const scaler = new THREE.Group();
    scaler.scale.setScalar(4.2 * mudraScale(spec.mudra));
    scaler.add(pair.root); spin.add(scaler); scene.add(spin);
    pair.root.position.sub(mudraCenter(pair, spec.mudra));
    const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: accent, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    orb.position.set(0, 0, -0.8); orb.scale.setScalar(2.4); scene.add(orb);
    scene.add(new THREE.PointLight(0xfff1e0, 1, 6, 1).translateX(-0.6).translateY(1.2).translateZ(1.6));
    cam.position.set(0, 0, 3.9); cam.lookAt(0, 0, 0);
    return (u) => {
      // Relaxed, forms, holds, releases: one loop.
      const k = u < 0.12 ? 0 : u < 0.4 ? (u - 0.12) / 0.28 : u < 0.86 ? 1 : 1 - (u - 0.86) / 0.14;
      poseMudra(pair, spec.mudra, Math.max(0, Math.min(1, k)));
      spin.rotation.y = Math.sin(u * Math.PI * 2) * 0.45;
      renderer.render(scene, cam);
    };
  }

  const c = makeChar(PRESETS[guruId]);
  c.chakras.set(false);
  scene.add(c.root);
  const poseName = spec.kind === 'pose' ? spec.pose : spec.demo === 'nadi' ? 'nadi' : 'lotus';
  if (spec.kind === 'pose' && spec.prop) c.root.add(prop(spec.prop));
  const [ly, cy, dist, lx] = FRAME[poseName] ?? FRAME.lotus;
  if (poseName === 'savasana') { cam.position.set(-0.12, 2.5, 2.6); cam.lookAt(-0.14, 0.02, 0); }
  else if (spec.demo === 'bellows') { cam.position.set(0, 0.75, 3.05); cam.lookAt(0, 0.62, 0); }
  else { cam.position.set(0, cy, dist); cam.lookAt(lx, ly, 0); }

  const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(tint), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  orb.position.set(0, poseName === 'standing' || poseName === 'walking' ? 1.4 : 0.85, -0.7);
  if (poseName !== 'savasana') scene.add(orb);
  const rings = [];
  if (spec.kind === 'mantra') {
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.006, 8, 64), new THREE.MeshBasicMaterial({ color: accent, transparent: true, depthWrite: false }));
      r.position.set(0, 1.1, 0.05); scene.add(r); rings.push(r);
    }
  }

  return (u) => {
    const t = u * 4; // the loop is 4 seconds
    let b;
    if (spec.rapid) b = 0.45 + 0.35 * Math.max(0, Math.sin(u * Math.PI * 2 * 4)) ** 0.6; // quick pumps
    else if (poseName === 'savasana' || spec.kind === 'pose') b = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
    else b = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
    c.pump = spec.demo === 'bellows' ? 0.5 - 0.5 * Math.cos(u * Math.PI * 2 * 2) : 0;
    c.nadiSide = spec.demo === 'nadi' ? (u < 0.5 ? -1 : 1) * Math.min(1, Math.abs(Math.sin(u * Math.PI * 2)) * 3) : 0;
    c.walkPhase = u * Math.PI * 4; // two strides per loop
    if (poseName === 'walking') c.root.rotation.y = 0.8;
    pose(c, spec.demo === 'bellows' ? 'bellows' : poseName);
    breathe(c, t, { b, depth: spec.rapid ? 1.2 : 1.7 });
    const mouth = spec.kind === 'mantra' ? 0.35 + 0.35 * Math.abs(Math.sin(u * Math.PI * 2)) : 0;
    setFace(c, 'serene', mouth, 0);
    setAura(c, 0.08 + 0.12 * b, t);
    orb.scale.setScalar(0.9 + 0.5 * b);
    rings.forEach((r, i) => {
      const p = (u + i / 3) % 1;
      r.scale.setScalar(1 + p * 2.6);
      r.material.opacity = 0.7 * (1 - p);
    });
    renderer.render(scene, cam);
  };
};
window.__READY = true;
