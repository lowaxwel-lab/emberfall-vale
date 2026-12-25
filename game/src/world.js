// Emberfall Vale world: island terrain, ring road + spokes, town, landmarks, nature and sky life.
import * as THREE from '../vendor/three.min.js';
import { WORLD_SIZE, ROAD_LOOP, PALETTE, LANDMARKS, seededRandom, clamp, lerp, distance2D } from './config.js';

const rand = seededRandom(20261225);
export const animatedWorld = []; // {update(t, dt)} — windmill, balloons, water, beacon…
const flatSpots = LANDMARKS.map((l) => ({ x: l.x, z: l.z, r: l.id === 'depot' ? 52 : 26 }));
flatSpots.push({ x: 0, z: 58, r: 58 });

function rawHeight(x, z) {
  const d = Math.hypot(x / 235, z / 205);
  let h = 3.2 + Math.sin(x * 0.021) * 1.6 + Math.cos(z * 0.026) * 1.4 + Math.sin((x + z) * 0.011) * 1.8;
  h += Math.max(0, (-z - 95)) * 0.16;                       // northern mountain shoulder
  h += 15 * Math.exp(-((x - 38) ** 2 + (z + 148) ** 2) / 2600); // castle hill
  h += 8 * Math.exp(-((x + 170) ** 2 + (z + 60) ** 2) / 3200);  // lighthouse bluff
  h += 6 * Math.exp(-((x - 170) ** 2 + (z + 30) ** 2) / 3000);  // observatory rise
  h -= 5.5 * Math.exp(-((x - 104) ** 2 + (z + 78) ** 2) / 1500); // mirror lake basin
  h -= Math.max(0, d - 0.82) * 42;                          // fall away to the sea
  return h;
}
export function heightAt(x, z) {
  let h = rawHeight(x, z);
  for (const s of flatSpots) {
    const d = distance2D(x, z, s.x, s.z);
    if (d < s.r) h = lerp(rawHeight(s.x, s.z), h, clamp((d / s.r) ** 2, 0, 1));
  }
  const e = Math.abs(Math.hypot(x / ROAD_LOOP.rx, z / ROAD_LOOP.rz) - 1) * 120; // near ring road
  if (e < 13) h = lerp(3.4, h, clamp(e / 13, 0, 1) ** 1.5);
  return h;
}
const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...opts });
function box(w, h, d, color, x = 0, y = 0, z = 0, opts) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
function prismRoof(w, h, d, color) {
  const g = new THREE.CylinderGeometry(0.01, Math.SQRT1_2, 1, 4, 1);
  const m = new THREE.Mesh(g, mat(color));
  m.scale.set(w * 1.42, h, d * 1.42); m.rotation.y = Math.PI / 4;
  m.castShadow = true; return m;
}
function canvasTexture(draw, w = 128, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace; return t;
}

