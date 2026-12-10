// The app icon artwork: a glowing breath orb rising from a lotus, on a transparent
// background. Rendered by scripts/bake/bake-icon.mjs.
import * as THREE from 'three';

const size = Number(new URLSearchParams(location.search).get('size') || 1024);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(size, size);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.style.margin = '0';
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
cam.position.set(0, 2.2, 6.6);
cam.lookAt(0, 0.62, 0);

scene.add(new THREE.HemisphereLight(0xcfc2ff, 0x2a1840, 1.1));
const key = new THREE.DirectionalLight(0xfff0dc, 2.4);
key.position.set(-2, 4, 3);
scene.add(key);
const rim = new THREE.DirectionalLight(0xff9ad5, 1.6);
rim.position.set(3, 2, -3);
scene.add(rim);
const glowLight = new THREE.PointLight(0xffc27a, 6, 6, 1.4);
glowLight.position.set(0, 1.2, 0.3);
scene.add(glowLight);

// Lotus: two rings of petals opening outward
const lotus = new THREE.Group();
const petal = (len, wid, color, emissive) =>
  new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0.35, roughness: 0.45 }));
const rings = [
  { n: 9, len: 0.95, wid: 0.38, tilt: -0.28, r: 0.82, color: '#c86bd8', em: '#8a2fb0' },
  { n: 8, len: 0.78, wid: 0.32, tilt: -0.62, r: 0.56, color: '#ff9ad5', em: '#d0408a' },
  { n: 7, len: 0.58, wid: 0.26, tilt: -0.98, r: 0.34, color: '#ffe1ee', em: '#ff8fbf' },
];
rings.forEach((ring, k) => {
  for (let i = 0; i < ring.n; i++) {
    const a = ((i + (k % 2) * 0.5) / ring.n) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.y = a;
    const tilt = new THREE.Group();
    tilt.rotation.x = ring.tilt;
    const m = petal(ring.len, ring.wid, ring.color, ring.em);
    m.scale.set(ring.wid, 0.06, ring.len);
    m.position.z = ring.len * 0.9;
    tilt.add(m);
    tilt.position.z = ring.r * 0.15;
    holder.add(tilt);
    lotus.add(holder);
  }
});
lotus.position.y = -0.05;
lotus.scale.setScalar(0.78);
scene.add(lotus);

// Breath orb with a soft halo
const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 64, 40), new THREE.MeshStandardMaterial({ color: '#ffd08a', emissive: '#ffae4a', emissiveIntensity: 0.9, roughness: 0.3 }));
orb.position.y = 1.08;
scene.add(orb);
const tex = (() => {
  const s = 128, d = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const r = Math.min(1, Math.hypot(x / s - 0.5, y / s - 0.5) * 2), i = (y * s + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(Math.pow(1 - r, 2.2) * 255);
  }
  const t = new THREE.DataTexture(d, s, s); t.needsUpdate = true; return t;
})();
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#ffbf6a', transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
halo.position.copy(orb.position);
halo.scale.setScalar(2.4);
// (the halo is added when compositing, since additive glow needs a background)
// A thin ring around the orb, like the in-app breath ring
const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.018, 12, 160, Math.PI * 1.6), new THREE.MeshBasicMaterial({ color: '#ffe2b0', transparent: true, opacity: 0.85 }));
ring.position.copy(orb.position);
ring.rotation.z = Math.PI * 0.7;
// ring left out: it reads as clutter at icon size

renderer.render(scene, cam);
window.__READY = true;
