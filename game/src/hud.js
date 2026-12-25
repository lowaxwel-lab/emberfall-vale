// HUD: minimap that matches the world, compass strip, quest card with courier level /
// XP bar / star counter, toasts, the Master Courier banner and the full map overlay.
import { LANDMARKS, clamp } from './config.js';
import { roadPaths } from './world.js';
import { TOTAL_STARS } from './quests.js';

const $ = (id) => document.getElementById(id);
export const hud = {
  questTitle: $('quest-title'), questMeta: $('quest-meta'), coins: $('coins'), stars: $('stars'),
  speed: $('speed'), clock: $('clock'), toast: $('toast'), prompt: $('prompt'),
  xpfill: $('xpfill'), levelLine: $('level-line'), banner: $('banner'), tutorial: $('tutorial'),
  minimap: $('minimap').getContext('2d'), compass: $('compass').getContext('2d'),
  bigmap: $('bigmap'), bigmapCtx: $('bigmap-canvas').getContext('2d'),
};
let toastTimer = 0;
export function showToast(text) {
  hud.toast.textContent = text;
  hud.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => hud.toast.classList.remove('show'), 3400);
}
let bannerTimer = 0;
export function showBanner() { // the Level 5 "Master Courier" ending moment
  hud.banner.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => hud.banner.classList.remove('show'), 5200);
}
export function hideTutorial() { hud.tutorial?.classList.add('gone'); }
export function setPrompt(text) {
  hud.prompt.textContent = text || '';
  hud.prompt.style.opacity = text ? 1 : 0;
}