function buildTerrain(scene) {
  const seg = 110;
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, colors = [];
  const cGrass = new THREE.Color(PALETTE.grass), cMeadow = new THREE.Color(PALETTE.meadow);
  const cSand = new THREE.Color(PALETTE.sand), cRock = new THREE.Color(PALETTE.rock);
  const cSnow = new THREE.Color(0xf4f7ff), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = heightAt(x, z);
    pos.setY(i, h);
    const n = 0.5 + 0.5 * Math.sin(x * 0.35 + z * 0.23) * Math.cos(z * 0.31);
    c.copy(cGrass).lerp(cMeadow, n * 0.7);
    if (h < 1.4) c.copy(cSand);
    if (h > 13) c.lerp(cRock, clamp((h - 13) / 8, 0, 1));
    if (h > 24) c.lerp(cSnow, clamp((h - 24) / 7, 0, 1));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  ground.receiveShadow = true; scene.add(ground);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(900, 48),
    mat(PALETTE.water, { roughness: 0.35, transparent: true, opacity: 0.92 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.7; scene.add(sea);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(30, 36),
    mat(0x54c6de, { roughness: 0.2, transparent: true, opacity: 0.9 }));
  lake.rotation.x = -Math.PI / 2; lake.position.set(104, heightAt(104, -78) + 1.15, -78); scene.add(lake);
  animatedWorld.push({ update: (t) => { sea.position.y = -0.7 + Math.sin(t * 0.5) * 0.12; } });
}

function roadRibbon(points, width, texture) {
  const verts = [], uvs = [], idx = [];
  points.forEach((p, i) => {
    const q = points[Math.min(i + 1, points.length - 1)], o = points[Math.max(i - 1, 0)];
    let dx = q.x - o.x, dz = q.z - o.z; const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
    for (const s of [-1, 1]) {
      const x = p.x - dz * width / 2 * s, z = p.z + dx * width / 2 * s;
      verts.push(x, heightAt(x, z) + 0.14, z); uvs.push(s < 0 ? 0 : 1, i * 0.55);
    }
    if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95 }));
  m.receiveShadow = true; return m;
}
export const roadPaths = [];
function buildRoads(scene) {
  const asphalt = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#4a4e5e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f7e8b0'; ctx.fillRect(w / 2 - 3, 8, 6, 52);
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(4, 0, 4, h); ctx.fillRect(w - 8, 0, 4, h);
  });
  const ring = [];
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    ring.push({ x: Math.cos(a) * ROAD_LOOP.rx, z: Math.sin(a) * ROAD_LOOP.rz });
  }
  roadPaths.push(ring); scene.add(roadRibbon(ring, 8, asphalt));
  for (const l of LANDMARKS) { // spoke from ring toward each landmark
    const a = Math.atan2(l.z / ROAD_LOOP.rz, l.x / ROAD_LOOP.rx);
    const from = { x: Math.cos(a) * ROAD_LOOP.rx, z: Math.sin(a) * ROAD_LOOP.rz };
    const pts = [];
    for (let i = 0; i <= 14; i++) pts.push({ x: lerp(from.x, l.x, i / 14), z: lerp(from.z, l.z, i / 14) });
    roadPaths.push(pts); scene.add(roadRibbon(pts, 6.5, asphalt));
  }
  const town = [];
  for (let i = 0; i <= 14; i++) town.push({ x: 0, z: lerp(104, 40, i / 14) });
  roadPaths.push(town); scene.add(roadRibbon(town, 9, asphalt));
}

