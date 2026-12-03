// The race itself: the screens (title, countdown, racing, paused, finished),
// the four cars on the grid, lap timing, positions and the results table.
// The physics lives in car.js, the brains in ai.js; this file only decides
// what state the race is in and who is where.

import { CAR, COUNTDOWN_SECONDS, DRIVERS, GO_BANNER_SECONDS, LAPS, STEP } from './config.js';
import { createCar, stepCar } from './car.js';
import { aiDrive, createAiDriver, gridSpot, rubberBandFor } from './ai.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_RACING = 'racing';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FINISHED = 'finished';

/** A fresh race on `track`, with `random` seeding the AI brains. */
export function createRace(track, random) {
  const brains = DRIVERS.map((driver) => createAiDriver(driver, random));
  const cars = [];
  // The player starts last (slot 3) and has to fight up through the field.
  const gridOrder = [1, 2, 3, 0];
  for (let slot = 0; slot < DRIVERS.length; slot += 1) {
    const driverIndex = gridOrder[slot];
    const spot = gridSpot(track, slot);
    const car = createCar(DRIVERS[driverIndex], spot.x, spot.y, spot.angle);
    car.sample = spot.sample;
    car.trackPos = spot.trackPos;
    car.brain = brains[driverIndex];
    cars.push(car);
  }
  const race = {
    track,
    cars,
    player: cars[3],
    screen: SCREEN_TITLE,
    countdown: COUNTDOWN_SECONDS,
    goBanner: 0,
    raceTime: 0,
    results: null,
    bestLap: 0,
    finalLapShown: false,
    /** The clock time the player finished; the table waits for the field. */
    finishPendingAt: 0,
    /** Skid marks and sparks, fading over a few seconds. */
    skids: [],
    particles: [],
    /** The player was told to drive by an autopilot (staged screenshots). */
    autopilotPlayer: false,
    /** A short-lived centre-screen banner, e.g. FINAL LAP. */
    banner: '',
    bannerTime: 0,
  };
  return race;
}

/** Put every car back on the grid and the clock back to the countdown. */
export function resetRace(race, random) {
  const fresh = createRace(race.track, random);
  Object.assign(race, fresh, { bestLap: race.bestLap });
  race.screen = SCREEN_COUNTDOWN;
  race.countdown = COUNTDOWN_SECONDS;
}

/** Start the countdown from the title screen, with every car back on the grid. */
export function startCountdown(race, random) {
  resetRace(race, random);
  race.screen = SCREEN_COUNTDOWN;
  race.countdown = COUNTDOWN_SECONDS;
  race.raceTime = 0;
}

/** The race positions, best first, by laps done then distance along the loop. */
export function racePositions(race) {
  return [...race.cars].sort((a, b) => b.trackPos - a.trackPos);
}

/** 1-based position of `car` in the field. */
export function positionOf(race, car) {
  return racePositions(race).indexOf(car) + 1;
}

