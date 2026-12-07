// @ts-nocheck
// Prime Mentor "Celestial Soft-Sculpt" character kit, forked for Prana Guru from
// Prime Mentor Explains/ep46b-yoga-nidra/render/kit/pm-kit.js (Brad's own kit).
// Changes for the mobile app:
//  - Procedural pixel textures (weave, hair strands, glow, pleats) are DataTextures, so they work without a DOM.
//  - Painted textures (mouths, irises, tilak, sash, usekh, age lines) go through canvasTex(): drawn live on web,
//    loaded from pre-baked PNGs on iOS/Android (see scripts/bake-textures and src/characters/bakedTextures.ts).
//  - Mouth shapes are cached per expression and level instead of redrawing one canvas.
//  - New: MONK preset (Anand), 'robe' outfit, 'shaved' hairStyle, and a 'nadi' pose (Vishnu mudra at the nose).
//  - Stage helpers (makeStage, mandalaTex) are not included; the app has its own scenes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
// weld UV seams so smooth surfaces show no seam line
// ---------- textures ----------
// mode 'canvas': draw with a DOM canvas (web, and the bake script).
// mode 'baked': look up a pre-rendered PNG by key (native). TEX.load(src) must return a THREE.Texture.
export const TEX = { mode: typeof document !== 'undefined' ? 'canvas' : 'baked', baked: {}, load: null, record: null };
const _texCache = new Map();
export function canvasTex(key, w, h, draw) {
  if (_texCache.has(key)) return _texCache.get(key);
  let t;
  if (TEX.mode === 'canvas') {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), c);
    if (TEX.record) TEX.record[key] = c.toDataURL('image/png');
    t = new THREE.CanvasTexture(c);
  } else {
    const src = TEX.baked[key];
    if (src != null && TEX.load) t = TEX.load(src);
    else { if (typeof console !== 'undefined') console.warn('[pm-kit] missing baked texture', key); t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); t.needsUpdate = true; }
  }
  _texCache.set(key, t);
  return t;
}
// RGBA pixel texture built in code (no canvas needed on any platform)
function pixelTex(w, h, fill) {
  const data = new Uint8ClampedArray(w * h * 4); fill(data);
  // canvas rows run top-down; DataTexture rows run bottom-up, so flip to match the original look
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) out.set(data.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
function weld(g) { g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-5); m.computeVertexNormals(); return m; }

// ---------- character presets ----------
export const DAMIAN = { sex: 'm', skin: 0xc68e6a, top: 0xd2c2a4, topSheen: 0xfff2d8, bottom: 0x1d2647, trim: 0xc9a14a, hair: 0x2b1d16, brow: 0x24170f, iris: 0x5a3b22, shoe: 0x5a4030, lip: '#8a4a3e', beard: true, sleeve: 'short' };
export const DARLA = { sex: 'f', skin: 0xe2b08f, top: 0x2f8f9a, topSheen: 0xbff6ff, bottom: 0x2f8f9a, trim: 0xe0c070, hair: 0x3a2018, brow: 0x2e1a12, iris: 0x4f6b3a, shoe: 0xc9a46a, lip: '#b0505a', sleeve: 'long' };
// second pairing (Adept Chronicles), modern clothes
export const ANADRIYA = { sex: 'f', skin: 0xcf9466, top: 0xf4f1ea, topSheen: 0xffffff, bottom: 0x3f5f8f, trim: 0xf4f1ea, hair: 0xd8b46c, brow: 0x8a6a3a, iris: 0x2fc6cf, shoe: 0xeeeae2, lip: '#b8605e', sleeve: 'long', outfit: 'shirt', hairLen: 0.78, medallion: false, bracelet: false };
export const ADDEX = { sex: 'm', skin: 0xc48c66, top: 0x4b5340, topSheen: 0xdfe8cf, bottom: 0x2a3550, trim: 0x4b5340, hair: 0x2a1c15, brow: 0x22160f, iris: 0x6f7a3c, irisInner: 0xb07a2e, shoe: 0x5b3b25, lip: '#8a4a3e', beard: 'light', hairStyle: 'long', sleeve: 'short', outfit: 'tee', medallion: false };
// Anadriya as the Yogi's student: cream cotton kurta, loose saffron pants, saffron shawl across the shoulder, short rudraksha mala, bindi, barefoot
export const ANADRIYA_YOGINI = { ...ANADRIYA, top: 0xf3ecdc, topSheen: 0xffffff, bottom: 0xd9812c, trim: 0xd9812c, shoe: 0xcf9466, sleeve: 'short', outfit: 'yogini', mala: true, bindi: true, medallion: false, bracelet: false };
// Anadriya training with the qigong master: white tai chi jacket with black frog buttons and mandarin collar, loose black trousers, cloth shoes
export const ANADRIYA_TAICHI = { ...ANADRIYA, top: 0xf4f1ea, topSheen: 0xffffff, bottom: 0x1c1c22, trim: 0x1c1c22, shoe: 0x18181d, sleeve: 'long', outfit: 'taichi', medallion: false, bracelet: false };
// qigong master (Chinese elder, late 50s): white silk tang jacket with black frog buttons and mandarin collar, loose black trousers, cloth shoes, grey top knot, thin goatee
// Anadriya's qigong uniform (Brad 2026-12-04, Ep 10): matching loose celadon-white silk jacket and trousers, jade frog buttons, collar and hem, black cloth slippers
export const ANADRIYA_QIGONG = { ...ANADRIYA, top: 0xe6eee4, topSheen: 0xf4fff4, bottom: 0xe6eee4, trim: 0x2f7a66, shoe: 0x18181d, sleeve: 'long', outfit: 'taichi', medallion: false, bracelet: false };
export const QIGONG = { sex: 'm', skin: 0xd3a079, top: 0xf2eee4, topSheen: 0xffffff, bottom: 0x1c1c22, trim: 0x1c1c22, hair: 0x9a958d, brow: 0x8e8980, iris: 0x2b1b10, shoe: 0x18181d, lip: '#9a5a4a', beard: 'goatee', hairStyle: 'topknot', sleeve: 'long', outfit: 'tang', medallion: false, lidOpen: -0.24, age: 58 };
// ancient yogi (Indian elder, early 60s): shirtless, long grey hair and beard, saffron dhoti, rudraksha mala, tilak
export const YOGI = { sex: 'm', skin: 0x86533a, top: 0x86533a, bottom: 0xd9812c, trim: 0xd9812c, hair: 0x8f8a84, brow: 0x5e5852, iris: 0x3a2516, shoe: 0x86533a, lip: '#6e3a30', beard: 'long', hairStyle: 'yogi', sleeve: 'short', outfit: 'dhoti', medallion: false, lidOpen: -0.22, tilak: true, mala: true, age: 62 };

// Egyptian Mystic (elder woman, early 70s, Ep 9+): white pleated linen kalasiris to the ankles, indigo veil with gold edge over silver hair,
// gold-lapis-carnelian usekh collar, kohl-lined amber eyes, age lines, gold sandals. Silent guide (Anadriya carries the dialogue).
export const MYSTIC = { sex: 'f', skin: 0x8f5c3e, top: 0xe8decb, topSheen: 0xfff6e6, bottom: 0xe8decb, trim: 0xc9a14a, hair: 0xd8d4cc, brow: 0xb2aca4, iris: 0x5a3a1c, irisInner: 0xc89040, shoe: 0xc9a14a, lip: '#8e4c42', sleeve: 'long', outfit: 'kalasiris', hairLen: 0.62, medallion: false, bracelet: true, lidOpen: -0.27, age: 72, kohl: true, usekh: true, veil: 0x26357a, ageLines: true };
// Anadriya as an Atlantean initiate, a Child of the Law of One (Eps 12 + 21, shared): white linen wrap robe to the ankle,
// aqua-crystal sash panel with a silver-white edge, thin crystal circlet with an aqua stone at the brow, bare arms, silver sandals.
export const ANADRIYA_ATLANTIS = { ...ANADRIYA, top: 0xf6f3ec, topSheen: 0xffffff, bottom: 0xf6f3ec, trim: 0x3fcfd0, shoe: 0xd8dde4, sleeve: 'short', outfit: 'kalasiris', medallion: false, bracelet: true, sash: ['#1f8f9a', '#dff6ff'], sashGem: '#8ff4ff', circlet: 0x8ff0ff };
// Anand, the Buddhist monk (Prana Guru, Brad 2026-12-06): same soft-sculpt style as the Yogi. Shaved head, calm middle-aged face,
// deep maroon robe with a saffron under-shawl and trim, wooden mala, barefoot. Seated in lotus like the Yogi.
export const MONK = { sex: 'm', skin: 0xb27650, top: 0x7a2026, topSheen: 0xffc9a0, bottom: 0x7a2026, trim: 0xe0a030, hair: 0x3a2a22, brow: 0x3a2a22, iris: 0x3a2516, shoe: 0xb27650, lip: '#7a3e34', hairStyle: 'shaved', sleeve: 'short', outfit: 'robe', medallion: false, lidOpen: -0.3, mala: true, age: 45 };
export const PAL = {
  navy: 0x050a1f, indigo: 0x141a44, cyan: 0x7fe9f2, gold: 0xf2d68a, goldDeep: 0xc9a14a,
};

// ---------- materials ----------
// Soft matte + fresnel rim ("aura edge") instead of KORRI ink outlines.
const RIM = { color: new THREE.Color(0xbfe9ff), power: 2.6, strength: 0.32, on: true };
function addRim(mat, strength = RIM.strength, color = RIM.color) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = { value: color };
    sh.uniforms.rimStrength = { value: strength };
    sh.uniforms.rimPower = { value: RIM.power };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimColor; uniform float rimStrength; uniform float rimPower;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float rimF = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), rimPower);\n totalEmissiveRadiance += rimColor * rimF * rimStrength;');
  };
  mat.customProgramCacheKey = () => 'rim' + strength.toFixed(3) + color.getHexString();
  return mat;
}
export function skinMat(hex) {
  return addRim(new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.58, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffb69a), clearcoat: 0.05 }), 0.22, new THREE.Color(0xffe2c4));
}
let _weave;
function weaveNormal() {
  if (_weave) return _weave;
  const N = 256;
  _weave = pixelTex(N, N, (d) => {
  let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const wx = Math.sin(x * Math.PI / 2) * (Math.floor(y / 2) % 2 ? 1 : -1), wy = Math.sin(y * Math.PI / 2) * (Math.floor(x / 2) % 2 ? 1 : -1);
    const n = (rnd() - 0.5) * 0.25, i = (y * N + x) * 4;
    d[i] = 128 + (wx * 0.3 + n) * 127; d[i + 1] = 128 + (wy * 0.3 + n) * 127; d[i + 2] = 255; d[i + 3] = 255; }
  }); _weave.wrapS = _weave.wrapT = THREE.RepeatWrapping; _weave.repeat.set(6, 6); return _weave;
}
export function clothMat(hex, opt = {}) {
  return addRim(new THREE.MeshPhysicalMaterial({ color: hex, normalMap: opt.flat ? null : weaveNormal(), normalScale: new THREE.Vector2(0.35, 0.35), roughness: opt.rough ?? 0.82, sheen: opt.sheen ?? 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color(opt.sheenColor ?? 0xffffff) }), opt.rim ?? 0.3);
}
let _strand;
function strandNormal() {
  if (_strand) return _strand;
  const W = 1024, H = 64;
  // height field of fine strands + broader clumps, then convert to a normal map
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const hgt = new Float32Array(W);
  for (let k = 0; k < 28; k++) { const cx = rnd() * W, w = 18 + rnd() * 40, a = 0.6 + rnd() * 0.6; for (let x = 0; x < W; x++) { let d = Math.abs(x - cx); d = Math.min(d, W - d); hgt[x] += a * Math.exp(-(d * d) / (w * w)); } }
  for (let x = 0; x < W; x++) hgt[x] += 0.12 * Math.sin(x * 0.7 + rnd()) + 0.06 * (rnd() - 0.5);
  _strand = pixelTex(W, H, (d) => {
  for (let x = 0; x < W; x++) { const dx = (hgt[(x + 1) % W] - hgt[(x - 1 + W) % W]) * 1.6; const nx = -dx, nz = 1, l = Math.hypot(nx, nz);
    for (let y = 0; y < H; y++) { const i = (y * W + x) * 4; d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = 128; d[i + 2] = (nz / l * 0.5 + 0.5) * 255; d[i + 3] = 255; } }
  });
  _strand.wrapS = _strand.wrapT = THREE.RepeatWrapping; _strand.repeat.set(1.5, 1); return _strand;
}
export function hairMat(hex) {
  return addRim(new THREE.MeshPhysicalMaterial({ color: hex, normalMap: strandNormal(), normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.55, sheen: 0.4, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xb08a66), clearcoat: 0.0 }), 0.35, new THREE.Color(0xffd9a8));
}
export function goldMat() {
  return new THREE.MeshPhysicalMaterial({ color: 0xe8c36a, metalness: 1, roughness: 0.28, emissive: 0x3a2a08, emissiveIntensity: 0.6 });
}

