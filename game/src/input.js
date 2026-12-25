// Keyboard + mouse input: WASD/arrows, drag or pointer-lock to orbit, wheel zoom, action keys.
export const keys = new Set();
export const mouse = { dx: 0, dy: 0, wheel: 0, dragging: false };
const pressedOnce = new Set();

export function initInput(canvas, onAction) {
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (['KeyE', 'KeyM', 'KeyT', 'KeyH', 'Space'].includes(e.code)) onAction(e.code);
    if (e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', (e) => {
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
}
export const axis = (neg, pos) => (keys.has(pos) ? 1 : 0) - (keys.has(neg) ? 1 : 0);
export const moveInput = () => ({
  forward: axis('KeyS', 'KeyW') + axis('ArrowDown', 'ArrowUp'),
  strafe: axis('KeyA', 'KeyD') + axis('ArrowLeft', 'ArrowRight'),
  run: keys.has('ShiftLeft') || keys.has('ShiftRight'),
  brake: keys.has('Space'),
});
export function consumeMouse() {
  const out = { dx: mouse.dx, dy: mouse.dy, wheel: mouse.wheel };
  mouse.dx = mouse.dy = mouse.wheel = 0;
  return out;
}
