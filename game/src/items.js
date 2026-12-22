// items.js — prism item boxes, the three pickups and the homing Prism Orb.
// Comeback design: racers at the back draw boosts and orbs, the leader mostly
// draws a shield, so a race is never settled on lap one.
import { ITEM_ROWS, pointAt } from './track.js';

export const ITEM_INFO = {
  boost: { label: 'TURBO', icon: '»', colour: '#ffb703' },
  shield: { label: 'AEGIS', icon: '⬡', colour: '#4cc9f0' },
  orb: { label: 'ORB', icon: '●', colour: '#ef476f' },
};

export function createItemBoxes() {
  const boxes = [];
  for (const at of ITEM_ROWS) {
    for (const lane of [-56, 0, 56]) {
      const p = pointAt(at, lane);
      boxes.push({ x: p.x, y: p.y, at, lane, taken: 0, phase: (at + lane) * 0.37 });
    }
  }
  return boxes;
}

export function rollItem(position, rng) {
  const roll = rng();
  if (position <= 2) return roll < 0.55 ? 'shield' : roll < 0.85 ? 'boost' : 'orb';
  if (position <= 5) return roll < 0.4 ? 'boost' : roll < 0.72 ? 'orb' : 'shield';
  return roll < 0.52 ? 'boost' : roll < 0.9 ? 'orb' : 'shield';
}

// Fire (or trigger) whatever a kart is holding. Returns a message for the HUD.
export function useItem(state, kart) {
  if (!kart.item || kart.spin > 0 || kart.finished) return '';
  const kind = kart.item;
  kart.item = null;
  if (kind === 'boost') { kart.boost = Math.max(kart.boost, 1.5); return 'TURBO!'; }
  if (kind === 'shield') { kart.shield = 9; return 'AEGIS UP'; }
  // Prism Orb: seeks the nearest kart ahead of the shooter.
  let target = null, best = 1e18;
  for (const other of state.karts) {
    if (other === kart || other.finished) continue;
    const gap = other.progress - kart.progress;
    if (gap > 2 && gap < best) { best = gap; target = other; }
  }
  state.orbs.push({
    x: kart.x + Math.cos(kart.angle) * 42, y: kart.y + Math.sin(kart.angle) * 42,
    angle: kart.angle, speed: 620, life: 4.2, owner: kart, target, trail: [],
  });
  return 'ORB AWAY!';
}

// A hit spins a kart exactly once: the orb is consumed and brief invulnerability
// stops chain-spins. A shield eats the hit instead and pops.
export function hitKart(state, kart, source) {
  if (kart.invuln > 0 || kart.spin > 0 || kart.finished) return 'missed';
  if (kart.shield > 0) {
    kart.shield = 0; kart.invuln = 1.2;
    state.bursts.push({ x: kart.x, y: kart.y, t: 0, colour: '#4cc9f0', label: 'BLOCKED!' });
    return 'blocked';
  }
  kart.spin = 1.15; kart.spinDir = kart.x < source.x ? -1 : 1; kart.invuln = 2.4;
  kart.vx *= 0.22; kart.vy *= 0.22; kart.boost = 0; kart.driftCharge = 0;
  state.bursts.push({ x: kart.x, y: kart.y, t: 0, colour: '#ef476f', label: 'SPIN!' });
  return 'spun';
}

export function updateItems(state, dt, rng, events) {
  for (const box of state.boxes) {
    if (box.taken > 0) { box.taken -= dt; continue; }
    for (const kart of state.karts) {
      if (kart.item || kart.finished) continue;
      if (Math.hypot(kart.x - box.x, kart.y - box.y) < 42) {
        box.taken = 6;
        kart.item = rollItem(kart.position, rng);
        if (kart.isPlayer) events.push({ type: 'pickup', item: kart.item });
        break;
      }
    }
  }
  for (const orb of state.orbs) {
    orb.life -= dt;
    if (orb.target && !orb.target.finished) {
      const want = Math.atan2(orb.target.y - orb.y, orb.target.x - orb.x);
      let turn = want - orb.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      orb.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, turn));
    }
    orb.x += Math.cos(orb.angle) * orb.speed * dt;
    orb.y += Math.sin(orb.angle) * orb.speed * dt;
    orb.trail.push({ x: orb.x, y: orb.y });
    if (orb.trail.length > 14) orb.trail.shift();
    for (const kart of state.karts) {
      if (kart === orb.owner || kart.finished) continue;
      if (Math.hypot(kart.x - orb.x, kart.y - orb.y) < 40) {
        const result = hitKart(state, kart, orb.owner);
        if (result !== 'missed') { orb.life = 0; events.push({ type: 'hit', kart, result }); }
        break;
      }
    }
  }
  state.orbs = state.orbs.filter((o) => o.life > 0);
}

export function drawItemBox(ctx, box, time) {
  if (box.taken > 0) return;
  const bob = Math.sin(time * 3.2 + box.phase) * 4;
  ctx.save(); ctx.translate(box.x, box.y + bob); ctx.rotate(Math.sin(time * 2 + box.phase) * 0.18);
  ctx.fillStyle = 'rgba(4,32,44,.30)';
  ctx.beginPath(); ctx.ellipse(2, 18 - bob, 20, 7, 0, 0, 6.29); ctx.fill();
  const grad = ctx.createLinearGradient(-20, -20, 20, 20);
  grad.addColorStop(0, '#ffe66d'); grad.addColorStop(0.5, '#ff8fab'); grad.addColorStop(1, '#4cc9f0');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -24); ctx.lineTo(21, -8); ctx.lineTo(14, 19); ctx.lineTo(-14, 19); ctx.lineTo(-21, -8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#17324a'; ctx.font = 'bold 24px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 1);
  ctx.restore();
}

export function drawOrb(ctx, orb, time) {
  ctx.save();
  orb.trail.forEach((p, i) => {
    ctx.fillStyle = `rgba(239,71,111,${0.08 + i * 0.035})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 5 + i * 0.8, 0, 6.29); ctx.fill();
  });
  ctx.translate(orb.x, orb.y);
  ctx.fillStyle = '#ef476f'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 15 + Math.sin(time * 14) * 2, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-4, -5, 4.5, 0, 6.29); ctx.fill();
  ctx.restore();
}
