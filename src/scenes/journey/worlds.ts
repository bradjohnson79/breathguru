import * as THREE from 'three';

// The seven worlds the gurus float through during a session: a sunrise temple,
// golden fields, snow mountains, a twilight forest, a moonlit river, the
// astral plane and a crystal cave. Everything is procedural low-poly geometry (no model or image
// files), laid out side by side along x. The session scene slides this strip
// past the camera, so the background flows continuously from one world to the
// next while the gurus stay in front.

export const WORLD_SPACING = 40;

export interface WorldLook {
  name: string;
  skyTop: string;
  skyHorizon: string;
  skyBottom: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  /** 0 day .. 1 night: how bright the stars are. */
  night: number;
  key: string; // key light colour
  keyIntensity: number;
  ambient: number;
}

export const WORLDS: WorldLook[] = [
  { name: 'Sunrise Temple', skyTop: '#3b2a63', skyHorizon: '#ffb37a', skyBottom: '#5a3640', fog: '#c98a7a', fogNear: 20, fogFar: 95, night: 0.25, key: '#ffd2a1', keyIntensity: 2.2, ambient: 0.6 },
  { name: 'Golden Fields', skyTop: '#2f6fb0', skyHorizon: '#ffe0a3', skyBottom: '#7a8a4a', fog: '#e8d6a8', fogNear: 16, fogFar: 70, night: 0, key: '#fff0d0', keyIntensity: 2.4, ambient: 0.75 },
  { name: 'Snow Mountains', skyTop: '#1d4f8f', skyHorizon: '#cfe6ff', skyBottom: '#6c7f99', fog: '#bcd3ec', fogNear: 18, fogFar: 85, night: 0.05, key: '#eaf4ff', keyIntensity: 2.3, ambient: 0.7 },
  { name: 'Twilight Forest', skyTop: '#101c33', skyHorizon: '#4f6f6a', skyBottom: '#14221c', fog: '#2a3f3a', fogNear: 8, fogFar: 45, night: 0.6, key: '#cfe8d0', keyIntensity: 1.5, ambient: 0.5 },
  { name: 'Moonlit River', skyTop: '#0a1430', skyHorizon: '#2f5d7a', skyBottom: '#0b1a24', fog: '#1c3a4c', fogNear: 12, fogFar: 60, night: 0.9, key: '#bcd6ff', keyIntensity: 1.5, ambient: 0.45 },
  { name: 'Astral Plane', skyTop: '#090418', skyHorizon: '#5b2a8a', skyBottom: '#120626', fog: '#2a1446', fogNear: 14, fogFar: 70, night: 1, key: '#e0d0ff', keyIntensity: 1.6, ambient: 0.55 },
  { name: 'Crystal Cave', skyTop: '#04030b', skyHorizon: '#140c30', skyBottom: '#05040c', fog: '#0d0820', fogNear: 9, fogFar: 46, night: 0.4, key: '#a8dcff', keyIntensity: 1.1, ambient: 0.4 },
];

/** Deterministic pseudo-random in [0, 1). */
export function rand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Which world (fractional) a strip x position belongs to. */
const worldAt = (x: number) => Math.min(WORLDS.length - 1, Math.max(0, x / WORLD_SPACING));

// Ground palettes per world: near colour, far colour.
const GROUND: [string, string][] = [
  ['#b89a78', '#7c5a4a'], // temple sandstone
  ['#9bb84a', '#d6b54a'], // fields green into gold
  ['#7d8c6a', '#e8eef5'], // mountains: alpine grass into snow
  ['#2c4a2a', '#1d3324'], // forest floor
  ['#2f4a3a', '#24382e'], // river banks
  ['#2a1850', '#4a2a7a'], // astral
  ['#2b2546', '#1a1530'], // cave floor
];

function groundHeight(x: number, z: number) {
  const w = worldAt(x);
  const near = smooth(-2, -12, z); // 0 near the gurus, 1 far back
  const n = Math.sin(x * 0.21 + z * 0.13) * 0.5 + Math.sin(x * 0.07 - z * 0.31) * 0.6 + Math.sin(x * 0.53 + z * 0.41) * 0.15;
  let h = -0.45 + 0.08 * n;
  const wf = (k: number) => Math.max(0, 1 - Math.abs(w - k) * 1.25); // weight of world k at this x
  h += wf(1) * near * (0.6 + 0.9 * n); // rolling hills
  h += wf(2) * near * (1.2 + 1.6 * n) + wf(2) * smooth(-14, -40, z) * 6; // rising toward the peaks
  h += wf(3) * near * 0.3 * n;
  h -= wf(4) * near * 0.2; // river world stays low
  h += wf(5) * near * (0.4 * n);
  h += wf(6) * near * (0.25 * n);
  return h;
}

