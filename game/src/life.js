// Living vale: strolling villagers, ring-road + town traffic, drifting petals/fireflies,
// festival bunting, extra market stalls, street lamps, a square fountain, collectible
// golden stars and confetti bursts. Everything is a deterministic function of elapsed
// time, so the ?shot= screenshot presets frame the same lively scene every render.
import * as THREE from '../vendor/three.min.js';
import { ROAD_LOOP, LANDMARKS, seededRandom } from './config.js';
import { heightAt } from './world.js';

const rand = seededRandom(777001);
const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...opts });
function part(geo, color, x, y, z, opts) {
  const m = new THREE.Mesh(geo, mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; return m;
}
const box = (w, h, d, color, x, y, z, opts) => part(new THREE.BoxGeometry(w, h, d), color, x, y, z, opts);
const BRIGHT = [0xff6b6b, 0xffb84d, 0xffd93d, 0x2fbf9b, 0x4a9fe0, 0x7b5ea7, 0xff8fab, 0xe84f6b, 0x95d96b, 0x2f8f8a];
const SKIN = [0xf2c09a, 0xc98a5e, 0x8a5a3b, 0xffd9b3];

// ---------- villagers ----------
function buildVillager(i) {
  const g = new THREE.Group();
  const shirt = BRIGHT[i % BRIGHT.length], pants = [0x33415c, 0x6b4226, 0x2f5d50, 0x7a3b4f][i % 4];
  const legGeo = new THREE.BoxGeometry(0.32, 0.92, 0.36); legGeo.translate(0, -0.4, 0);
  const legL = part(legGeo, pants, -0.22, 0.9, 0), legR = part(legGeo, pants, 0.22, 0.9, 0);
  const body = part(new THREE.CapsuleGeometry(0.5, 0.72, 4, 10), shirt, 0, 1.6, 0);
  const armGeo = new THREE.BoxGeometry(0.28, 0.9, 0.3); armGeo.translate(0, -0.38, 0);
  const armL = part(armGeo, shirt, -0.68, 1.98, 0), armR = part(armGeo, shirt, 0.68, 1.98, 0);
  const head = part(new THREE.SphereGeometry(0.44, 16, 12), SKIN[i % SKIN.length], 0, 2.56, 0);
  g.add(legL, legR, body, armL, armR, head);
  if (i % 3 === 0) { // sun hat
    g.add(part(new THREE.CylinderGeometry(0.72, 0.78, 0.1, 14), 0xf2d492, 0, 2.86, 0));
    g.add(part(new THREE.CylinderGeometry(0.4, 0.46, 0.34, 12), 0xf2d492, 0, 3.02, 0));
  } else if (i % 3 === 1) { // cap
    g.add(part(new THREE.CylinderGeometry(0.47, 0.5, 0.2, 12), BRIGHT[(i + 4) % 10], 0, 2.9, 0));
    g.add(box(0.58, 0.08, 0.46, BRIGHT[(i + 4) % 10], 0, 2.82, 0.52));
  } else { // hair bun
    const hair = part(new THREE.SphereGeometry(0.48, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      [0x5b3a29, 0x2b2f3a, 0xb5651d, 0xd9d9d9][i % 4], 0, 2.66, -0.03);
    g.add(hair, part(new THREE.SphereGeometry(0.22, 10, 8), hair.material.color.getHex(), 0, 3.06, -0.3));
  }
  if (i % 4 === 2) g.add(box(0.62, 0.72, 0.4, 0xc98d54, 0.62, 1.15, 0.18)); // shopping basket
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.8, 16),
    new THREE.MeshBasicMaterial({ color: 0x1d2b1d, transparent: true, opacity: 0.25, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.06; g.add(blob);
  g.scale.setScalar(0.92 + (i % 5) * 0.05);
  return { group: g, legL, legR, armL, armR };
}
// Route kinds: 'street' town sidewalks, 'square' around the fountain, 'ring' ring-road
// sidewalk, 'circle' strolling a landmark. pos(t) -> {x, z, heading}
function villagerRoute(i) {
  const phase = rand() * Math.PI * 2, speed = 0.14 + rand() * 0.1;
  if (i < 13) { // town street, both sidewalks
    const side = i % 2 ? 4.6 : -4.6, amp = 24 + (i % 3) * 2;
    return (t) => {
      const s = Math.sin(t * speed + phase), dir = Math.cos(t * speed + phase) >= 0 ? 1 : -1;
      return { x: side + Math.sin(t * 0.7 + phase) * 0.5, z: 69 + s * amp, heading: dir > 0 ? Math.PI : 0 };
    };
  }
  if (i < 20) { // around the market square / fountain
    const r = 10 + (i % 3) * 3.2, dir = i % 2 ? 1 : -1;
    return (t) => {
      const a = phase + t * speed * 0.55 * dir;
      const x = -4 + Math.cos(a) * r, z = 62 + Math.sin(a) * r * 0.82;
      return { x, z, heading: Math.atan2(-Math.sin(a) * dir, -Math.cos(a) * 0.82 * dir) };
    };
  }
  if (i < 26) { // ring-road sidewalk
    const dir = i % 2 ? 1 : -1;
    return (t) => {
      const a = phase + t * 0.021 * dir;
      const x = Math.cos(a) * (ROAD_LOOP.rx + 7), z = Math.sin(a) * (ROAD_LOOP.rz + 7);
      return { x, z, heading: Math.atan2(-Math.sin(a) * dir, -Math.cos(a) * dir) };
    };
  }
  const l = LANDMARKS[1 + (i % 7)], r = 9 + (i % 3) * 2.5, dir = i % 2 ? 1 : -1;
  return (t) => {
    const a = phase + t * speed * 0.5 * dir;
    return { x: l.x + Math.cos(a) * r, z: l.z + Math.sin(a) * r, heading: Math.atan2(-Math.sin(a) * dir, -Math.cos(a) * dir) };
  };
}

// ---------- traffic ----------
function buildCar(i) {
  const g = new THREE.Group(), color = BRIGHT[(i * 3 + 1) % BRIGHT.length];
  const truck = i % 4 === 3;
  g.add(box(2.1, 0.85, truck ? 5.6 : 4.4, color, 0, 0.85, 0, { roughness: 0.4 }));
  if (truck) {
    g.add(box(2.05, 1.5, 1.5, 0xfff3d6, 0, 1.75, 1.85, { roughness: 0.4 }));
    g.add(box(2.2, 1.9, 3.1, 0xc98d54, 0, 1.95, -1.1)); // parcel cargo box
    g.add(box(2.24, 0.34, 3.14, 0xfff3d6, 0, 1.95, -1.1));
  } else {
    g.add(box(1.85, 0.95, 2.3, 0x33415c, 0, 1.68, -0.25, { roughness: 0.25 })); // glass cabin
    g.add(box(1.95, 0.22, 2.0, color, 0, 2.24, -0.25, { roughness: 0.4 }));
  }
  const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.36, 14); wheelGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const [x, z] of [[-1.02, 1.5], [1.02, 1.5], [-1.02, -1.5], [1.02, -1.5]]) {
    const w = part(wheelGeo, 0x2b2f3a, x, 0.52, z); g.add(w); wheels.push(w);
  }
  for (const x of [-0.68, 0.68]) // headlights + tail lights
    g.add(part(new THREE.SphereGeometry(0.2, 10, 8), 0xffe9a8, x, 0.95, truck ? 2.82 : 2.22,
      { emissive: 0xffd76b, emissiveIntensity: 1.7 }));
  for (const x of [-0.68, 0.68])
    g.add(box(0.42, 0.2, 0.1, 0xe84f4f, x, 0.95, truck ? -2.82 : -2.22, { emissive: 0xe84f4f, emissiveIntensity: 0.8 }));
  const blob = new THREE.Mesh(new THREE.CircleGeometry(2.3, 18),
    new THREE.MeshBasicMaterial({ color: 0x1d2b1d, transparent: true, opacity: 0.24, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.05; blob.scale.z = 1.35; g.add(blob);
  return { group: g, wheels };
}

// ---------- collectible stars ----------
function starGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.46 : 1.05, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? shape.lineTo(x, y) : shape.moveTo(x, y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08 });
}
export const stars = []; // {id, x, z, mesh, taken}
function buildStars(scene) {
  const geo = starGeometry();
  const gold = mat(0xffd93d, { emissive: 0xffb84d, emissiveIntensity: 0.85, roughness: 0.35 });
  const spots = [];
  for (let i = 0; i < 16; i++) { // along the ring road
    const a = (i / 16) * Math.PI * 2 + 0.19;
    spots.push([Math.cos(a) * ROAD_LOOP.rx, Math.sin(a) * ROAD_LOOP.rz]);
  }
  for (const z of [44, 54, 64, 74]) spots.push([0, z]); // town street trail
  spots.push([-14, 62], [10, 50]); // square + clock-tower corner
  for (const l of LANDMARKS.slice(1)) { spots.push([l.x + 8, l.z + 6]); spots.push([l.x - 9, l.z - 5]); }
  spots.push([-30, 30], [52, 44], [-64, -34], [70, -30], [24, -96], [-104, 84]); // meadow detours
  spots.forEach(([x, z], id) => {
    const mesh = new THREE.Mesh(geo, gold);
    mesh.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.1, 8, 28),
      mat(0xffe9a8, { emissive: 0xffc46b, emissiveIntensity: 0.9 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = -1.55;
    const holder = new THREE.Group(); holder.add(mesh, ring);
    holder.position.set(x, heightAt(x, z) + 1.9, z);
    scene.add(holder);
    stars.push({ id, x, z, mesh: holder, taken: false });
  });
}
export function collectStarsNear(x, z) {
  const got = [];
  for (const s of stars) {
    if (!s.taken && Math.hypot(x - s.x, z - s.z) < 3) { s.taken = true; s.mesh.visible = false; got.push(s); }
  }
  return got;
}
export function restoreStars(ids) {
  const set = new Set(ids || []);
  for (const s of stars) { s.taken = set.has(s.id); s.mesh.visible = !s.taken; }
}

// ---------- festival dressing: bunting, stalls, lamps, fountain ----------
function buildBunting(scene, flags) {
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.42, 0, 0, 0.42, 0, 0, 0, -0.95, 0], 3));
  tri.computeVertexNormals();
  const spans = [];
  for (const z of [48, 58, 68, 78]) spans.push([-13, 10.5, z, 13, 10.5, z]); // across town street
  spans.push([-13, 9.5, 52, 14, 17, 58], [13, 9.5, 72, 14, 17, 58], [-16, 10, 84, 0, 11, 78]); // to clock tower / depot
  for (const [x1, y1, z1, x2, y2, z2] of spans) {
    const n = 15;
    for (let i = 0; i <= n; i++) {
      const f = i / n, sag = Math.sin(f * Math.PI) * 1.7;
      const flag = new THREE.Mesh(tri, new THREE.MeshStandardMaterial({
        color: BRIGHT[(i + spans.length) % 10], side: THREE.DoubleSide, roughness: 0.9, flatShading: true }));
      flag.position.set(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f - sag + heightAt(x1, z1) - 3.4, z1 + (z2 - z1) * f);
      flag.rotation.y = Math.atan2(x2 - x1, z2 - z1) + Math.PI / 2;
      scene.add(flag); flags.push({ mesh: flag, phase: i * 0.7 + z1 });
    }
  }
}
function buildMarket(scene) {
  for (let i = 0; i < 8; i++) { // extra stalls lining the town street
    const side = i % 2 ? 11 : -11, z = 46 + Math.floor(i / 2) * 13, color = BRIGHT[i % 10];
    const g = new THREE.Group();
    g.add(box(4.6, 1.5, 2.8, 0xa9744f, 0, 0.85, 0));
    for (let k = 0; k < 5; k++) // striped awning
      g.add(box(1.06, 0.16, 3.6, k % 2 ? 0xfff3d6 : color, -2.12 + k * 1.06, 3.35, 0));
    for (const sx of [-2.2, 2.2]) g.add(box(0.2, 3.3, 0.2, 0x7a4a2b, sx, 1.65, 1.5));
    for (let k = 0; k < 6; k++)
      g.add(part(new THREE.IcosahedronGeometry(0.34, 0), BRIGHT[(i + k) % 10], -1.8 + k * 0.72, 1.85, (k % 2) * 0.8 - 0.4));
    g.add(box(1.1, 1.1, 1.1, 0xc98d54, 2.9, 0.55, 0.6));
    g.position.set(side, heightAt(side, z), z);
    g.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    scene.add(g);
  }
  const glow = mat(0xffe9a8, { emissive: 0xffc46b, emissiveIntensity: 1.9 });
  for (let i = 0; i < 10; i++) { // town street lamps with hanging flower baskets
    const side = i % 2 ? 6.4 : -6.4, z = 42 + Math.floor(i / 2) * 12;
    const g = new THREE.Group();
    g.add(box(0.26, 5, 0.26, 0x33415c, 0, 2.5, 0));
    g.add(part(new THREE.SphereGeometry(0.58, 12, 10), 0xffe9a8, 0, 5.35, 0,
      { emissive: 0xffc46b, emissiveIntensity: 1.9 }));
    g.add(part(new THREE.ConeGeometry(0.95, 0.7, 10), 0x2f8f8a, 0, 6.05, 0));
    g.add(part(new THREE.IcosahedronGeometry(0.62, 0), BRIGHT[i % 10], side > 0 ? -0.85 : 0.85, 3.9, 0));
    g.children[1].material = glow;
    g.position.set(side, heightAt(side, z), z); scene.add(g);
  }
}
function buildFountain(scene, jets) {
  const g = new THREE.Group(), x = -4, z = 62;
  const basin = part(new THREE.CylinderGeometry(4.6, 5, 1.1, 18), 0xb9bdd1, 0, 0.55, 0); g.add(basin);
  const water = part(new THREE.CylinderGeometry(4.15, 4.15, 0.3, 18), 0x54c6de, 0, 1.05, 0,
    { roughness: 0.2, transparent: true, opacity: 0.9 }); g.add(water);
  g.add(part(new THREE.CylinderGeometry(0.5, 0.8, 3.4, 10), 0xb9bdd1, 0, 2.4, 0));
  g.add(part(new THREE.CylinderGeometry(1.7, 1.1, 0.55, 14), 0xdfe6f5, 0, 4.2, 0));
  const jetMat = new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.32, 3.4, 8), jetMat);
    jet.position.set(Math.cos(a) * 1.9, 3.4, Math.sin(a) * 1.9);
    jet.rotation.z = Math.cos(a) * 0.7; jet.rotation.x = -Math.sin(a) * 0.7;
    g.add(jet); jets.push(jet);
  }
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 10), jetMat);
  crown.position.y = 5.9; g.add(crown); jets.push(crown);
  for (let i = 0; i < 6; i++) { // benches + planters around the square
    const a = (i / 6) * Math.PI * 2 + 0.4, bx = Math.cos(a) * 7.6, bz = Math.sin(a) * 7.6;
    const bench = box(2.6, 0.28, 0.9, 0xa9744f, bx, 0.75, bz); bench.rotation.y = -a; g.add(bench);
    g.add(part(new THREE.IcosahedronGeometry(0.85, 0), BRIGHT[i % 10],
      Math.cos(a + 0.5) * 6.4, 0.8, Math.sin(a + 0.5) * 6.4));
  }
  g.position.set(x, heightAt(x, z), z); scene.add(g);
}

