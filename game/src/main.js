// Emberfall Vale — main loop: courier + scooter movement, orbit camera, day cycle,
// quest wiring, star collecting, scooter upgrades and localStorage career saves.
import * as THREE from '../vendor/three.min.js';
import { clamp, lerp } from './config.js';
import { buildWorld, updateWorld, heightAt } from './world.js';
import { buildFestival, updateFestival } from './festival.js';
import { buildLife, updateLife, stars as goldStars, collectStarsNear, restoreStars, spawnBurst } from './life.js';
import { buildCourier, animateCourier, buildScooter, buildQuestBeacon } from './character.js';
import { QuestChain, TOTAL_STARS } from './quests.js';
import { initInput, moveInput, consumeMouse } from './input.js';
import { updateHud, showToast, showBanner, hideTutorial, setPrompt, toggleBigMap, hud } from './hud.js';
import { startAudio, setEngine, chimePickup, chimeDelivered, chimeStar, chimeLevel, thudLand } from './audio.js';

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfe3f2, 180, 620);
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 1600);
const sun = new THREE.DirectionalLight(0xfff2d8, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = sun.shadow.camera.bottom = -85;
sun.shadow.camera.right = sun.shadow.camera.top = 85;
sun.shadow.camera.far = 520; sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbfe3ff, 0x6f9e5f, 0.85);
scene.add(hemi);
// Gradient sky dome + sun disc + stars, all procedural.
const skyUniforms = { top: { value: new THREE.Color(0x4aa3e8) }, bottom: { value: new THREE.Color(0xd8f2ff) } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(950, 24, 14), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: skyUniforms,
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP;' +
    'void main(){ float h = clamp(normalize(vP).y * 1.6 + 0.25, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, h), 1.0); }',
}));
scene.add(sky);
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(38, 28),
  new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false, transparent: true, opacity: 0.95 }));
scene.add(sunDisc);
const starGeo = new THREE.BufferGeometry();
{
  const pts = [];
  for (let i = 0; i < 700; i++) {
    const a = Math.random() * Math.PI * 2, e = Math.random() * Math.PI * 0.48 + 0.06, r = 900;
    pts.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
}
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
scene.add(stars);

buildWorld(scene);
buildFestival(scene); // ferris wheel, rainbow arch, carousel, string lights
buildLife(scene); // villagers, traffic, bunting, stalls, petals, collectible stars
const courier = buildCourier(); scene.add(courier.group);
const scooter = buildScooter(); scene.add(scooter.group);
const beacon = buildQuestBeacon(); scene.add(beacon.group);
// Dotted route markers from courier to the quest target, refreshed every frame.
const routeDots = [];
for (let i = 0; i < 26; i++) {
  const d = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xff5470, transparent: true, opacity: 0.85 }));
  scene.add(d); routeDots.push(d);
}

// Floating quest arrow above the courier, always pointing at the target.
const questArrow = new THREE.Group();
const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.6, 4),
  new THREE.MeshStandardMaterial({ color: 0xff5470, emissive: 0xff5470, emissiveIntensity: 0.55, flatShading: true }));
arrowHead.rotation.x = -Math.PI / 2; arrowHead.position.z = 1.15;
const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 1.3),
  arrowHead.material);
questArrow.add(arrowHead, arrowShaft);
scene.add(questArrow);
const quest = new QuestChain();
// Career save: coins, XP/level, stars, scooter level. Guarded so headless / private
// mode / disabled storage can never break the game; shot presets ignore the save.
const SAVE_KEY = 'emberfall-vale-v2';
const paramsEarly = new URLSearchParams(location.search);
function saveGame() {
  if (paramsEarly.get('shot')) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(quest.serialize(goldStars.filter((s) => s.taken).map((s) => s.id)))); }
  catch { /* storage unavailable — play on without saving */ }
}
if (!paramsEarly.get('shot')) {
  try {
    const save = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (save) { quest.restore(save); restoreStars(save.collectedIds); }
  } catch { /* corrupt save — start fresh */ }
}
const player = { x: 2, z: 98, y: 0, vy: 0, heading: 0, speed: 0, grounded: true }; // heading = compass bearing
const vehicle = { x: 5.5, z: 96, heading: 0.4, speed: 0 };
let riding = false;
let camYaw = Math.PI, camPitch = 0.34, camDist = 17; // camYaw: bearing camera sits toward
let timeOfDay = 16.35; // golden hour: warm light from the first second
const params = new URLSearchParams(location.search);

