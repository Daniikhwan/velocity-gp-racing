// One racing car: arcade physics with a velocity vector, so a car can slide.
// The heading is where the nose points; the velocity is where it actually
// goes. Grip scrubs the sideways slide away, fast on asphalt, slowly on
// grass and sand, which is what makes drifting through a corner feel right
// and running wide feel slow.

import { CAR, STEP } from './config.js';
import { lateralOffset, nearestSample } from './track.js';

/** A fresh car on the grid, facing along the loop at sample `gridIndex`. */
export function createCar(driver, x, y, angle) {
  return {
    driver,
    x,
    y,
    angle,
    vx: 0,
    vy: 0,
    /** Speed along the nose, px/s; negative is reversing. */
    speed: 0,
    /** -1..1 steering this step. */
    steer: 0,
    /** 0..1 nitro left in the tank. */
    nitro: 1,
    nitroActive: false,
    /** Nearest loop sample, and continuous progress along the loop. */
    sample: 0,
    sampleDist: 0,
    trackPos: 0,
    /** Lap bookkeeping, owned by the race. */
    lap: 1,
    finished: false,
    finishTime: 0,
    lapStartTime: 0,
    lapTimes: [],
    bestLap: 0,
    /** Visuals: skid smoke, wall scrape, drift slide. */
    drifting: false,
    scraping: false,
    offTrack: false,
  };
}

/**
 * Advance one car a fixed step. `drive` is { throttle: -1..1, steer: -1..1,
 * nitro: boolean }; `others` are the cars it can bump into.
 */
export function stepCar(car, drive, track, others, dt) {
  const driver = car.driver;
  const found = nearestSample(track, car.x, car.y, car.sample);
  car.sample = found.index;
  car.sampleDist = found.dist;
  const half = track.halfWidth;
  car.offTrack = found.dist > half - 6;

  // --- steering: the wheel bites less the faster the car goes ---
  const speedAbs = Math.abs(car.speed);
  const steerAuthority = 1 / (1 + speedAbs / 260);
  const steerRate = CAR.steerRate * steerAuthority * (car.speed < 0 ? -1 : 1);
  car.angle += drive.steer * steerRate * dt;
  car.steer = drive.steer;

  // --- engine, brake and reverse ---
  const topSpeed = driver.topSpeed * (car.offTrack ? CAR.offTrackSpeed : 1);
  const nitroOn = drive.nitro && car.nitro > 0.02 && drive.throttle > 0 && !car.offTrack;
  car.nitroActive = nitroOn;
  const boostTop = nitroOn ? topSpeed * CAR.nitroTopSpeed : topSpeed;
  const boostAccel = nitroOn ? driver.accel * CAR.nitroAccel : driver.accel;
  if (drive.throttle > 0) {
    if (car.speed < boostTop) car.speed += boostAccel * drive.throttle * dt;
  } else if (drive.throttle < 0) {
    if (car.speed > 8) car.speed += CAR.brake * drive.throttle * dt;
    else if (car.speed > -CAR.reverseTop) car.speed += boostAccel * 0.55 * drive.throttle * dt;
  }
  // Rolling drag, heavier off the asphalt.
  const drag = car.offTrack ? CAR.dragOffTrack : CAR.drag;
  car.speed -= car.speed * drag * dt;
  if (car.speed > boostTop) car.speed -= (car.speed - boostTop) * 2.2 * dt;
  if (Math.abs(car.speed) < 2 && drive.throttle === 0) car.speed = 0;

  // --- nitro tank: drains while boosting, refills slowly ---
  if (nitroOn) car.nitro = Math.max(0, car.nitro - dt / CAR.nitroTank);
  else car.nitro = Math.min(1, car.nitro + dt * CAR.nitroRegen / CAR.nitroTank);

  // --- velocity: forward speed along the nose, sideways slide scrubbed by grip ---
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const rx = -fy;
  const ry = fx;
  let forward = car.vx * fx + car.vy * fy;
  let lateral = car.vx * rx + car.vy * ry;
  forward = car.speed;
  const grip = car.offTrack ? CAR.gripOffTrack : CAR.gripOnTrack;
  lateral *= Math.exp(-grip * dt);
  car.drifting = Math.abs(lateral) > 60 && speedAbs > 220;
  car.vx = fx * forward + rx * lateral;
  car.vy = fy * forward + ry * lateral;
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // --- walls: the loop's edge is a soft wall, it shoves the car back in ---
  const after = nearestSample(track, car.x, car.y, car.sample);
  car.sample = after.index;
  car.sampleDist = after.dist;
  car.scraping = false;
  const carHalf = CAR.width / 2 + 4;
  if (after.dist > half - carHalf) {
    const p = track.points[after.index];
    const nx = (car.x - p[0]) / after.dist;
    const ny = (car.y - p[1]) / after.dist;
    const push = after.dist - (half - carHalf);
    car.x -= nx * push;
    car.y -= ny * push;
    const outward = car.vx * nx + car.vy * ny;
    if (outward > 0) {
      car.vx -= nx * outward * 1.4;
      car.vy -= ny * outward * 1.4;
      car.speed *= 0.62;
      car.scraping = true;
    }
  }

  // --- car to car: soft circles that shove each other apart ---
  for (const other of others) {
    if (other === car) continue;
    const dx = other.x - car.x;
    const dy = other.y - car.y;
    const d2 = dx * dx + dy * dy;
    const min = 44;
    if (d2 < min * min && d2 > 0.01) {
      const d = Math.sqrt(d2);
      const push = (min - d) / 2;
      const nx = dx / d;
      const ny = dy / d;
      car.x -= nx * push;
      car.y -= ny * push;
      other.x += nx * push;
      other.y += ny * push;
      const rel = (other.vx - car.vx) * nx + (other.vy - car.vy) * ny;
      if (rel < 0) {
        car.vx += nx * rel * 0.5;
        car.vy += ny * rel * 0.5;
        other.vx -= nx * rel * 0.5;
        other.vy -= ny * rel * 0.5;
      }
    }
  }

  // --- continuous progress along the loop, for laps and positions ---
  // `found` is the pre-move sample and `after` the post-move one, so a wrap
  // around the loop reads as a small step, never a jump across the track.
  let delta = after.index - found.index;
  if (delta > track.count / 2) delta -= track.count;
  if (delta < -track.count / 2) delta += track.count;
  if (Math.abs(delta) <= 60) car.trackPos += delta;
  car.sampleDist = after.dist;
}

/** How far sideways the car sits from the centreline, in pixels. */
export function carLateralOffset(car, track) {
  return lateralOffset(track, car.sample, car.x, car.y);
}

/** Speed in km/h, for the HUD. */
export function speedKmh(car) {
  return Math.round(Math.abs(car.speed) * 0.55);
}

export { STEP };
