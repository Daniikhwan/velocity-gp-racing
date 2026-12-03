// The screenshot scenes behind ?shot=start|race|finish|results. Each one
// plays the real rules forward from a fresh race for a fixed number of steps,
// steered by the same AI that drives the rival cars (the player's car gets
// an autopilot too, so the frame is what a real race looks like), and the
// same seed always gives the same frame.

import { COUNTDOWN_SECONDS, LAPS, STEP } from './config.js';
import { createRandom } from './random.js';
import { aiDrive } from './ai.js';
import { resetRace, stepRace } from './race.js';
import { SCREEN_COUNTDOWN, SCREEN_FINISHED, SCREEN_RACING } from './race.js';

/** Seconds of racing the race scene plays before the picture is taken. */
const RACE_SECONDS = 38;
/** The longest a staged race may run, in simulated seconds. */
const RACE_LIMIT_SECONDS = 420;

/** Drive every car with its AI for `seconds` of simulated race time. */
function simulate(race, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepRace(race, { throttle: 0, steer: 0, nitro: false }, STEP);
    if (race.screen === SCREEN_FINISHED) break;
  }
}

/** Run the countdown, then race until `stopWhen` says the frame is ready. */
function raceUntil(race, stopWhen) {
  const limit = Math.round(RACE_LIMIT_SECONDS / STEP);
  for (let i = 0; i < limit; i += 1) {
    stepRace(race, { throttle: 0, steer: 0, nitro: false }, STEP);
    if (race.screen === SCREEN_FINISHED) break;
    if (stopWhen(race)) break;
  }
}

/**
 * Set `race` to the named scene (start, race, finish or results; any other
 * name is start) and return the screen to draw over it.
 */
export function stageShot(name, race) {
  const random = createRandom(race.seed);
  resetRace(race, random);
  race.autopilotPlayer = true;
  if (name !== 'race' && name !== 'finish' && name !== 'results') {
    // The grid, mid-countdown, the chequered line ahead and the full HUD.
    race.countdown = 2.6;
    race.screen = SCREEN_COUNTDOWN;
    return SCREEN_COUNTDOWN;
  }
  if (name === 'race') {
    race.screen = SCREEN_COUNTDOWN;
    simulate(race, COUNTDOWN_SECONDS + RACE_SECONDS);
    return race.screen === SCREEN_FINISHED ? SCREEN_FINISHED : SCREEN_RACING;
  }
  if (name === 'finish') {
    // The final lap, the player closing on the chequered line.
    race.screen = SCREEN_COUNTDOWN;
    const count = race.track.count;
    raceUntil(race, (r) => r.player.lap === LAPS && r.player.trackPos >= (LAPS - 1) * count + count * 0.9);
    race.banner = 'FINAL LAP';
    race.bannerTime = 3;
    return SCREEN_RACING;
  }
  // Results: a whole race, played out, with the table on screen.
  race.screen = SCREEN_COUNTDOWN;
  raceUntil(race, (r) => r.screen === SCREEN_FINISHED);
  return race.screen === SCREEN_FINISHED ? SCREEN_FINISHED : SCREEN_RACING;
}

export { aiDrive };