function placeActors() {
  const gy = heightAt(player.x, player.z);
  courier.group.position.set(player.x, gy + player.y + (riding ? 1.02 : 0), player.z);
  courier.group.rotation.y = Math.PI - player.heading;
  scooter.group.position.set(vehicle.x, heightAt(vehicle.x, vehicle.z), vehicle.z);
  scooter.group.rotation.y = Math.PI - vehicle.heading;
  const t = quest.target;
  beacon.group.position.set(t.x, heightAt(t.x, t.z), t.z);
}
function applyShotPreset(name) {
  // Deterministic camera/state presets so screenshots are real renders of the game at its best.
  const presets = {
    // Cover: courier + scooter on the festival main street — clock tower, fountain,
    // market stalls, bunting, villagers, an oncoming town car and a trail of stars.
    cover:  { x: -1.6, z: 93, heading: -0.04, riding: true, camYaw: Math.PI - 0.04, pitch: 0.21, dist: 20, time: 16.35, stage: 'deliver', stop: 0 },
    drive:  { x: 146, z: 26, heading: -0.5, riding: true, camYaw: Math.PI - 0.5, pitch: 0.24, dist: 12.5, time: 15.8, stage: 'trial', stop: 4 },
    map:    { x: 2, z: 70, heading: 0, riding: false, vx: 6, vz: 72, vHeading: 0.3, camYaw: Math.PI, pitch: 0.42, dist: 20, time: 12.1, stage: 'deliver', stop: 4, map: true },
    sunset: { x: -126, z: -56, heading: -0.72, riding: true, camYaw: Math.PI - 0.72, pitch: 0.15, dist: 23, time: 18.25, stage: 'deliver', stop: 1 },
  };
  const p = presets[name];
  if (!p) return false;
  Object.assign(player, { x: p.x, z: p.z, heading: p.heading, speed: p.riding ? 17 : 0 });
  riding = p.riding;
  vehicle.x = p.vx ?? p.x; vehicle.z = p.vz ?? p.z; vehicle.heading = p.vHeading ?? p.heading;
  vehicle.speed = p.riding ? 17 : 0;
  camYaw = p.camYaw; camPitch = p.pitch; camDist = p.dist; timeOfDay = p.time;
  quest.stage = p.stage; quest.stopIndex = p.stop; quest.coins = 340; quest.delivered = 6;
  quest.trialsWon = 2; quest.timeLeft = 74; quest.xp = 265; quest.stars = 18; quest.scooterLevel = 2;
  restoreStars([...Array(16).keys(), 22, 23]); // 18 collected, street stars still shining
  hideTutorial();
  if (p.map) hud.bigmap.classList.add('open');
  placeActors();
  return true;
}
const shotMode = applyShotPreset(params.get('shot'));
if (params.get('t')) timeOfDay = parseFloat(params.get('t')) || timeOfDay;

function onAction(code) {
  startAudio();
  hideTutorial();
  if (code === 'KeyM') toggleBigMap();
  if (code === 'KeyU') {
    const event = quest.tryUpgrade();
    showToast(event.text);
    if (event.kind === 'upgrade') {
      chimeLevel();
      spawnBurst(scene, vehicle.x, heightAt(vehicle.x, vehicle.z) + 2.4, vehicle.z, 0x2fbf9b);
      saveGame();
    }
  }
  if (code === 'KeyT') { timeOfDay = (timeOfDay + 3) % 24; showToast(`🕐 Time set to ${Math.floor(timeOfDay)}:00`); }
  if (code === 'KeyE') {
    if (riding) {
      riding = false;
      player.x = vehicle.x + Math.cos(vehicle.heading) * 2.2;
      player.z = vehicle.z - Math.sin(vehicle.heading) * 2.2;
      player.speed = 0;
      showToast('Parked the scooter 🛵');
    } else if (Math.hypot(player.x - vehicle.x, player.z - vehicle.z) < 4.5) {
      riding = true;
      player.heading = vehicle.heading;
      showToast('Riding! W/S throttle · A/D steer · Space brake');
    }
  }
  if (code === 'Space' && !riding && player.grounded) { player.vy = 7.6; player.grounded = false; }
}
initInput(canvas, onAction);
addEventListener('pointerdown', startAudio, { once: true });
addEventListener('keydown', startAudio, { once: true });

