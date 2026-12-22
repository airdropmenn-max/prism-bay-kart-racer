// ai.js — rival drivers: racing lines, braking for bends, item timing, rubber-banding.
// Each rival has a preferred lane and occasionally tries the dirt shortcut,
// so the field spreads over the whole road instead of forming a train.
import { CENTERLINE, SAMPLES, SHORTCUT, pointAt, wrapIndex } from './track.js';
import { useItem } from './items.js';

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function aiControl(state, kart, dt, rng) {
  kart.laneTimer -= dt;
  if (kart.laneTimer <= 0) {
    kart.laneTimer = 2.4 + rng() * 3.2;
    kart.lane = -58 + rng() * 116;
  }
  const player = state.karts[0];
  const gap = player.progress - kart.progress;
  const rubber = Math.max(-0.045, Math.min(0.07, gap / 2600)); // mild: comebacks, not teleporting

  // Shortcut temptation: near the hairpin neck some rivals cut the dirt.
  const nearShortcutEntry = Math.hypot(kart.x - SHORTCUT.ax, kart.y - SHORTCUT.ay) < 150;
  let target;
  if ((nearShortcutEntry && kart.index % 3 === 1) || kart.onShortcut) {
    kart.onShortcut = Math.hypot(kart.x - SHORTCUT.bx, kart.y - SHORTCUT.by) > 95;
    target = { x: SHORTCUT.bx, y: SHORTCUT.by };
  } else {
    const look = 15 + Math.round(kart.speed / 34);
    target = pointAt(kart.trackIndex + look, kart.lane * 0.82);
  }
  const want = Math.atan2(target.y - kart.y, target.x - kart.x);
  const steer = Math.max(-1, Math.min(1, angleDiff(want, kart.angle) * 2.4));

  // Brake by looking at how much the road bends ahead.
  const here = CENTERLINE[wrapIndex(kart.trackIndex + 6)];
  const ahead = CENTERLINE[wrapIndex(kart.trackIndex + 34)];
  const bend = Math.abs(angleDiff(Math.atan2(ahead.ty, ahead.tx), Math.atan2(here.ty, here.tx)));
  const cornerSpeed = 470 - bend * 300;
  const pace = (kart.skill + rubber) * (kart.finished ? 0.72 : 1);
  const throttle = kart.speed > cornerSpeed * pace + 60 ? -0.25 : 1;
  const drift = bend > 0.62 && kart.speed > 300 && Math.abs(steer) > 0.45;

  kart.itemTimer -= dt;
  if (kart.item && kart.itemTimer <= 0) {
    const someoneAhead = state.karts.some((o) => o !== kart && o.progress > kart.progress && o.progress - kart.progress < 90);
    if (kart.item !== 'orb' || someoneAhead) {
      useItem(state, kart);
      kart.itemTimer = 3 + rng() * 4;
    } else kart.itemTimer = 0.8;
  }
  return { throttle, steer, drift };
}

export { SAMPLES };