function house(x, z, rot, wall, roof, scale = 1) {
  const g = new THREE.Group(), y = heightAt(x, z);
  const facade = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#00000000'; ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffe9a8';
    for (const [wx, wy] of [[18, 22], [82, 22], [18, 70], [82, 70]]) ctx.fillRect(wx, wy, 26, 30);
    ctx.fillStyle = '#6b4226'; ctx.fillRect(52, 66, 24, 62);
  });
  const body = box(8, 6, 7, wall, 0, 3, 0); g.add(body);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 5.6),
    new THREE.MeshStandardMaterial({ map: facade, transparent: true, emissive: 0xffc46b, emissiveIntensity: 0.25 }));
  face.position.set(0, 3, 3.56); g.add(face);
  const r = prismRoof(8.6, 3.4, 7.6, roof); r.position.y = 7.7; g.add(r);
  g.add(box(0.9, 2.2, 0.9, 0x9a6a55, 2.4, 8.2, -1));
  g.position.set(x, y, z); g.rotation.y = rot; g.scale.setScalar(scale);
  return g;
}
function buildTown(scene) {
  const walls = [0xfff3d6, 0xffd9c0, 0xcfe8ff, 0xffe3ec, 0xd8f3dc, 0xfff0b3];
  const roofs = [PALETTE.roofRed, PALETTE.roofTeal, 0x7b5ea7, 0xe07a3f, 0x4a7fb5];
  let n = 0;
  for (let gx = -3; gx <= 3; gx++) for (let gz = 0; gz < 4; gz++) {
    if (gx === 0 || (gx === 1 && gz === 1)) continue;
    const x = gx * 15 + (rand() - 0.5) * 4, z = 42 + gz * 17 + (rand() - 0.5) * 4;
    scene.add(house(x, z, gx < 0 ? Math.PI / 2 : -Math.PI / 2, walls[n % 6], roofs[n % 5], 0.9 + rand() * 0.35)); n++;
  }
  // Clock tower at the town square — the cover landmark.
  const tower = new THREE.Group(), tx = 14, tz = 58;
  tower.add(box(7, 24, 7, 0xf3e5c8, 0, 12, 0));
  tower.add(box(8.4, 6, 8.4, 0xc94f4f, 0, 27, 0));
  const spire = new THREE.Mesh(new THREE.ConeGeometry(5.4, 9, 4), mat(0x2f8f8a));
  spire.position.y = 34.5; spire.rotation.y = Math.PI / 4; spire.castShadow = true; tower.add(spire);
  const clockFace = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#fff8e6'; ctx.beginPath(); ctx.arc(64, 64, 58, 0, 7); ctx.fill();
    ctx.strokeStyle = '#33415c'; ctx.lineWidth = 7; ctx.stroke();
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64, 26); ctx.moveTo(64, 64); ctx.lineTo(94, 78); ctx.stroke();
  });
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(2.7, 28), new THREE.MeshStandardMaterial({ map: clockFace, emissive: 0xffe2a0, emissiveIntensity: 0.35 }));
    f.position.set(Math.sin(rot) * 4.26, 27, Math.cos(rot) * 4.26); f.rotation.y = rot; tower.add(f);
  }
  tower.position.set(tx, heightAt(tx, tz), tz); scene.add(tower);
  // Market stalls with striped awnings around the square.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 17 - 4, z = 62 + Math.sin(a) * 13;
    const stall = new THREE.Group();
    stall.add(box(4.4, 1.6, 2.6, 0xa9744f, 0, 0.9, 0));
    const awn = box(5, 0.25, 3.4, [0xff6b6b, 0x2fbf9b, 0xffb84d][i % 3], 0, 3.1, 0);
    awn.rotation.z = 0.12; stall.add(awn);
    for (const sx of [-2, 2]) stall.add(box(0.22, 3, 0.22, 0x7a4a2b, sx, 1.5, 1.2));
    for (let k = 0; k < 5; k++) stall.add(box(0.55, 0.55, 0.55, [0xff8a66, 0xffd93d, 0x95d96b][k % 3], -1.6 + k * 0.8, 1.95, 0));
    stall.position.set(x, heightAt(x, z), z); stall.rotation.y = -a; scene.add(stall);
  }
  // Depot: big barn + parcel crates + sign post.
  const depot = new THREE.Group();
  depot.add(box(16, 8, 11, 0xe8a15c, 0, 4, 0));
  const dr = prismRoof(17, 4.5, 12, 0x8a4b3a); dr.position.y = 10.2; depot.add(dr);
  depot.add(box(6, 5.5, 0.4, 0x6b4226, 0, 2.75, 5.6));
  for (let i = 0; i < 7; i++) depot.add(box(1.5, 1.5, 1.5, i % 2 ? 0xc98d54 : 0xe0aa6e, -10 + (i % 4) * 1.8, 0.75 + Math.floor(i / 4) * 1.5, 7));
  depot.position.set(-16, heightAt(-16, 84), 84); scene.add(depot);
}

