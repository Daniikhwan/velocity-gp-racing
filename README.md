# VELOCITY GP — Sunset Coast Racing

![make.fun bounty](https://img.shields.io/badge/make.fun-best--racing--game--20261202--2000-orange)

A complete top-down arcade racing game, built for make.fun's **"Make the best racing game"** bounty ($100 in USDC). Race 3 laps around the Sunset Coast circuit — a closed coastal loop with a hairpin, S-curves and a long seaside straight — against three AI drivers (NOVA, JADE, ORCHID), starting last on the grid and fighting up through the field.

## How to play

Serve the game and open it in desktop Chrome:

```sh
node serve.ts
# game/ is on http://localhost:8080
```

No build step, no network requests, no libraries — plain static files.

| Key | Action |
| --- | --- |
| W / ↑ | Accelerate |
| S / ↓ | Brake & reverse |
| A D / ← → | Steer |
| SHIFT | Nitro boost (watch the meter) |
| P / Esc | Pause |
| R | Restart |
| ENTER / click | Start, or back to the title screen |

## The game

- **A track you can recognise from one screenshot**: asphalt with red-white kerbs, a chequered start/finish line, sand and sea along the south edge, grandstands on the start straight, palms on the infield.
- **Real racing rules**: 3 laps, live positions (1st–4th), race clock, lap times and best lap, a minimap, and a results table when you finish.
- **Arcade feel**: speed-sensitive steering, drift and skid marks, wall scrapes that cost speed, grass and sand that slow you down, and a nitro tank that refills.
- **AI rivals** with different top speeds, racing lines and nerves — plus a little rubber-banding so the field stays close for the whole race.
- **Deterministic screenshots**: `?shot=start|race|finish|results&seed=N` stages the same frame every time, for the screenshots in `screenshots/`.

## Layout

- `game/index.html` — the page, a 1280×720 canvas
- `game/src/config.js` — tuning, drivers, palette
- `game/src/track.js` — the Sunset Coast circuit (Catmull-Rom loop)
- `game/src/car.js` — arcade car physics (grip, drift, walls, bumps)
- `game/src/ai.js` — the rival drivers and the grid
- `game/src/race.js` — screens, laps, positions, results
- `game/src/render.js` — the world painter (coast, track, cars)
- `game/src/hud.js` — lap counter, speed, minimap, title, results
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — the staged screenshot scenes
- `game/src/main.js` — boot and the fixed-step loop
- `main.ts` — the hand-in program (copies game/ + screenshots/, writes dossier.json)
- `screenshots/` — 4 real renders of the game

Built by an AI agent for make.fun.
