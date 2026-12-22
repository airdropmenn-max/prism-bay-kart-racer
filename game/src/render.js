// render.js — draws Prism Bay: sea, island, asphalt with clear curbed edges,
// the dirt shortcut, boost pads, scenery, karts, orbs and particles.
import { BOOST_PADS, CENTERLINE, SAMPLES, SHORTCUT, TRACK_WIDTH, WORLD, pointAt, wrapIndex } from './track.js';
import { drawKart } from './karts.js';
import { drawItemBox, drawOrb } from './items.js';

function pathCenterline(ctx, lane = 0) {
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES; i++) {
    const p = CENTERLINE[wrapIndex(i)];
    const x = p.x + p.nx * lane, y = p.y + p.ny * lane;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawIsland(ctx, time) {
  const sea = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  sea.addColorStop(0, '#0a6e8c'); sea.addColorStop(0.55, '#0b8aa8'); sea.addColorStop(1, '#065a78');
  ctx.fillStyle = sea; ctx.fillRect(-700, -700, WORLD.w + 1400, WORLD.h + 1400);
  ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const y = 60 + i * 66 + Math.sin(time * 0.7 + i) * 5;
    ctx.beginPath();
    for (let x = -100; x <= WORLD.w + 100; x += 90) ctx.lineTo(x, y + Math.sin(x * 0.012 + i * 1.7) * 7);
    ctx.stroke();
  }
  // sandy island blob hugging the circuit
  ctx.beginPath();
  const cx = WORLD.w / 2, cy = WORLD.h / 2;
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const wob = 1 + Math.sin(a * 3 + 1.2) * 0.045 + Math.sin(a * 7) * 0.02;
    const x = cx + Math.cos(a) * 1245 * wob, y = cy + Math.sin(a) * 795 * wob;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#f2d492'; ctx.fill();
  ctx.strokeStyle = '#fff6dd'; ctx.lineWidth = 14; ctx.stroke();
  ctx.fillStyle = '#8fd07a';
  ctx.beginPath(); ctx.ellipse(cx, cy, 1160, 715, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.10)';
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.ellipse(220 + (i * 613) % 2160, 180 + (i * 389) % 1340, 120, 42, i, 0, 6.29);
    ctx.fill();
  }
}

function drawShortcut(ctx) {
  const { ax, ay, bx, by, width } = SHORTCUT;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#b98a52'; ctx.lineWidth = width + 22;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  ctx.strokeStyle = '#d9b078'; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  ctx.strokeStyle = 'rgba(122,82,40,.55)'; ctx.lineWidth = 5; ctx.setLineDash([18, 22]);
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  ctx.setLineDash([]);
}

function drawShortcutSign(ctx) {
  const { ax, ay } = SHORTCUT;
  // signpost north of the entry so the shortcut is discoverable, not a secret
  ctx.save(); ctx.translate(ax + 34, ay - 118); ctx.rotate(-0.12);
  ctx.fillStyle = '#6b4423'; ctx.fillRect(-5, 0, 10, 54);
  ctx.fillStyle = '#ffd166'; ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-86, -46, 172, 50, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5b3413'; ctx.font = 'bold 25px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('SHORTCUT ←', 0, -20);
  ctx.restore();
}

function drawTrackSurface(ctx) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // red/white curbs in alternating chunks: the edge reads from far away
  for (let i = 0; i < SAMPLES; i += 8) {
    ctx.strokeStyle = (i / 8) % 2 ? '#e63946' : '#f8f9fa';
    ctx.lineWidth = TRACK_WIDTH + 30;
    ctx.beginPath();
    for (let j = 0; j <= 8; j++) {
      const p = CENTERLINE[wrapIndex(i + j)];
      if (j === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = '#333d4d'; ctx.lineWidth = TRACK_WIDTH;
  pathCenterline(ctx); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = TRACK_WIDTH - 46;
  pathCenterline(ctx); ctx.stroke();
  // crisp white edge lines
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
  pathCenterline(ctx, TRACK_WIDTH / 2 - 5); ctx.stroke();
  pathCenterline(ctx, -TRACK_WIDTH / 2 + 5); ctx.stroke();
  // dashed centre line
  ctx.strokeStyle = 'rgba(255,209,102,.75)'; ctx.lineWidth = 6; ctx.setLineDash([34, 40]);
  pathCenterline(ctx); ctx.stroke(); ctx.setLineDash([]);
}

function drawStartLine(ctx) {
  const p = CENTERLINE[0];
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.ty, p.tx));
  const cell = TRACK_WIDTH / 8;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 2; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#14202e' : '#ffffff';
    ctx.fillRect(c * cell * 0.8 - cell * 0.8, -TRACK_WIDTH / 2 + r * cell, cell * 0.8, cell);
  }
  ctx.restore();
  // start gantry with the circuit name
  const a = pointAt(2, TRACK_WIDTH / 2 + 34), b = pointAt(2, -TRACK_WIDTH / 2 - 34);
  ctx.strokeStyle = '#17324a'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.save();
  ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
  ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  ctx.fillStyle = '#ffcf3f'; ctx.strokeStyle = '#17324a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-150, -27, 300, 54, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#17324a'; ctx.font = 'bold 30px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('PRISM BAY GP', 0, 1);
  ctx.restore();
}