function drawMap(ctx, size, player, quest, zoom, starSpots = []) {
  const scale = size / zoom;
  const px = (x) => size / 2 + (x - player.x) * scale;
  const pz = (z) => size / 2 + (z - player.z) * scale;
  ctx.fillStyle = '#7ec8e3'; ctx.fillRect(0, 0, size, size); // sea
  ctx.fillStyle = '#79c26f';
  ctx.beginPath(); ctx.ellipse(px(0), pz(0), 232 * scale, 202 * scale, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#8fd07a';
  ctx.beginPath(); ctx.ellipse(px(-30), pz(30), 170 * scale, 140 * scale, 0.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#54c6de'; // mirror lake
  ctx.beginPath(); ctx.arc(px(104), pz(-78), 30 * scale, 0, 7); ctx.fill();
  ctx.strokeStyle = '#f7e8b0'; ctx.lineCap = 'round';
  for (const path of roadPaths) {
    ctx.lineWidth = Math.max(2, 7 * scale);
    ctx.beginPath();
    path.forEach((p, i) => (i ? ctx.lineTo(px(p.x), pz(p.z)) : ctx.moveTo(px(p.x), pz(p.z))));
    ctx.stroke();
  }
  // Dashed route line from player to quest target.
  ctx.strokeStyle = '#ff5470'; ctx.lineWidth = 3; ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.moveTo(px(player.x), pz(player.z));
  ctx.lineTo(px(quest.target.x), pz(quest.target.z)); ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const l of LANDMARKS) {
    const x = px(l.x), z = pz(l.z);
    if (x < -20 || z < -20 || x > size + 20 || z > size + 20) continue;
    ctx.fillStyle = l.color;
    ctx.beginPath(); ctx.arc(x, z, Math.max(5, 6.5 * scale * 2), 0, 7); ctx.fill();
    ctx.strokeStyle = '#33415c'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#33415c'; ctx.font = `bold ${Math.max(9, 11 * scale * 2)}px system-ui`;
    ctx.fillText(l.icon, x, z + 0.5);
    if (zoom > 500) { ctx.font = '600 13px system-ui'; ctx.fillText(l.name, x, z + 18); }
  }
  // Uncollected golden stars as twinkling dots.
  ctx.fillStyle = '#ffd93d';
  for (const s of starSpots) {
    if (s.taken) continue;
    const x = px(s.x), z = pz(s.z);
    if (x < -6 || z < -6 || x > size + 6 || z > size + 6) continue;
    ctx.beginPath(); ctx.arc(x, z, 3, 0, 7); ctx.fill();
  }
  // Quest target pulse ring.
  const qx = px(quest.target.x), qz = pz(quest.target.z);
  ctx.strokeStyle = '#ff5470'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(qx, qz, 13 + Math.sin(performance.now() / 220) * 3, 0, 7); ctx.stroke();
  // Player arrow.
  ctx.save();
  ctx.translate(size / 2, size / 2); ctx.rotate(player.heading);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#33415c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.fillStyle = '#33415c'; ctx.font = 'bold 14px system-ui';
  ctx.fillText('N', size / 2, 14);
}
export function updateHud(player, quest, timeOfDay, riding, starSpots = []) {
  hud.questTitle.textContent = quest.stage === 'trial' ? quest.title : `✉ ${quest.title}`;
  const dist = Math.round(quest.distanceTo(player.x, player.z));
  hud.questMeta.textContent = quest.stage === 'deliver'
    ? `→ ${quest.target.name} · ${dist} m · ⏱ ${Math.ceil(quest.timeLeft)}s bonus`
    : quest.stage === 'trial'
      ? `→ ${quest.target.name} · ${dist} m · ⏱ ${Math.ceil(quest.timeLeft)}s left · trials won ${quest.trialsWon}`
      : `→ ${quest.target.name} · ${dist} m · delivered ${quest.delivered}`;
  hud.coins.textContent = `🪙 ${quest.coins}`;
  hud.stars.textContent = `⭐ ${quest.stars}/${TOTAL_STARS}`;
  hud.speed.textContent = riding ? `🛵 ${Math.round(Math.abs(player.speed) * 3.6)} km/h` : `🚶 ${Math.round(Math.abs(player.speed) * 3.6)} km/h`;
  const hh = Math.floor(timeOfDay), mm = Math.floor((timeOfDay - hh) * 60);
  hud.clock.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  hud.xpfill.style.width = `${quest.xpInLevel}%`;
  const cost = quest.upgradeCost;
  hud.levelLine.textContent = quest.master
    ? `🏆 Master Courier Lv${quest.level} · scooter Lv${quest.scooterLevel}${cost ? ` · U upgrade (${cost}🪙)` : ' (max)'}`
    : `Courier Lv${quest.level} (${quest.xpInLevel}/100 XP to Lv${quest.level + 1}) · scooter Lv${quest.scooterLevel}${cost ? ` · U upgrade (${cost}🪙)` : ' (max)'}`;
  drawMap(hud.minimap, 196, player, quest, 440, starSpots);
  drawCompass(player, quest);
  if (hud.bigmap.classList.contains('open')) drawMap(hud.bigmapCtx, 640, player, quest, 520, starSpots);
}
function drawCompass(player, quest) {
  const ctx = hud.compass, w = 420, h = 34;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(20,28,45,.55)';
  ctx.beginPath(); ctx.roundRect(0, 0, w, h, 17); ctx.fill();
  const view = Math.PI * 0.9; // radians shown across the strip
  const rel = (angle) => {
    let d = angle - player.heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return w / 2 + (d / view) * w;
  };
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const dirs = [[0, 'N'], [Math.PI / 2, 'E'], [Math.PI, 'S'], [-Math.PI / 2, 'W']];
  // heading 0 faces -Z (north); compass bearing of a direction vector:
  for (const [bearing, label] of dirs) {
    const x = rel(bearing);
    if (x < 8 || x > w - 8) continue;
    ctx.fillStyle = label === 'N' ? '#ffd93d' : '#ffffff';
    ctx.font = 'bold 15px system-ui'; ctx.fillText(label, x, h / 2);
  }
  for (const l of LANDMARKS) {
    const bearing = Math.atan2(l.x - player.x, -(l.z - player.z));
    const x = rel(bearing);
    if (x < 10 || x > w - 10) continue;
    ctx.fillStyle = l.color; ctx.font = '13px system-ui';
    ctx.fillText(l.icon, x, h / 2 + 1);
  }
  const qb = Math.atan2(quest.target.x - player.x, -(quest.target.z - player.z));
  const qx = clamp(rel(qb), 16, w - 16);
  ctx.fillStyle = '#ff5470'; ctx.font = 'bold 17px system-ui';
  ctx.fillText('◆', qx, h / 2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(w / 2 - 6, 2); ctx.lineTo(w / 2 + 6, 2); ctx.lineTo(w / 2, 10); ctx.fill();
}
export function toggleBigMap() { hud.bigmap.classList.toggle('open'); }
