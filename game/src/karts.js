// karts.js — the eight original racers, their colours and how a kart is drawn.
// Every kart is distinct by colour, number and helmet so the field reads at a glance.
export const RACERS = [
  { name: 'YOU · Pip', short: 'PIP', body: '#ffcf3f', trim: '#e4572e', helmet: '#fff3d6', skill: 1.0 },
  { name: 'Marina', short: 'MAR', body: '#2ec4b6', trim: '#0b7285', helmet: '#e0fbfc', skill: 0.965 },
  { name: 'Bodo', short: 'BOD', body: '#ef476f', trim: '#9d174d', helmet: '#ffe5ec', skill: 0.95 },
  { name: 'Sable', short: 'SAB', body: '#5a4fcf', trim: '#2b2d7b', helmet: '#d8d4ff', skill: 0.94 },
  { name: 'Fern', short: 'FER', body: '#57cc5e', trim: '#1e7a34', helmet: '#eaffea', skill: 0.93 },
  { name: 'Copper', short: 'COP', body: '#f4842c', trim: '#8a3b12', helmet: '#ffecd9', skill: 0.92 },
  { name: 'Wren', short: 'WRE', body: '#4dabf7', trim: '#1864ab', helmet: '#e7f5ff', skill: 0.91 },
  { name: 'Plum', short: 'PLU', body: '#b565d8', trim: '#5f2a84', helmet: '#f6e8ff', skill: 0.90 },
];

export function createKart(index, x, y, angle) {
  const r = RACERS[index];
  return {
    index, name: r.name, short: r.short, body: r.body, trim: r.trim, helmet: r.helmet,
    skill: r.skill, isPlayer: index === 0,
    x, y, angle, vx: 0, vy: 0, speed: 0,
    trackIndex: 0, progress: 0, lap: 1, position: index + 1,
    item: null, shield: 0, boost: 0, spin: 0, spinDir: 1, invuln: 0,
    drifting: 0, driftCharge: 0, offroad: false, finished: false, finishTime: 0,
    lane: 0, laneTimer: 0, itemTimer: 2 + index, wheelSpin: 0, skid: [],
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// One kart, drawn nose-up in local space then rotated to its heading.
export function drawKart(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  // soft shadow
  ctx.fillStyle = 'rgba(4,32,44,.34)';
  ctx.beginPath(); ctx.ellipse(4, 7, 30, 20, 0, 0, 6.29); ctx.fill();
  const spinAngle = kart.spin > 0 ? (1.15 - kart.spin) * 5.46 * kart.spinDir : 0;
  ctx.rotate(kart.angle + Math.PI / 2 + spinAngle + kart.drifting * 0.22);
  // wheels
  ctx.fillStyle = '#17202b';
  for (const [wx, wy] of [[-24, -20], [17, -20], [-26, 13], [19, 13]]) {
    roundRect(ctx, wx, wy, 9, 16, 3); ctx.fill();
    ctx.fillStyle = '#dfe7ee'; ctx.fillRect(wx + 2, wy + 5, 5, 3); ctx.fillStyle = '#17202b';
  }
  // body shell with a darker trim stripe
  ctx.fillStyle = kart.body; roundRect(ctx, -21, -30, 42, 60, 15); ctx.fill();
  ctx.strokeStyle = 'rgba(10,25,38,.55)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = kart.trim; roundRect(ctx, -21, 16, 42, 14, 7); ctx.fill();
  // nose cone and number roundel
  ctx.fillStyle = kart.trim;
  ctx.beginPath(); ctx.moveTo(-13, -29); ctx.lineTo(13, -29); ctx.lineTo(7, -13); ctx.lineTo(-7, -13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -20, 8.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#14202e'; ctx.font = 'bold 11px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.index + 1), 0, -19.5);
  // seat, driver suit and helmet
  ctx.fillStyle = '#22303f'; roundRect(ctx, -14, -6, 28, 26, 8); ctx.fill();
  ctx.fillStyle = kart.trim; ctx.beginPath(); ctx.arc(0, 9, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = kart.helmet; ctx.beginPath(); ctx.arc(0, 4, 10.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = kart.body; ctx.fillRect(-10.5, 0, 21, 5);
  ctx.fillStyle = '#17324a'; roundRect(ctx, -8, -4, 16, 5, 2.5); ctx.fill();
  // rear spoiler
  ctx.fillStyle = kart.trim; roundRect(ctx, -25, 25, 50, 8, 3); ctx.fill();
  ctx.restore();
  // shield bubble and player marker live in world space
  if (kart.shield > 0) {
    ctx.save(); ctx.translate(kart.x, kart.y);
    ctx.strokeStyle = 'rgba(125,240,255,.95)'; ctx.lineWidth = 4;
    ctx.fillStyle = 'rgba(125,240,255,.16)';
    ctx.beginPath(); ctx.arc(0, 0, 40 + Math.sin(time * 6) * 2, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (kart.isPlayer) {
    ctx.save(); ctx.translate(kart.x, kart.y - 52 + Math.sin(time * 5) * 3);
    ctx.fillStyle = '#ffcf3f'; ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(-11, -6); ctx.lineTo(11, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}