// ---------- drifting petals / fireflies + confetti bursts ----------
let petalGeo, petalBase;
function buildPetals(scene) {
  const N = 560, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  petalBase = [];
  const palette = [0xffb7d5, 0xffe9a8, 0xffffff, 0xc9b8ff, 0xffd93d].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) {
    const town = i < 380;
    const x = town ? (rand() - 0.5) * 90 : (rand() - 0.5) * 380;
    const z = town ? 30 + rand() * 85 : (rand() - 0.5) * 340;
    petalBase.push({ x, y: heightAt(x, z) + 1 + rand() * 7, z, p: rand() * 6.28, s: 0.5 + rand() });
    const c = palette[i % palette.length];
    col.set([c.r, c.g, c.b], i * 3);
  }
  petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  petalGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(petalGeo, new THREE.PointsMaterial({
    size: 0.42, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
  points.frustumCulled = false; scene.add(points);
}
const bursts = [];
export function spawnBurst(scene, x, y, z, color = 0xffd93d) {
  const N = 42, pos = new Float32Array(N * 3), vel = [];
  for (let i = 0; i < N; i++) {
    pos.set([x, y, z], i * 3);
    const a = rand() * Math.PI * 2, sp = 2.5 + rand() * 5;
    vel.push([Math.cos(a) * sp, 4.5 + rand() * 5, Math.sin(a) * sp]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size: 0.5, transparent: true, opacity: 1, depthWrite: false }));
  points.frustumCulled = false; scene.add(points);
  bursts.push({ points, vel, life: 0 });
}

// ---------- assembly + per-frame update ----------
const villagers = [], cars = [], flags = [], jets = [];
export function buildLife(scene) {
  for (let i = 0; i < 34; i++) {
    const v = buildVillager(i);
    scene.add(v.group);
    villagers.push({ ...v, route: villagerRoute(i), phase: i * 1.37 });
  }
  // Ring traffic: alternating directions/lanes. Phases tuned so cars are in frame for
  // the drive + sunset shot presets; town cars shuttle the main street past the cover.
  const ringPhases = [-0.9, 0.9, 2.2, 4.2, 5.1, 0.2, 1.6, 3.1, 5.8, -0.2];
  ringPhases.forEach((phase, i) => {
    const car = buildCar(i); scene.add(car.group);
    cars.push({ ...car, kind: 'ring', phase, dir: i % 2 ? -1 : 1, speed: 0.04 + (i % 3) * 0.006 });
  });
  // Town cars loop the main street: lane flips smoothly at each end (a wide U-turn),
  // so they always drive on the correct side. Phase -1.86 puts one rolling toward
  // the cover camera, past the stalls and bunting.
  [-1.86, 2.6, 0.4].forEach((phase, i) => {
    const car = buildCar(i + 6); scene.add(car.group);
    cars.push({ ...car, kind: 'town', phase });
  });
  buildBunting(scene, flags);
  buildMarket(scene);
  buildFountain(scene, jets);
  buildPetals(scene);
  buildStars(scene);
}
export function updateLife(t, dt) {
  for (const v of villagers) {
    const p = v.route(t);
    v.group.position.set(p.x, heightAt(p.x, p.z) + Math.abs(Math.sin(t * 5.2 + v.phase)) * 0.07, p.z);
    v.group.rotation.y = Math.PI - p.heading;
    const swing = Math.sin(t * 5.2 + v.phase) * 0.62;
    v.legL.rotation.x = swing; v.legR.rotation.x = -swing;
    v.armL.rotation.x = -swing * 0.8; v.armR.rotation.x = swing * 0.8;
  }
  for (const car of cars) {
    let x, z, heading, speed;
    if (car.kind === 'ring') {
      const a = car.phase + t * car.speed * car.dir;
      const lane = car.dir > 0 ? -2.4 : 2.4;
      x = Math.cos(a) * (ROAD_LOOP.rx + lane); z = Math.sin(a) * (ROAD_LOOP.rz + lane * 0.72);
      const dx = -Math.sin(a) * car.dir, dz = Math.cos(a) * car.dir * (ROAD_LOOP.rz / ROAD_LOOP.rx);
      heading = Math.atan2(dx, -dz); speed = car.speed * 130;
    } else {
      const u = t * 0.11 + car.phase;
      x = -2.3 * Math.cos(u); z = 70 + Math.sin(u) * 26;
      heading = Math.atan2(2.3 * Math.sin(u), -26 * Math.cos(u)); speed = 6;
    }
    car.group.position.set(x, heightAt(x, z) + 0.12, z);
    car.group.rotation.y = Math.PI - heading;
    for (const w of car.wheels) w.rotation.x += (speed * dt) / 0.52;
  }
  for (const f of flags) f.mesh.rotation.x = Math.sin(t * 3.4 + f.phase) * 0.32;
  jets.forEach((j, i) => { j.scale.y = 1 + Math.sin(t * 6 + i * 1.3) * 0.14; });
  const pos = petalGeo.attributes.position;
  petalBase.forEach((b, i) => {
    pos.setXYZ(i,
      b.x + Math.sin(t * 0.35 * b.s + b.p) * 3.2,
      b.y + Math.sin(t * 0.8 * b.s + b.p * 2) * 0.9,
      b.z + Math.cos(t * 0.28 * b.s + b.p) * 3.2);
  });
  pos.needsUpdate = true;
  for (const s of stars) {
    if (s.taken) continue;
    s.mesh.rotation.y = t * 1.9 + s.id;
    s.mesh.position.y = heightAt(s.x, s.z) + 1.9 + Math.sin(t * 2.2 + s.id * 1.7) * 0.35;
  }
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i]; b.life += dt;
    const p = b.points.geometry.attributes.position;
    b.vel.forEach((v, k) => {
      v[1] -= 11 * dt;
      p.setXYZ(k, p.getX(k) + v[0] * dt, Math.max(0.3, p.getY(k) + v[1] * dt), p.getZ(k) + v[2] * dt);
    });
    p.needsUpdate = true;
    b.points.material.opacity = Math.max(0, 1 - b.life / 1.15);
    if (b.life > 1.15) { b.points.parent?.remove(b.points); bursts.splice(i, 1); }
  }
}
