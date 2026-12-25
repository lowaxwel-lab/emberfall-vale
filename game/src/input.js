// Keyboard + mouse + touch input: WASD/arrows, drag or pointer-lock to orbit,
// wheel zoom, action keys, and a virtual joystick with on-screen buttons for touch.
export const keys = new Set();
export const mouse = { dx: 0, dy: 0, wheel: 0, dragging: false };
export const joy = { x: 0, y: 0, active: false }; // -1..1, y down-positive
let touchBrake = false;

export function initInput(canvas, onAction) {
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (['KeyE', 'KeyM', 'KeyT', 'KeyH', 'KeyU', 'Space'].includes(e.code)) onAction(e.code);
    if (e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') document.body.classList.add('touch');
    mouse.dragging = true; mouse.lastX = e.clientX; mouse.lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (document.pointerLockElement === canvas) {
      mouse.dx += e.movementX; mouse.dy += e.movementY;
    } else if (mouse.dragging) {
      mouse.dx += e.clientX - mouse.lastX; mouse.dy += e.clientY - mouse.lastY;
      mouse.lastX = e.clientX; mouse.lastY = e.clientY;
    }
  });
  canvas.addEventListener('pointerup', () => { mouse.dragging = false; });
  canvas.addEventListener('dblclick', () => canvas.requestPointerLock?.());
  addEventListener('wheel', (e) => { mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
  if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
  initTouch(onAction);
}

function initTouch(onAction) {
  const pad = document.getElementById('joy'), knob = document.getElementById('joy-knob');
  if (!pad || !knob) return;
  const setKnob = () => { knob.style.transform = `translate(calc(-50% + ${joy.x * 34}px), calc(-50% + ${joy.y * 34}px))`; };
  const move = (e) => {
    const r = pad.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    joy.x = dx; joy.y = dy; setKnob();
  };
  pad.addEventListener('pointerdown', (e) => {
    document.body.classList.add('touch');
    joy.active = true; pad.setPointerCapture(e.pointerId); move(e); e.preventDefault();
  });
  pad.addEventListener('pointermove', (e) => { if (joy.active) move(e); });
  const end = () => { joy.active = false; joy.x = joy.y = 0; setKnob(); };
  pad.addEventListener('pointerup', end);
  pad.addEventListener('pointercancel', end);
  const bind = (id, code) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('pointerdown', (e) => { e.preventDefault(); onAction(code); });
  };
  bind('btn-ride', 'KeyE');
  bind('btn-upgrade', 'KeyU');
  bind('btn-map', 'KeyM');
  const jump = document.getElementById('btn-jump');
  if (jump) {
    jump.addEventListener('pointerdown', (e) => { e.preventDefault(); touchBrake = true; onAction('Space'); });
    jump.addEventListener('pointerup', () => { touchBrake = false; });
    jump.addEventListener('pointercancel', () => { touchBrake = false; });
  }
}
export const axis = (neg, pos) => (keys.has(pos) ? 1 : 0) - (keys.has(neg) ? 1 : 0);
export const moveInput = () => {
  const forward = axis('KeyS', 'KeyW') + axis('ArrowDown', 'ArrowUp') - joy.y;
  const strafe = axis('KeyA', 'KeyD') + axis('ArrowLeft', 'ArrowRight') + joy.x;
  return {
    forward: Math.max(-1, Math.min(1, forward)),
    strafe: Math.max(-1, Math.min(1, strafe)),
    run: keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(joy.x, joy.y) > 0.88,
    brake: keys.has('Space') || touchBrake,
  };
};
export function consumeMouse() {
  const out = { dx: mouse.dx, dy: mouse.dy, wheel: mouse.wheel };
  mouse.dx = mouse.dy = mouse.wheel = 0;
  return out;
}