function buildLandmarks(scene) {
  const at = (g, l) => { g.position.set(l.x, heightAt(l.x, l.z), l.z); scene.add(g); return g; };
  const byId = Object.fromEntries(LANDMARKS.map((l) => [l.id, l]));
  { // Lantern Lighthouse: striped tower, rotating beam.
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(3.4 - i * 0.28, 3.7 - i * 0.28, 4.4, 14), mat(i % 2 ? 0xffffff : 0xe84f4f));
      seg.position.y = 2.2 + i * 4.4; seg.castShadow = true; g.add(seg);
    }
    g.add(box(5.4, 1, 5.4, 0x33415c, 0, 22.6, 0));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.7, 16, 12),
      mat(0xffe9a8, { emissive: 0xffd76b, emissiveIntensity: 2.2 }));
    lamp.position.y = 24.6; g.add(lamp);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(3, 3.4, 12), mat(0x33415c));
    cap.position.y = 27.6; g.add(cap);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(4.5, 42, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
    beam.rotation.z = Math.PI / 2; beam.position.set(21, 24.6, 0);
    const pivot = new THREE.Group(); pivot.add(beam); pivot.position.y = 0; g.add(pivot);
    animatedWorld.push({ update: (t) => { pivot.rotation.y = t * 0.45; } });
    at(g, byId.lighthouse);
  }
  { // Highwatch Castle on its hill.
    const g = new THREE.Group();
    g.add(box(26, 11, 20, 0xb9bdd1, 0, 5.5, 0));
    for (const [x, z, h] of [[-12, -9, 20], [12, -9, 17], [-12, 9, 16], [12, 9, 22]]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.2, h, 10), mat(0xa8adc4));
      t.position.set(x, h / 2, z); t.castShadow = true; g.add(t);
      const c = new THREE.Mesh(new THREE.ConeGeometry(4.6, 6, 10), mat(0x5b6ee1));
      c.position.set(x, h + 3, z); c.castShadow = true; g.add(c);
    }
    const keep = box(11, 17, 11, 0xc6cade, 0, 16, 0); g.add(keep);
    const kc = new THREE.Mesh(new THREE.ConeGeometry(8.6, 8, 4), mat(0x5b6ee1));
    kc.position.y = 28.5; kc.rotation.y = Math.PI / 4; kc.castShadow = true; g.add(kc);
    g.add(box(5, 7, 0.6, 0x4a3525, 0, 3.5, 10.2));
    for (let i = -2; i <= 2; i++) g.add(box(0.35, 4.5, 0.12, 0xffd93d, i * 4.4, 21.5, 5.6, { emissive: 0xffb84d, emissiveIntensity: 0.7 }));
    const flag = box(3.4, 1.6, 0.12, 0xff6b6b, 1.8, 33.6, 0); g.add(flag);
    animatedWorld.push({ update: (t) => { flag.rotation.y = Math.sin(t * 3) * 0.35; } });
    at(g, byId.castle);
  }
  { // Golden Windmill with turning sails.
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.6, 15, 10), mat(0xf7ead1));
    body.position.y = 7.5; body.castShadow = true; g.add(body);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(4, 4, 10), mat(0xe07a3f));
    cap.position.y = 17; g.add(cap);
    const sails = new THREE.Group(); sails.position.set(0, 14.5, 4.4);
    for (let i = 0; i < 4; i++) {
      const blade = box(1.7, 9.5, 0.18, 0xfff3d6, 0, 5.2, 0);
      const holder = new THREE.Group(); holder.add(blade); holder.rotation.z = (i / 4) * Math.PI * 2; sails.add(holder);
    }
    g.add(sails);
    animatedWorld.push({ update: (t) => { sails.rotation.z = t * 0.55; } });
    for (let i = 0; i < 9; i++) { // wheat-gold field rows
      const row = box(26, 0.5, 1.6, i % 2 ? 0xf2c94c : 0xe8b53a, 4, 0.25, 12 + i * 2.6);
      g.add(row);
    }
    at(g, byId.windmill);
  }
  { // Star Observatory: dome + telescope.
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, 8, 14), mat(0xdfe6f5));
    base.position.y = 4; base.castShadow = true; g.add(base);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x7bdff2, { roughness: 0.4 }));
    dome.position.y = 8; dome.castShadow = true; g.add(dome);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 11, 10), mat(0x33415c));
    scope.position.set(4.5, 13, 0); scope.rotation.z = -0.8; g.add(scope);
    g.add(box(3, 4.5, 0.5, 0x33415c, 0, 2.25, 7.6));
    at(g, byId.observatory);
  }
  { // Sunberry Farm: barn, crop rows, fence.
    const g = new THREE.Group();
    g.add(box(13, 7, 9, 0xc94f4f, 0, 3.5, 0));
    const r = prismRoof(14, 4, 10, 0x7a4a2b); r.position.y = 9; g.add(r);
    g.add(box(4.5, 5, 0.4, 0xfff3d6, 0, 2.5, 4.6));
    for (let i = 0; i < 7; i++) g.add(box(30, 0.45, 2, i % 2 ? 0x7bc95e : 0x5da84e, 2, 0.22, 10 + i * 3.4));
    for (let i = 0; i < 12; i++) g.add(box(0.3, 1.4, 0.3, 0xa9744f, -16 + i * 3, 0.7, 8));
    at(g, byId.farm);
  }
  { // Moth Harbor: pier, boats, crates.
    const g = new THREE.Group();
    g.add(box(5, 0.7, 34, 0xa9744f, 0, 0.8, 14));
    for (let i = 0; i < 6; i++) for (const s of [-2.2, 2.2]) g.add(box(0.5, 2.4, 0.5, 0x7a4a2b, s, -0.2, 2 + i * 6));
    for (const [x, z, hull] of [[-8, 24, 0xe84f4f], [8, 30, 0x2f8f8a], [-9, 36, 0xffb84d]]) {
      const boat = new THREE.Group();
      boat.add(box(3.4, 1.6, 9, hull, 0, 0.4, 0));
      boat.add(box(0.28, 7, 0.28, 0x7a4a2b, 0, 4.4, 0));
      const sail = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6.4, 3), mat(0xffffff));
      sail.scale.z = 0.12; sail.position.set(0, 4.6, 0.4); boat.add(sail);
      boat.position.set(x, -0.4, z); g.add(boat);
      animatedWorld.push({ update: (t) => { boat.position.y = -0.4 + Math.sin(t * 1.1 + x) * 0.22; boat.rotation.z = Math.sin(t * 0.9 + z) * 0.05; } });
    }
    g.add(house(10, -4, -0.4, 0xcfe8ff, 0x4a7fb5, 1.05));
    at(g, byId.harbor);
  }
  { // Mirror Lake pier + gazebo.
    const g = new THREE.Group();
    g.add(box(3.4, 0.6, 20, 0xa9744f, 0, 0.7, 4));
    for (const [x, z] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]])
      g.add(box(0.4, 4.6, 0.4, 0xfff3d6, x, 2.3, z - 8));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.4, 3.6, 6), mat(0x2fbf9b));
    roof.position.set(0, 6.4, -8); roof.castShadow = true; g.add(roof);
    at(g, byId.lake);
  }
}

