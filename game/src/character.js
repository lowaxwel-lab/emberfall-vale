// The courier character, her parcel scooter, and the quest beacon marker.
import * as THREE from '../vendor/three.min.js';

const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...opts });
function part(geo, color, x, y, z, opts) {
  const m = new THREE.Mesh(geo, mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; return m;
}

export function buildCourier() {
  const g = new THREE.Group();
  const legL = part(new THREE.BoxGeometry(0.34, 0.95, 0.38), 0x33415c, -0.24, 0.48, 0);
  const legR = legL.clone(); legR.position.x = 0.24;
  legL.geometry.translate(0, -0.42, 0); legR.geometry = legL.geometry;
  legL.position.y = legR.position.y = 0.92;
  const body = part(new THREE.CapsuleGeometry(0.52, 0.75, 4, 10), 0xff7a59, 0, 1.62, 0);
  const belt = part(new THREE.CylinderGeometry(0.54, 0.56, 0.22, 12), 0xfff3d6, 0, 1.22, 0);
  const armGeo = new THREE.BoxGeometry(0.3, 0.95, 0.32); armGeo.translate(0, -0.4, 0);
  const armL = part(armGeo, 0xff7a59, -0.72, 2.02, 0);
  const armR = part(armGeo, 0xff7a59, 0.72, 2.02, 0);
  const head = part(new THREE.SphereGeometry(0.46, 18, 14), 0xf2c09a, 0, 2.62, 0);
  const hair = part(new THREE.SphereGeometry(0.5, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), 0x5b3a29, 0, 2.72, -0.04);
  const cap = part(new THREE.CylinderGeometry(0.5, 0.52, 0.2, 14), 0x2fbf9b, 0, 2.98, 0);
  const brim = part(new THREE.BoxGeometry(0.62, 0.08, 0.5), 0x2fbf9b, 0, 2.9, 0.55);
  const scarf = part(new THREE.TorusGeometry(0.36, 0.15, 8, 16), 0xffd93d, 0, 2.28, 0);
  scarf.rotation.x = Math.PI / 2;
  const scarfTail = part(new THREE.BoxGeometry(0.34, 0.85, 0.1), 0xffd93d, 0.3, 1.95, -0.5);
  scarfTail.rotation.x = 0.35;
  const pack = part(new THREE.BoxGeometry(0.85, 0.95, 0.5), 0xc98d54, 0, 1.78, -0.62); // parcel backpack
  const packTape = part(new THREE.BoxGeometry(0.87, 0.18, 0.52), 0xfff3d6, 0, 1.78, -0.62);
  const shadowBlob = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20),
    new THREE.MeshBasicMaterial({ color: 0x1d2b1d, transparent: true, opacity: 0.28, depthWrite: false }));
  shadowBlob.rotation.x = -Math.PI / 2; shadowBlob.position.y = 0.06;
  g.add(legL, legR, body, belt, armL, armR, head, hair, cap, brim, scarf, scarfTail, pack, packTape, shadowBlob);
  return { group: g, legL, legR, armL, armR, body, scarfTail, pack };
}
export function animateCourier(c, speed, t, riding) {
  const swing = riding ? 0 : Math.min(1, speed / 7) * Math.sin(t * (4 + speed * 1.1)) * 0.75;
  c.legL.rotation.x = riding ? -1.15 : swing;
  c.legR.rotation.x = riding ? -1.15 : -swing;
  c.armL.rotation.x = riding ? -0.85 : -swing * 0.8;
  c.armR.rotation.x = riding ? -0.85 : swing * 0.8;
  c.body.position.y = 1.62 + (riding ? 0 : Math.abs(Math.sin(t * (4 + speed * 1.1))) * 0.07 * Math.min(1, speed / 6));
  c.scarfTail.rotation.x = 0.35 + Math.min(1.1, speed * 0.06) + Math.sin(t * 6) * 0.08;
}

export function buildScooter() {
  const g = new THREE.Group();
  const bodyMat = { roughness: 0.45 };
  const deck = part(new THREE.BoxGeometry(0.85, 0.32, 2.9), 0xe84f6b, 0, 0.62, 0, bodyMat);
  const nose = part(new THREE.SphereGeometry(0.62, 14, 10), 0xe84f6b, 0, 0.95, 1.35, bodyMat);
  nose.scale.set(0.85, 1.05, 0.9);
  const seat = part(new THREE.BoxGeometry(0.8, 0.3, 1.5), 0x33415c, 0, 1.12, -0.45);
  const stem = part(new THREE.CylinderGeometry(0.09, 0.09, 1.25, 8), 0xb9bdd1, 0, 1.55, 1.28);
  stem.rotation.x = 0.32;
  const bars = part(new THREE.CylinderGeometry(0.07, 0.07, 1.25, 8), 0x33415c, 0, 2.08, 1.08);
  bars.rotation.z = Math.PI / 2;
  const lamp = part(new THREE.SphereGeometry(0.24, 12, 10), 0xffe9a8, 0, 1.72, 1.62,
    { emissive: 0xffd76b, emissiveIntensity: 1.8 });
  const crate = part(new THREE.BoxGeometry(1.05, 1.05, 1.05), 0xc98d54, 0, 1.55, -1.45); // delivery crate
  const crateTape = part(new THREE.BoxGeometry(1.07, 0.2, 1.07), 0xfff3d6, 0, 1.55, -1.45);
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.3, 16); wheelGeo.rotateZ(Math.PI / 2);
  const wheelF = part(wheelGeo, 0x2b2f3a, 0, 0.46, 1.42);
  const wheelB = part(wheelGeo, 0x2b2f3a, 0, 0.46, -1.35);
  const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.34, 10); hubGeo.rotateZ(Math.PI / 2);
  const hubF = part(hubGeo, 0xfff3d6, 0, 0.46, 1.42), hubB = part(hubGeo, 0xfff3d6, 0, 0.46, -1.35);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(1.7, 20),
    new THREE.MeshBasicMaterial({ color: 0x1d2b1d, transparent: true, opacity: 0.25, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.05; blob.scale.z = 1.6;
  g.add(deck, nose, seat, stem, bars, lamp, crate, crateTape, wheelF, wheelB, hubF, hubB, blob);
  return { group: g, wheelF, wheelB, hubF, hubB };
}

export function buildQuestBeacon() {
  const g = new THREE.Group();
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, 46, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd93d, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
  pillar.position.y = 23; g.add(pillar);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.28, 10, 36),
    mat(0xffd93d, { emissive: 0xffb84d, emissiveIntensity: 1.1 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.5; g.add(ring);
  const parcel = part(new THREE.BoxGeometry(1.5, 1.5, 1.5), 0xc98d54, 0, 6.4, 0);
  const tape = part(new THREE.BoxGeometry(1.52, 0.3, 1.52), 0xfff3d6, 0, 6.4, 0);
  g.add(parcel, tape);
  return { group: g, ring, parcel, tape,
    update(t) {
      ring.scale.setScalar(1 + Math.sin(t * 3.2) * 0.1);
      parcel.position.y = tape.position.y = 6.4 + Math.sin(t * 2.1) * 0.7;
      parcel.rotation.y = tape.rotation.y = t * 1.4;
      pillar.material.opacity = 0.15 + Math.sin(t * 2.4) * 0.06;
    } };
}
