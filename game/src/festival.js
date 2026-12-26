// Festival vale dressing: a turning ferris wheel, rainbow gateway arch over the
// main street, a spinning carousel, string lights, signposts and a giant parcel
// statue at the depot — dense, colorful landmarks right where the courier spawns.
import * as THREE from '../vendor/three.min.js';
import { heightAt } from './world.js';

const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true, ...opts });
function part(geo, color, x, y, z, opts) {
  const m = new THREE.Mesh(geo, mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; return m;
}
const box = (w, h, d, color, x, y, z, opts) => part(new THREE.BoxGeometry(w, h, d), color, x, y, z, opts);
const BRIGHT = [0xff6b6b, 0xffb84d, 0xffd93d, 0x2fbf9b, 0x4a9fe0, 0x7b5ea7, 0xff8fab, 0x95d96b];
const animated = [];

function buildFerrisWheel(scene) {
  // West of the square, tall enough to read from the spawn street and the ring road.
  const g = new THREE.Group(), x = -42, z = 38, R = 17;
  for (const s of [-1, 1]) {
    const leg = part(new THREE.CylinderGeometry(0.55, 0.8, 21, 8), 0x33415c, s * 5.5, 9.5, 0);
    leg.rotation.z = s * 0.3; g.add(leg);
  }
  g.add(box(13, 1.6, 7, 0xc94f4f, 0, 0.8, 0));
  const wheel = new THREE.Group(); wheel.position.y = 19;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.42, 10, 44), mat(0xfff3d6));
  rim.castShadow = true; wheel.add(rim);
  const rim2 = rim.clone(); rim2.position.z = 2.6; wheel.add(rim2);
  const cabins = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spoke = part(new THREE.CylinderGeometry(0.16, 0.16, R, 6), 0xb9bdd1,
      Math.cos(a) * R / 2, Math.sin(a) * R / 2, 1.3);
    spoke.rotation.z = a - Math.PI / 2; wheel.add(spoke);
    const cabin = new THREE.Group();
    cabin.add(box(3.1, 2.7, 2.7, BRIGHT[i % 8], 0, -2.1, 0));
    const roof = part(new THREE.ConeGeometry(2.5, 1.5, 4), 0xfff3d6, 0, -0.15, 0);
    roof.rotation.y = Math.PI / 4; cabin.add(roof);
    cabin.add(box(2.5, 1.1, 0.15, 0x33415c, 0, -2, 1.4, { roughness: 0.3 }));
    cabin.position.set(Math.cos(a) * R, Math.sin(a) * R, 1.3);
    wheel.add(cabin); cabins.push(cabin);
    const bulb = part(new THREE.SphereGeometry(0.42, 10, 8), 0xffe9a8,
      Math.cos(a + 0.26) * R, Math.sin(a + 0.26) * R, 2.9,
      { emissive: 0xffc46b, emissiveIntensity: 1.8 });
    wheel.add(bulb);
  }
  const hub = part(new THREE.SphereGeometry(1.7, 14, 10), 0xffd93d, 0, 0, 1.3,
    { emissive: 0xffb84d, emissiveIntensity: 0.7 });
  wheel.add(hub);
  g.add(wheel);
  g.position.set(x, heightAt(x, z), z); g.rotation.y = 0.5;
  scene.add(g);
  animated.push((t) => {
    wheel.rotation.z = t * 0.16;
    for (const c of cabins) c.rotation.z = -wheel.rotation.z; // cabins stay upright
  });
}