function M(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }

// ---------- sculpted head ----------
// Unit-sphere deform: rounded cranium, tapered jaw, soft chin, cheek volume.
// Sculpt features: anisotropic gaussian bumps/dents on the unit sphere, in direction space.
// [cx, cy, sx, sy, amp] (front hemisphere, mirrored pairs listed separately). Set per character via FACE.
let FACE = null;
export const FACES = {
  m: [
    [-0.37, 0.04, 0.15, 0.1, -0.065], [0.37, 0.04, 0.15, 0.1, -0.065],     // eye sockets
    [-0.34, 0.25, 0.2, 0.06, 0.035], [0.34, 0.25, 0.2, 0.06, 0.035],        // brow ridge
    [0, 0.02, 0.06, 0.1, 0.03],                                             // nasion/bridge root
    [0, -0.17, 0.065, 0.16, 0.11],                                          // nose bridge
    [0, -0.31, 0.085, 0.065, 0.11],                                         // nose tip
    [-0.085, -0.345, 0.05, 0.04, 0.05], [0.085, -0.345, 0.05, 0.04, 0.05],  // nostril wings
    [-0.46, -0.12, 0.16, 0.12, 0.035], [0.46, -0.12, 0.16, 0.12, 0.035],    // cheekbones
    [0, -0.47, 0.2, 0.07, 0.035],                                           // muzzle / upper lip
    [0, -0.555, 0.13, 0.04, 0.03],                                          // lower lip
    [0, -0.76, 0.16, 0.1, 0.045],                                           // chin
  ],
  f: [
    [-0.37, 0.04, 0.15, 0.1, -0.055], [0.37, 0.04, 0.15, 0.1, -0.055],
    [-0.34, 0.25, 0.2, 0.06, 0.018], [0.34, 0.25, 0.2, 0.06, 0.018],
    [0, -0.17, 0.05, 0.15, 0.085],
    [0, -0.3, 0.07, 0.055, 0.085],
    [-0.07, -0.33, 0.04, 0.035, 0.035], [0.07, -0.33, 0.04, 0.035, 0.035],
    [-0.45, -0.1, 0.17, 0.12, 0.04], [0.45, -0.1, 0.17, 0.12, 0.04],
    [0, -0.465, 0.17, 0.06, 0.03],
    [0, -0.47, 0.11, 0.035, 0.03],                                          // fuller upper lip
    [0, -0.56, 0.12, 0.045, 0.04],                                          // fuller lower lip
    [0, -0.77, 0.12, 0.08, 0.03],
  ],
};
function sculpt(x, y, z) {
  if (!FACE || z <= 0) return 1;
  let r = 1;
  for (const [cx, cy, sx, sy, a] of FACE) { const dx = (x - cx) / sx, dy = (y - cy) / sy; r += a * Math.exp(-(dx * dx + dy * dy)) * Math.min(1, z * 2); }
  return r;
}
function headDeform(v, jaw = 1) {
  const sc = sculpt(v.x, v.y, v.z);
  let { x, y, z } = v;
  const ss = THREE.MathUtils.smoothstep;
  const t = Math.max(0, -y);
  // jaw taper and squareness (zero slope at the equator, so no crease)
  const tj = t * t * (3 - 2 * Math.min(1, t));
  x *= 1 - (0.30 * jaw) * Math.pow(t, 1.6);
  if (jaw < 0.9) x *= 1 + (0.9 - jaw) * 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * ss(z, -0.6, 0.3) * ss(t, 0, 0.25);
  z *= 1 - 0.12 * tj;
  y *= 1.04 + 0.14 * ss(t, 0, 0.5);
  z += 0.06 * Math.sin(Math.PI * Math.min(1, t * 1.3)) * Math.max(0, z) * ss(t, 0, 0.3);
  z *= 1 + 0.02 * ss(y, -0.2, 0.3);
  x *= 0.88;
  z *= 1 + 0.06 * ss(-z, 0, 0.4); // occiput
  x *= sc; y *= sc; z *= sc;
  v.set(x, y, z);
  return v;
}
function headGeo(R, jaw, seg = 64, phiS = 0, phiL = Math.PI * 2, thS = 0, thL = Math.PI, grow = 1) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75), phiS, phiL, thS, thL);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); headDeform(v, jaw).multiplyScalar(R * grow); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}
// Sculpted hair shell: follows the skull, grows outward inside a hairline mask, blends to the scalp at the edge.
// line(az) = hairline height (unit-sphere y) by azimuth (0 front, ±PI back); vol(x,y,z) = extra thickness.
function hairShell(R, jaw, line, vol, seg = 96) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75));
  const p = g.attributes.position, v = new THREE.Vector3(), mask = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const az = Math.atan2(v.x, v.z), th = line(az);
    const m = THREE.MathUtils.smoothstep(v.y, th, th + 0.14); mask[i] = m;
    const d = v.clone();
    headDeform(v, jaw);
    v.multiplyScalar(R * (0.975 + m * (0.065 + vol(d.x, d.y, d.z))));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  const idx = g.index.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) if (mask[idx[i]] + mask[idx[i + 1]] + mask[idx[i + 2]] > 0.0001 || true) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  g.setIndex(keep); g.computeVertexNormals(); return g;
}
function maskShell(R, jaw, mask, thick, seg = 96) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75));
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const m = mask(v.x, v.y, v.z); headDeform(v, jaw); v.multiplyScalar(R * (0.975 + m * thick)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
function surf(R, jaw, dir, inset = 1) { // point on head surface along unit dir
  return headDeform(dir.clone().normalize(), jaw).multiplyScalar(R * inset);
}

// ---------- mouth canvas (lip sync + expressions) ----------
export const MOUTH_EXPRS = ['neutral', 'smile', 'serene', 'wonder', 'concern'];
export const MOUTH_LEVELS = [0, 0.35, 0.7, 1];
const quantMouth = (level) => MOUTH_LEVELS.reduce((a, b) => (Math.abs(b - level) < Math.abs(a - level) ? b : a), 0);
function mouthTex(full, level, expr, lip) {
  const q = quantMouth(level);
  const t = canvasTex(`mouth|${lip}|${full ? 'f' : 'm'}|${expr}|${q}`, 256, 128, (g) => drawMouth({ full }, g, q, expr, lip));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function drawMouth(c, g, level, expr, lip) {
  g.clearRect(0, 0, 256, 128);
  const cx = 128, cy = 62;
  const smile = expr === 'smile' ? 1 : expr === 'serene' ? 0.6 : expr === 'wonder' ? -0.1 : expr === 'concern' ? -0.5 : 0.25;
  const w = expr === 'wonder' ? 26 : 44;
  const open = Math.max(level, expr === 'wonder' ? 0.55 : 0);
  if (open < 0.06) {
    if (expr !== 'serene' && c.full) { g.fillStyle = lip; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(cx - w, cy - smile * 8); g.quadraticCurveTo(cx - w * 0.4, cy - 14, cx, cy - 8); g.quadraticCurveTo(cx + w * 0.4, cy - 14, cx + w, cy - smile * 8); g.quadraticCurveTo(cx, cy + 24 + smile * 6, cx - w, cy - smile * 8); g.fill(); g.globalAlpha = 1; }
    g.strokeStyle = lip; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - w, cy - smile * 8); g.quadraticCurveTo(cx, cy + smile * 14, cx + w, cy - smile * 8); g.stroke();
    // lower lip hint
    g.globalAlpha = 0.25; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - w * 0.45, cy + 12 + smile * 4); g.quadraticCurveTo(cx, cy + 18 + smile * 5, cx + w * 0.45, cy + 12 + smile * 4); g.stroke(); g.globalAlpha = 1;
    return;
  }
  const h = 8 + open * 38, ww = w * (1 - open * 0.25);
  g.fillStyle = '#3b1517';
  g.beginPath();
  g.moveTo(cx - ww, cy - smile * 6);
  g.quadraticCurveTo(cx, cy - h * 0.35 + smile * 4, cx + ww, cy - smile * 6);
  g.quadraticCurveTo(cx, cy + h + smile * 6, cx - ww, cy - smile * 6);
  g.fill();
  // teeth
  g.save(); g.clip(); g.fillStyle = '#f4efe8'; g.fillRect(cx - ww, cy - h * 0.5, ww * 2, h * 0.38);
  g.fillStyle = '#c45a62'; g.beginPath(); g.ellipse(cx, cy + h * 0.85, ww * 0.6, h * 0.35, 0, 0, Math.PI * 2); g.fill(); g.restore();
  g.strokeStyle = lip; g.lineWidth = 5; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(cx - ww, cy - smile * 6); g.quadraticCurveTo(cx, cy - h * 0.35 + smile * 4, cx + ww, cy - smile * 6); g.quadraticCurveTo(cx, cy + h + smile * 6, cx - ww, cy - smile * 6); g.stroke();
}

// ---------- body helpers ----------
function lathe(profile, sx = 1, sz = 0.7, seg = 48) {
  const g = new THREE.LatheGeometry(profile.map(([y, r]) => new THREE.Vector2(r, y)), seg);
  g.scale(sx, 1, sz); return weld(g);
}
function cap(r, len) { return new THREE.CapsuleGeometry(r, len, 8, 24); }
function taper(r0, r1, len, seg = 24) { // tapered limb, hangs down from origin
  const prof = []; const n = 10;
  prof.push(new THREE.Vector2(0, r0));
  for (let i = 0; i <= n; i++) { const t = i / n; const r = THREE.MathUtils.lerp(r0, r1, t) * (1 + 0.06 * Math.sin(Math.PI * t)); prof.push(new THREE.Vector2(r, -t * len)); }
  prof.push(new THREE.Vector2(0, -len - r1));
  // add round end caps
  const pts = [];
  for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 - (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r0, Math.sin(a) * r0)); }
  for (let i = 1; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector2(THREE.MathUtils.lerp(r0, r1, t) * (1 + 0.06 * Math.sin(Math.PI * t)), -t * len)); }
  for (let i = 1; i <= 6; i++) { const a = -(i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r1, -len + Math.sin(a) * r1)); }
  pts.reverse();
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p.x, 0.0001), p.y)), seg);
  return weld(g);
}

// tapered rounded box hanging down from origin (block-like male build)
function tbox(wT, wB, h, dT, dB, r = 0.25, seg = 5) {
  const g = new RoundedBoxGeometry(1, 1, 1, seg, r);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.5; // 0 bottom .. 1 top
    p.setXYZ(i, p.getX(i) * THREE.MathUtils.lerp(wB, wT, y), (y - 1) * h, p.getZ(i) * THREE.MathUtils.lerp(dB, dT, y));
  }
  g.computeVertexNormals(); return g;
}
// rounded box with a width/depth profile: prof = [[t(0 top..1 bottom), w, d], ...]
function pbox(h, prof, r = 0.25, seg = 6) {
  const g = new RoundedBoxGeometry(1, 1, 1, seg, r);
  const p = g.attributes.position;
  const at = (t) => { for (let i = 1; i < prof.length; i++) if (t <= prof[i][0]) { const a = prof[i - 1], b = prof[i], k = (t - a[0]) / (b[0] - a[0] || 1); const e = k * k * (3 - 2 * k); return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]; } const l = prof[prof.length - 1]; return [l[1], l[2]]; };
  for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i); const [w, d] = at(t); p.setXYZ(i, p.getX(i) * w, -t * h, p.getZ(i) * d); }
  g.computeVertexNormals(); return g;
}
function makeBlockHand(skin, side, s = 1) {
  const h = new THREE.Group();
  const palm = M(tbox(0.075 * s, 0.08 * s, 0.075 * s, 0.032 * s, 0.03 * s, 0.35), skin); h.add(palm);
  for (let i = 0; i < 4; i++) {
    const L = [0.042, 0.05, 0.048, 0.04][i] * s;
    const f = M(tbox(0.017 * s, 0.015 * s, L, 0.02 * s, 0.017 * s, 0.45), skin);
    // index finger beside the thumb
    f.position.set(side * (0.027 - i * 0.018) * s, -0.072 * s, 0.002 * s); f.rotation.x = 0.15; h.add(f);
  }
  const th = M(tbox(0.022 * s, 0.018 * s, 0.04 * s, 0.022 * s, 0.018 * s, 0.45), skin); th.position.set(0.038 * s * side, -0.02 * s, 0.012 * s); th.rotation.z = 0.55 * side; th.rotation.x = 0.4; h.add(th);
  return h;
}
function makeHand(skin, side, s = 1) {
  const h = new THREE.Group();
  const palm = M(new THREE.SphereGeometry(1, 24, 16), skin); palm.scale.set(0.036 * s, 0.045 * s, 0.017 * s); palm.position.y = -0.04 * s; h.add(palm);
  const fl = [0.042, 0.048, 0.046, 0.038];
  for (let i = 0; i < 4; i++) {
    const f = M(cap(0.0075 * s, fl[i] * s), skin);
    f.position.set(side * (0.022 - i * 0.0147) * s, -0.085 * s - fl[i] * s * 0.4, 0.002 * s); // index beside the thumb
    f.rotation.x = 0.18; f.rotation.z = side * (1.5 - i) * 0.05; h.add(f);
  }
  const th = M(cap(0.009 * s, 0.03 * s), skin); th.position.set(0.03 * s * side, -0.05 * s, 0.012 * s); th.rotation.z = 0.6 * side; th.rotation.x = 0.5; h.add(th); // thumb on the anatomically correct side (was mirrored)
  return h;
}