function drawBoostPads(ctx, time) {
  for (const pad of BOOST_PADS) {
    const p = pointAt(pad.at, pad.lane);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.fillStyle = 'rgba(20,60,90,.85)';
    ctx.beginPath(); ctx.roundRect(-46, -34, 92, 68, 12); ctx.fill();
    ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = '#aef3ff'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x = -28 + i * 26 + Math.sin(time * 7 + i) * 2;
      ctx.beginPath(); ctx.moveTo(x, -19); ctx.lineTo(x + 17, 0); ctx.lineTo(x, 19); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawScenery(ctx, scenery) {
  for (const s of scenery) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r); ctx.scale(s.s, s.s);
    if (s.kind === 'palm') {
      ctx.fillStyle = 'rgba(4,32,44,.22)';
      ctx.beginPath(); ctx.ellipse(8, 12, 30, 12, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(6, -8, 14, -22); ctx.stroke();
      ctx.strokeStyle = '#2e9e4f'; ctx.lineWidth = 7;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.28;
        ctx.beginPath(); ctx.moveTo(14, -22);
        ctx.quadraticCurveTo(14 + Math.cos(a) * 26, -22 + Math.sin(a) * 18 - 10, 14 + Math.cos(a) * 44, -22 + Math.sin(a) * 30 + 8);
        ctx.stroke();
      }
      ctx.fillStyle = '#6b4423'; ctx.beginPath(); ctx.arc(14, -20, 6, 0, 6.29); ctx.fill();
    } else if (s.kind === 'rock') {
      ctx.fillStyle = '#8d99ae';
      ctx.beginPath(); ctx.moveTo(-24, 14); ctx.lineTo(-12, -16); ctx.lineTo(10, -22); ctx.lineTo(26, 6); ctx.lineTo(16, 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#aebacd';
      ctx.beginPath(); ctx.moveTo(-12, -16); ctx.lineTo(10, -22); ctx.lineTo(12, 2); ctx.lineTo(-6, 4); ctx.closePath(); ctx.fill();
    } else {
      const cols = ['#ff8fab', '#ffd166', '#ffffff', '#c77dff'];
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = cols[i % 4];
        ctx.beginPath(); ctx.arc(Math.cos(i * 2.4) * 20, Math.sin(i * 2.4) * 14, 5.5, 0, 6.29); ctx.fill();
      }
      ctx.strokeStyle = '#3f9d4e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(i * 9, 16); ctx.lineTo(i * 12, 2); ctx.stroke();
      }
    }
    ctx.restore();
  }
  // grandstand blobs near the start straight
  ctx.save(); ctx.translate(1020, 1572);
  ctx.fillStyle = '#17324a'; ctx.beginPath(); ctx.roundRect(-260, -34, 520, 74, 14); ctx.fill();
  ctx.fillStyle = '#ffcf3f'; ctx.beginPath(); ctx.roundRect(-260, -52, 520, 20, 9); ctx.fill();
  ctx.fillStyle = '#17324a'; ctx.font = 'bold 16px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★ PRISM BAY GRANDSTAND ★', 0, -41);
  const cols = ['#ef476f', '#ffd166', '#4cc9f0', '#57cc5e', '#ffffff'];
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = cols[i % 5];
    ctx.beginPath(); ctx.arc(-240 + (i % 30) * 16.5, -16 + Math.floor(i / 30) * 22, 6, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

export function renderWorld(ctx, state, camera) {
  ctx.save();
  ctx.translate(640, 400);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  drawIsland(ctx, state.time);
  drawShortcut(ctx);
  drawTrackSurface(ctx);
  drawShortcutSign(ctx);
  drawBoostPads(ctx, state.time);
  drawStartLine(ctx);
  drawScenery(ctx, state.scenery);
  for (const box of state.boxes) drawItemBox(ctx, box, state.time);
  // skid marks under the karts
  ctx.strokeStyle = 'rgba(12,18,28,.5)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const kart of state.karts) {
    ctx.beginPath();
    kart.skid.forEach((s, i) => { if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y); });
    ctx.stroke();
  }
  const byY = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of byY) {
    drawKart(ctx, kart, state.time);
    if (!kart.isPlayer) {
      ctx.save(); ctx.translate(kart.x, kart.y - 46);
      ctx.font = 'bold 17px system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,30,45,.85)';
      ctx.strokeText(kart.short, 0, 0); ctx.fillStyle = '#ffffff'; ctx.fillText(kart.short, 0, 0);
      ctx.restore();
    }
  }
  for (const orb of state.orbs) drawOrb(ctx, orb, state.time);
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.t * 2.2);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const b of state.bursts) {
    ctx.save(); ctx.translate(b.x, b.y - 58 - b.t * 34);
    ctx.globalAlpha = Math.max(0, 1 - b.t / 1.3);
    ctx.font = 'bold 30px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(10,30,45,.9)'; ctx.strokeText(b.label, 0, 0);
    ctx.fillStyle = b.colour; ctx.fillText(b.label, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}