const SKY_KEYS = [ // hour, skyTop, skyBottom, sunColor, sunIntensity, hemiIntensity, fog
  [0, 0x0b1026, 0x1d2a4a, 0x8fb4ff, 0.35, 0.32, 0x16223c],
  [5.5, 0x2c3e70, 0xff9e7a, 0xffb37a, 0.9, 0.5, 0xe8a37c],
  [8, 0x4aa3e8, 0xd8f2ff, 0xfff2d8, 2.6, 0.85, 0xbfe3f2],
  [17, 0x4a9fe0, 0xd8f0ff, 0xffe9bd, 2.45, 0.85, 0xc4e2ee],
  [18.4, 0x5a5fb0, 0xffb37a, 0xff9e5e, 1.7, 0.62, 0xf2b183],
  [19.8, 0x232a55, 0xff7a6b, 0xff8a66, 0.7, 0.42, 0x8a5f7a],
  [21, 0x0b1026, 0x1d2a4a, 0x8fb4ff, 0.35, 0.32, 0x16223c],
  [24, 0x0b1026, 0x1d2a4a, 0x8fb4ff, 0.35, 0.32, 0x16223c],
];
const tmpA = new THREE.Color(), tmpB = new THREE.Color();
function updateSky() {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && timeOfDay > SKY_KEYS[i + 1][0]) i++;
  const a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
  const f = clamp((timeOfDay - a[0]) / (b[0] - a[0]), 0, 1);
  skyUniforms.top.value.copy(tmpA.setHex(a[1])).lerp(tmpB.setHex(b[1]), f);
  skyUniforms.bottom.value.copy(tmpA.setHex(a[2])).lerp(tmpB.setHex(b[2]), f);
  sun.color.copy(tmpA.setHex(a[3])).lerp(tmpB.setHex(b[3]), f);
  sun.intensity = lerp(a[4], b[4], f);
  hemi.intensity = lerp(a[5], b[5], f);
  scene.fog.color.copy(tmpA.setHex(a[6])).lerp(tmpB.setHex(b[6]), f);
  const sunAngle = ((timeOfDay - 6) / 12) * Math.PI; // sunrise east -> sunset west
  const elev = Math.sin(sunAngle), night = elev < -0.04;
  const dir = night
    ? new THREE.Vector3(0.4, 0.8, -0.3)
    : new THREE.Vector3(Math.cos(sunAngle), Math.max(0.14, elev), 0.42).normalize();
  sun.position.set(player.x + dir.x * 260, dir.y * 260, player.z + dir.z * 260);
  sun.target.position.set(player.x, 0, player.z);
  sunDisc.position.set(camera.position.x + dir.x * 860, dir.y * 860, camera.position.z + dir.z * 860);
  sunDisc.lookAt(camera.position);
  sunDisc.material.opacity = night ? 0 : clamp(elev * 3, 0.25, 0.95);
  sunDisc.material.color.setHex(timeOfDay > 17.5 || timeOfDay < 7 ? 0xffb37a : 0xfff3b0);
  stars.material.opacity = clamp(-elev * 2.2, 0, 0.95);
}

function stepPlayer(dt) {
  const input = moveInput();
  if (Math.abs(input.forward) + Math.abs(input.strafe) > 0.05) hideTutorial();
  if (riding) {
    const topSpeed = 27 + quest.scooterLevel * 4.5; // scooter upgrades raise the cap
    const accel = input.forward > 0 ? 15 + quest.scooterLevel * 2.5 : input.forward < 0 ? -11 : 0;
    vehicle.speed += accel * dt;
    vehicle.speed -= vehicle.speed * (input.brake ? 2.6 : 0.35) * dt;
    vehicle.speed = clamp(vehicle.speed, -9, topSpeed);
    vehicle.heading += input.strafe * dt * clamp(Math.abs(vehicle.speed) / 9, 0, 1.5) * Math.sign(vehicle.speed || 1);
    const nx = vehicle.x + Math.sin(vehicle.heading) * vehicle.speed * dt;
    const nz = vehicle.z - Math.cos(vehicle.heading) * vehicle.speed * dt;
    if (heightAt(nx, nz) > -0.4 && Math.hypot(nx, nz) < 228) { vehicle.x = nx; vehicle.z = nz; }
    else vehicle.speed *= 0.4;
    player.x = vehicle.x; player.z = vehicle.z;
    player.heading = vehicle.heading; player.speed = vehicle.speed;
    scooter.group.rotation.z = -input.strafe * clamp(Math.abs(vehicle.speed) / 30, 0, 0.8) * 0.4;
    const spin = vehicle.speed * dt / 0.46;
    scooter.wheelF.rotation.x += spin; scooter.wheelB.rotation.x += spin;
    scooter.hubF.rotation.x += spin; scooter.hubB.rotation.x += spin;
  } else {
    scooter.group.rotation.z = 0;
    const mag = Math.hypot(input.forward, input.strafe);
    const targetSpeed = mag ? (input.run ? 10.5 : 6) : 0;
    player.speed = lerp(player.speed, targetSpeed, 1 - Math.exp(-dt * 7));
    if (mag) {
      const moveBearing = camYaw + Math.PI + Math.atan2(input.strafe, input.forward);
      let d = moveBearing - player.heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      player.heading += d * (1 - Math.exp(-dt * 10));
      const nx = player.x + Math.sin(player.heading) * player.speed * dt;
      const nz = player.z - Math.cos(player.heading) * player.speed * dt;
      if (heightAt(nx, nz) > -0.4 && Math.hypot(nx, nz) < 228) { player.x = nx; player.z = nz; }
    }
    if (!player.grounded) {
      player.y += player.vy * dt; player.vy -= 22 * dt;
      if (player.y <= 0) { player.y = 0; player.grounded = true; thudLand(); }
    }
  }
  setPrompt(!riding && Math.hypot(player.x - vehicle.x, player.z - vehicle.z) < 4.5
    ? 'Press E to ride the parcel scooter 🛵' : riding ? '' : '');
  setEngine(player.speed, riding);
}