// ---------- character ----------
export function makeChar(o) {
  const S = o.sex === 'f';
  const c = { o, root: new THREE.Group(), j: {}, mats: {} };
  const skin = skinMat(o.skin); let top = clothMat(o.top, { sheenColor: o.topSheen }); const bottom = clothMat(o.bottom, { sheenColor: 0xffd9a0 }), hair = hairMat(o.hair), shoe = clothMat(o.shoe, { rough: 0.6, sheen: 0.3 }), gold = goldMat();
  const RB = o.outfit === 'robe', DH = o.outfit === 'dhoti' || RB, TG = o.outfit === 'tang', YG = o.outfit === 'yogini', TC = o.outfit === 'taichi', KS = o.outfit === 'kalasiris';
  if (DH && !RB) { top = skin; }
  c.mats = { skin, top, bottom, hair, shoe, gold };
  FACE = FACES[S ? 'f' : 'm'];
  const R = S ? 0.13 : 0.136, jaw = S ? 1.15 : 0.5;
  const hipY = S ? 0.88 : 0.92, shY = S ? 1.33 : 1.4, shX = S ? 0.17 : 0.25;

  const hips = new THREE.Group(); hips.position.y = hipY; c.root.add(hips); c.j.hips = hips;
  const spine = new THREE.Group(); hips.add(spine); c.j.spine = spine;

  // torso (lathe, local to hips)
  const tp = S
    ? [[-0.06, 0.0], [-0.06, 0.15], [0.0, 0.17], [0.08, 0.15], [0.17, 0.115], [0.27, 0.135], [0.34, 0.14], [0.41, 0.13], [0.45, 0.09], [0.475, 0.045], [0.48, 0.0]]
    : [[-0.08, 0.0], [-0.08, 0.15], [0.0, 0.16], [0.1, 0.15], [0.2, 0.155], [0.3, 0.175], [0.4, 0.18], [0.46, 0.15], [0.5, 0.09], [0.52, 0.05], [0.525, 0.0]];
  c.breathParts = [];
  if (S) {
    const tg = lathe(tp.map(([y, r]) => [y, r]), 1, 0.66, 96); const pp = tg.attributes.position;
    for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i); if (z <= 0) continue;
      const b = Math.exp(-(((Math.abs(x) - 0.06) / 0.06) ** 2) - ((y - 0.3) / 0.055) ** 2) + 0.5 * Math.exp(-((x / 0.08) ** 2) - ((y - 0.29) / 0.05) ** 2);
      pp.setZ(i, z + 0.04 * b * Math.min(1, z / 0.06)); }
    tg.computeVertexNormals();
    const torso = M(tg, top); spine.add(torso); c.breathParts.push(torso);
  }
  else {
    // one solid block torso: broad square shoulders tapering to a straight waist (V-block)
    const torso = M(pbox(0.56, [[0, 0.44, 0.2], [0.1, 0.54, 0.235], [0.35, 0.46, 0.24], [0.7, 0.35, 0.215], [1, 0.34, 0.215]], 0.2), top);
    torso.position.y = 0.5; spine.add(torso); c.breathParts.push(torso);
    if (DH && !RB) {
      // lean older chest: soft pec planes, sternum groove, navel
      for (const sx of [-1, 1]) { const pec = M(pbox(0.11, [[0, 0.17, 0.03], [0.6, 0.17, 0.035], [1, 0.14, 0.02]], 0.5), skin); pec.position.set(sx * 0.1, 0.43, 0.108); pec.rotation.z = sx * -0.06; spine.add(pec); }
    }
    if (TG) {
      // tang jacket: centre opening edged in black, five frog buttons (looped cord + knot)
      const trimM = clothMat(o.trim, { rim: 0.15 });
      const PR = [[0, 0.2], [0.1, 0.235], [0.35, 0.24], [0.7, 0.215], [1, 0.215]]; const dz = (y) => { const t = Math.min(1, Math.max(0, (0.5 - y) / 0.56)); for (let i = 1; i < PR.length; i++) if (t <= PR[i][0]) { const k = (t - PR[i - 1][0]) / (PR[i][0] - PR[i - 1][0]), e = k * k * (3 - 2 * k); return (PR[i - 1][1] + (PR[i][1] - PR[i - 1][1]) * e) / 2; } return 0.1075; };
      const seamM = clothMat(0xcfc8b8, { rim: 0.1 }); for (let i = 0; i < 0; i++) { const y = 0.47 - i * 0.045; const e = M(tbox(0.006, 0.006, 0.05, 0.006, 0.006, 0.4), seamM); e.position.set(0, y, dz(y - 0.022) + 0.002); spine.add(e); }
      for (let i = 0; i < 5; i++) { const y = 0.43 - i * 0.075; const z = dz(y) + 0.006;
        for (const sx of [-1, 1]) { const loop = M(cap(0.0055, 0.032), trimM); loop.rotation.z = Math.PI / 2; loop.position.set(sx * 0.024, y, z); spine.add(loop); }
        const kn = M(new THREE.SphereGeometry(0.009, 12, 8), trimM); kn.position.set(0, y, z + 0.003); spine.add(kn); }
    }
    if (RB) {
      // monk's robe: saffron under-shawl showing at the neck, maroon upper robe wrapped over the left shoulder,
      // a saffron trim band running diagonally from the left shoulder to the right hip
      const saff = clothMat(o.trim, { rim: 0.2, sheenColor: 0xfff0c0 }); c.mats.saffron = saff;
      const under = M(new THREE.TorusGeometry(0.085, 0.022, 12, 48), saff); under.rotation.x = Math.PI / 2 + 0.12; under.scale.set(1, 0.85, 1); under.position.set(0, 0.5, 0.0); spine.add(under);
      const drape = M(new THREE.TorusGeometry(0.25, 0.05, 14, 72), clothMat(o.top, { sheenColor: o.topSheen })); drape.rotation.set(Math.PI / 2, 0, 0); drape.scale.set(0.9, 0.62, 1.7);
      const dg = new THREE.Group(); dg.add(drape); dg.rotation.z = -0.95; dg.position.set(0.02, 0.27, 0.0); spine.add(dg); c.j.robeDrape = dg;
      const band = M(new THREE.TorusGeometry(0.25, 0.012, 8, 72, Math.PI), saff); band.rotation.set(Math.PI / 2, 0, 0); band.scale.set(0.96, 0.68, 1);
      const bg = new THREE.Group(); bg.add(band); bg.rotation.z = -0.95; bg.position.set(0.02, 0.27, 0.035); spine.add(bg);
    }
    // henley placket + buttons
    if (o.outfit !== 'tee' && !DH && !TG && !RB) {
    const plk = M(tbox(0.035, 0.035, 0.15, 0.01, 0.01, 0.4), clothMat(o.trim, { rim: 0.15 })); plk.position.set(0, 0.47, 0.121); spine.add(plk);
    for (let i = 0; i < 3; i++) { const bt = M(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 16), gold); bt.rotation.x = Math.PI / 2; bt.position.set(0, 0.44 - i * 0.045, 0.128); spine.add(bt); }
    }
  }

  // shoulder caps
  for (const sx of [-1, 1]) {
    if (S) { const sc = M(new THREE.SphereGeometry(0.043, 24, 16), top); sc.position.set(sx * (shX - 0.015), shY - hipY - 0.03, 0); sc.scale.set(1.1, 0.85, 1); spine.add(sc); }
    
  }
  // neckline / collar trim (gold-thread)
  const collar = M(new THREE.TorusGeometry(S ? 0.068 : 0.07, S ? 0.005 : 0.009, 12, 48), o.outfit === 'tee' ? top : clothMat(o.trim, { rim: 0.2 })); collar.visible = !DH && !TG;
  if (TG) { const mc = M(new THREE.CylinderGeometry(0.074, 0.08, 0.05, 48, 1, true, 0.18, Math.PI * 2 - 0.36), top); mc.material.side = THREE.DoubleSide; mc.rotation.y = Math.PI / 2; mc.position.set(0, shY - hipY + 0.035, 0.0); spine.add(mc);
    const mt = M(new THREE.TorusGeometry(0.074, 0.005, 8, 48, Math.PI * 2 - 0.36), clothMat(o.trim)); mt.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.18); mt.position.set(0, shY - hipY + 0.06, 0); spine.add(mt); }
  collar.rotation.x = Math.PI / 2 + (S ? 0.25 : 0.1); collar.position.set(0, shY - hipY + (S ? 0.02 : 0.0), S ? 0.006 : 0.0); collar.scale.set(S ? 1 : 1.0, S ? 0.8 : 1.0, 1); if (!S) spine.add(collar);
  // pendant: mandala medallion on a cord
  const cord = M(new THREE.TorusGeometry(S ? 0.075 : 0.085, 0.0022, 8, 64, Math.PI), new THREE.MeshStandardMaterial({ color: 0x2a1d12, roughness: 0.6 }));
  cord.rotation.z = Math.PI; cord.position.set(0, shY - hipY + (S ? 0.04 : 0.005), S ? 0.085 : 0.128); cord.scale.set(0.6, 1.25, 1); cord.rotation.x = S ? -0.35 : -0.05; spine.add(cord);
  const med = new THREE.Group(); med.position.set(0, shY - hipY - (S ? 0.075 : 0.12), S ? 0.12 : 0.128);
  const disc = M(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 32), gold); disc.rotation.x = Math.PI / 2; med.add(disc);
  const ring = M(new THREE.TorusGeometry(0.017, 0.0022, 8, 32), gold); ring.position.z = 0.003; med.add(ring);
  const gem = M(new THREE.SphereGeometry(0.0065, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0x7fe9f2, emissive: 0x2fb8c8, emissiveIntensity: 1.4, roughness: 0.1, transmission: 0.3 })); gem.position.z = 0.004; med.add(gem);
  spine.add(med); c.j.medallion = med;
  if (o.mala) {
    const bead = new THREE.SphereGeometry(0.0085, 12, 8), bmat = new THREE.MeshPhysicalMaterial({ color: 0x5a2a16, roughness: 0.55, clearcoat: 0.4 });
    const N = 54, yTop = shY - hipY + (S ? 0.05 : 0.06), drop = S ? 0.1 : 0.27, fz = S ? 0.085 : 0.125, bz = S ? 0.075 : 0.115, bw = S ? 0.085 : 0.105;
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; const front = (Math.cos(a) + 1) / 2;
      const b = M(bead, bmat, false); b.position.set(bw * Math.sin(a) * (1 - 0.35 * front * front), yTop - drop * front ** 1.6, front > 0.5 ? fz + 0.01 * front : bz * Math.cos(a)); spine.add(b); }
    const guru = M(new THREE.SphereGeometry(0.014, 16, 12), bmat); guru.position.set(0, yTop - drop - 0.02, fz + 0.007); spine.add(guru);
    const tassel = M(cap(0.006, 0.045), clothMat(0xd9812c)); tassel.position.set(0, yTop - drop - 0.06, fz + 0.005); if (!S) spine.add(tassel);
  }
  if (o.medallion === false) { cord.visible = false; med.visible = false; }

  if (S && o.outfit === 'shirt') {
    // untucked button shirt over jeans
    const hem = M(lathe([[0.18, 0.0], [0.18, 0.118], [0.1, 0.145], [0.0, 0.166], [-0.06, 0.172], [-0.075, 0.166], [-0.08, 0.0]].reverse(), 1, 0.72, 64), top); hips.add(hem);
    const jeans = M(lathe([[0.0, 0.0], [0.0, 0.16], [-0.06, 0.165], [-0.1, 0.155], [-0.13, 0.12], [-0.14, 0.0]].reverse(), 1, 0.7, 64), bottom); hips.add(jeans);
    const pl = M(tbox(0.022, 0.022, 0.42, 0.008, 0.008, 0.4), top); pl.position.set(0, 0.44, 0.098); pl.rotation.x = 0.06; spine.add(pl); c.j.placket = pl;
    const btnM = new THREE.MeshPhysicalMaterial({ color: 0xe9e4da, roughness: 0.3, clearcoat: 0.6 });
    for (let i = 0; i < 6; i++) { const y = 0.37 - i * 0.07; const bt = M(new THREE.CylinderGeometry(0.0045, 0.0045, 0.003, 16), btnM); bt.rotation.x = Math.PI / 2; bt.position.set(0, y, 0.1 + (y > 0.2 && y < 0.36 ? 0.03 : 0) - (y < 0.05 ? 0.02 : 0)); spine.add(bt); }
    for (const sx of [-1, 1]) { const cl = M(tbox(0.05, 0.02, 0.075, 0.006, 0.006, 0.45), top); cl.position.set(sx * 0.03, 0.475, 0.085); cl.rotation.set(-0.35, 0, sx * 0.55); spine.add(cl); }
  } else if (S && TC) {
    // tai chi jacket: hip length, black hem band, mandarin collar, frog buttons below the bust
    const jk = M(lathe([[0.17, 0.0], [0.17, 0.125], [0.1, 0.15], [0.0, 0.168], [-0.08, 0.18], [-0.14, 0.186], [-0.145, 0.0]].reverse(), 1, 0.78, 64), top); hips.add(jk);
    const hb = M(new THREE.TorusGeometry(0.186, 0.007, 8, 64), clothMat(o.trim)); hb.rotation.x = Math.PI / 2; hb.scale.set(1, 0.78, 1); hb.position.y = -0.14; hips.add(hb);
    const trimM = clothMat(o.trim, { rim: 0.15 });
    for (const [y, z] of [[0.4, 0.088], [0.2, 0.084], [0.1, 0.12], [0.02, 0.132], [-0.06, 0.141]]) {
      for (const sx of [-1, 1]) { const loop = M(cap(0.0045, 0.026), trimM); loop.rotation.z = Math.PI / 2; loop.position.set(sx * 0.02, y, z + 0.004); spine.add(loop); }
      const kb = M(new THREE.SphereGeometry(0.0075, 12, 8), trimM); kb.position.set(0, y, z + 0.007); spine.add(kb); }
    const mc = M(new THREE.CylinderGeometry(0.052, 0.058, 0.04, 48, 1, true, 0.2, Math.PI * 2 - 0.4), top); mc.material.side = THREE.DoubleSide; mc.rotation.y = Math.PI / 2; mc.position.set(0, shY - hipY + 0.03, 0.005); spine.add(mc);
    const mt = M(new THREE.TorusGeometry(0.052, 0.004, 8, 48, Math.PI * 2 - 0.4), trimM); mt.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.2); mt.position.set(0, shY - hipY + 0.05, 0.005); spine.add(mt);
  } else if (S && KS) {
    // kalasiris: ankle-length pleated linen robe, gold sash, fine vertical pleats from a canvas bump texture
    const pleatT = (() => { const t = pixelTex(256, 8, (d) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 256; x++) { const v = 128 + 70 * Math.sin(x / 256 * Math.PI * 2 * 48), i = (y * 256 + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
    const robeM = clothMat(o.top, { sheenColor: o.topSheen }); robeM.bumpMap = pleatT; robeM.bumpScale = 1.4; c.mats.robe = robeM;
    const robe = M(lathe([[0.17, 0.0], [0.17, 0.122], [0.1, 0.152], [0.0, 0.178], [-0.2, 0.212], [-0.45, 0.25], [-0.68, 0.278], [-0.84, 0.29], [-0.858, 0.275], [-0.862, 0.0]].reverse(), 1, 0.86, 72), robeM);
    hips.add(robe); c.j.robe = robe;
    const hemG = M(new THREE.TorusGeometry(0.288, 0.006, 8, 72), goldMat()); hemG.rotation.x = Math.PI / 2; hemG.scale.set(1, 0.86, 1); hemG.position.y = -0.83; hips.add(hemG);
    const belt = M(new THREE.TorusGeometry(0.124, 0.011, 12, 64), clothMat(o.trim, { rim: 0.2 })); belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.68, 1); belt.position.y = 0.17; spine.add(belt);
    { // indigo front sash panel with gold border, from the belt to below the knee
      const SC = o.sash || ['#26357a', '#d8ae4a'];
      const pt = canvasTex(`sash|${SC.join(',')}|${o.sashGem || ''}`, 64, 256, (pg) => { pg.fillStyle = SC[0]; pg.fillRect(0, 0, 64, 256); pg.fillStyle = SC[1]; pg.fillRect(0, 0, 6, 256); pg.fillRect(58, 0, 6, 256); pg.fillRect(0, 238, 64, 18);
      for (let y = 20; y < 230; y += 28) { pg.fillStyle = o.sashGem || SC[1]; pg.beginPath(); pg.moveTo(32, y); pg.lineTo(40, y + 8); pg.lineTo(32, y + 16); pg.lineTo(24, y + 8); pg.closePath(); pg.fill(); }
      }); pt.colorSpace = THREE.SRGBColorSpace;
      const panel = M(new THREE.PlaneGeometry(0.085, 0.5, 1, 12), clothMat(0xffffff, { sheenColor: 0x9fb4ff })); panel.material.map = pt; panel.material.side = THREE.DoubleSide;
      const pp = panel.geometry.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); const u = (0.25 - y) / 0.5; pp.setZ(i, 0.012 * Math.sin(u * 3.0)); } panel.geometry.computeVertexNormals();
      panel.position.set(0, -0.07, 0.165); panel.rotation.x = -0.12; hips.add(panel); c.j.sash = panel; }
    for (const k of [0, 1]) { const tail = M(cap(0.009, 0.3), clothMat(o.trim)); tail.position.set(-0.012 + k * 0.024, 0.0, 0.088 + 0.02 * k); tail.rotation.z = 0.04 - k * 0.08; tail.rotation.x = -0.12; spine.add(tail); }
  } else if (S && YG) {
    // yogini: kurta falling to mid-thigh with side slits implied by a soft flare, saffron shawl draped from the left shoulder to the right hip
    const kurta = M(lathe([[0.17, 0.0], [0.17, 0.125], [0.1, 0.15], [0.0, 0.168], [-0.12, 0.182], [-0.24, 0.2], [-0.27, 0.198], [-0.275, 0.0]].reverse(), 1, 0.78, 64), top); hips.add(kurta);
    const hemB = M(new THREE.TorusGeometry(0.199, 0.006, 8, 64), clothMat(o.trim)); hemB.rotation.x = Math.PI / 2; hemB.scale.set(1, 0.78, 1); hemB.position.y = -0.268; hips.add(hemB);
    const shawl = new THREE.Group(); const sr = M(new THREE.TorusGeometry(0.2, 0.026, 12, 72), clothMat(o.trim, { rim: 0.2 })); sr.rotation.x = Math.PI / 2; sr.scale.set(0.78, 0.66, 2.2); shawl.add(sr); shawl.rotation.z = -0.92; shawl.position.set(0.0, 0.26, 0.004); spine.add(shawl); c.j.shawl = shawl;
    const neckB = M(new THREE.TorusGeometry(0.062, 0.005, 8, 48), clothMat(o.trim)); neckB.rotation.x = Math.PI / 2 + 0.3; neckB.scale.set(1, 0.8, 1); neckB.position.set(0, shY - hipY + 0.015, 0.008); spine.add(neckB);
  } else if (S) {
    // flowing tunic dress, wrap belt
    const skirt = M(lathe([[0.17, 0.0], [0.17, 0.122], [0.1, 0.152], [0.0, 0.178], [-0.12, 0.2], [-0.28, 0.226], [-0.42, 0.252], [-0.5, 0.262], [-0.53, 0.25], [-0.535, 0.0]].reverse(), 1, 0.8, 64), top);
    hips.add(skirt);
    const belt = M(new THREE.TorusGeometry(0.122, 0.012, 12, 64), clothMat(o.trim, { rim: 0.2 })); belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.66, 1); belt.position.y = 0.17; spine.add(belt);
    const knot = M(new THREE.SphereGeometry(0.018, 16, 12), clothMat(o.trim)); knot.position.set(0.06, 0.165, 0.08); spine.add(knot);
    for (const k of [0, 1]) { const tail = M(cap(0.008, 0.11), clothMat(o.trim)); tail.position.set(0.065 + k * 0.012, 0.1, 0.085); tail.rotation.z = 0.12 - k * 0.15; spine.add(tail); }
  } else if (DH) {
    // saffron dhoti: waist roll, loose wrapped hips, front pleats falling between the legs
    const roll = M(tbox(0.37, 0.37, 0.07, 0.25, 0.25, 0.45), bottom); roll.position.y = -0.025; hips.add(roll);
    const wrap = M(pbox(0.24, [[0, 0.34, 0.22], [0.5, 0.36, 0.23], [1, 0.34, 0.22]], 0.3), bottom); wrap.position.y = 0.0; hips.add(wrap);
    const pleat = new THREE.Group(); for (let i = -1; i <= 1; i++) { const f = M(pbox(0.3 - Math.abs(i) * 0.03, [[0, 0.04, 0.02], [1, 0.055, 0.016]], 0.5), bottom); f.position.set(i * 0.042, 0, Math.abs(i) ? 0 : 0.004); f.rotation.z = i * -0.05; pleat.add(f); } pleat.position.set(0, -0.04, 0.112); hips.add(pleat); c.j.pleat = pleat;
  } else {
    // tunic hem + trousers pelvis
    const hem = M(TG ? tbox(0.345, 0.38, 0.17, 0.222, 0.235, 0.3) : tbox(0.335, 0.35, 0.1, 0.212, 0.222, 0.3), top); hem.position.y = TG ? -0.03 : -0.04; hips.add(hem);
    if (TG) { const he = M(tbox(0.382, 0.382, 0.014, 0.237, 0.237, 0.4), clothMat(o.trim)); he.position.y = -0.19; hips.add(he);  }
    const pelvis = M(tbox(0.32, 0.3, 0.14, 0.2, 0.19, 0.3), bottom); pelvis.position.y = -0.04; hips.add(pelvis);
    if (!TG) { const beltM = M(tbox(0.345, 0.345, 0.03, 0.22, 0.22, 0.4), clothMat(0x3a2a1c, { rough: 0.5 })); beltM.position.y = -0.14; hips.add(beltM); }
  }

  // neck + head
  const neck = new THREE.Group(); neck.position.y = shY - hipY + 0.02; spine.add(neck); c.j.neck = neck;
  const NL = S ? 0.06 : 0.07; const nk = M(taper(S ? 0.042 : 0.06, S ? 0.045 : 0.066, NL), skin); nk.position.y = NL; neck.add(nk);
  const head = new THREE.Group(); head.position.y = NL + R * 1.0; neck.add(head); c.j.head = head;
  head.add(M(weld(headGeo(R, jaw, 160)), skin));
  // ears
  for (const sx of [-1, 1]) {
    const e = M(new THREE.SphereGeometry(1, 20, 14), skin); e.scale.set(0.012, 0.03, 0.022);
    e.position.set(sx * R * 0.86, -R * 0.08, -R * 0.05); e.rotation.y = sx * 0.4; head.add(e);
  }
  // eyes
  c.eyes = []; c.lids = [];
  const er = S ? 0.03 : 0.026;
  function irisTex(col) { const h = c => '#' + c.getHexString();
    const t = canvasTex(`iris|${col.getHexString()}|${o.irisInner ?? ''}`, 128, 128, (g) => {
    const lt = col.clone().lerp(new THREE.Color(1, 1, 1), 0.45), dk = col.clone().multiplyScalar(0.55), rim = col.clone().multiplyScalar(0.18);
    const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, h(lt)); gr.addColorStop(0.5, h(col)); gr.addColorStop(0.85, h(dk)); gr.addColorStop(1, h(rim)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    if (o.irisInner) { const ig = g.createRadialGradient(64, 64, 12, 64, 64, 42); const ic = new THREE.Color(o.irisInner); ig.addColorStop(0, h(ic)); ig.addColorStop(0.7, 'rgba(' + [ic.r, ic.g, ic.b].map(v => Math.round(v * 255)).join(',') + ',0.6)'); ig.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = ig; g.fillRect(0, 0, 128, 128); }
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1.5; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; g.beginPath(); g.moveTo(64 + Math.cos(a) * 18, 64 + Math.sin(a) * 18); g.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); g.stroke(); }
    }); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const irisCol = new THREE.Color(o.iris);
  for (const sx of [-1, 1]) {
    const pos = surf(R, jaw, new THREE.Vector3(sx * 0.37, 0.04, 0.93), 1).addScaledVector(new THREE.Vector3(sx * 0.2, 0, 1).normalize(), -er * 0.62);
    const eye = new THREE.Group(); eye.position.copy(pos); head.add(eye);
    const ball = M(new THREE.SphereGeometry(er, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xf3efe9, roughness: 0.15, clearcoat: 1 }), false); eye.add(ball);
    const look = new THREE.Group(); eye.add(look);
    // iris and pupil are spherical caps just above the eyeball surface (flat discs got buried in the ball)
    const iris = M(new THREE.SphereGeometry(er * 1.012, 40, 12, 0, Math.PI * 2, 0, 0.72), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.95, 0.95), map: irisTex(irisCol) }), false);
    iris.rotation.x = Math.PI / 2; look.add(iris);
    { const uv = iris.geometry.attributes.uv, pos = iris.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); uv.setXY(i, 0.5 + x / (er * 1.012) / 0.66 * 0.5, 0.5 + z / (er * 1.012) / 0.66 * 0.5); } }
    const pup = M(new THREE.SphereGeometry(er * 1.02, 24, 6, 0, Math.PI * 2, 0, 0.23), new THREE.MeshBasicMaterial({ color: 0x0a0808 }), false); pup.rotation.x = Math.PI / 2; look.add(pup);
    const hl = M(new THREE.CircleGeometry(er * 0.13, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }), false); hl.position.set(er * 0.22, er * 0.24, er * 1.0); eye.add(hl);
    // lids: upper skin shell + lash line, lower lid ridge
    const lidG = new THREE.Group(); eye.add(lidG);
    const lid = M(new THREE.SphereGeometry(er * 1.12, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), skin, false); lidG.add(lid);
    const lash = M(new THREE.TorusGeometry(er * 1.12, S ? 0.0028 : 0.0018, 8, 32, Math.PI), new THREE.MeshStandardMaterial({ color: 0x1d1210, roughness: 0.7 }), false);
    lash.rotation.x = Math.PI / 2; lash.rotation.z = Math.PI; lidG.add(lash);
    if (S) { const wing = M(cap(0.0018, 0.008), lash.material, false); wing.position.set(sx * er * 1.12, 0.002, 0.002); wing.rotation.z = sx * -1.0; lidG.add(wing); }
    const low = M(new THREE.SphereGeometry(er * 1.09, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), skin, false); low.rotation.x = 0.72; eye.add(low);
    eye.rotation.y = sx * 0.12;
    c.eyes.push(look); c.lids.push(lidG);
  }
  // brows: tapered wedges, thick at inner end
  c.brows = [];
  for (const sx of [-1, 1]) {
    const bg = new THREE.Group(); bg.position.copy(surf(R, jaw, new THREE.Vector3(sx * 0.36, 0.3, 0.9), 1.005)); head.add(bg);
    const geo = taper(S ? 0.0062 : 0.011, S ? 0.0012 : 0.003, S ? 0.052 : 0.06, 12); geo.rotateZ(sx * Math.PI / 2); geo.translate(-sx * 0.026, 0, 0); geo.scale(1, 0.8, 0.5);
    const b = M(geo, hairMat(o.brow ?? o.hair), false); b.rotation.y = sx * 0.3; b.rotation.z = sx * (S ? -0.03 : 0.0); bg.add(b);
    c.brows.push(bg);
  }
  // mouth decal (head-shaped shell patch)
  c.mouthFull = S;
  const mshell = new THREE.Mesh(headGeo(R, jaw, 48, Math.PI / 2 - 0.55, 1.1, 1.92, 0.44, 1.006), new THREE.MeshStandardMaterial({ map: mouthTex(S, 0, 'neutral', o.lip), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
  head.add(mshell); c.mouthMat = mshell.material;
  c.lip = o.lip;
  if (o.bindi) { const bd = M(new THREE.SphereGeometry(0.0065, 16, 10), new THREE.MeshStandardMaterial({ color: 0xb8202a, roughness: 0.4 })); bd.position.copy(surf(R, jaw, new THREE.Vector3(0, 0.3, 0.95), 1.0)); bd.scale.z = 0.4; head.add(bd); }
  if (o.tilak) {
    const tt = canvasTex('tilak', 256, 128, (tg2) => {
    tg2.strokeStyle = 'rgba(245,240,228,0.92)'; tg2.lineCap = 'round'; tg2.lineWidth = 7;
    for (let i = 0; i < 3; i++) { tg2.beginPath(); tg2.moveTo(52, 40 + i * 18); tg2.quadraticCurveTo(128, 34 + i * 18, 204, 40 + i * 18); tg2.stroke(); }
    tg2.fillStyle = '#c0262d'; tg2.beginPath(); tg2.arc(128, 58, 9, 0, Math.PI * 2); tg2.fill();
    }); tt.colorSpace = THREE.SRGBColorSpace;
    head.add(new THREE.Mesh(headGeo(R, jaw, 48, Math.PI / 2 - 0.5, 1.0, 0.95, 0.4, 1.004), new THREE.MeshStandardMaterial({ map: tt, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })));
  }

  if (o.usekh) {
    // usekh broad collar: concentric bead bands (gold, lapis, carnelian, turquoise) on a shallow cone over the shoulders
    const ut = canvasTex('usekh', 512, 64, (g) => {
    const bands = ['#d8ae4a', '#1f3c8f', '#d8ae4a', '#b8442a', '#d8ae4a', '#2aa6a0', '#d8ae4a', '#1f3c8f', '#e8c45a'];
    bands.forEach((col, i) => { const y0 = i * 64 / bands.length; g.fillStyle = col; g.fillRect(0, y0, 512, 64 / bands.length); if (col !== '#d8ae4a' && col !== '#e8c45a') { g.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = 0; x < 512; x += 8) g.fillRect(x + 1, y0 + 1, 5, 64 / bands.length - 2); } });
    for (let x = 0; x < 512; x += 16) { g.fillStyle = '#e8c45a'; g.beginPath(); g.ellipse(x + 8, 60, 5, 4, 0, 0, 6.3); g.fill(); }
    }); ut.colorSpace = THREE.SRGBColorSpace; ut.wrapS = THREE.RepeatWrapping;
    const um = new THREE.MeshPhysicalMaterial({ map: ut, roughness: 0.42, metalness: 0.35, specularIntensity: 0.3, side: THREE.DoubleSide });
    const usekh = M(new THREE.CylinderGeometry(0.056, 0.158, 0.08, 72, 1, true), um); usekh.scale.set(1, 1, 0.82); usekh.position.set(0, shY - hipY - 0.012, 0.012); usekh.rotation.x = 0.12; spine.add(usekh); c.j.usekh = usekh;
    { const uv = usekh.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 6); }
  }
  if (o.ageLines) {
    // soft age lines: forehead, crow's feet, smile lines (low-contrast decal on the head shell)
    const at = canvasTex('agelines', 512, 512, (ag) => { ag.lineCap = 'round';
    const ln = (pts, w, a) => { ag.strokeStyle = `rgba(70,36,22,${a})`; ag.lineWidth = w; ag.beginPath(); ag.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i += 2) ag.quadraticCurveTo(...pts[i], ...pts[i + 1]); ag.stroke(); };
    for (let i = 0; i < 3; i++) ln([[170, 110 + i * 22], [256, 100 + i * 22], [342, 110 + i * 22]], 3, 0.22 - i * 0.04);
    for (const sx of [-1, 1]) { for (let i = 0; i < 3; i++) ln([[256 + sx * 150, 232 + i * 12], [256 + sx * 168, 236 + i * 14], [256 + sx * 182, 226 + i * 20]], 2.2, 0.2);
      ln([[256 + sx * 52, 300], [256 + sx * 74, 350], [256 + sx * 70, 398]], 4, 0.26); }
    }); at.colorSpace = THREE.SRGBColorSpace;
    head.add(new THREE.Mesh(headGeo(R, jaw, 64, Math.PI / 2 - 1.0, 2.0, 0.55, 1.35, 1.003), new THREE.MeshStandardMaterial({ map: at, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })));
  }
  if (o.kohl) c.lids.forEach(l => l.children.forEach(ch => { if (ch.geometry && ch.geometry.type === 'TorusGeometry') { ch.scale.set(1, 1, 1.0); ch.geometry = new THREE.TorusGeometry(ch.geometry.parameters.radius, 0.0042, 8, 32, Math.PI); } else if (ch.geometry && ch.geometry.type === 'CapsuleGeometry') { ch.scale.set(1.2, 1.7, 1); } }));

  // hair
  if (S) {
    // soft centre part, hairline frames the face, long fall down the back
    const line = (az) => { const a = Math.abs(az); return a < 0.85 ? 0.5 - 0.3 * (a / 0.85) ** 2 : a < 1.35 ? 0.2 - 0.8 * ((a - 0.85) / 0.5) : -0.6; };
    const vol = (x, y, z) => 0.025 + 0.02 * Math.max(0, y) + 0.05 * Math.max(0, -z) + 0.03 * Math.abs(x) * Math.max(0, -y);
    head.add(M(hairShell(R, jaw, line, vol), hair));
    // long fall behind the shoulders (rounded slab), slight outward curve
    const fall = M(pbox(o.hairLen ?? 0.46, [[0, 0.24, 0.12], [0.15, 0.27, 0.1], [0.7, 0.25, 0.07], [1, 0.17, 0.045]], 0.45), hair);
    fall.position.set(0, R * 0.2, -R * 0.62); fall.rotation.x = 0.08; head.add(fall); c.j.hairBack = fall;
    // front locks falling over the collarbones
    for (const sx of [-1, 1]) {
      const lock = M(pbox((o.hairLen ?? 0.46) > 0.6 ? 0.42 : 0.34, [[0, 0.06, 0.09], [0.3, 0.065, 0.06], [1, 0.035, 0.035]], 0.5), hair);
      lock.position.set(sx * R * 0.86, -R * 0.1, -R * 0.12); lock.rotation.set(-0.12, 0, sx * 0.06); head.add(lock); c.j['lock' + sx] = lock;
    }
  } else {
    // short tapered cut: higher hairline, fuller on top, faded at the sides and nape
    if (o.hairStyle === 'shaved') {
      // close-shaved scalp: a thin, translucent stubble shadow above the hairline
      const ss = THREE.MathUtils.smoothstep;
      const smask = (x, y, z) => { const az = Math.abs(Math.atan2(x, z)); const line = az < 0.7 ? 0.5 : az < 1.6 ? 0.5 - 0.45 * ((az - 0.7) / 0.9) : 0.05 - 0.35 * Math.min(1, (az - 1.6) / 0.8); return ss(y, line, line + 0.08); };
      const stubble = new THREE.MeshStandardMaterial({ color: o.hair, roughness: 0.9, transparent: true, opacity: 0.32, depthWrite: false });
      const sh = M(maskShell(R, jaw, smask, 0.004), stubble, false); sh.renderOrder = 1; head.add(sh);
    } else if (o.hairStyle === 'yogi') {
      // long flowing grey hair, centre part, falls past the shoulders
      const line = (az) => { const a = Math.abs(az); return a < 0.75 ? 0.56 - 0.24 * (a / 0.75) ** 2 : a < 1.3 ? 0.32 - 0.95 * ((a - 0.75) / 0.55) : -0.75; };
      const vol = (x, y, z) => 0.03 + 0.03 * Math.max(0, y) + 0.06 * Math.max(0, -z) + 0.05 * Math.abs(x) * Math.max(0, -y);
      head.add(M(hairShell(R, jaw, line, vol), hair));
      const back = M(pbox(0.55, [[0, 0.27, 0.12], [0.3, 0.3, 0.09], [1, 0.22, 0.04]], 0.5), hair); back.position.set(0, R * 0.25, -R * 0.62); back.rotation.x = 0.06; head.add(back); c.j.hairBack = back;
      for (const sx of [-1, 1]) { const sd = M(pbox(0.36, [[0, 0.06, 0.12], [0.4, 0.06, 0.08], [1, 0.035, 0.04]], 0.5), hair); sd.position.set(sx * R * 0.9, -R * 0.1, -R * 0.3); sd.rotation.set(-0.1, 0, sx * 0.16); head.add(sd); c.j['lock' + sx] = sd; }
      const knot = M(new THREE.SphereGeometry(R * 0.34, 32, 20), hair); knot.scale.set(1, 0.8, 1); knot.position.set(0, R * 1.12, -R * 0.18); head.add(knot);
    } else if (o.hairStyle === 'topknot') {
      // grey hair combed straight back into a top knot held by a wooden pin
      const line = (az) => { const a = Math.abs(az); return a < 0.75 ? 0.6 - 0.2 * (a / 0.75) ** 2 : a < 1.5 ? 0.4 - 0.5 * ((a - 0.75) / 0.75) : -0.1 - 0.3 * Math.min(1, (a - 1.5) / 0.8); };
      const vol = (x, y, z) => 0.012 + 0.018 * Math.max(0, y) + 0.01 * Math.max(0, -z);
      head.add(M(hairShell(R, jaw, line, vol), hair));
      const knot = M(new THREE.SphereGeometry(R * 0.3, 32, 20), hair); knot.scale.set(1, 0.85, 1); knot.position.set(0, R * 1.08, -R * 0.12); head.add(knot);
      const pin = M(new THREE.CylinderGeometry(0.004, 0.004, R * 0.95, 10), clothMat(0x6a3f22, { rough: 0.5, sheen: 0 })); pin.rotation.z = Math.PI / 2 - 0.15; pin.position.copy(knot.position); head.add(pin);
    } else if (o.hairStyle === 'long') {
      // shoulder-skimming: centre-swept, tucked behind the ears, falls to the neck
      const line = (az) => { const a = Math.abs(az); return a < 0.75 ? 0.52 - 0.22 * (a / 0.75) ** 2 : a < 1.3 ? 0.3 - 0.9 * ((a - 0.75) / 0.55) : -0.7; };
      const vol = (x, y, z) => 0.03 + 0.03 * Math.max(0, y) + 0.06 * Math.max(0, -z) + 0.04 * Math.abs(x) * Math.max(0, -y);
      head.add(M(hairShell(R, jaw, line, vol), hair));
      const back = M(pbox(0.3, [[0, 0.25, 0.1], [0.4, 0.26, 0.075], [1, 0.22, 0.04]], 0.5), hair); back.position.set(0, R * 0.25, -R * 0.62); back.rotation.x = 0.05; head.add(back); c.j.hairBack = back;
      for (const sx of [-1, 1]) { const sd = M(pbox(0.17, [[0, 0.05, 0.12], [1, 0.04, 0.08]], 0.5), hair); sd.position.set(sx * R * 0.86, -R * 0.2, -R * 0.32); sd.rotation.z = sx * 0.12; head.add(sd); }
    } else {
    const line = (az) => { const a = Math.abs(az); return a < 0.7 ? 0.55 - 0.18 * (a / 0.7) ** 2 : a < 1.6 ? 0.37 - 0.42 * ((a - 0.7) / 0.9) : -0.05 - 0.35 * Math.min(1, (a - 1.6) / 0.8); };
    const vol = (x, y, z) => Math.max(0, y) ** 1.5 * 0.06 + 0.12 * Math.max(0, z) * Math.max(0, y - 0.3) * (1 + 0.6 * x) - 0.02 * Math.max(0, -y);
    head.add(M(hairShell(R, jaw, line, vol), hair));
    }
    // swept front quiff
    if (o.beard) {
      const bm = hairMat(o.hair); bm.roughness = 0.8;
      const ss = THREE.MathUtils.smoothstep;
      const bmask = (x, y, z) => {
        if (z < -0.25) return 0;
        const c = Math.cos(Math.min(1, Math.abs(x) / 0.9) * Math.PI / 2);
        const yb = -0.2 - 0.5 * c * c;                                    // beard line: low under the lip, rising along the jaw
        const stache = ss(y, -0.5, -0.46) * (1 - ss(y, -0.4, -0.35)) * (1 - ss(Math.abs(x), 0.36, 0.44));
        if (o.beard === 'goatee') { const g = (1 - ss(Math.abs(x), 0.18, 0.28)) * ss(-0.56 - y, 0.0, 0.08); const st = stache * (1 - ss(Math.abs(x), 0.3, 0.38)); return Math.min(1, g + st) * ss(z, -0.25, 0.0); }
        return Math.min(1, ss(yb - y, 0.0, 0.16) + stache) * ss(z, -0.25, 0.0);
      };
      head.add(M(maskShell(R, jaw, bmask, o.beard === 'light' ? 0.034 : o.beard === 'long' ? 0.06 : o.beard === 'goatee' ? 0.04 : 0.045), bm));
      if (o.beard === 'goatee') { const gb = M(pbox(0.13, [[0, 0.05, 0.028], [0.4, 0.036, 0.02], [1, 0.008, 0.008]], 0.5), bm); gb.position.copy(surf(R, jaw, new THREE.Vector3(0, -0.76, 0.6), 0.96)); gb.rotation.x = 0.18; head.add(gb); c.j.beardLong = gb; }
      if (o.beard === 'long') { const lb = M(pbox(0.3, [[0, 0.2, 0.085], [0.35, 0.16, 0.06], [1, 0.035, 0.025]], 0.45), bm); lb.position.copy(surf(R, jaw, new THREE.Vector3(0, -0.62, 0.72), 0.86)); lb.rotation.x = 0.22; head.add(lb); c.j.beardLong = lb; }
      if (o.beard === 'light') { bm.color.offsetHSL(0, -0.05, 0.04); bm.normalScale.set(0.4, 0.4); }
      // moustache
      // moustache is part of the beard mask
    }
  }

  // arms
  for (const sx of [-1, 1]) {
    const key = sx < 0 ? 'R' : 'L'; // character right is -x (facing +z)
    const sh = new THREE.Group(); sh.position.set(sx * shX, shY - hipY - 0.03, -0.005); spine.add(sh); c.j['sh' + key] = sh;
    const ua = M(S ? taper(0.036, 0.03, 0.25) : tbox(0.1, 0.085, 0.3, 0.1, 0.085, 0.4), top); sh.add(ua);
    const el = new THREE.Group(); el.position.y = S ? -0.25 : -0.28; sh.add(el); c.j['el' + key] = el;
    const fa = M(S ? taper(0.029, 0.022, 0.22) : TG ? tbox(0.088, 0.1, 0.24, 0.088, 0.1, 0.4) : tbox(0.08, 0.062, 0.26, 0.08, 0.06, 0.4), o.sleeve === 'long' ? top : skin); el.add(fa);
    if (TG) { const tc = M(tbox(0.104, 0.106, 0.05, 0.104, 0.106, 0.4), top); tc.position.y = -0.215; el.add(tc); }
    if (o.sleeve !== 'long' && S) { const cuff = M(new THREE.TorusGeometry(0.031, 0.007, 8, 24), top); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.005; el.add(cuff); }
    if (o.sleeve !== 'long' && !S && !DH) { const cuff = M(tbox(0.098, 0.098, 0.05, 0.098, 0.098, 0.4), top); cuff.position.y = 0.03; el.add(cuff); }
    else if (!DH) { const cuff = M(new THREE.TorusGeometry(S ? 0.026 : TG ? 0.06 : 0.031, 0.006, 8, 24), clothMat(o.trim)); cuff.rotation.x = Math.PI / 2; cuff.position.y = -(S ? 0.215 : 0.24); if (TG) cuff.scale.set(1, 1, 1); el.add(cuff); }
    const wr = new THREE.Group(); wr.position.y = S ? -0.23 : -0.26; el.add(wr); c.j['wr' + key] = wr;
    if (o.sleeve === 'long') { const w = M(taper(0.02, 0.022, 0.02), skin); w.position.y = 0.01; wr.add(w); }
    const hand = S ? makeHand(skin, sx, 0.92) : makeBlockHand(skin, sx, 1.05); hand.rotation.y = sx * -1.35; wr.add(hand);
    if (S && sx > 0 && o.bracelet !== false) { const br = M(new THREE.TorusGeometry(0.026, 0.004, 8, 24), gold); br.rotation.x = Math.PI / 2; br.position.y = 0.005; wr.add(br); }
  }
  if (o.veil) {
    // indigo veil with a gold edge: sits back from the hairline (silver centre part shows), falls over the shoulders to mid-back
    const vm = clothMat(o.veil, { sheenColor: 0x9fb4ff }); c.mats.veil = vm;
    const line = (az) => { const a = Math.abs(az); return a < 0.9 ? 0.72 - 0.4 * (a / 0.9) ** 2 : a < 1.45 ? 0.27 - 0.95 * ((a - 0.9) / 0.55) : -0.75; };
    const vol = (x, y, z) => 0.05 + 0.03 * Math.max(0, y) + 0.075 * Math.max(0, -z) + 0.05 * Math.abs(x) * Math.max(0, -y);
    const vs = M(hairShell(R, jaw, line, vol), vm); c.j.head.add(vs);
    const drape = M(pbox(0.5, [[0, 0.3, 0.13], [0.25, 0.34, 0.11], [1, 0.36, 0.05]], 0.45), vm); drape.position.set(0, R * 0.15, -R * 0.75); drape.rotation.x = 0.12; c.j.head.add(drape); c.j.veilBack = drape;
    for (const sx of [-1, 1]) { const side = M(pbox(0.42, [[0, 0.1, 0.07], [0.4, 0.11, 0.05], [1, 0.12, 0.035]], 0.5), vm); side.position.set(sx * R * 0.84, -R * 0.25, -R * 0.5); side.rotation.set(-0.12, sx * -0.5, sx * 0.14); c.j.head.add(side);
      const edge = M(cap(0.004, 0.38), goldMat()); edge.position.set(sx * R * 0.83, -R * 0.25 - 0.2, -R * 0.36); edge.rotation.set(-0.12, 0, sx * 0.14); c.j.head.add(edge); }
    const jewel = M(new THREE.SphereGeometry(0.009, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0x2a4fd0, emissive: 0x1a3aa0, emissiveIntensity: 0.6, roughness: 0.15, clearcoat: 1 })); jewel.position.copy(surf(R, jaw, new THREE.Vector3(0, 0.47, 0.88), 1.0)); jewel.scale.set(0.8, 0.8, 0.45); c.j.head.add(jewel);
    if (c.j.hairBack) c.j.hairBack.visible = false; for (const k of ['lock-1', 'lock1']) if (c.j[k]) c.j[k].scale.set(0.8, 0.85, 0.8);
  }
  if (o.circlet) {
    // thin crystal circlet hugging the hair, high at the brow and lower at the back, a faceted aqua stone at the front (Atlantean initiate)
    const cm = new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.18, metalness: 0.6, clearcoat: 1, emissive: o.circlet, emissiveIntensity: 0.18 });
    const cr = R * (o.circletR ?? 1.03);
    const ring = M(new THREE.TorusGeometry(cr, 0.0032, 8, 96), cm); ring.rotation.x = Math.PI / 2 - 0.36; ring.position.set(0, R * 0.33, -R * 0.07); ring.scale.set(0.87, 1, 1); c.j.head.add(ring); c.j.circlet = ring;
    const gem = M(new THREE.OctahedronGeometry(0.011, 0), new THREE.MeshPhysicalMaterial({ color: o.circlet, emissive: o.circlet, emissiveIntensity: 0.9, roughness: 0.05, transmission: 0.3, clearcoat: 1 }));
    gem.position.set(0, cr + 0.004, 0); gem.rotation.x = -Math.PI / 2; gem.scale.set(0.8, 0.55, 1.25); ring.add(gem); c.j.circletGem = gem;
  }
  // legs
  for (const sx of [-1, 1]) {
    const key = sx < 0 ? 'R' : 'L';
    const hp = new THREE.Group(); hp.position.set(sx * (S ? 0.085 : 0.09), -0.05, 0); hips.add(hp); c.j['hip' + key] = hp;
    const jn = S && (o.outfit === 'shirt' || YG || TC);
    const th = M(S ? (YG || TC) ? taper(0.085, 0.07, 0.38) : taper(jn ? 0.074 : 0.07, jn ? 0.054 : 0.05, 0.38) : tbox(0.15, 0.125, 0.42, 0.16, 0.13, 0.35), S && !jn ? skin : bottom); hp.add(th);
    const kn = new THREE.Group(); kn.position.y = S ? -0.38 : -0.39; hp.add(kn); c.j['kn' + key] = kn;
    const sh = M(S ? (YG || TC) ? taper(0.068, 0.058, 0.38) : taper(jn ? 0.056 : 0.052, jn ? 0.046 : 0.036, 0.38) : DH ? tbox(0.1, 0.075, 0.42, 0.105, 0.08, 0.4) : tbox(0.125, 0.11, 0.42, 0.13, 0.115, 0.35), S && !jn ? skin : DH ? skin : bottom); if (!S) sh.position.y = 0.03; kn.add(sh);
    if (YG || TC) { const ga = M(new THREE.TorusGeometry(0.05, 0.012, 8, 32), bottom); ga.rotation.x = Math.PI / 2; ga.position.y = -0.37; kn.add(ga); }
    if (TG) { const ga = M(tbox(0.11, 0.1, 0.05, 0.115, 0.105, 0.45), bottom); ga.position.y = -0.37; kn.add(ga); }
    if (DH) { const cuffD = M(tbox(0.128, 0.12, 0.25, 0.133, 0.125, 0.4), bottom); cuffD.position.y = 0.03; kn.add(cuffD); }
    const an = new THREE.Group(); an.position.y = S ? -0.4 : -0.42; kn.add(an); c.j['an' + key] = an;
    if (S) {
      const foot = M(new THREE.SphereGeometry(1, 32, 20), YG ? skin : shoe); foot.scale.set(0.04, YG ? 0.028 : 0.032, 0.11); foot.position.set(0, YG ? -0.045 : -0.03, 0.05); an.add(foot);
      const sole = M(new THREE.CylinderGeometry(1, 1, 1, 32), clothMat(TC ? 0xe9e4d8 : 0x2a211a, { rough: 0.9 })); sole.scale.set(0.04, 0.012, 0.11); sole.position.set(0, -0.06, 0.05); if (!YG) an.add(sole);
    } else {
      const foot = M(DH ? pbox(0.06, [[0, 0.07, 0.2], [1, 0.09, 0.24]], 0.45) : pbox(0.085, [[0, 0.1, 0.24], [1, 0.115, 0.28]], 0.4), DH ? skin : shoe); foot.position.set(0, DH ? 0.035 : 0.06, 0.05); an.add(foot);
      const sole = M(tbox(0.12, 0.12, 0.028, 0.29, 0.29, 0.4), clothMat(TG ? 0xe9e4d8 : 0x2a211a, { rough: 0.9, sheen: 0, rim: 0.05 })); sole.position.set(0, TG ? -0.022 : -0.032, 0.05); if (!DH) an.add(sole);
    }
    if (S) { const strap = M(new THREE.TorusGeometry(0.036, 0.005, 8, 24), gold); strap.rotation.x = Math.PI / 2; strap.position.y = -0.005; an.add(strap); }
  }

  // aura + chakra layer (off by default)
  c.aura = makeAura(S ? 1.72 : 1.82); c.root.add(c.aura);
  c.chakras = makeChakras(hipY, shY, R, head); c.root.add(c.chakras.group);

  c.root.traverse(m => { if (m.isMesh) m.frustumCulled = false; });
  c.expr = 'neutral'; c.mouth = 0; c.blink = 0;
  setFace(c, 'neutral', 0, 0);
  pose(c, 'idle');
  return c;
}

