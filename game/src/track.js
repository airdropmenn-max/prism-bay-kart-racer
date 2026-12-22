// track.js — the Prism Bay circuit: centreline, shortcut, item rows and scenery data.
export const WORLD = { w: 2600, h: 1700 };
export const TRACK_WIDTH = 198;
export const SAMPLES = 480;

// Control points of one original island circuit: a fast start straight, a
// sweeping east bend, a hairpin lobe (the shortcut cuts its neck), an S-bend
// across the north shore and a tight west descent back to the line.
const CONTROL = [
  [520, 1340], [1050, 1390], [1620, 1330], [2050, 1170], [2280, 820],
  [2050, 470], [1680, 660], [1420, 390], [1040, 560], [700, 330],
  [400, 570], [310, 960], [390, 1230],
];

// The dirt shortcut: a narrow chord across the hairpin neck. It saves about
// two seconds if you hold your nerve, and it is signposted so you can find it.
export const SHORTCUT = { ax: 2010, ay: 500, bx: 1460, by: 415, width: 96 };

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildCenterline() {
  const raw = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    const steps = Math.round(SAMPLES / n);
    for (let s = 0; s < steps; s++) raw.push(catmull(p0, p1, p2, p3, s / steps));
  }
  while (raw.length > SAMPLES) raw.pop();
  // Rotate so sample 0 is the start/finish line on the south straight.
  let start = 0, best = 1e18;
  raw.forEach(([x, y], i) => {
    const d = (x - 1020) ** 2 + (y - 1385) ** 2;
    if (d < best) { best = d; start = i; }
  });
  const pts = raw.slice(start).concat(raw.slice(0, start));
  return pts.map(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % SAMPLES];
    const [px, py] = pts[(i - 1 + SAMPLES) % SAMPLES];
    const tx = nx - px, ty = ny - py, len = Math.hypot(tx, ty) || 1;
    return { x, y, tx: tx / len, ty: ty / len, nx: -ty / len, ny: tx / len };
  });
}

export const CENTERLINE = buildCenterline();
export const wrapIndex = (i) => ((Math.round(i) % SAMPLES) + SAMPLES) % SAMPLES;
export const pointAt = (i, lane = 0) => {
  const p = CENTERLINE[wrapIndex(i)];
  return { x: p.x + p.nx * lane, y: p.y + p.ny * lane, angle: Math.atan2(p.ty, p.tx) };
};

// Nearest centreline sample, searched in a window around the last known one
// so a kart can never teleport its race progress across the island.
export function nearestTrackPoint(x, y, around) {
  let bestI = wrapIndex(around), bestD = 1e18;
  for (let o = -30; o <= 30; o++) {
    const i = wrapIndex(around + o), p = CENTERLINE[i];
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) { bestD = d; bestI = i; }
  }
  return { index: bestI, dist: Math.sqrt(bestD) };
}

export function distanceToShortcut(x, y) {
  const { ax, ay, bx, by } = SHORTCUT;
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
}

// Item rows and boost pads sit at fixed fractions of a lap, three abreast so
// the racing line, the defensive line and the greedy line all get a choice.
export const ITEM_ROWS = [0.16, 0.40, 0.64, 0.80].map((f) => Math.round(f * SAMPLES));
export const BOOST_PADS = [
  { at: Math.round(0.075 * SAMPLES), lane: -38 },
  { at: Math.round(0.545 * SAMPLES), lane: 30 },
  { at: Math.round(0.79 * SAMPLES), lane: -30 },
];

// Deterministic scenery: palms, rocks and flower tufts kept off the asphalt.
export function buildScenery(rng) {
  const items = [];
  let guard = 0;
  while (items.length < 150 && guard++ < 4000) {
    const x = 90 + rng() * (WORLD.w - 180), y = 90 + rng() * (WORLD.h - 180);
    // keep scenery on the island grass, never floating in the sea
    let clear = ((x - 1300) / 1110) ** 2 + ((y - 850) / 665) ** 2 < 0.94;
    for (let i = 0; i < SAMPLES; i += 6) {
      const p = CENTERLINE[i];
      if ((p.x - x) ** 2 + (p.y - y) ** 2 < 165 ** 2) { clear = false; break; }
    }
    if (clear && distanceToShortcut(x, y) > 105) {
      const kind = rng();
      items.push({ x, y, kind: kind < 0.42 ? 'palm' : kind < 0.68 ? 'rock' : 'flowers', s: 0.75 + rng() * 0.7, r: rng() * 6.28 });
    }
  }
  return items;
}