function buildNature(scene) {
  const spots = [];
  let guard = 0;
  while (spots.length < 340 && guard++ < 6000) {
    const x = (rand() - 0.5) * 430, z = (rand() - 0.5) * 400, h = heightAt(x, z);
    if (h < 1.2 || h > 21) continue;
    if (Math.abs(Math.hypot(x / ROAD_LOOP.rx, z / ROAD_LOOP.rz) - 1) * 120 < 9) continue;
    if (LANDMARKS.some((l) => distance2D(x, z, l.x, l.z) < 17)) continue;
    if (distance2D(x, z, 0, 62) < 46) continue;
    spots.push({ x, z, h, s: 0.8 + rand() * 0.9, pine: rand() < 0.55 });
  }
  const dummy = new THREE.Object3D();
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.5, 2.6, 6), mat(PALETTE.trunk), spots.length);
  const pines = spots.filter((s) => s.pine), leafs = spots.filter((s) => !s.pine);
  const pineMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(2.3, 6.4, 8), mat(PALETTE.pine), pines.length);
  const leafMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.5, 0), mat(PALETTE.leaf), leafs.length);
  spots.forEach((s, i) => {
    dummy.position.set(s.x, s.h + 1.3 * s.s, s.z); dummy.scale.setScalar(s.s); dummy.rotation.y = rand() * 6.3;
    dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
  });
  pines.forEach((s, i) => {
    dummy.position.set(s.x, s.h + 5.4 * s.s, s.z); dummy.scale.setScalar(s.s); dummy.rotation.y = rand() * 6.3;
    dummy.updateMatrix(); pineMesh.setMatrixAt(i, dummy.matrix);
  });
  leafs.forEach((s, i) => {
    dummy.position.set(s.x, s.h + 4.6 * s.s, s.z); dummy.scale.set(s.s, s.s * 1.15, s.s); dummy.rotation.y = rand() * 6.3;
    dummy.updateMatrix(); leafMesh.setMatrixAt(i, dummy.matrix);
  });
  for (const m of [trunks, pineMesh, leafMesh]) { m.castShadow = true; scene.add(m); }
  // Flower drifts + rocks for ground detail that reads in screenshots.
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.34, 0),
    new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), 420);
  const flowerColors = [0xff8fab, 0xffd93d, 0xffffff, 0xc9b8ff, 0xff8a66].map((c) => new THREE.Color(c));
  for (let i = 0; i < 420; i++) {
    const x = (rand() - 0.5) * 400, z = (rand() - 0.5) * 370;
    dummy.position.set(x, heightAt(x, z) + 0.35, z); dummy.scale.setScalar(0.8 + rand());
    dummy.rotation.set(0, rand() * 6, 0); dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix); flowers.setColorAt(i, flowerColors[i % 5]);
  }
  scene.add(flowers);
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.4, 0), mat(PALETTE.rock), 90);
  for (let i = 0; i < 90; i++) {
    const x = (rand() - 0.5) * 430, z = (rand() - 0.5) * 400;
    dummy.position.set(x, heightAt(x, z) + 0.4, z);
    dummy.scale.set(0.6 + rand() * 1.8, 0.5 + rand(), 0.6 + rand() * 1.8);
    dummy.rotation.set(rand(), rand() * 6, rand()); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.castShadow = true; scene.add(rocks);
  // Lamp posts along the town street and ring road — warm dots at dusk.
  const lampGlow = mat(0xffe9a8, { emissive: 0xffc46b, emissiveIntensity: 1.6 });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const x = Math.cos(a) * (ROAD_LOOP.rx + 6), z = Math.sin(a) * (ROAD_LOOP.rz + 6);
    const post = new THREE.Group();
    post.add(box(0.28, 4.6, 0.28, 0x33415c, 0, 2.3, 0));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), lampGlow);
    bulb.position.y = 4.9; post.add(bulb);
    post.position.set(x, heightAt(x, z), z); scene.add(post);
  }
}