// ---------- aura / chakras ----------
function makeAura(h) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
    uniforms: { cA: { value: new THREE.Color(0x7fe9f2) }, cB: { value: new THREE.Color(0xf2d68a) }, k: { value: 0 }, t: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vY = position.y; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 cA; uniform vec3 cB; uniform float k; uniform float t; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(1.0-abs(dot(vN,vV)),2.2); float w = 0.85+0.15*sin(vY*9.0 - t*2.0); vec3 col = mix(cB,cA,smoothstep(0.2,1.6,vY)); gl_FragColor = vec4(col*f*w*k, 1.0); }',
  });
  const g = new THREE.SphereGeometry(1, 48, 32); g.scale(0.55, h * 0.62, 0.4);
  const m = new THREE.Mesh(g, mat); m.position.y = h * 0.52; m.renderOrder = 10; m.visible = false; return m;
}
function makeChakras(hipY, shY, R, head) {
  const cols = [0xff3b3b, 0xff8a2b, 0xffd23b, 0x4dff8a, 0x3bc7ff, 0x5b5bff, 0xc77dff];
  const ys = [hipY - 0.05, hipY + 0.06, hipY + 0.22, shY - 0.12, shY + 0.07, 0, 0];
  const g = new THREE.Group(); const list = [];
  cols.forEach((col, i) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.022, 20, 14), new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); halo.scale.set(0.16, 0.16, 1); s.add(halo);
    s.renderOrder = 20; halo.renderOrder = 21;
    if (i < 5) { s.position.set(0, ys[i], 0.16); g.add(s); }
    else if (i === 5) { s.position.set(0, R * 0.25, R * 1.0); head.add(s); }
    else { s.position.set(0, R * 1.25, 0); head.add(s); }
    list.push(s);
  });
  return { group: g, list, set(on) { list.forEach(s => s.visible = on); } };
}
let _glow;
export function glowTex() {
  if (_glow) return _glow;
  // radial gradient: alpha 1 at the centre, 0.45 at 25%, 0 at the edge
  _glow = pixelTex(128, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const r = Math.min(1, Math.hypot(x + 0.5 - 64, y + 0.5 - 64) / 64); const a = r < 0.25 ? 1 - 0.55 * (r / 0.25) : 0.45 * (1 - (r - 0.25) / 0.75); const i = (y * 128 + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a * 255; } });
  return _glow;
}
export function setAura(c, k, t = 0) { c.auraBase = k; c.aura.visible = k > 0; c.aura.material.uniforms.k.value = k; c.aura.material.uniforms.t.value = t; }

