// hud.js — lap/position/timer, live standings, item slot, drift meter, minimap,
// countdown, title and results. Type is big on purpose: the whole HUD must
// still read when the cover screenshot is shrunk to a thumbnail.
import { CENTERLINE, SAMPLES, WORLD, wrapIndex } from './track.js';
import { ITEM_INFO } from './items.js';

export const fmtTime = (t) => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
};
const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][n] || 'th'}`;

function panel(ctx, x, y, w, h, fill = 'rgba(9,34,52,.82)') {
  ctx.fillStyle = fill; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill(); ctx.stroke();
}
function text(ctx, str, x, y, size, colour = '#ffffff', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui,sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = colour; ctx.fillText(str, x, y);
}

function drawMinimap(ctx, state) {
  const x = 1012, y = 18, w = 250, h = 168;
  panel(ctx, x, y, w, h, 'rgba(9,34,52,.78)');
  const sx = (v) => x + 14 + (v / WORLD.w) * (w - 28);
  const sy = (v) => y + 14 + (v / WORLD.h) * (h - 28);
  ctx.strokeStyle = '#e8f4f8'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES; i += 4) {
    const p = CENTERLINE[wrapIndex(i)];
    if (i === 0) ctx.moveTo(sx(p.x), sy(p.y)); else ctx.lineTo(sx(p.x), sy(p.y));
  }
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#d9b078'; ctx.lineWidth = 3; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(sx(2010), sy(500)); ctx.lineTo(sx(1460), sy(415)); ctx.stroke();
  ctx.setLineDash([]);
  for (const kart of state.karts) {
    ctx.fillStyle = kart.body; ctx.strokeStyle = kart.isPlayer ? '#ffffff' : 'rgba(0,0,0,.5)';
    ctx.lineWidth = kart.isPlayer ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(sx(kart.x), sy(kart.y), kart.isPlayer ? 8 : 6, 0, 6.29); ctx.fill(); ctx.stroke();
  }
  text(ctx, 'PRISM BAY', x + w / 2, y + h - 12, 15, '#aef3ff', 'center');
}

function drawStandings(ctx, state) {
  panel(ctx, 18, 196, 172, 252, 'rgba(9,34,52,.66)');
  state.standings.forEach((kart, i) => {
    const y = 222 + i * 29;
    if (kart.isPlayer) { ctx.fillStyle = 'rgba(255,207,63,.28)'; ctx.beginPath(); ctx.roundRect(26, y - 13, 156, 26, 8); ctx.fill(); }
    ctx.fillStyle = kart.body; ctx.beginPath(); ctx.arc(46, y, 10, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, `${i + 1} ${kart.short}`, 64, y + 1, 20, kart.isPlayer ? '#ffcf3f' : '#ffffff');
    if (kart.finished) text(ctx, 'FIN', 176, y + 1, 15, '#7bf1a8', 'right');
  });
}

export function drawHud(ctx, state) {
  const player = state.karts[0];
  // lap + position + clock, top-left, thumbnail-readable
  panel(ctx, 18, 18, 372, 162);
  text(ctx, `LAP ${player.lap}/3`, 38, 58, 50, '#ffffff');
  text(ctx, `POS ${player.position}/8`, 38, 118, 50, '#ffcf3f');
  text(ctx, fmtTime(state.raceTime), 372, 50, 27, '#aef3ff', 'right');
  text(ctx, player.boost > 0 ? 'BOOSTING!' : player.drifting ? 'DRIFTING…' : 'PRISM BAY GP', 372, 88, 18, '#ffd6a5', 'right');
  drawStandings(ctx, state);
  drawMinimap(ctx, state);

  // held item, bottom-left
  panel(ctx, 18, 668, 238, 114);
  text(ctx, 'ITEM [SPACE]', 38, 692, 19, '#aef3ff');
  if (player.item) {
    const info = ITEM_INFO[player.item];
    ctx.fillStyle = info.colour; ctx.beginPath(); ctx.arc(72, 738, 27, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, info.icon, 72, 740, 30, '#17324a', 'center');
    text(ctx, info.label, 112, 738, 32, '#ffffff');
  } else if (player.shield > 0) {
    text(ctx, 'AEGIS ON', 38, 738, 32, '#4cc9f0');
  } else text(ctx, '— empty —', 38, 738, 27, 'rgba(255,255,255,.65)');

  // speed + drift/boost meter, bottom-right
  panel(ctx, 972, 668, 290, 114);
  text(ctx, `${Math.round(player.speed * 0.36)} km/h`, 1242, 700, 36, '#ffffff', 'right');
  const charge = player.boost > 0 ? 1 : Math.min(1, player.driftCharge / 1.05);
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.beginPath(); ctx.roundRect(992, 728, 250, 24, 12); ctx.fill();
  ctx.fillStyle = player.boost > 0 ? '#ff8c42' : charge >= 1 ? '#4cc9f0' : charge > 0.42 ? '#ffb703' : '#e8f4f8';
  if (charge > 0.02) { ctx.beginPath(); ctx.roundRect(992, 728, 250 * charge, 24, 12); ctx.fill(); }
  text(ctx, player.boost > 0 ? 'BOOST!' : 'DRIFT → BOOST', 1117, 740, 17, '#17324a', 'center');

  text(ctx, 'WASD / mouse steer · SHIFT drift · SPACE item · P pause · R restart', 640, 778, 19, 'rgba(255,255,255,.92)', 'center');
  if (state.messageT > 0 && state.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.messageT * 2);
    ctx.font = 'bold 54px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(9,34,52,.9)';
    ctx.strokeText(state.message, 640, 150);
    ctx.fillStyle = '#ffcf3f'; ctx.fillText(state.message, 640, 150);
    ctx.restore();
  }
  if (state.phase === 'countdown') {
    const n = Math.ceil(state.countdown);
    ctx.save(); ctx.translate(640, 360);
    ctx.font = 'bold 190px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 18; ctx.strokeStyle = 'rgba(9,34,52,.92)';
    const label = state.countdown > 0.15 ? String(Math.min(3, n)) : 'GO!';
    ctx.strokeText(label, 0, 0);
    ctx.fillStyle = label === 'GO!' ? '#7bf1a8' : '#ffcf3f'; ctx.fillText(label, 0, 0);
    ctx.restore();
    text(ctx, '8 karts · 3 laps · first across the line wins', 640, 500, 30, '#ffffff', 'center');
  }
  if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(6,26,40,.62)'; ctx.fillRect(0, 0, 1280, 800);
    text(ctx, 'PAUSED', 640, 340, 84, '#ffffff', 'center');
    text(ctx, 'P to resume · R to restart the Grand Prix', 640, 420, 28, '#aef3ff', 'center');
  }
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(6,26,40,.42)'; ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 290, 96, 700, 560, 'rgba(9,34,52,.90)');
  text(ctx, 'PRISM BAY KART', 640, 176, 72, '#ffcf3f', 'center');
  text(ctx, 'Sunset Shortcut Grand Prix', 640, 232, 32, '#aef3ff', 'center');
  text(ctx, '8 karts · 3 laps · drift boosts · prism items · one dirt shortcut', 640, 292, 24, '#ffffff', 'center');
  const lines = [
    'Drive      WASD / arrows, or steer with the mouse',
    'Drift      hold SHIFT while steering, release for boost',
    'Item       SPACE or click — TURBO, AEGIS shield, homing ORB',
    'Shortcut   the signposted dirt cut across the hairpin',
    'Comeback   racers at the back draw the strongest items',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 356 + i * 42, 24, '#e8f4f8', 'center', 'normal'));
  ctx.fillStyle = '#ffcf3f'; ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(490, 548, 300, 72, 18); ctx.fill(); ctx.stroke();
  text(ctx, '▶  START RACE', 640, 586, 34, '#17324a', 'center');
  text(ctx, 'or press ENTER', 640, 640, 20, 'rgba(255,255,255,.75)', 'center', 'normal');
}

export function drawResults(ctx, state) {
  const player = state.karts[0];
  panel(ctx, 340, 120, 600, 540, 'rgba(9,34,52,.92)');
  text(ctx, player.position === 1 ? '🏆 YOU WIN!' : `FINISHED ${ordinal(player.position)}`, 640, 188, 62, player.position === 1 ? '#ffcf3f' : '#ffffff', 'center');
  text(ctx, player.position === 1 ? 'First across the line at Prism Bay!' : 'The bay remembers. Run it back!', 640, 240, 25, '#aef3ff', 'center');
  state.standings.forEach((kart, i) => {
    const y = 300 + i * 40;
    if (kart.isPlayer) { ctx.fillStyle = 'rgba(255,207,63,.25)'; ctx.beginPath(); ctx.roundRect(386, y - 17, 508, 34, 9); ctx.fill(); }
    ctx.fillStyle = kart.body; ctx.beginPath(); ctx.arc(424, y, 13, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, `${i + 1}.  ${kart.name}`, 452, y + 1, 26, kart.isPlayer ? '#ffcf3f' : '#ffffff');
    text(ctx, kart.finished ? fmtTime(kart.finishTime) : `+${(Math.max(0, (state.standings[0].progress - kart.progress) * 0.032)).toFixed(1)}s`, 862, y + 1, 24, '#aef3ff', 'right');
  });
  text(ctx, 'ENTER / R — race again', 640, 632, 26, '#ffffff', 'center');
}
