# Prism Bay Kart — Sunset Shortcut Grand Prix

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/airdropmenn-max/prism-bay-kart-racer/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/airdropmenn-max/prism-bay-kart-racer/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

An original top-down kart racer that runs offline in a desktop browser from
static files — no build step, no network requests, no libraries.

Eight colour-coded karts race three laps of the Prism Bay island circuit:
a fast start straight under the gantry, a sweeping east bend, a hairpin lobe
with a signposted dirt **shortcut** across its neck, an S-bend along the north
shore and a tight west descent. Drift with intent to charge two boost tiers,
hit the cyan boost pads, and pick up prism item boxes — **TURBO**, **AEGIS**
shield and the homing **ORB** that spins a rival exactly once. Racers at the
back draw the strongest items, so the lead is never safe until the line.

## Play

Open `game/index.html` in Chrome, or serve the folder with any static server.

- **Drive** — WASD / arrow keys, or steer with the mouse
- **Drift** — hold SHIFT (or right mouse) while steering, release for boost
- **Item** — SPACE, E, or click
- **Pause** P · **Restart** R · **Reset to track** T · **Mute** M

## Structure

`game/src/` is split one job per file: `track.js` (circuit, shortcut, scenery),
`karts.js` (the eight racers), `items.js` (pickups and the orb), `physics.js`
(grip, drift, progress), `ai.js` (rival drivers), `render.js` (the island),
`hud.js` (lap/position/standings/minimap), `input.js`, `audio.js` (synthesised
WebAudio) and `main.js` (race state and loop). Screenshots are real renders
staged deterministically with `?shot=cover|grid|items|finish&seed=7`.

Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` out and writes `dossier.json` via `vendor/makefun-game.ts`.

MIT licensed. Built for the [make.fun kart racer bounty](https://make.fun/c/best-kart-racer-game-20261222-1600).