// ---------- face control ----------
export function setFace(c, expr, mouth = 0, blink = 0, look = [0, 0]) {
  c.expr = expr;
  c.mouthMat.map = mouthTex(c.mouthFull, mouth, expr, c.lip);
  const base = expr === 'serene' ? 1 : expr === 'wonder' ? -0.25 : expr === 'smile' ? 0.15 : 0;
  const close = Math.min(1, Math.max(blink, base));
  // lid rotation: open ≈ -1.05 rad (lid covers top ~third), closed ≈ +0.35
  c.lids.forEach(l => { l.rotation.x = THREE.MathUtils.lerp(c.o.lidOpen ?? -0.36, 0.5, close); });
  c.eyes.forEach(e => { e.rotation.y = look[0] * 0.5; e.rotation.x = -look[1] * 0.4; });
  const by = expr === 'wonder' ? 0.012 : expr === 'concern' ? 0.004 : expr === 'serene' ? -0.002 : 0.0;
  const tilt = expr === 'concern' ? 0.25 : expr === 'wonder' ? -0.05 : 0;
  c.brows.forEach((b, i) => { const sx = i ? 1 : -1; b.position.y = b.userData.y0 ?? (b.userData.y0 = b.position.y); b.position.y = b.userData.y0 + by; b.rotation.z = sx * -tilt; });
}

