// The AI drivers: each one chases a point on the racing line ahead of its
// nose, brakes for the bend it can see coming, and fires its nitro on the
// straights. They differ by top speed, aggression and the line they take, so
// the field spreads out and stays close for a whole race, and the same
// controller steers the player's car in the staged screenshots.

import { headingAt, offsetPoint, pointAt } from './track.js';

/** One AI brain: its line offset, its nerve, and a little seeded wobble. */
export function createAiDriver(driver, random) {
  return {
    driver,
    /** How far off the centreline this driver likes to run, in pixels. */
    lineOffset: random.range(-34, 34),
    /** How hard it brakes for a bend, 0..1. */
    caution: random.range(0.85, 1.1),
    /** Personal wobble so two drivers never trace the exact same line. */
    wobblePhase: random.range(0, Math.PI * 2),
    wobbleSpeed: random.range(0.4, 0.9),
    time: 0,
  };
}

/**
 * The drive input for `car` this step: { throttle: -1..1, steer: -1..1, nitro }.
 * `raceTime` feeds the wobble; `rubberBand` nudges a far-back driver faster.
 */
export function aiDrive(brain, car, track, raceTime, rubberBand) {
  brain.time = raceTime;
  const speed = Math.abs(car.speed);
  // Look further ahead the faster the car goes, and aim at the racing line.
  const lookAhead = Math.round(10 + speed * 0.055);
  const wobble = Math.sin(raceTime * brain.wobbleSpeed + brain.wobblePhase) * 10;
  const target = offsetPoint(track, car.sample + lookAhead, brain.lineOffset + wobble);
  const dx = target[0] - car.x;
  const dy = target[1] - car.y;
  const wantAngle = Math.atan2(dy, dx);
  let diff = wantAngle - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // The bend ahead decides the speed: scan the loop's bend 30 samples out.
  let worstBend = 0;
  for (let i = 6; i <= 34; i += 4) {
    const bend = track.bend[(car.sample + i) % track.count];
    if (bend > worstBend) worstBend = bend;
  }
  // A bend of ~0.35 rad over the scan is a hairpin: slow to ~55% of top speed.
  const cornerSpeed = car.driver.topSpeed * (1 - Math.min(0.5, worstBend * 1.35) * brain.caution);
  const wantSpeed = cornerSpeed * (rubberBand ?? 1);
  let throttle = 1;
  if (speed > wantSpeed + 12) throttle = speed > wantSpeed + 90 ? -1 : 0.25;
  // Nitro on a straight, when the tank is at least half full.
  const straightAhead = worstBend < 0.06 && speed > car.driver.topSpeed * 0.55;
  const nitro = straightAhead && car.nitro > 0.5;
  return { throttle, steer, nitro };
}

/** Rubber-band: a driver a lap behind gets a small speed gift, a leader none. */
export function rubberBandFor(car, leaderTrackPos) {
  const behind = leaderTrackPos - car.trackPos;
  if (behind < 120) return 1;
  if (behind > 900) return 1.07;
  return 1 + (behind - 120) / 780 * 0.07;
}

/** Where the car should sit on the grid, from its slot (0 is pole). */
export function gridSpot(track, slot) {
  const row = Math.floor(slot / 2);
  const side = slot % 2 === 0 ? -30 : 30;
  // Just behind the chequered line: 3 samples back, rows 2 samples apart,
  // so the whole grid sits on the start straight with the line in view.
  const index = (track.count - 3 - row * 2 + track.count) % track.count;
  const p = offsetPoint(track, index, side);
  return { x: p[0], y: p[1], angle: headingAt(track, index), sample: index, trackPos: index - track.count };
}
