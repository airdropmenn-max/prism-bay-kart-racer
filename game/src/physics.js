// physics.js — arcade kart handling: grip, intentional drift, boost and progress.
// Drift is a choice, not a slide: hold it while steering to charge two boost
// tiers, release to fire. Off the asphalt the sand drags hard, so lines matter.
import { CENTERLINE, SAMPLES, SHORTCUT, TRACK_WIDTH, distanceToShortcut, nearestTrackPoint, pointAt } from './track.js';

export const TOTAL_LAPS = 3;

export function placeOnGrid(kart, slot) {
  const row = Math.floor(slot / 2), lane = slot % 2 === 0 ? -46 : 46;
  const at = -11 - row * 7;
  const p = pointAt(at, lane);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
  kart.vx = 0; kart.vy = 0; kart.speed = 0;
  kart.trackIndex = ((at % SAMPLES) + SAMPLES) % SAMPLES;
  kart.progress = at - (slot % 2) * 0.5; kart.lap = 1; kart.position = slot + 1;
  kart.item = null; kart.shield = 0; kart.boost = 0; kart.spin = 0; kart.invuln = 0;
  kart.drifting = 0; kart.driftCharge = 0; kart.finished = false; kart.finishTime = 0;
  kart.lane = lane; kart.skid = [];
}

function updateProgress(kart) {
  const near = nearestTrackPoint(kart.x, kart.y, kart.trackIndex);
  let delta = near.index - kart.trackIndex;
  if (delta > SAMPLES / 2) delta -= SAMPLES;
  if (delta < -SAMPLES / 2) delta += SAMPLES;
  delta = Math.max(-7, Math.min(7, delta)); // the shortcut pays out smoothly, never teleports
  kart.progress += delta;
  kart.trackIndex = near.index;
  kart.offroad = near.dist > TRACK_WIDTH / 2 && distanceToShortcut(kart.x, kart.y) > SHORTCUT.width / 2;
  kart.lap = Math.max(1, Math.min(TOTAL_LAPS, Math.floor(kart.progress / SAMPLES) + 1));
  return near;
}

// control: { throttle -1..1, steer -1..1, drift bool }
export function stepKart(kart, control, dt, state) {
  kart.shield = Math.max(0, kart.shield - dt);
  kart.invuln = Math.max(0, kart.invuln - dt);
  kart.boost = Math.max(0, kart.boost - dt);
  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.vx *= Math.pow(0.12, dt); kart.vy *= Math.pow(0.12, dt);
    kart.x += kart.vx * dt; kart.y += kart.vy * dt;
    kart.speed = Math.hypot(kart.vx, kart.vy);
    updateProgress(kart);
    return;
  }
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  const forward = kart.vx * fx + kart.vy * fy;
  const wantsDrift = control.drift && Math.abs(control.steer) > 0.15 && forward > 150;
  if (wantsDrift) {
    kart.drifting = control.steer;
    kart.driftCharge = Math.min(1.6, kart.driftCharge + dt);
  } else {
    if (kart.drifting !== 0 && kart.driftCharge > 0.45) {
      kart.boost = Math.max(kart.boost, kart.driftCharge > 1.05 ? 1.15 : 0.65);
      if (kart.isPlayer) state.message = kart.driftCharge > 1.05 ? 'PRISM BOOST!' : 'DRIFT BOOST!';
      state.messageT = 1.1;
    }
    kart.drifting = 0; kart.driftCharge = 0;
  }
  const turnRate = (kart.drifting ? 2.85 : 2.15) * Math.min(1, Math.abs(forward) / 130 + 0.12);
  kart.angle += control.steer * turnRate * dt * (forward < -5 ? -1 : 1);

  const topSpeed = kart.boost > 0 ? 640 : kart.offroad ? 205 : 448 * kart.skill + 22;
  const engine = control.throttle > 0
    ? (forward < topSpeed ? 360 + (kart.boost > 0 ? 330 : 0) : 0)
    : control.throttle < 0 ? (forward > 20 ? -520 : -190) : 0;
  kart.vx += Math.cos(kart.angle) * engine * dt;
  kart.vy += Math.sin(kart.angle) * engine * dt;

  // Grip: kill lateral velocity fast normally, slowly while drifting.
  const nx = Math.cos(kart.angle), ny = Math.sin(kart.angle);
  const f = kart.vx * nx + kart.vy * ny;
  const lx = kart.vx - nx * f, ly = kart.vy - ny * f;
  const grip = Math.exp(-(kart.drifting ? 2.1 : 8.5) * dt);
  kart.vx = nx * f + lx * grip;
  kart.vy = ny * f + ly * grip;
  const drag = Math.exp(-(kart.offroad ? 1.15 : 0.28) * dt);
  kart.vx *= drag; kart.vy *= drag;
  if (control.throttle === 0 && kart.boost === 0) { kart.vx *= Math.exp(-0.7 * dt); kart.vy *= Math.exp(-0.7 * dt); }

  kart.x += kart.vx * dt; kart.y += kart.vy * dt;
  kart.x = Math.max(45, Math.min(2555, kart.x));
  kart.y = Math.max(45, Math.min(1655, kart.y));
  kart.speed = Math.hypot(kart.vx, kart.vy);
  kart.wheelSpin += kart.speed * dt * 0.05;
  updateProgress(kart);

  if (kart.drifting && kart.speed > 170) {
    kart.skid.push({ x: kart.x - nx * 24, y: kart.y - ny * 24, t: 1.4 });
    if (kart.skid.length > 90) kart.skid.shift();
    state.particles.push({
      x: kart.x - nx * 26, y: kart.y - ny * 26,
      vx: -kart.vx * 0.25 + (Math.random() - 0.5) * 90, vy: -kart.vy * 0.25 + (Math.random() - 0.5) * 90,
      t: 0.4, colour: kart.driftCharge > 1.05 ? '#4cc9f0' : kart.driftCharge > 0.45 ? '#ffb703' : '#e8f4f8', size: 4,
    });
  }
  if (kart.boost > 0) {
    state.particles.push({
      x: kart.x - nx * 34, y: kart.y - ny * 34, vx: -nx * 190, vy: -ny * 190,
      t: 0.34, colour: Math.random() < 0.5 ? '#ff8c42' : '#ffd166', size: 11,
    });
  }
  for (const s of kart.skid) s.t -= dt;
  kart.skid = kart.skid.filter((s) => s.t > 0);
}

// Gentle body contact: karts shove, they never merge or launch each other.
export function collideKarts(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 52) {
        const push = (52 - d) / 2, ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
        a.vx -= ux * 26; a.vy -= uy * 26; b.vx += ux * 26; b.vy += uy * 26;
      }
    }
  }
}

export function rankKarts(karts) {
  const sorted = [...karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((k, i) => { k.position = i + 1; });
  return sorted;
}

export function resetToTrack(kart) {
  const p = CENTERLINE[kart.trackIndex];
  kart.x = p.x; kart.y = p.y; kart.angle = Math.atan2(p.ty, p.tx);
  kart.vx = 0; kart.vy = 0; kart.spin = 0; kart.invuln = Math.max(kart.invuln, 1);
}