function stepCamera(dt) {
  const m = consumeMouse();
  camYaw -= m.dx * 0.0042;
  camPitch = clamp(camPitch + m.dy * 0.0032, 0.04, 1.15);
  camDist = clamp(camDist + m.wheel * 2.2, 8, 42);
  const focus = new THREE.Vector3(player.x, heightAt(player.x, player.z) + 2.6, player.z);
  const desired = new THREE.Vector3(
    focus.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    focus.y + Math.sin(camPitch) * camDist,
    focus.z - Math.cos(camYaw) * Math.cos(camPitch) * camDist);
  desired.y = Math.max(desired.y, heightAt(desired.x, desired.z) + 1.6);
  camera.position.lerp(desired, shotMode ? 1 : 1 - Math.exp(-dt * 5.5));
  camera.lookAt(focus.x, focus.y + 1.2, focus.z);
}

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
placeActors();
stepCamera(1);
hud.tutorial?.addEventListener('pointerdown', hideTutorial);
if (!shotMode && quest.xp > 0)
  setTimeout(() => showToast(`✉ Welcome back, ${quest.master ? 'Master Courier' : `Lv${quest.level} courier`}! Progress restored.`), 600);

let lastFrameMs = performance.now();
let elapsed = shotMode ? 16.2 : 0; // shot presets frame one deterministic lively moment
let shotFrames = 0;
function frame() {
  if (shotMode && ++shotFrames > 110) return; // freeze a settled frame for screenshots
  requestAnimationFrame(frame);
  const nowMs = performance.now();
  const dt = shotMode ? 1 / 60 : Math.min((nowMs - lastFrameMs) / 1000, 0.05); lastFrameMs = nowMs;
  if (!shotMode) {
    elapsed += dt;
    timeOfDay = (timeOfDay + dt / 240) % 24; // a full day in ~16 minutes
    stepPlayer(dt);
  }
  placeActors();
  animateCourier(courier, Math.abs(player.speed), elapsed, riding);
  updateWorld(elapsed, dt);
  updateLife(elapsed, dt);
  updateFestival(elapsed);
  beacon.update(elapsed);
  const t = quest.target;
  questArrow.position.set(player.x, heightAt(player.x, player.z) + (riding ? 5.6 : 4.9) + Math.sin(elapsed * 3.4) * 0.22, player.z);
  questArrow.rotation.y = Math.PI - Math.atan2(t.x - player.x, -(t.z - player.z));
  routeDots.forEach((d, i) => {
    const f = (i + 1) / (routeDots.length + 1);
    const x = lerp(player.x, t.x, f), z = lerp(player.z, t.z, f);
    d.position.set(x, heightAt(x, z) + 1.1 + Math.sin(elapsed * 3 + i * 0.7) * 0.3, z);
    d.visible = f * Math.hypot(t.x - player.x, t.z - player.z) < 150;
  });
  if (!shotMode) { // golden stars: +10 coins, +4 XP, confetti
    for (const s of collectStarsNear(player.x, player.z)) {
      const note = quest.addStar();
      spawnBurst(scene, s.x, heightAt(s.x, s.z) + 2.2, s.z);
      chimeStar();
      if (note === 'master') { showBanner(); chimeLevel(); }
      else showToast(`⭐ Golden star ${quest.stars}/${TOTAL_STARS} — +10 coins${note}`);
      saveGame();
    }
  }
  const event = shotMode ? null : quest.update(dt, player.x, player.z);
  if (event) {
    showToast(event.text);
    if (event.kind === 'pickup') chimePickup(); else chimeDelivered();
    if (event.kind === 'delivered')
      spawnBurst(scene, player.x, heightAt(player.x, player.z) + 3, player.z, 0xff8fab);
    if (event.master) { showBanner(); chimeLevel(); }
    saveGame();
    placeActors();
  }
  stepCamera(dt);
  updateSky();
  updateHud(player, quest, timeOfDay, riding, goldStars);
  renderer.render(scene, camera);
}
frame();
