// The Sunset Coast circuit: a closed loop of asphalt drawn as a smooth
// Catmull-Rom spline through hand-placed control points, sampled into a
// dense polyline the physics, the AI and the renderer all share. One sample
// every few pixels means "where am I on track" is a cheap local search, and
// progress along the loop is just the sample index, so laps, positions and
// the minimap all read off the same numbers.

import { TRACK_WIDTH, WORLD } from './config.js';

/** Hand-placed control points of the loop, clockwise, in world pixels. */
const CONTROL_POINTS = [
  [620, 1470], [1150, 1510], [1720, 1480], [2220, 1390],
  [2520, 1180], [2560, 840], [2360, 590], [2010, 520],
  [1760, 700], [1610, 950], [1360, 1060], [1100, 910],
  [810, 700], [510, 760], [360, 1010], [410, 1310],
];

/** Samples per spline segment: 16 points give 256 samples around the loop. */
const SUBDIVISIONS = 16;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

/** Build the sampled loop once, plus the scenery that lives beside it. */
export function buildTrack(random) {
  const n = CONTROL_POINTS.length;
  const points = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < SUBDIVISIONS; s += 1) points.push(catmullRom(p0, p1, p2, p3, s / SUBDIVISIONS));
  }
  const count = points.length;
  // Cumulative length, for distance-based lookahead.
  const cumLength = new Array(count + 1).fill(0);
  for (let i = 0; i < count; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % count];
    cumLength[i + 1] = cumLength[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const totalLength = cumLength[count];
  // How sharply the loop bends at each sample: the AI brakes where this is high.
  const bend = new Array(count).fill(0);
  for (let i = 0; i < count; i += 1) {
    const a = points[(i - 8 + count) % count];
    const b = points[(i + 8 + count) % count];
    const headingA = Math.atan2(points[(i + 1) % count][1] - points[i][1], points[(i + 1) % count][0] - points[i][0]);
    const headingB = Math.atan2(b[1] - a[1], b[0] - a[0]);
    let diff = headingB - headingA;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    bend[i] = Math.abs(diff);
  }
  return {
    points,
    count,
    cumLength,
    totalLength,
    bend,
    halfWidth: TRACK_WIDTH / 2,
    trees: scatterTrees(random, points, count),
    stands: grandstandSpots(),
  };
}

/** Palm and pine dots scattered on the infield and outside, never on asphalt. */
function scatterTrees(random, points, count) {
  const trees = [];
  let guard = 0;
  while (trees.length < 90 && guard < 3000) {
    guard += 1;
    const x = random.range(80, WORLD.width - 80);
    const y = random.range(80, WORLD.height - 80);
    let clear = true;
    for (let i = 0; i < count; i += 6) {
      const dx = points[i][0] - x;
      const dy = points[i][1] - y;
      if (dx * dx + dy * dy < 130 * 130) { clear = false; break; }
    }
    if (clear) trees.push({ x, y, r: random.range(9, 17), palm: random.next() < 0.45 });
  }
  return trees;
}

/** Grandstand blocks lined up beside the start straight. */
function grandstandSpots() {
  return [
    { x: 900, y: 1330, w: 260, h: 34, angle: 0.03 },
    { x: 1250, y: 1340, w: 260, h: 34, angle: 0.02 },
    { x: 1600, y: 1335, w: 260, h: 34, angle: -0.02 },
    { x: 1950, y: 1300, w: 220, h: 34, angle: -0.06 },
  ];
}

/** The loop point `index` samples ahead of `from`, wrapping around. */
export function pointAt(track, from, ahead) {
  return track.points[(from + ahead + track.count) % track.count];
}

/** Heading of the loop at sample `index`, in radians. */
export function headingAt(track, index) {
  const i = ((index % track.count) + track.count) % track.count;
  const a = track.points[i];
  const b = track.points[(i + 1) % track.count];
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

/**
 * The nearest loop sample to (x, y). After the first call the search stays
 * local around `hint`, which also stops a car cutting the infield from
 * teleporting its progress forward.
 */
export function nearestSample(track, x, y, hint) {
  const count = track.count;
  if (hint === undefined || hint === null) {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < count; i += 1) {
      const dx = track.points[i][0] - x;
      const dy = track.points[i][1] - y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) { bestDist = d; best = i; }
    }
    return { index: best, dist: Math.sqrt(bestDist) };
  }
  const window = 48;
  let best = hint;
  let bestDist = Infinity;
  for (let off = -window; off <= window; off += 1) {
    const i = (hint + off + count) % count;
    const dx = track.points[i][0] - x;
    const dy = track.points[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestDist) };
}

/** Signed distance from the centreline: negative is inside the loop's turn. */
export function lateralOffset(track, index, x, y) {
  const heading = headingAt(track, index);
  const nx = -Math.sin(heading);
  const ny = Math.cos(heading);
  return (x - track.points[index][0]) * nx + (y - track.points[index][1]) * ny;
}

/** A point on the loop, pushed sideways by `offset` pixels. */
export function offsetPoint(track, index, offset) {
  const i = ((index % track.count) + track.count) % track.count;
  const heading = headingAt(track, i);
  const nx = -Math.sin(heading);
  const ny = Math.cos(heading);
  const p = track.points[i];
  return [p[0] + nx * offset, p[1] + ny * offset];
}
