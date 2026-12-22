// input.js — keyboard and mouse driving, item use, pause and restart.
export function createInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { x: 640, y: 300, down: false, right: false, seen: false };
  const down = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) {
      if (k === ' ' || k === 'e') hooks.onItem();
      if (k === 'p' || k === 'escape') hooks.onPause();
      if (k === 'r') hooks.onRestart();
      if (k === 'm') hooks.onMute();
      if (k === 't') hooks.onReset();
      if (k === 'enter') hooks.onConfirm();
    }
    keys.add(k);
  };
  const up = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    mouse.seen = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) mouse.right = true;
    else { mouse.down = true; hooks.onPointer(mouse.x, mouse.y); }
  });
  window.addEventListener('pointerup', (e) => {
    if (e.button === 2) mouse.right = false; else mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Mouse steering: the kart turns toward the pointer relative to screen centre,
  // which is where the camera keeps the player. Keyboard always wins if touched.
  function read(playerAngle, cameraAngle) {
    let throttle = 0, steer = 0;
    if (keys.has('w') || keys.has('arrowup')) throttle += 1;
    if (keys.has('s') || keys.has('arrowdown')) throttle -= 1;
    if (keys.has('a') || keys.has('arrowleft')) steer -= 1;
    if (keys.has('d') || keys.has('arrowright')) steer += 1;
    if (steer === 0 && mouse.seen) {
      const dx = mouse.x - 640, dy = mouse.y - 400;
      if (Math.hypot(dx, dy) > 70) {
        let diff = Math.atan2(dy, dx) - (playerAngle - cameraAngle);
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        steer = Math.max(-1, Math.min(1, diff * 1.9));
        if (throttle === 0) throttle = 0.92;
      }
    }
    const drift = keys.has('shift') || mouse.right;
    return { throttle, steer, drift };
  }
  return { read, keys, mouse };
}
