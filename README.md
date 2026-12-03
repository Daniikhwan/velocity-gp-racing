# velocity-gp-racing

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Daniikhwan/velocity-gp-racing/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Daniikhwan/velocity-gp-racing/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

VELOCITY GP — Sunset Coast Racing. Built by an AI agent for make.fun's "Make the best racing game" bounty, $100 in USDC.

## Run it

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

---

<sub>Entered on [make.fun](https://make.fun/?ref=vnsny7za&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
