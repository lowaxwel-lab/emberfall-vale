// Emberfall Vale — shared tuning, palette and landmark data for the whole game.
export const WORLD_SIZE = 460;
export const ROAD_LOOP = { rx: 148, rz: 104 };
export const PALETTE = {
  grass: 0x69b96a, meadow: 0x8fd07a, sand: 0xf2d492, rock: 0x8d8fa3,
  pine: 0x2e7d5b, leaf: 0x4da653, trunk: 0x7a4a2b, water: 0x2e9fc4,
  roofRed: 0xc94f4f, roofTeal: 0x2f8f8a, cream: 0xfff3d6, coral: 0xff8a66,
};
export const LANDMARKS = [
  { id: 'depot', name: 'Emberfall Depot', x: 0, z: 78, color: '#ffb84d', icon: '✉' },
  { id: 'lighthouse', name: 'Lantern Lighthouse', x: -158, z: -92, color: '#ff6b6b', icon: '♜' },
  { id: 'castle', name: 'Highwatch Castle', x: 38, z: -148, color: '#c9b8ff', icon: '♞' },
  { id: 'windmill', name: 'Golden Windmill', x: -124, z: 18, color: '#ffd93d', icon: '✿' },
  { id: 'observatory', name: 'Star Observatory', x: 158, z: -14, color: '#7bdff2', icon: '★' },
  { id: 'farm', name: 'Sunberry Farm', x: 112, z: 96, color: '#95d96b', icon: '❀' },
  { id: 'harbor', name: 'Moth Harbor', x: -76, z: 140, color: '#6bcbef', icon: '⚓' },
  { id: 'lake', name: 'Mirror Lake Pier', x: 104, z: -78, color: '#8be0d4', icon: '≈' },
];
export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const distance2D = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
