// Procedural WebAudio: soft wind, birdsong chirps, scooter hum and delivery chimes. No audio files.
let ctx = null, master = null, engineOsc = null, engineGain = null;
export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // Wind: filtered looping noise.
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    const windGain = ctx.createGain(); windGain.gain.value = 0.035;
    noise.connect(filter).connect(windGain).connect(master); noise.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 160;
    lfo.connect(lfoGain).connect(filter.frequency); lfo.start();
    // Scooter engine, gain driven by speed.
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 55;
    const engineFilter = ctx.createBiquadFilter(); engineFilter.type = 'lowpass'; engineFilter.frequency.value = 380;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(master); engineOsc.start();
    scheduleBird();
  } catch { /* audio is optional */ }
}
function scheduleBird() {
  setTimeout(() => { chirp(); scheduleBird(); }, 2600 + Math.random() * 5200);
}
function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function chirp() {
  const base = 2100 + Math.random() * 900;
  tone(base, 0.14, 'sine', 0.035, 0, base * 1.35);
  tone(base * 1.1, 0.11, 'sine', 0.03, 0.17, base * 0.9);
}
export function setEngine(speed, riding) {
  if (!ctx) return;
  const target = riding ? 0.02 + Math.min(0.06, Math.abs(speed) * 0.003) : 0;
  engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
  engineOsc.frequency.setTargetAtTime(52 + Math.abs(speed) * 4.2, ctx.currentTime, 0.12);
}
export const chimePickup = () => { tone(880, 0.22, 'triangle', 0.14); tone(1318, 0.3, 'triangle', 0.12, 0.1); };
export const chimeDelivered = () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, i * 0.1));
export const thudLand = () => tone(120, 0.16, 'sine', 0.1, 0, 60);
export const chimeStar = () => { tone(1568, 0.18, 'sine', 0.12); tone(2093, 0.28, 'sine', 0.1, 0.07); };
export const chimeLevel = () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, 'triangle', 0.14, i * 0.11));