function makeGround() {
  const len = WORLD_SPACING * (WORLDS.length - 1) + 90;
  const geo = new THREE.PlaneGeometry(len, 80, 300, 70);
  geo.rotateX(-Math.PI / 2);
  geo.translate(len / 2 - 45, 0, -32);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const a = new THREE.Color();
  const b = new THREE.Color();
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, groundHeight(x, z));
    const w = worldAt(x);
    const i0 = Math.floor(w);
    const i1 = Math.min(WORLDS.length - 1, i0 + 1);
    const f = smooth(0.35, 0.65, w - i0);
    const far = smooth(-4, -30, z);
    a.set(GROUND[i0][0]).lerp(b.set(GROUND[i0][1]), far);
    c.set(GROUND[i1][0]).lerp(b.set(GROUND[i1][1]), far);
    a.lerp(c, f);
    const jitter = 0.92 + 0.16 * rand(i * 0.37);
    colors.set([a.r * jitter, a.g * jitter, a.b * jitter], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  return m;
}

/** Instanced mesh helper. */
function scatter(geo: THREE.BufferGeometry, mat: THREE.Material, count: number, place: (i: number, m: THREE.Object3D) => boolean | void) {
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const o = new THREE.Object3D();
  let n = 0;
  for (let i = 0; i < count; i++) {
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
    if (place(i, o) === false) continue;
    if (o.position.z > -0.8 && o.position.z < 1.1 && o.position.y < 1.2) continue; // the walking path stays clear
    o.updateMatrix();
    mesh.setMatrixAt(n++, o.matrix);
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}


// ---------------------------------------------------------------- sparkle and glow

const SPARK_VERT = `
attribute float aPhase;
attribute float aSize;
uniform float uTime;
uniform float uScale;
uniform float uSpeed;
uniform vec3 uDrift;
varying float vTw;
void main() {
  vec3 p = position + uDrift * vec3(sin(uTime * 0.31 + aPhase * 6.283), sin(uTime * 0.23 + aPhase * 12.1), cos(uTime * 0.27 + aPhase * 9.7));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float tw = 0.5 + 0.5 * sin(uTime * uSpeed * (0.6 + aPhase) + aPhase * 40.0);
  vTw = 0.25 + 0.75 * tw * tw * tw;
  gl_PointSize = aSize * uScale * (0.6 + 0.4 * vTw) / max(0.5, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const SPARK_FRAG = `
uniform vec3 uColor;
uniform float uStar;
varying float vTw;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q) * 2.0;
  float core = pow(max(0.0, 1.0 - d), 2.2);
  float rays = (max(0.0, 1.0 - abs(q.x) * 16.0) + max(0.0, 1.0 - abs(q.y) * 16.0)) * max(0.0, 1.0 - d) * uStar;
  float a = (core + rays * vTw) * vTw;
  gl_FragColor = vec4(uColor * a, a);
}`;

/**
 * Twinkling glints: soft points with a little star cross that shimmer on their own
 * and drift by `drift` units. The scene advances uTime (userData.twinkle).
 */
export function sparkles(count: number, color: string, size: number, place: (i: number, v: THREE.Vector3) => boolean | void, opts: { speed?: number; drift?: [number, number, number]; star?: number } = {}) {
  const pos: number[] = [];
  const phase: number[] = [];
  const sizes: number[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.set(0, 0, 0);
    if (place(i, v) === false) continue;
    pos.push(v.x, v.y, v.z);
    phase.push(rand(i * 1.37 + count));
    sizes.push(size * (0.6 + 0.8 * rand(i * 2.11 + 5)));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1));
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: SPARK_VERT,
    fragmentShader: SPARK_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uScale: { value: 420 },
      uSpeed: { value: opts.speed ?? 1.2 },
      uDrift: { value: new THREE.Vector3(...(opts.drift ?? [0, 0, 0])) },
      uColor: { value: new THREE.Color(color) },
      uStar: { value: opts.star ?? 0.8 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.userData.twinkle = true;
  return pts;
}

let glowTex: THREE.DataTexture | null = null;
/** Soft radial glow, generated in code. */
export function glowTexture() {
  if (glowTex) return glowTex;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size - 0.5;
      const dy = (y + 0.5) / size - 0.5;
      const d = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 2);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(Math.pow(1 - d, 2.6) * 255);
    }
  }
  glowTex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  glowTex.magFilter = THREE.LinearFilter;
  glowTex.minFilter = THREE.LinearFilter;
  glowTex.needsUpdate = true;
  return glowTex;
}

/** A soft halo that breathes slowly (userData.pulse). */
function glow(color: string, x: number, y: number, z: number, scale: number, opacity = 0.6) {
  const m = new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const sp = new THREE.Sprite(m);
  sp.position.set(x, y, z);
  sp.scale.setScalar(scale);
  sp.userData.pulse = opacity;
  return sp;
}

const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });

// ---------------------------------------------------------------- worlds

function temple(x0: number) {
  const g = new THREE.Group();
  const stone = std('#d9b48c');
  const dark = std('#a07a5c');
  const gold = std('#e8b84a', { metalness: 0.6, roughness: 0.35, emissive: '#6a4410', emissiveIntensity: 0.4 });
  // Stone floor under the gurus and a path back to the stupa
  const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 30), dark);
  floor.position.set(x0, -0.5, -12);
  g.add(floor);
  // Two colonnades receding into the distance
  const pillarGeo = new THREE.CylinderGeometry(0.32, 0.38, 5, 10);
  g.add(scatter(pillarGeo, stone, 16, (i, o) => {
    const side = i % 2 ? 1 : -1;
    const k = Math.floor(i / 2);
    o.position.set(x0 + side * 3.2, 2.0, -5 - k * 3.4);
  }));
  const capGeo = new THREE.BoxGeometry(1, 0.3, 1);
  g.add(scatter(capGeo, gold, 16, (i, o) => {
    const side = i % 2 ? 1 : -1;
    const k = Math.floor(i / 2);
    o.position.set(x0 + side * 3.2, 4.6, -5 - k * 3.4);
  }));
  // Beams on top
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 25), stone);
    beam.position.set(x0 + side * 3.2, 4.95, -16.9);
    g.add(beam);
  }
  // The stupa: tiered base, white dome, gold spire
  const st = new THREE.Group();
  st.position.set(x0, -0.4, -30);
  st.scale.setScalar(1.5);
  const tiers = [8, 6.4, 5];
  tiers.forEach((w, i) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, 1, w), i % 2 ? dark : stone);
    t.position.y = 0.5 + i;
    st.add(t);
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), std('#f4ebe0'));
  dome.position.y = 3;
  st.add(dome);
  const harmika = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.2), gold);
  harmika.position.y = 6;
  st.add(harmika);
  for (let i = 0; i < 9; i++) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.6 - i * 0.055, 0.62 - i * 0.055, 0.22, 16), gold);
    ring.position.y = 6.6 + i * 0.3;
    st.add(ring);
  }
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), gold);
  tip.position.y = 9.5;
  st.add(tip);
  g.add(st);
  // Lamps along the path (emissive, no extra lights)
  const lampMat = new THREE.MeshBasicMaterial({ color: '#ffcf7a' });
  g.add(scatter(new THREE.SphereGeometry(0.12, 8, 6), lampMat, 14, (i, o) => {
    const side = i % 2 ? 1 : -1;
    o.position.set(x0 + side * 2.2, -0.25, -4 - Math.floor(i / 2) * 3.4);
  }));
  // Distant hills
  g.add(scatter(new THREE.ConeGeometry(1, 1, 7), std('#8a5a6a'), 10, (i, o) => {
    o.position.set(x0 - 30 + i * 6.5 + rand(i) * 3, -0.5, -48 - rand(i + 1) * 6);
    o.scale.set(6 + rand(i + 2) * 5, 4 + rand(i + 3) * 6, 5);
  }));
  return g;
}

function fields(x0: number) {
  const g = new THREE.Group();
  const flowerCols = ['#ffd84a', '#ff8fb0', '#ffffff', '#c58bff', '#ff9a3c'];
  flowerCols.forEach((col, ci) => {
    g.add(scatter(new THREE.IcosahedronGeometry(0.09, 0), std(col, { emissive: col, emissiveIntensity: 0.15 }), 160, (i, o) => {
      const s = ci * 1000 + i;
      const x = x0 - 18 + rand(s) * 36;
      const z = 2 - rand(s + 0.5) * 26;
      if (Math.abs(x - x0) < 2.4 && z > -2) return false; // keep the guru spot clear
      o.position.set(x, groundHeight(x, z) + 0.12, z);
    }));
  });
  // Grass tufts
  g.add(scatter(new THREE.ConeGeometry(0.06, 0.4, 4), std('#6f9a35'), 500, (i, o) => {
    const x = x0 - 20 + rand(i + 70) * 40;
    const z = 3 - rand(i + 71) * 30;
    if (Math.abs(x - x0) < 2.2 && z > -2) return false;
    o.position.set(x, groundHeight(x, z) + 0.15, z);
    o.rotation.z = (rand(i + 72) - 0.5) * 0.5;
  }));
  // A few round trees on the hills
  const trunk = std('#6b4a32');
  const crown = std('#5e8f3a');
  for (let i = 0; i < 7; i++) {
    const x = x0 - 16 + rand(i + 90) * 32;
    const z = -10 - rand(i + 91) * 18;
    const y = groundHeight(x, z);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 1.6, 6), trunk);
    t.position.set(x, y + 0.8, z);
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 0), crown);
    c.position.set(x, y + 2.2, z);
    g.add(t, c);
  }
  return g;
}

function mountains(x0: number) {
  const g = new THREE.Group();
  const rock = std('#6d7486');
  const snow = std('#f4f8ff', { roughness: 0.6 });
  for (let i = 0; i < 9; i++) {
    const x = x0 - 26 + i * 6.5 + rand(i + 200) * 3;
    const z = -34 - rand(i + 201) * 16;
    const h = 12 + rand(i + 202) * 12;
    const r = 6 + rand(i + 203) * 4;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rock);
    m.position.set(x, groundHeight(x, z) + h / 2 - 1, z);
    m.rotation.y = rand(i + 204) * 3;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.36, h * 0.36, 7), snow);
    cap.position.set(0, h * 0.33, 0);
    m.add(cap);
    g.add(m);
  }
  // Prayer flags strung on two poles behind the gurus
  const flagCols = ['#2f6fd6', '#f4f4f4', '#d63a3a', '#3aa65a', '#f2c230'];
  const poleMat = std('#5a4030');
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 6), poleMat);
    p.position.set(x0 + side * 4.5, groundHeight(x0 + side * 4.5, -6) + 2, -6);
    g.add(p);
  }
  flagCols.forEach((col, ci) => {
    g.add(scatter(new THREE.PlaneGeometry(0.34, 0.42), std(col, { side: THREE.DoubleSide }), 5, (i, o) => {
      const k = i * 5 + ci;
      const u = (k + 0.5) / 25;
      const x = x0 - 4.5 + u * 9;
      const sag = Math.sin(u * Math.PI) * 0.9;
      o.position.set(x, groundHeight(x0 + 4.5, -6) + 3.7 - sag, -6);
    }));
  });
  // Scattered boulders
  g.add(scatter(new THREE.DodecahedronGeometry(0.5, 0), rock, 30, (i, o) => {
    const x = x0 - 18 + rand(i + 300) * 36;
    const z = 1 - rand(i + 301) * 18;
    if (Math.abs(x - x0) < 2.5 && z > -3) return false;
    o.position.set(x, groundHeight(x, z), z);
    o.scale.setScalar(0.5 + rand(i + 302) * 1.4);
  }));
  return g;
}

function forest(x0: number) {
  const g = new THREE.Group();
  const trunkMat = std('#3e2a1e');
  const leafA = std('#1f4f34');
  const leafB = std('#2c6a44');
  const spots: [number, number, number][] = [];
  for (let i = 0; i < 90; i++) {
    const x = x0 - 20 + rand(i + 400) * 40;
    const z = -1 - rand(i + 401) * 34;
    if (Math.abs(x - x0) < 3.5 && z > -6) continue;
    spots.push([x, z, 0.8 + rand(i + 402) * 0.8]);
  }
  g.add(scatter(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 6), trunkMat, spots.length, (i, o) => {
    const [x, z, s] = spots[i];
    o.position.set(x, groundHeight(x, z) + 0.7 * s, z);
    o.scale.setScalar(s);
  }));
  for (const [tier, mat] of [[0, leafA], [1, leafB], [2, leafA]] as const) {
    g.add(scatter(new THREE.ConeGeometry(1.1 - tier * 0.28, 1.6, 7), mat, spots.length, (i, o) => {
      const [x, z, s] = spots[i];
      o.position.set(x, groundHeight(x, z) + (1.6 + tier * 0.85) * s, z);
      o.scale.setScalar(s);
      o.rotation.y = rand(i + tier) * 3;
    }));
  }
  // Mushrooms glowing softly on the floor
  g.add(scatter(new THREE.SphereGeometry(0.1, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#9ff0c8' }), 40, (i, o) => {
    const x = x0 - 10 + rand(i + 500) * 20;
    const z = 1 - rand(i + 501) * 10;
    if (Math.abs(x - x0) < 2.2 && z > -2) return false;
    o.position.set(x, groundHeight(x, z), z);
  }));
  return g;
}

function river(x0: number) {
  const g = new THREE.Group();
  // Stones and reeds along the banks
  g.add(scatter(new THREE.DodecahedronGeometry(0.35, 0), std('#5c6a70'), 40, (i, o) => {
    const x = x0 - 18 + rand(i + 600) * 36;
    const z = -2 - rand(i + 601) * 20;
    o.position.set(x, -0.42, z);
    o.scale.set(1 + rand(i + 602), 0.5 + rand(i + 603) * 0.5, 1 + rand(i + 604));
  }));
  g.add(scatter(new THREE.CylinderGeometry(0.015, 0.02, 1.2, 4), std('#5b7a4a'), 220, (i, o) => {
    const x = x0 - 20 + rand(i + 610) * 40;
    const z = -3 - rand(i + 611) * 4 - (i % 2 ? 14 : 0);
    o.position.set(x, -0.1, z);
    o.rotation.z = (rand(i + 612) - 0.5) * 0.3;
    o.scale.y = 0.6 + rand(i + 613);
  }));
  // Floating lotus flowers glowing on the water
  const petal = new THREE.MeshStandardMaterial({ color: '#ffd6e8', emissive: '#ff8fbf', emissiveIntensity: 0.5, flatShading: true });
  g.add(scatter(new THREE.ConeGeometry(0.22, 0.2, 6), petal, 30, (i, o) => {
    const x = x0 - 16 + rand(i + 620) * 32;
    const z = 2 - rand(i + 621) * 16;
    if (Math.abs(x - x0) < 2.2 && z > -2) return false;
    o.position.set(x, -0.3, z);
    o.rotation.x = Math.PI;
  }));
  // Far bank: a line of dark hills under the moon
  g.add(scatter(new THREE.ConeGeometry(1, 1, 6), std('#1b2d3a'), 9, (i, o) => {
    o.position.set(x0 - 26 + i * 6.5, -0.5, -30 - rand(i + 630) * 6);
    o.scale.set(6 + rand(i + 631) * 4, 3 + rand(i + 632) * 5, 4);
  }));
  // The moon
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), new THREE.MeshBasicMaterial({ color: '#f4f0dc', fog: false }));
  moon.position.set(x0 + 9, 13, -55);
  g.add(moon);
  return g;
}

function astral(x0: number) {
  const g = new THREE.Group();
  // Floating crystals (animated by the scene through userData.spin)
  const cols = ['#b48cff', '#7fe9f2', '#ff9ad5', '#fff1a8'];
  cols.forEach((col, ci) => {
    const m = scatter(new THREE.OctahedronGeometry(0.4, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.7, roughness: 0.2, metalness: 0.3, flatShading: true }), 18, (i, o) => {
      const s = ci * 100 + i;
      const x = x0 - 18 + rand(s + 700) * 36;
      const z = -3 - rand(s + 701) * 26;
      o.position.set(x, 1 + rand(s + 702) * 7, z);
      o.scale.set(0.6 + rand(s + 703), 1 + rand(s + 704) * 2, 0.6 + rand(s + 703));
      o.rotation.set(rand(s + 705), rand(s + 706) * 3, 0);
    });
    m.userData.float = true;
    g.add(m);
  });
  // Great luminous rings in the sky
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6 + i * 3, 0.06, 8, 120), new THREE.MeshBasicMaterial({ color: i === 1 ? '#7fe9f2' : '#c9a2ff', transparent: true, opacity: 0.55, fog: false }));
    ring.position.set(x0, 6, -34);
    ring.rotation.set(1.2 + i * 0.25, i * 0.4, 0);
    ring.userData.spin = 0.03 + i * 0.02;
    g.add(ring);
  }
  // A glowing path of stepping discs
  g.add(scatter(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 20), new THREE.MeshBasicMaterial({ color: '#8f6bff', transparent: true, opacity: 0.6 }), 10, (i, o) => {
    o.position.set(x0 + Math.sin(i * 0.8) * 1.2, -0.3 + i * 0.25, -3 - i * 2.4);
  }));
  return g;
}


function cave(x0: number) {
  const g = new THREE.Group();
  // The cavern: a wide, lumpy dome of dark rock, open to nothing, lit only by its crystals.
  const shellGeo = new THREE.SphereGeometry(1, 64, 40);
  const sp = shellGeo.attributes.position as THREE.BufferAttribute;
  const cols: number[] = [];
  const ca = new THREE.Color('#3a2e58');
  const cb = new THREE.Color('#6a5694');
  const cc = new THREE.Color();
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    const n = Math.sin(x * 9.1 + z * 4.3) * 0.5 + Math.sin(y * 13.7 - x * 6.1) * 0.35 + Math.sin(z * 17.3 + y * 5.1) * 0.2;
    const k = 1 + 0.07 * n;
    sp.setXYZ(i, x * k, y * k, z * k);
    cc.copy(ca).lerp(cb, 0.5 + 0.5 * n);
    cols.push(cc.r, cc.g, cc.b);
  }
  shellGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  shellGeo.computeVertexNormals();
  const shell = new THREE.Mesh(shellGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide }));
  shell.position.set(x0, 1.2, -8);
  shell.scale.set(27, 11, 17);
  g.add(shell);

  // Stalactites hanging from the ceiling, a few with glowing tips
  const rock = std('#3a3054');
  g.add(scatter(new THREE.ConeGeometry(0.35, 2.4, 6), rock, 70, (i, o) => {
    const x = x0 - 20 + rand(i + 900) * 40;
    const z = 4 - rand(i + 901) * 26;
    const r2 = ((x - x0) / 27) ** 2 + ((z + 8) / 17) ** 2;
    if (r2 > 0.8) return false;
    const y = 1.2 + 11 * Math.sqrt(Math.max(0, 1 - r2)) * 0.97;
    o.position.set(x, y - 0.9, z);
    o.rotation.x = Math.PI;
    o.scale.set(0.6 + rand(i + 902), 0.6 + rand(i + 903) * 1.6, 0.6 + rand(i + 902));
  }));

  // Crystal clusters: tall six-sided prisms with pointed tips, glowing from within
  const prism = new THREE.CylinderGeometry(0.16, 0.2, 1, 6);
  prism.translate(0, 0.5, 0);
  const tip = new THREE.ConeGeometry(0.16, 0.38, 6);
  tip.translate(0, 1.19, 0);
  const crystalGeo = mergeGeos([prism, tip]);
  const palette = ['#7fe9ff', '#b48cff', '#ff8fd8', '#7fffd0'];
  const clusters: [number, number, number, string][] = [];
  for (let i = 0; i < 26; i++) {
    const a = rand(i + 950) * Math.PI - Math.PI; // behind and to the sides
    const r = 5 + rand(i + 951) * 13;
    const x = x0 + Math.cos(a) * r * 1.4;
    const z = -6 + Math.sin(a) * r * 0.85;
    if (z > -1.2 && Math.abs(x - x0) < 4) continue;
    clusters.push([x, z, 0.7 + rand(i + 952) * 1.8, palette[i % palette.length]]);
  }
  // A few great crystals framing the guru
  clusters.push([x0 - 4.6, -4.2, 2.3, '#7fe9ff'], [x0 + 5.2, -5.4, 2.6, '#b48cff'], [x0 + 1.5, -13, 4.2, '#ff8fd8'], [x0 - 7, -10, 3.6, '#7fffd0']);
  palette.forEach((col) => {
    const mine = clusters.filter((c) => c[3] === col);
    const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.85, roughness: 0.15, metalness: 0.2, flatShading: true, transparent: true, opacity: 0.92 });
    g.add(scatter(crystalGeo, mat, mine.length * 5, (i, o) => {
      const [x, z, s] = mine[Math.floor(i / 5)];
      const k = i % 5;
      const y = groundHeight(x, z) - 0.1;
      const ang = k === 0 ? 0 : (k / 4) * Math.PI * 2 + rand(i + 960);
      o.position.set(x + Math.cos(ang) * 0.22 * s * (k ? 1 : 0), y, z + Math.sin(ang) * 0.22 * s * (k ? 1 : 0));
      o.rotation.set(k ? 0.35 + rand(i + 961) * 0.3 : 0.05, ang, 0);
      o.rotation.order = 'YXZ';
      const h = s * (k ? 0.45 + rand(i + 962) * 0.35 : 1);
      o.scale.set(s * 0.9, h, s * 0.9);
    }));
    mine.forEach(([x, z, s]) => g.add(glow(col, x, groundHeight(x, z) + s * 0.6, z, s * 3.2, 0.42)));
  });

  // Still pool in front of the crystals, with glints dancing on it
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#0b3a52', emissive: '#0a4a66', emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.12, transparent: true, opacity: 0.9 }),
  );
  pool.scale.set(9, 1, 4);
  pool.position.set(x0 + 1, -0.42, -7.5);
  g.add(pool);
  g.add(sparkles(160, '#bff6ff', 0.4, (i, v) => {
    const a = rand(i + 970) * Math.PI * 2;
    const r = Math.sqrt(rand(i + 971));
    v.set(x0 + 1 + Math.cos(a) * r * 8.6, -0.38, -7.5 + Math.sin(a) * r * 3.7);
  }, { speed: 2.2, star: 1 }));
  g.add(glow('#3fd0ff', x0 + 1, -0.2, -7.5, 9, 0.18));

  // Glow-worms: a sky of tiny blue-green lights across the ceiling
  g.add(sparkles(700, '#8ff7e6', 0.3, (i, v) => {
    const u = rand(i + 980) * Math.PI * 2;
    const w = 0.15 + rand(i + 981) * 0.75; // upper part of the dome
    const ex = Math.cos(u) * Math.sqrt(1 - w * w);
    const ez = Math.sin(u) * Math.sqrt(1 - w * w);
    v.set(x0 + ex * 26, 1.2 + w * 10.5, -8 + ez * 16.3);
    if (v.z > 6) return false;
  }, { speed: 0.6, star: 0 }));

  // Floating motes of light drifting through the cavern
  g.add(sparkles(120, '#e6d4ff', 0.9, (i, v) => {
    v.set(x0 - 14 + rand(i + 990) * 28, 0.2 + rand(i + 991) * 5, 2 - rand(i + 992) * 18);
  }, { speed: 0.8, drift: [0.6, 0.4, 0.6], star: 0.5 }));

  // Coloured light from the crystals onto the rock and the guru
  const l1 = new THREE.PointLight('#6fdcff', 6, 18, 1.6);
  l1.position.set(x0 - 4, 1.5, -3);
  const l2 = new THREE.PointLight('#c08cff', 6, 20, 1.6);
  l2.position.set(x0 + 4.5, 2, -4);
  const l3 = new THREE.PointLight('#ff8fd8', 4, 22, 1.6);
  l3.position.set(x0 + 1.5, 3, -12);
  g.add(l1, l2, l3);
  return g;
}

/** Joins non-indexed copies of several geometries into one. */
function mergeGeos(geos: THREE.BufferGeometry[]) {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const pos: number[] = [];
  const nor: number[] = [];
  for (const p of parts) {
    pos.push(...(p.attributes.position.array as Float32Array));
    p.computeVertexNormals();
    nor.push(...(p.attributes.normal.array as Float32Array));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

/** Shimmer and glow added to every world, so each one sparkles a little. */
function dazzle(root: THREE.Group) {
  const W = WORLD_SPACING;
  const area = (x0: number, i: number, s: number, w = 36, zNear = 2, zFar = 26) => ({
    x: x0 - w / 2 + rand(i + s) * w,
    z: zNear - rand(i + s + 0.5) * zFar,
  });
  // Temple: warm embers rising from the lamps, and halos round the lamps
  root.add(sparkles(140, '#ffc874', 0.7, (i, v) => { const p = area(0, i, 1100, 24, 0, 30); v.set(p.x, 0.2 + rand(i + 1101) * 6, p.z); }, { drift: [0.3, 0.8, 0.3], speed: 0.9 }));
  for (let i = 0; i < 14; i++) root.add(glow('#ffcf7a', (i % 2 ? 1 : -1) * 2.2, -0.22, -4 - Math.floor(i / 2) * 3.4, 0.6, 0.22));
  // Fields: pollen and butterflies of light drifting over the flowers
  root.add(sparkles(180, '#fff4b0', 0.55, (i, v) => { const p = area(W, i, 1200); v.set(p.x, groundHeight(p.x, p.z) + 0.3 + rand(i + 1201) * 1.6, p.z); }, { drift: [0.5, 0.25, 0.5], speed: 1 }));
  // Mountains: glints on the snow, and slow falling snow
  root.add(sparkles(260, '#ffffff', 0.45, (i, v) => { const p = area(2 * W, i, 1300, 40, -6, 30); v.set(p.x, groundHeight(p.x, p.z) + 0.05, p.z); }, { speed: 2.4, star: 1 }));
  root.add(sparkles(220, '#f2f8ff', 0.5, (i, v) => { const p = area(2 * W, i, 1310, 30, 3, 20); v.set(p.x, rand(i + 1311) * 7, p.z); }, { drift: [0.4, 1.2, 0.3], speed: 0.5, star: 0 }));
  // Forest: fireflies, and halos round the glowing mushrooms
  root.add(sparkles(220, '#d8ff7a', 0.75, (i, v) => { const p = area(3 * W, i, 1400, 34, 2, 22); v.set(p.x, groundHeight(p.x, p.z) + 0.3 + rand(i + 1401) * 2.6, p.z); }, { drift: [0.7, 0.4, 0.7], speed: 1.6, star: 0.3 }));
  // River: moonlight glittering on the water, fireflies on the banks, halos on the lotus flowers
  root.add(sparkles(320, '#e8f4ff', 0.5, (i, v) => { const p = area(4 * W, i, 1500, 40, -4, 24); v.set(p.x, -0.33, p.z); }, { speed: 2.6, star: 1 }));
  root.add(sparkles(120, '#c8ff9a', 0.7, (i, v) => { const p = area(4 * W, i, 1510, 36, 2, 10); v.set(p.x, 0.2 + rand(i + 1511) * 1.8, p.z); }, { drift: [0.6, 0.3, 0.6], speed: 1.4, star: 0.3 }));
  root.add(glow('#fff6d8', 4 * W + 9, 13, -54.5, 12, 0.35));
  // Astral plane: star dust everywhere
  root.add(sparkles(400, '#e9dcff', 0.6, (i, v) => { const p = area(5 * W, i, 1600, 44, 4, 36); v.set(p.x, rand(i + 1601) * 10, p.z); }, { drift: [0.3, 0.3, 0.3], speed: 1.3, star: 1 }));
}

/** Builds the whole strip of worlds. Returns the root group. */
export function buildWorlds() {
  const root = new THREE.Group();
  root.add(makeGround());
  // River water: a long sheet that the scene animates
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_SPACING * 1.4, 60, 1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#16435a', metalness: 0.6, roughness: 0.25, transparent: true, opacity: 0.92 }),
  );
  water.position.set(4 * WORLD_SPACING, -0.36, -22);
  water.name = 'water';
  root.add(water);
  const builders = [temple, fields, mountains, forest, river, astral, cave];
  builders.forEach((b, i) => root.add(b(i * WORLD_SPACING)));
  dazzle(root);
  return root;
}

/** Height of the walking path at strip position x: the ground, the temple floor, or stepping stones over the river. */
export function pathY(x: number) {
  let y = groundHeight(x, 0.15);
  if (Math.abs(x) < 7) y = Math.max(y, -0.4); // temple floor
  if (Math.abs(x - 4 * WORLD_SPACING) < WORLD_SPACING * 0.7) y = Math.max(y, -0.33); // above the river
  return y;
}

/** Flat stepping stones along the whole strip, for walking meditation, tinted to each world. */
export function buildPath() {
  const n = Math.ceil((WORLD_SPACING * (WORLDS.length - 1) + 80) / 0.5);
  const geo = new THREE.CylinderGeometry(0.27, 0.3, 0.1, 9);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true }), n);
  const tints = ['#d9bf98', '#c9b48a', '#aab0bc', '#7e7664', '#8c98a0', '#9f8ae8', '#7a6aaa'];
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  const d = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = -40 + i * 0.5;
    o.position.set(x, pathY(x) - 0.01, 0.15 + (i % 2 ? 0.07 : -0.07) + (rand(i + 1700) - 0.5) * 0.06);
    o.rotation.set(0, rand(i + 1701) * 3, 0);
    o.scale.set(0.85 + 0.25 * rand(i + 1703), 1, 0.8 + 0.2 * rand(i + 1704));
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    const w = worldAt(x);
    const i0 = Math.max(0, Math.floor(w));
    c.set(tints[i0]).lerp(d.set(tints[Math.min(tints.length - 1, i0 + 1)]), smooth(0.35, 0.65, w - i0));
    c.multiplyScalar(0.85 + 0.25 * rand(i + 1702));
    mesh.setColorAt(i, c);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}
