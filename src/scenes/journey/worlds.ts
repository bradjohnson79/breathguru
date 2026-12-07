import * as THREE from 'three';

// The six worlds the gurus float through during a session: a sunrise temple,
// golden fields, snow mountains, a twilight forest, a moonlit river and the
// astral plane. Everything is procedural low-poly geometry (no model or image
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
    o.updateMatrix();
    mesh.setMatrixAt(n++, o.matrix);
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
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
  const builders = [temple, fields, mountains, forest, river, astral];
  builders.forEach((b, i) => root.add(b(i * WORLD_SPACING)));
  return root;
}