/** Format a time in seconds as M:SS.mmm; a zero clock reads 0:00.000. */
export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '--:--.---';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  const whole = Math.floor(rest);
  const millis = Math.floor((rest - whole) * 1000);
  return `${minutes}:${String(whole).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

/** Advance the race one fixed step. `drive` is the player's input. */
export function stepRace(race, drive, dt) {
  if (race.screen === SCREEN_COUNTDOWN) {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.screen = SCREEN_RACING;
      race.goBanner = GO_BANNER_SECONDS;
      race.raceTime = 0;
      for (const car of race.cars) car.lapStartTime = 0;
    }
    return;
  }
  if (race.screen !== SCREEN_RACING) return;
  if (race.goBanner > 0) race.goBanner -= dt;
  race.raceTime += dt;
  if (race.bannerTime > 0) race.bannerTime -= dt;

  const leaderPos = Math.max(...race.cars.map((c) => c.trackPos));
  for (const car of race.cars) {
    const isPlayer = car === race.player;
    const input = isPlayer && !race.autopilotPlayer
      ? drive
      : aiDrive(car.brain, car, race.track, race.raceTime, rubberBandFor(car, leaderPos));
    const beforeLap = lapOf(car, race.track.count);
    stepCar(car, input, race.track, race.cars, dt);
    // --- lap timing: a lap ends when the car crosses the line again ---
    // beforeLap starts at 0 on the grid, so only laps after the first
    // crossing count: the run from the grid to the line is not a lap.
    const nowLap = lapOf(car, race.track.count);
    if (nowLap > beforeLap && beforeLap >= 1 && !car.finished) {
      const lapTime = race.raceTime - car.lapStartTime;
      car.lapTimes.push(lapTime);
      if (car.bestLap === 0 || lapTime < car.bestLap) car.bestLap = lapTime;
      car.lapStartTime = race.raceTime;
      if (isPlayer) {
        if (nowLap === LAPS) {
          race.banner = 'FINAL LAP';
          race.bannerTime = 2.2;
        } else if (nowLap <= LAPS) {
          race.banner = `LAP ${nowLap}`;
          race.bannerTime = 1.4;
        }
      }
    }
    car.lap = Math.max(1, Math.min(LAPS, nowLap));
    if (car.trackPos >= LAPS * race.track.count && !car.finished) {
      car.finished = true;
      car.finishTime = race.raceTime;
    }
    leaveSkids(race, car, dt);
  }

  // The race ends when the player crosses the line after lap 3 — but the
  // table waits a moment for the rest of the field to finish too, so every
  // row carries a total time (or the wait times out after 20 seconds).
  if (race.player.finished && race.screen === SCREEN_RACING) {
    if (!race.finishPendingAt) {
      race.finishPendingAt = race.raceTime;
      race.autopilotPlayer = true;
      race.banner = 'FINISH!';
      race.bannerTime = 2.5;
    }
    const allDone = race.cars.every((c) => c.finished);
    if (allDone || race.raceTime - race.finishPendingAt > 20) {
      finishRace(race);
    }
  }
}

/** Which lap a car is on, from its continuous progress along the loop. */
function lapOf(car, count) {
  return Math.floor(car.trackPos / count) + 1;
}

/** Deterministic spark jitter: a hash of the race clock, never Math.random. */
function sparkJitter(race, car) {
  const t = Math.floor(race.raceTime * 60) + race.cars.indexOf(car) * 7;
  const a = Math.sin(t * 12.9898) * 43758.5453;
  const b = Math.sin(t * 78.233) * 12543.1234;
  return [(a - Math.floor(a) - 0.5) * 120, (b - Math.floor(b) - 0.5) * 120];
}

function leaveSkids(race, car, dt) {
  if (car.drifting || car.scraping) {
    const back = 16;
    const x = car.x - Math.cos(car.angle) * back;
    const y = car.y - Math.sin(car.angle) * back;
    race.skids.push({ x, y, angle: car.angle, life: 2.5 });
    if (race.skids.length > 400) race.skids.shift();
  }
  if (car.nitroActive) {
    const back = CAR.length / 2 + 4;
    race.particles.push({
      x: car.x - Math.cos(car.angle) * back,
      y: car.y - Math.sin(car.angle) * back,
      vx: -Math.cos(car.angle) * 120,
      vy: -Math.sin(car.angle) * 120,
      life: 0.35,
      maxLife: 0.35,
      color: car.driver.color,
    });
  }
  if (car.scraping) {
    const [jx, jy] = sparkJitter(race, car);
    race.particles.push({
      x: car.x,
      y: car.y,
      vx: jx,
      vy: jy,
      life: 0.3,
      maxLife: 0.3,
      color: '#ffd76a',
    });
  }
  for (const p of race.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  race.particles = race.particles.filter((p) => p.life > 0);
  for (const s of race.skids) s.life -= dt;
  race.skids = race.skids.filter((s) => s.life > 0);
}

/** Build the results table once the player finishes. */
function finishRace(race) {
  // Finished cars rank by the time they crossed the line; cars still out
  // rank behind them by distance, so a car that kept driving past the line
  // cannot outrank one that finished earlier.
  const order = [...race.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.trackPos - a.trackPos;
  });
  race.results = order.map((car, i) => ({
    position: i + 1,
    name: car.driver.name,
    color: car.driver.color,
    isPlayer: car === race.player,
    totalTime: car.finished ? car.finishTime : 0,
    bestLap: car.bestLap,
    laps: car.lap,
  }));
  if (race.player.bestLap > 0 && (race.bestLap === 0 || race.player.bestLap < race.bestLap)) {
    race.bestLap = race.player.bestLap;
  }
  race.screen = SCREEN_FINISHED;
}

export { STEP };