function buildRainbowArch(scene) {
  // Gateway over the main street at the south entrance — frames the cover shot.
  const g = new THREE.Group(), z = 76;
  const bands = [0xff6b6b, 0xffb84d, 0xffd93d, 0x2fbf9b, 0x4a9fe0, 0x7b5ea7];
  bands.forEach((color, i) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(11.5 - i * 0.85, 0.44, 8, 30, Math.PI), mat(color));
    arc.position.y = 0.4; arc.castShadow = true; g.add(arc);
  });
  for (const s of [-1, 1]) {
    g.add(part(new THREE.CylinderGeometry(1.5, 1.9, 2.6, 10), 0xfff3d6, s * 11.5, 1.1, 0));
    const star = part(new THREE.OctahedronGeometry(1.15), 0xffd93d, s * 11.5, 13.6, 0,
      { emissive: 0xffb84d, emissiveIntensity: 0.9 });
    g.add(star);
    animated.push((t) => { star.rotation.y = t * 1.6 + s; star.position.y = 13.6 + Math.sin(t * 2 + s) * 0.35; });
  }
  const banner = box(9.5, 1.9, 0.25, 0xff5470, 0, 10.6, 0.4);
  g.add(banner);
  for (let i = 0; i < 7; i++)
    g.add(part(new THREE.OctahedronGeometry(0.42), 0xfff3d6, -3.9 + i * 1.3, 10.6, 0.62,
      { emissive: 0xffe9a8, emissiveIntensity: 0.8 }));
  g.position.set(0, heightAt(0, z), z);
  scene.add(g);
}

function buildCarousel(scene) {
  const g = new THREE.Group(), x = 26, z = 84;
  g.add(part(new THREE.CylinderGeometry(6.4, 6.8, 0.8, 18), 0xff8fab, 0, 0.4, 0));
  g.add(part(new THREE.CylinderGeometry(0.7, 0.7, 7.6, 10), 0xfff3d6, 0, 4.2, 0));
  const roof = part(new THREE.ConeGeometry(7.6, 3.6, 12), 0xc94f4f, 0, 9.6, 0);
  g.add(roof);
  const finial = part(new THREE.SphereGeometry(0.8, 12, 10), 0xffd93d, 0, 11.9, 0,
    { emissive: 0xffb84d, emissiveIntensity: 0.9 });
  g.add(finial);
  const ring = new THREE.Group(); ring.position.y = 0;
  const horses = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, hx = Math.cos(a) * 4.9, hz = Math.sin(a) * 4.9;
    const pole = part(new THREE.CylinderGeometry(0.12, 0.12, 6.4, 6), 0xb9bdd1, hx, 4, hz);
    ring.add(pole);
    const horse = new THREE.Group();
    horse.add(box(0.75, 0.85, 1.9, BRIGHT[i % 8], 0, 0, 0));
    horse.add(box(0.55, 0.8, 0.7, BRIGHT[i % 8], 0, 0.62, 0.95));
    horse.add(box(0.2, 0.9, 0.9, 0xfff3d6, 0, 0.55, -0.95));
    for (const [lx, lz] of [[-0.26, 0.7], [0.26, 0.7], [-0.26, -0.7], [0.26, -0.7]])
      horse.add(box(0.2, 0.95, 0.24, 0xfff3d6, lx, -0.85, lz));
    horse.position.set(hx, 2.5, hz); horse.rotation.y = -a;
    ring.add(horse); horses.push({ horse, phase: i * 0.9 });
  }
  g.add(ring);
  g.position.set(x, heightAt(x, z), z);
  scene.add(g);
  animated.push((t) => {
    ring.rotation.y = t * 0.55;
    for (const h of horses) h.horse.position.y = 2.5 + Math.sin(t * 3.2 + h.phase) * 0.45;
  });
}

function buildStringLights(scene) {
  // Catenary strings of glowing bulbs across the square and down the main street.
  const bulbGeo = new THREE.SphereGeometry(0.3, 8, 6);
  const spans = [];
  for (const z of [52, 62, 72, 86]) spans.push([-12, 8.6, z, 12, 8.6, z]);
  spans.push([-12, 8.6, 52, 14, 15, 58], [12, 8.6, 86, 14, 15, 58], [-20, 9, 92, 12, 8.6, 86]);
  const total = spans.length * 17;
  const bulbs = new THREE.InstancedMesh(bulbGeo,
    new THREE.MeshStandardMaterial({ roughness: 0.5, emissiveIntensity: 1.4 }), total);
  const dummy = new THREE.Object3D(), colors = BRIGHT.map((c) => new THREE.Color(c));
  let idx = 0;
  for (const [x1, y1, z1, x2, y2, z2] of spans) {
    for (let i = 0; i < 17; i++) {
      const f = i / 16, sag = Math.sin(f * Math.PI) * 1.9;
      const x = x1 + (x2 - x1) * f, z = z1 + (z2 - z1) * f;
      dummy.position.set(x, y1 + (y2 - y1) * f - sag + heightAt(x, z) - 3.4, z);
      dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
      bulbs.setMatrixAt(idx, dummy.matrix);
      bulbs.setColorAt(idx, colors[idx % colors.length]);
      idx++;
    }
  }
  // Emissive tint per instance is not supported; bright vertex colors still pop.
  bulbs.material.emissive = new THREE.Color(0x665522);
  scene.add(bulbs);
}

