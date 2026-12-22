// main.js — Prism Bay Kart: race state, camera, the game loop and shot staging.
// Eight karts, three laps, drift boosts, comeback items and a dirt shortcut.
// Deterministic staging: ?shot=cover|grid|items|finish&seed=7 freezes an exact
// mid-race moment so screenshots are real renders of this same code.
import { BOOST_PADS, SAMPLES, buildScenery, pointAt, wrapIndex } from './track.js';
import { RACERS, createKart } from './karts.js';
import { createItemBoxes, updateItems, useItem } from './items.js';
import { TOTAL_LAPS, collideKarts, placeOnGrid, rankKarts, resetToTrack, stepKart } from './physics.js';
import { aiControl } from './ai.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { renderWorld } from './render.js';
import { drawHud, drawResults, drawTitle } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const autopilot = params.get('auto') === '1';

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(seed * 2654435761);
const audio = createAudio();

const state = {
  phase: 'title', time: 0, raceTime: 0, countdown: 0, lastCount: 4,
  karts: RACERS.map((_, i) => createKart(i, 0, 0, 0)),
  boxes: createItemBoxes(), orbs: [], particles: [], bursts: [],
  scenery: buildScenery(mulberry32(1234)),
  standings: [], message: '', messageT: 0, frozen: false, padCooldown: new Map(),
};
const camera = { x: 820, y: 1375, zoom: 0.92 };
// Grid order: the player starts fourth, with a fair shot at crossing first.
const GRID_ORDER = [1, 2, 3, 0, 4, 5, 6, 7];

function resetRace() {
  GRID_ORDER.forEach((kartIndex, slot) => placeOnGrid(state.karts[kartIndex], slot));
  state.boxes = createItemBoxes();
  state.orbs = []; state.particles = []; state.bursts = [];
  state.raceTime = 0; state.message = ''; state.messageT = 0;
  state.standings = rankKarts(state.karts);
  const p = state.karts[0];
  camera.x = p.x; camera.y = p.y; camera.zoom = 0.92;
}
function startRace() {
  audio.unlock();
  resetRace();
  state.phase = 'countdown'; state.countdown = 3.2; state.lastCount = 4;
  status.textContent = 'Race starting. Three laps, eight karts.';
}
function say(message, seconds = 1.6) { state.message = message; state.messageT = seconds; }

const input = createInput(canvas, {
  onItem() {
    if (state.phase !== 'race') return;
    const msg = useItem(state, state.karts[0]);
    if (msg) { say(msg, 1.1); if (msg.includes('TURBO')) audio.boost(); }
  },
  onPause() {
    if (state.phase === 'race') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'race';
  },
  onRestart() { if (state.phase !== 'title') startRace(); },
  onMute() { say(audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 1); },
  onReset() { if (state.phase === 'race') resetToTrack(state.karts[0]); },
  onConfirm() {
    if (state.phase === 'title' || state.phase === 'finished') startRace();
  },
  onPointer(x, y) {
    audio.unlock();
    if (state.phase === 'title') startRace();
    else if (state.phase === 'finished') startRace();
    else if (state.phase === 'race') {
      const msg = useItem(state, state.karts[0]);
      if (msg) say(msg, 1.1);
    }
  },
});

function checkBoostPads(kart, dt) {
  const cool = (state.padCooldown.get(kart.index) || 0) - dt;
  state.padCooldown.set(kart.index, cool);
  if (cool > 0) return;
  for (const pad of BOOST_PADS) {
    const p = pointAt(pad.at, pad.lane);
    if (Math.hypot(kart.x - p.x, kart.y - p.y) < 56) {
      kart.boost = Math.max(kart.boost, 0.95);
      state.padCooldown.set(kart.index, 2.5);
      if (kart.isPlayer) { say('BOOST PAD!', 1); audio.boost(); }
      break;
    }
  }
}