function buildSkyLife(scene) {
  const cloudMat = mat(0xffffff, { transparent: true, opacity: 0.92, roughness: 1 });
  for (let i = 0; i < 16; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + Math.floor(rand() * 3);
    for (let k = 0; k < puffs; k++) {
      const p = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + rand() * 5, 0), cloudMat);
      p.position.set(k * 6 - puffs * 3, rand() * 2, (rand() - 0.5) * 6); p.scale.y = 0.55; cloud.add(p);
    }
    cloud.position.set((rand() - 0.5) * 560, 74 + rand() * 36, (rand() - 0.5) * 520);
    scene.add(cloud);
    const speed = 0.7 + rand() * 0.8;
    animatedWorld.push({ update: (t, dt) => { cloud.position.x += speed * dt; if (cloud.position.x > 330) cloud.position.x = -330; } });
  }
  for (const [bx, bz, hue] of [[-70, -120, 0xff6b6b], [90, 30, 0x2fbf9b], [-150, 70, 0xffb84d]]) {
    const balloon = new THREE.Group();
    const env = new THREE.Mesh(new THREE.SphereGeometry(5.2, 18, 14), mat(hue, { roughness: 0.6 }));
    env.scale.y = 1.18; env.castShadow = true; balloon.add(env);
    const stripe = new THREE.Mesh(new THREE.SphereGeometry(5.25, 18, 6, 0, Math.PI * 2, 1.15, 0.5), mat(0xfff3d6));
    stripe.scale.y = 1.18; balloon.add(stripe);
    balloon.add(box(2, 1.7, 2, 0xa9744f, 0, -8.2, 0));
    balloon.position.set(bx, 52, bz); scene.add(balloon);
    animatedWorld.push({ update: (t) => {
      balloon.position.y = 52 + Math.sin(t * 0.32 + bx) * 3.4;
      balloon.position.x = bx + Math.sin(t * 0.07 + bz) * 16;
    } });
  }
  for (let i = 0; i < 9; i++) { // gulls circling the harbor
    const bird = new THREE.Group();
    const wingL = box(1.7, 0.08, 0.55, 0xffffff, -0.85, 0, 0), wingR = box(1.7, 0.08, 0.55, 0xffffff, 0.85, 0, 0);
    bird.add(wingL, wingR); scene.add(bird);
    const phase = i * 0.8, radius = 26 + i * 4;
    animatedWorld.push({ update: (t) => {
      const a = t * 0.24 + phase;
      bird.position.set(-76 + Math.cos(a) * radius, 30 + Math.sin(t * 0.7 + phase) * 2.5, 140 + Math.sin(a) * radius);
      bird.rotation.y = -a;
      const flap = Math.sin(t * 7 + phase) * 0.55;
      wingL.rotation.z = flap; wingR.rotation.z = -flap;
    } });
  }
}

export function buildWorld(scene) {
  buildTerrain(scene);
  buildRoads(scene);
  buildTown(scene);
  buildLandmarks(scene);
  buildNature(scene);
  buildSkyLife(scene);
}
export function updateWorld(t, dt) { for (const a of animatedWorld) a.update(t, dt); }