function buildSignpostsAndStatue(scene) {
  // Direction signpost at the spawn crossroads.
  const g = new THREE.Group(), x = 10.5, z = 86;
  g.add(part(new THREE.CylinderGeometry(0.28, 0.36, 6.4, 8), 0x7a4a2b, 0, 3.2, 0));
  const boards = [
    [0xff6b6b, 5.6, 0.5], [0x2fbf9b, 4.7, -0.9], [0xffb84d, 3.8, 2.2], [0x4a9fe0, 2.9, -2.4],
  ];
  for (const [color, y, rot] of boards) {
    const board = box(4.6, 0.85, 0.22, color, Math.sin(rot) * 1.6, y, Math.cos(rot) * 1.6);
    board.rotation.y = rot; g.add(board);
    const tip = part(new THREE.ConeGeometry(0.55, 1.1, 4), color,
      Math.sin(rot) * 4.2, y, Math.cos(rot) * 4.2);
    tip.rotation.set(Math.PI / 2, 0, 0); tip.rotation.y = rot; g.add(tip);
  }
  const lamp = part(new THREE.SphereGeometry(0.55, 12, 10), 0xffe9a8, 0, 6.9, 0,
    { emissive: 0xffc46b, emissiveIntensity: 1.9 });
  g.add(lamp);
  g.position.set(x, heightAt(x, z), z); scene.add(g);
  // Giant parcel statue outside the depot — the courier's mascot landmark.
  const s = new THREE.Group(), sx = -9, sz = 96;
  s.add(part(new THREE.CylinderGeometry(3.4, 4, 1.4, 12), 0xb9bdd1, 0, 0.7, 0));
  const parcel = box(4.6, 4.6, 4.6, 0xc98d54, 0, 4.6, 0); s.add(parcel);
  s.add(box(4.66, 0.9, 4.66, 0xfff3d6, 0, 4.6, 0));
  s.add(box(0.9, 4.66, 4.66, 0xff5470, 0, 4.6, 0));
  const bow = part(new THREE.TorusGeometry(1.15, 0.34, 8, 18), 0xff5470, 0, 7.6, 0);
  bow.rotation.x = Math.PI / 2.6; s.add(bow);
  s.position.set(sx, heightAt(sx, sz), sz); s.rotation.y = 0.45; scene.add(s);
  animated.push((t) => { bow.rotation.z = Math.sin(t * 1.8) * 0.22; });
  // Planter trees + benches flanking the spawn street for foreground framing.
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 9.5 : -9.5, tz = 58 + Math.floor(i / 2) * 13;
    const tree = new THREE.Group();
    tree.add(part(new THREE.CylinderGeometry(1.15, 1.4, 1.1, 10), 0xc94f4f, 0, 0.55, 0));
    tree.add(part(new THREE.CylinderGeometry(0.3, 0.45, 2.6, 7), 0x7a4a2b, 0, 2.2, 0));
    tree.add(part(new THREE.IcosahedronGeometry(2.1, 0), i % 3 ? 0x4da653 : 0xff8fab, 0, 4.6, 0));
    tree.add(part(new THREE.IcosahedronGeometry(1.4, 0), 0x69b96a, 1.1, 5.6, 0.4));
    tree.position.set(side, heightAt(side, tz), tz); scene.add(tree);
  }
}

export function buildFestival(scene) {
  buildFerrisWheel(scene);
  buildRainbowArch(scene);
  buildCarousel(scene);
  buildStringLights(scene);
  buildSignpostsAndStatue(scene);
}
export function updateFestival(t) { for (const fn of animated) fn(t); }