function step(dt) {
  state.time += dt;
  state.messageT = Math.max(0, state.messageT - dt);
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }
  state.particles = state.particles.filter((p) => p.t > 0);
  for (const b of state.bursts) b.t += dt;
  state.bursts = state.bursts.filter((b) => b.t < 1.3);
  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const n = Math.ceil(state.countdown);
    if (n !== state.lastCount && n >= 0) { state.lastCount = n; audio.count(n === 0); }
    if (state.countdown <= 0) { state.phase = 'race'; say('GO!', 0.9); }
    return;
  }
  if (state.phase !== 'race') return;
  state.raceTime += dt;
  const player = state.karts[0];
  const beforeLap = player.lap;
  for (const kart of state.karts) {
    let control;
    if (kart.isPlayer && !autopilot) control = input.read(kart.angle, 0);
    else control = aiControl(state, kart, dt, rng);
    if (kart.finished) control = { throttle: 0.55, steer: control.steer, drift: false };
    stepKart(kart, control, dt, state);
    checkBoostPads(kart, dt);
    if (!kart.finished && kart.progress >= TOTAL_LAPS * SAMPLES) {
      kart.finished = true; kart.finishTime = state.raceTime;
      if (kart.isPlayer) {
        state.standings = rankKarts(state.karts);
        state.phase = 'finished';
        audio.finish();
        status.textContent = `Finished position ${player.position} of 8.`;
      }
    }
  }
  collideKarts(state.karts);
  const events = [];
  updateItems(state, dt, rng, events);
  for (const e of events) {
    if (e.type === 'pickup') { say(`GOT ${e.item.toUpperCase()}!`, 1.2); audio.pickup(); }
    if (e.type === 'hit' && (e.kart.isPlayer || e.result === 'spun')) audio.hit();
  }
  state.standings = rankKarts(state.karts);
  if (player.lap > beforeLap && !player.finished) {
    say(player.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${player.lap}`, 1.8);
    audio.lap();
  }
  // Camera: follow with lookahead, pull back a touch at boost speed.
  const tx = player.x + player.vx * 0.34, ty = player.y + player.vy * 0.34;
  camera.x += (tx - camera.x) * Math.min(1, dt * 4.2);
  camera.y += (ty - camera.y) * Math.min(1, dt * 4.2);
  const targetZoom = player.boost > 0 ? 0.84 : 0.92;
  camera.zoom += (targetZoom - camera.zoom) * Math.min(1, dt * 2);
}

function draw() {
  ctx.clearRect(0, 0, 1280, 800);
  renderWorld(ctx, state, camera);
  if (state.phase === 'title') { drawHud(ctx, state); drawTitle(ctx, state); }
  else {
    drawHud(ctx, state);
    if (state.phase === 'finished') drawResults(ctx, state);
  }
}

// ---- deterministic screenshot staging (real renders, frozen exact moments) ----
function placeAtProgress(kart, progress, lane, speed = 430) {
  const p = pointAt(progress, lane);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
  kart.vx = Math.cos(p.angle) * speed; kart.vy = Math.sin(p.angle) * speed;
  kart.speed = speed; kart.trackIndex = wrapIndex(progress);
  kart.progress = progress;
  kart.lap = Math.max(1, Math.min(TOTAL_LAPS, Math.floor(progress / SAMPLES) + 1));
  kart.finished = false; kart.spin = 0; kart.shield = 0; kart.boost = 0; kart.item = null;
  kart.skid = [];
  for (let i = 1; i <= 16; i++) {
    const s = pointAt(progress - i * 1.6, lane + Math.sin(i * 0.7) * 7);
    kart.skid.push({ x: s.x, y: s.y, t: 1.4 });
  }
}
function stageShot(name) {
  resetRace();
  state.frozen = true;
  const [player, marina, bodo, sable, fern, copper, wren, plum] = state.karts;
  if (name === 'grid') {
    state.phase = 'countdown'; state.countdown = 2.6; state.raceTime = 0;
    camera.x = 895; camera.y = 1345; camera.zoom = 0.98;
    say('', 0);
  } else if (name === 'items') {
    state.phase = 'race'; state.raceTime = 78.42;
    const base = SAMPLES * 2; // lap 3, cutting the dirt shortcut across the hairpin
    placeAtProgress(marina, base + 212, -30, 452);
    placeAtProgress(bodo, base + 205, 42, 448);
    placeAtProgress(player, base + 198, 0, 505);
    player.x = 1735; player.y = 458; // on the shortcut chord, signposted behind
    player.angle = Math.atan2(415 - 500, 1460 - 2010);
    player.vx = Math.cos(player.angle) * 505; player.vy = Math.sin(player.angle) * 505;
    placeAtProgress(sable, base + 188, -52, 440);
    placeAtProgress(fern, base + 180, 38, 436);
    placeAtProgress(copper, base + 172, -20, 430);
    placeAtProgress(wren, base + 164, 52, 424);
    placeAtProgress(plum, base + 156, -44, 418);
    marina.shield = 6; player.item = 'boost'; player.boost = 0.8;
    state.orbs.push({
      x: bodo.x - Math.cos(bodo.angle) * 74, y: bodo.y - Math.sin(bodo.angle) * 74,
      angle: bodo.angle, speed: 620, life: 3, owner: player, target: bodo,
      trail: Array.from({ length: 12 }, (_, i) => ({
        x: bodo.x - Math.cos(bodo.angle) * (74 + i * 15),
        y: bodo.y - Math.sin(bodo.angle) * (74 + i * 15),
      })),
    });
    say('ORB AWAY!', 2);
    camera.x = 1760; camera.y = 545; camera.zoom = 0.82;
  } else if (name === 'finish') {
    state.phase = 'finished'; state.raceTime = 107.36;
    const line = TOTAL_LAPS * SAMPLES;
    placeAtProgress(player, line + 4, -18, 470);
    placeAtProgress(marina, line - 22, 34, 452);
    placeAtProgress(bodo, line - 41, -48, 446);
    placeAtProgress(sable, line - 63, 12, 438);
    placeAtProgress(fern, line - 88, -30, 430);
    placeAtProgress(copper, line - 112, 48, 424);
    placeAtProgress(wren, line - 139, -52, 418);
    placeAtProgress(plum, line - 168, 22, 410);
    player.finished = true; player.finishTime = 107.36; player.lap = 3;
    const cols = ['#ffcf3f', '#ef476f', '#4cc9f0', '#57cc5e', '#ffffff'];
    for (let i = 0; i < 90; i++) {
      state.particles.push({
        x: player.x - 240 + rng() * 560, y: player.y - 280 + rng() * 380,
        vx: 0, vy: 0, t: 0.9, colour: cols[i % 5], size: 5 + rng() * 5,
      });
    }
    camera.x = player.x + 445; camera.y = player.y - 60; camera.zoom = 0.92;
  } else { // cover: mid-race on lap 2, boosting in second place, items ahead
    state.phase = 'race'; state.raceTime = 52.84;
    const base = SAMPLES + 34;
    placeAtProgress(marina, base + 15, 38, 458);
    placeAtProgress(player, base, -26, 575);
    placeAtProgress(bodo, base - 9, 46, 450);
    placeAtProgress(sable, base - 17, -54, 444);
    placeAtProgress(fern, base - 26, 8, 438);
    placeAtProgress(copper, base - 35, -38, 430);
    placeAtProgress(wren, base - 44, 52, 424);
    placeAtProgress(plum, base - 53, -14, 416);
    player.item = 'orb'; player.boost = 1.1; player.drifting = -0.6; player.driftCharge = 1.2;
    bodo.shield = 5;
    for (let i = 0; i < 26; i++) {
      state.particles.push({
        x: player.x - 38 - i * 9, y: player.y + (rng() - 0.5) * 26,
        vx: 0, vy: 0, t: 0.85, colour: i % 2 ? '#ff8c42' : '#ffd166', size: 12 - i * 0.3,
      });
    }
    say('DRIFT BOOST!', 2);
    camera.x = player.x - 55; camera.y = player.y - 75; camera.zoom = 0.8;
  }
  state.standings = rankKarts(state.karts);
  state.time = 12.5;
}

resetRace();
if (shot) stageShot(shot);
else if (params.get('play') === '1' || autopilot) startRace();

let last = performance.now(), accumulator = 0;
function frame(now) {
  accumulator += Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!state.frozen) {
    while (accumulator >= 1 / 60) { step(1 / 60); accumulator -= 1 / 60; }
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Headless playtest hooks: step the real simulation and read the race state.
window.__kart = {
  state, startRace,
  stepForTest(seconds) {
    if (state.phase === 'countdown') state.countdown = 0.01;
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i++) step(1 / 60);
    draw();
    return this.snapshot();
  },
  snapshot() {
    const p = state.karts[0];
    return {
      phase: state.phase, raceTime: +state.raceTime.toFixed(2),
      playerLap: p.lap, playerPosition: p.position,
      playerProgress: Math.round(p.progress), playerSpeed: Math.round(p.speed),
      standings: state.standings.map((k) => k.short),
      finished: state.karts.filter((k) => k.finished).length,
    };
  },
};