// ---------- poses ----------
const P = {
  idle: { shR: [0.05, 0, -0.12], shL: [0.05, 0, 0.12], elR: [-0.25, 0, 0], elL: [-0.25, 0, 0], wrR: [0, 0, 0], wrL: [0, 0, 0] },
  apose: { shR: [0, 0, -0.42], shL: [0, 0, 0.42], elR: [-0.12, 0, 0], elL: [-0.12, 0, 0] },
  present: { shR: [-0.55, -0.2, -0.38], shL: [0.05, 0, 0.14], elR: [-1.05, 0.3, 0], elL: [-0.3, 0, 0], wrR: [0, -0.9, 0.2], head: [0.02, -0.12, 0] },
  open: { shR: [-0.5, 0, -0.55], shL: [-0.5, 0, 0.55], elR: [-0.9, 0.4, 0], elL: [-0.9, -0.4, 0], wrR: [0.2, -1.1, 0.1], wrL: [0.2, 1.1, -0.1], head: [-0.06, 0, 0] },
  meditate: { shR: [-0.25, 0, -0.18], shL: [-0.25, 0, 0.18], elR: [-1.25, 0.6, 0], elL: [-1.25, -0.6, 0], wrR: [0, -1.4, 0], wrL: [0, 1.4, 0], head: [0.08, 0, 0] },
};
export function pose(c, name, w = 1) {
  const p = P[name] || P.idle;
  for (const k of ['shR', 'shL', 'elR', 'elL', 'wrR', 'wrL']) { const r = p[k] || [0, 0, 0]; c.j[k].rotation.set(r[0] * w, r[1] * w, r[2] * w); }
  const h = p.head || [0, 0, 0]; c.j.head.rotation.set(h[0], h[1], h[2]);
  c.j.spine.rotation.set(0, 0, 0);
  for (const k of ['hipR', 'hipL', 'knR', 'knL']) c.j[k].rotation.set(0, 0, 0);
  if (name === 'idle' || name === 'present') { c.j.hipR.rotation.z = -0.02; c.j.hipL.rotation.z = 0.05; c.j.knL.rotation.x = 0.08; c.j.hipL.rotation.x = -0.04; c.j.hips.rotation.z = 0.015; c.j.spine.rotation.z = -0.02; }
  if (name === 'apose') { c.j.hipR.rotation.z = -0.05; c.j.hipL.rotation.z = 0.05; }
  c.j.hips.userData.y0 ??= c.j.hips.position.y; c.j.hips.position.y = c.j.hips.userData.y0; if (name !== 'idle' && name !== 'present') c.j.hips.rotation.set(0, 0, 0);
  for (const k of ['anR', 'anL']) c.j[k].rotation.set(0, 0, 0);
  if (c.j.pleat) c.j.pleat.visible = true;
  if (name === 'qigong') {
    // zhan zhuang: knees softly bent, arms rounded at chest height as if hugging a ball; c.qOpen (0..1) opens the ball on the inhale
    const o = c.qOpen ?? 0;
    c.j.hips.position.y = c.j.hips.userData.y0 - 0.05;
    for (const [k, sx] of [['R', -1], ['L', 1]]) { c.j['hip' + k].rotation.set(-0.3, 0, sx * 0.07); c.j['kn' + k].rotation.x = 0.55; c.j['an' + k].rotation.x = -0.25; }
    const down = new THREE.Vector3(0, -1, 0), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), v = new THREE.Vector3();
    const aim = (j, dir, parentQ) => { q.setFromUnitVectors(down, v.copy(dir).normalize()); if (parentQ) { qi.copy(parentQ).invert(); j.quaternion.copy(qi.multiply(q)); } else j.quaternion.copy(q); return q.clone(); };
    for (const [k, sx] of [['R', -1], ['L', 1]]) {
      const sq = aim(c.j['sh' + k], new THREE.Vector3(sx * (0.55 + 0.15 * o), -0.55, 0.6));
      aim(c.j['el' + k], new THREE.Vector3(-sx * (0.32 - 0.3 * o), 0.1, 0.94), sq);
      c.j['wr' + k].rotation.set(0, sx * (1.3 - 0.3 * o), 0);
    }
    c.j.head.rotation.set(0.05, 0, 0);
  }
  if (name === 'standing') {
    // Tadasana: tall, feet hip-width, arms long by the sides, palms forward
    c.j.hipR.rotation.z = -0.03; c.j.hipL.rotation.z = 0.03;
    c.j.shR.rotation.set(0, 0, -0.12); c.j.shL.rotation.set(0, 0, 0.12);
    c.j.elR.rotation.set(-0.08, 0, 0); c.j.elL.rotation.set(-0.08, 0, 0);
    c.j.wrR.rotation.set(0, -0.5, 0); c.j.wrL.rotation.set(0, 0.5, 0);
    c.j.head.rotation.set(0, 0, 0);
  }
  if (name === 'walking') {
    // Slow mindful walk, driven by c.walkPhase (radians; one step per half turn).
    // Legs swing from the hips, the swinging knee bends, the arms swing softly against the legs,
    // and the hips dip a little as the weight passes from foot to foot.
    const ph = c.walkPhase ?? 0, sn = Math.sin(ph), cs = Math.cos(ph), A = c.walkStride ?? 0.3;
    for (const [k, sg] of [['R', 1], ['L', -1]]) {
      const s1 = sg * sn, c1 = sg * cs;
      c.j['hip' + k].rotation.set(-A * s1, 0, k === 'R' ? -0.03 : 0.03);
      c.j['kn' + k].rotation.x = 0.06 + 0.5 * Math.pow(Math.max(0, c1), 1.6);
      c.j['an' + k].rotation.x = -0.15 * s1 + 0.25 * Math.max(0, c1);
    }
    c.j.hips.position.y = c.j.hips.userData.y0 - 0.014 * sn * sn - 0.01;
    c.j.hips.rotation.set(0, 0.07 * sn, 0.02 * cs);
    c.j.spine.rotation.set(0.03, -0.06 * sn, -0.015 * cs);
    c.j.shR.rotation.set(0.22 * sn, 0, -0.1); c.j.shL.rotation.set(-0.22 * sn, 0, 0.1);
    c.j.elR.rotation.set(-0.2 - 0.12 * Math.max(0, -sn), 0, 0); c.j.elL.rotation.set(-0.2 - 0.12 * Math.max(0, sn), 0, 0);
    c.j.wrR.rotation.set(0, -0.2, 0); c.j.wrL.rotation.set(0, 0.2, 0);
    c.j.head.rotation.set(0.12, 0, 0);
  }
  if (name === 'chair' || name === 'seiza' || name === 'sukhasana' || name === 'savasana' || name === 'anjali' || name === 'dhyana') {
    if (c.j.pleat) c.j.pleat.visible = false;
    const down = new THREE.Vector3(0, -1, 0), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), v = new THREE.Vector3();
    const aim = (j, dir, parentQ) => { q.setFromUnitVectors(down, v.copy(dir).normalize()); if (parentQ) { qi.copy(parentQ).invert(); j.quaternion.copy(qi.multiply(q)); } else j.quaternion.copy(q); return q.clone(); };
    const handsOnThighs = (drop) => {
      for (const [k, sx] of [['R', -1], ['L', 1]]) {
        const sq = aim(c.j['sh' + k], new THREE.Vector3(sx * 0.1, -0.95, 0.22));
        aim(c.j['el' + k], new THREE.Vector3(sx * 0.04, -drop, 0.85), sq);
        c.j['wr' + k].rotation.set(-0.2, sx * 0.5, 0);
      }
    };
    if (name === 'chair') {
      // Upright on the front half of a chair: thighs level, shins straight down, feet flat
      c.j.hips.position.y = 0.5;
      for (const [k, sx] of [['R', -1], ['L', 1]]) {
        const hq = aim(c.j['hip' + k], new THREE.Vector3(sx * 0.12, -0.04, 1));
        aim(c.j['kn' + k], new THREE.Vector3(sx * 0.02, -1, 0.02), hq);
        c.j['an' + k].rotation.set(0, 0, 0);
      }
      handsOnThighs(0.5);
    }
    if (name === 'seiza') {
      // Kneeling, sitting back on a cushion between the heels: shins on the floor, tops of the feet down
      c.j.hips.position.y = 0.38;
      for (const [k, sx] of [['R', -1], ['L', 1]]) {
        const hq = aim(c.j['hip' + k], new THREE.Vector3(sx * 0.1, -0.55, 1));
        aim(c.j['kn' + k], new THREE.Vector3(sx * 0.02, -0.12, -1), hq);
        c.j['an' + k].rotation.set(1.1, 0, 0);
      }
      handsOnThighs(0.75);
    }
    if (name === 'sukhasana' || name === 'anjali' || name === 'dhyana') {
      // Easy cross-legged on a cushion: hips a little higher than the knees, shins loosely crossed
      c.j.hips.position.y = 0.3;
      for (const [k, sx] of [['R', -1], ['L', 1]]) {
        const hq = aim(c.j['hip' + k], new THREE.Vector3(sx * 0.7, -0.2, 0.68));
        aim(c.j['kn' + k], new THREE.Vector3(-sx * 0.9, k === 'L' ? -0.02 : -0.1, 0.35), hq);
        c.j['an' + k].rotation.set(-0.8, 0, sx * 0.3);
        const sq = aim(c.j['sh' + k], new THREE.Vector3(sx * 0.22, -0.85, 0.4));
        aim(c.j['el' + k], new THREE.Vector3(sx * 0.2, -0.45, 0.85), sq);
        c.j['wr' + k].rotation.set(-0.3, sx * 0.6, sx * -0.2);
      }
      c.j.head.rotation.set(0.04, 0, 0);
      const A = c.armTune ?? {};
      const W = Math.abs(c.j.shL.position.x) / 0.25; // narrower shoulders reach the midline sooner
      if (name === 'anjali') {
        // Anjali mudra: palms pressed together in front of the heart, elbows soft and wide
        for (const [k, sx] of [['R', -1], ['L', 1]]) {
          const sq = aim(c.j['sh' + k], new THREE.Vector3(sx * (A.s0 ?? 0.05), A.s1 ?? -0.75, A.s2 ?? 0.62));
          aim(c.j['el' + k], new THREE.Vector3(-sx * (A.e0 ?? 0.62) * W, A.e1 ?? 0.5, A.e2 ?? 0), sq);
          c.j['wr' + k].rotation.set(A.w0 ?? 0, sx * (A.w1 ?? 1.4), sx * (A.w2 ?? 0.7));
        }
      }
      if (name === 'dhyana') {
        // Dhyana mudra: hands resting in the lap, right hand on the left, palms up, thumbs touching
        for (const [k, sx] of [['R', -1], ['L', 1]]) {
          const sq = aim(c.j['sh' + k], new THREE.Vector3(sx * (A.s0 ?? 0.12), A.s1 ?? -1, A.s2 ?? 0.1));
          aim(c.j['el' + k], new THREE.Vector3(-sx * (A.e0 ?? 0.68) * W, A.e1 ?? -0.55, A.e2 ?? 0.6), sq);
          c.j['wr' + k].rotation.set(A.w0 ?? 0, sx * (A.w1 ?? 1.4), sx * (A.w2 ?? 0));
        }
      }
    }
    if (name === 'savasana') {
      // Lying on the back, head to the left of the screen, arms a little away from the body, palms up
      c.j.hips.position.y = 0.12;
      const qx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
      const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
      c.j.hips.quaternion.copy(qy.multiply(qx));
      c.j.hipR.rotation.set(0, 0, -0.08); c.j.hipL.rotation.set(0, 0, 0.08);
      c.j.anR.rotation.set(0, 0, -0.3); c.j.anL.rotation.set(0, 0, 0.3);
      c.j.shR.rotation.set(0, 0, -0.35); c.j.shL.rotation.set(0, 0, 0.35);
      c.j.elR.rotation.set(0, 0, 0); c.j.elL.rotation.set(0, 0, 0);
      c.j.wrR.rotation.set(0, -1.6, 0); c.j.wrL.rotation.set(0, 1.6, 0);
      c.j.head.rotation.set(0, 0, 0);
    }
  }
  if (name === 'lotus' || name === 'nadi' || name === 'bellows') {
    if (c.j.pleat) c.j.pleat.visible = false; // dhoti front pleats would hang through the crossed legs
    // seated padmasana: hips on the floor, thighs out and forward, shins crossed, hands resting on the knees in jnana mudra
    c.j.hips.position.y = 0.2;
    const down = new THREE.Vector3(0, -1, 0), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), v = new THREE.Vector3();
    const aim = (j, dir, parentQ) => { q.setFromUnitVectors(down, v.copy(dir).normalize()); if (parentQ) { qi.copy(parentQ).invert(); j.quaternion.copy(qi.multiply(q)); } else j.quaternion.copy(q); return q.clone(); };
    for (const [k, sx] of [['R', -1], ['L', 1]]) {
      const hq = aim(c.j['hip' + k], new THREE.Vector3(sx * 0.62, -0.06, 0.78));
      aim(c.j['kn' + k], new THREE.Vector3(-sx * 0.95, k === 'L' ? 0.16 : 0.05, -0.28), hq);
      c.j['an' + k].rotation.set(-1.1, 0, sx * 0.4);
      const sq = aim(c.j['sh' + k], new THREE.Vector3(sx * 0.18, -0.85, 0.42));
      aim(c.j['el' + k], new THREE.Vector3(sx * 0.12, -0.55, 0.8), sq);
      c.j['wr' + k].rotation.set(-0.3, sx * 0.6, sx * -0.2);
    }
    c.j.head.rotation.set(0.04, 0, 0);
    if (name === 'bellows') {
      // Bhastrika with arms: c.pump 0 = fists at the shoulders, elbows down; 1 = arms straight up
      const u = c.pump ?? 0;
      for (const [k, sx] of [['R', -1], ['L', 1]]) {
        const sd = new THREE.Vector3(sx * 0.42, -0.8, 0.28).lerp(new THREE.Vector3(sx * 0.14, 1, 0.06), u);
        const ed = new THREE.Vector3(-sx * 0.08, 0.92, 0.32).lerp(new THREE.Vector3(sx * 0.1, 1, 0.04), u);
        const sq = aim(c.j['sh' + k], sd);
        aim(c.j['el' + k], ed, sq);
        c.j['wr' + k].rotation.set(0, sx * 1.4, 0);
      }
      c.j.head.rotation.set(0.02 - 0.08 * u, 0, 0);
    }
    if (name === 'nadi') {
      // right hand to the nose (Vishnu mudra) for alternate-nostril breathing; left hand stays on the knee
      const sq = aim(c.j.shR, new THREE.Vector3(0.1, -0.6, 0.8));
      aim(c.j.elR, new THREE.Vector3(0.4, 0.92, 0.05), sq);
      // c.nadiSide: -1 breathing through the left nostril (thumb closes the right), +1 the right (ring finger closes the left)
      const side = c.nadiSide ?? 0;
      c.j.wrR.rotation.set(0, -1.2, 0.22 * side);
      c.j.head.rotation.set(0.04, 0, -0.04 * side);
    }
  }
}
// Breathing cycle. rate = breaths per minute, depth 0..2 (1 = calm visible breath, 2 = big release breath).
// Returns the inhale amount b (0 exhaled .. 1 full) so voiceover, aura and environment can sync to it.
// Call after pose(). For a scripted breath, pass b directly via opts.b.
export function breathe(c, t, opts = {}) {
  const rate = opts.rate ?? 12, depth = opts.depth ?? 1;
  const ph = (t * rate / 60) % 1;
  // natural shape: quicker inhale (40%), slower exhale (60%)
  const b = opts.b ?? (ph < 0.4 ? 0.5 - 0.5 * Math.cos(Math.PI * ph / 0.4) : 0.5 + 0.5 * Math.cos(Math.PI * (ph - 0.4) / 0.6));
  const k = b * depth;
  for (const m of c.breathParts) { m.userData.s0 ??= m.scale.clone(); m.scale.set(m.userData.s0.x * (1 + 0.025 * k), m.userData.s0.y * (1 + 0.012 * k), m.userData.s0.z * (1 + 0.07 * k)); }
  for (const key of ['shR', 'shL']) { const j = c.j[key]; j.userData.y0 ??= j.position.y; j.position.y = j.userData.y0 + 0.016 * k; j.rotation.z += (key === 'shR' ? 1 : -1) * 0.03 * k; }
  c.j.neck.userData.y0 ??= c.j.neck.position.y; c.j.neck.position.y = c.j.neck.userData.y0 + 0.01 * k;
  c.j.head.rotation.x -= 0.035 * k;
  c.j.medallion.userData.z0 ??= c.j.medallion.position.z; c.j.medallion.position.z = c.j.medallion.userData.z0 + 0.008 * k;
  if (c.aura.visible) { const u = c.aura.material.uniforms; u.k.value = (c.auraBase ?? 0.7) * (0.75 + 0.45 * b); c.aura.scale.setScalar(1 + 0.04 * k); }
  c.breath = b; return b;
}
