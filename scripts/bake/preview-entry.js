// Browser entry for previewing the guru characters and baking their painted textures.
// Built by scripts/bake/bake-textures.mjs with esbuild; runs in headless Chrome.
import * as THREE from 'three';
import { ANADRIYA_YOGINI, MONK, YOGI, MOUTH_EXPRS, MOUTH_LEVELS, TEX, breathe, makeChar, pose, setFace, setAura } from '../../src/characters/pm-kit.js';

const q = new URLSearchParams(location.search);
TEX.mode = 'canvas';
TEX.record = {};

const W = Number(q.get('w') || 1200), H = Number(q.get('h') || 700);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.style.margin = '0'; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x120b24);
scene.add(new THREE.HemisphereLight(0x9fb4ff, 0x2a2030, 0.55));
const key = new THREE.DirectionalLight(0xffe4c4, 2.4); key.position.set(-2.4, 4.2, 3.4); scene.add(key);
const fill = new THREE.DirectionalLight(0x9fbcff, 1.0); fill.position.set(3, 1.6, 2.5); scene.add(fill);
const rimC = new THREE.DirectionalLight(0x7fe9f2, 2.2); rimC.position.set(3, 2.6, -3.5); scene.add(rimC);
const rimG = new THREE.DirectionalLight(0xf2c77a, 1.8); rimG.position.set(-3.2, 2.2, -3); scene.add(rimG);

const presets = { anadriya: ANADRIYA_YOGINI, rishi: YOGI, anand: MONK };
const which = (q.get('chars') || 'anadriya,rishi,anand').split(',');
const chars = which.map((id, i) => {
  const c = makeChar(presets[id]);
  c.root.position.x = (i - (which.length - 1) / 2) * 1.1;
  c.root.rotation.y = Number(q.get('yaw') || 0);
  scene.add(c.root);
  c.chakras.set(!!q.get('chakras'));
  if (q.get('tune')) c.armTune = JSON.parse(q.get('tune'));
  pose(c, q.get('pose') || 'lotus');
  breathe(c, 0, { b: Number(q.get('b') || 0.5) });
  setFace(c, q.get('expr') || 'serene', 0, 0);
  if (q.get('aura')) setAura(c, 0.8);
  return c;
});

// Bake every mouth shape for each character so native builds have them all.
if (q.get('bake')) for (const c of chars) for (const e of MOUTH_EXPRS) for (const l of MOUTH_LEVELS) setFace(c, e, l, 0);
if (q.get('bake')) for (const c of chars) setFace(c, 'serene', 0, 0);

const cam = new THREE.PerspectiveCamera(Number(q.get('fov') || 30), W / H, 0.05, 50);
const cy = Number(q.get('cy') || 0.62), dist = Number(q.get('dist') || 3.6);
cam.position.set(0, cy + 0.1, dist); cam.lookAt(0, cy, 0);
renderer.render(scene, cam);
window.__BAKED = TEX.record;
window.__READY = true;
