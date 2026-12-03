// The painter: the Sunset Coast world, seen from above. Sand and sea along
// the south edge, grass everywhere else, the asphalt loop with red-white
// kerbs on its bends and a chequered start line, then the cars, their skid
// marks and nitro flames. The camera follows the player's car in a race and
// pulls back to show the whole circuit on the title screen.

import { CAR, PALETTE, VIEW, WORLD } from './config.js';
import { headingAt, offsetPoint } from './track.js';

/** Where the camera sits: its centre in world pixels and its zoom. */
export function cameraFor(race, screen) {
  if (screen === 'title') {
    return {
      x: WORLD.width / 2,
      y: WORLD.height / 2,
      zoom: Math.min(VIEW.width / WORLD.width, VIEW.height / WORLD.height) * 0.96,
    };
  }
  const zoom = 0.85;
  const halfW = VIEW.width / 2 / zoom;
  const halfH = VIEW.height / 2 / zoom;
  const p = race.player;
  const x = Math.max(halfW - 60, Math.min(WORLD.width - halfW + 60, p.x));
  const y = Math.max(halfH - 60, Math.min(WORLD.height - halfH + 60, p.y));
  return { x, y, zoom };
}

/** Paint the world into the canvas for one frame. */
export function drawWorld(ctx, race, screen) {
  const camera = cameraFor(race, screen);
  ctx.save();
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.translate(VIEW.width / 2, VIEW.height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  drawGround(ctx, race.track);
  drawTrack(ctx, race.track);
  drawSkids(ctx, race);
  drawParticles(ctx, race);
  for (const car of race.cars) drawCar(ctx, car, car === race.player);
  ctx.restore();
}

function drawGround(ctx, track) {
  // Grass base, with a mown checker across the infield.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.fillStyle = PALETTE.grassDark;
  const cell = 190;
  for (let gx = 0; gx < WORLD.width / cell; gx += 1) {
    for (let gy = 0; gy < WORLD.height / cell; gy += 1) {
      if ((gx + gy) % 2 === 0) ctx.fillRect(gx * cell, gy * cell, cell, cell);
    }
  }
  // The beach and the sea along the south edge, under the start straight.
  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(0, 1590, WORLD.width, 110);
  ctx.fillStyle = PALETTE.sandDark;
  for (let x = 0; x < WORLD.width; x += 90) ctx.fillRect(x, 1650, 46, 8);
  ctx.fillStyle = PALETTE.sea;
  ctx.fillRect(0, 1700, WORLD.width, WORLD.height - 1700);
  ctx.fillStyle = PALETTE.seaDeep;
  for (let x = 0; x < WORLD.width; x += 130) {
    ctx.beginPath();
    ctx.ellipse(x + 40, 1760, 52, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 90, 1840, 60, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Trees and grandstands.
  for (const tree of track.trees) drawTree(ctx, tree);
  for (const stand of track.stands) drawStand(ctx, stand);
}

function drawTree(ctx, tree) {
  ctx.fillStyle = '#3a5a26';
  ctx.beginPath();
  ctx.arc(tree.x, tree.y, tree.r, 0, Math.PI * 2);
  ctx.fill();
  if (tree.palm) {
    ctx.fillStyle = '#7fae4e';
    ctx.beginPath();
    ctx.arc(tree.x - 3, tree.y - 3, tree.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tree.x + 4, tree.y + 5);
    ctx.lineTo(tree.x + 9, tree.y + 11);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#6da344';
    ctx.beginPath();
    ctx.arc(tree.x - 3, tree.y - 3, tree.r * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStand(ctx, stand) {
  ctx.save();
  ctx.translate(stand.x, stand.y);
  ctx.rotate(stand.angle);
  ctx.fillStyle = '#e8e2d0';
  ctx.fillRect(-stand.w / 2, -stand.h / 2, stand.w, stand.h);
  ctx.fillStyle = '#c94f38';
  ctx.fillRect(-stand.w / 2, -stand.h / 2, stand.w, 8);
  ctx.fillStyle = '#33415c';
  for (let i = 0; i < 10; i += 1) {
    ctx.fillRect(-stand.w / 2 + 12 + i * 24, -stand.h / 2 + 14, 10, 6);
  }
  ctx.restore();
}

function drawTrack(ctx, track) {
  const pts = track.points;
  const count = track.count;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // White edge, then asphalt, then the dashed centre line.
  ctx.strokeStyle = PALETTE.asphaltEdge;
  ctx.lineWidth = track.halfWidth * 2 + 10;
  traceLoop(ctx, pts);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.lineWidth = track.halfWidth * 2;
  traceLoop(ctx, pts);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.centreLine;
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 30]);
  traceLoop(ctx, pts);
  ctx.stroke();
  ctx.setLineDash([]);
  // Red-white kerbs on the bends, on both edges.
  for (let i = 0; i < count; i += 2) {
    if (track.bend[i] < 0.10) continue;
    const red = Math.floor(i / 2) % 2 === 0;
    ctx.fillStyle = red ? PALETTE.kerbRed : PALETTE.kerbWhite;
    for (const side of [-1, 1]) {
      const p = offsetPoint(track, i, side * (track.halfWidth - 4));
      const q = offsetPoint(track, i + 2, side * (track.halfWidth - 4));
      const heading = headingAt(track, i);
      const nx = -Math.sin(heading);
      const ny = Math.cos(heading);
      ctx.beginPath();
      ctx.moveTo(p[0] - nx * 5, p[1] - ny * 5);
      ctx.lineTo(q[0] - nx * 5, q[1] - ny * 5);
      ctx.lineTo(q[0] + nx * 5, q[1] + ny * 5);
      ctx.lineTo(p[0] + nx * 5, p[1] + ny * 5);
      ctx.closePath();
      ctx.fill();
    }
  }
  drawStartLine(ctx, track);
}

function traceLoop(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

function drawStartLine(ctx, track) {
  const heading = headingAt(track, 0);
  const nx = -Math.sin(heading);
  const ny = Math.cos(heading);
  const cols = 8;
  const rows = 2;
  const cellW = (track.halfWidth * 2) / cols;
  const cellH = 9;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const across = -track.halfWidth + c * cellW;
      const along = r * cellH - cellH;
      const cx = track.points[0][0] + nx * across + Math.cos(heading) * along;
      const cy = track.points[0][1] + ny * across + Math.sin(heading) * along;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f4f1e6' : '#16181d';
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(heading);
      ctx.fillRect(-cellH / 2, -cellW / 2, cellH, cellW);
      ctx.restore();
    }
  }
}

function drawSkids(ctx, race) {
  for (const s of race.skids) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.globalAlpha = Math.min(0.55, s.life * 0.3);
    ctx.fillStyle = '#1c1e22';
    ctx.fillRect(-14, -11, 28, 5);
    ctx.fillRect(-14, 6, 28, 5);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, race) {
  for (const p of race.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4 + (1 - p.life / p.maxLife) * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** One top-down car: body, cockpit, wings, wheels, and its number. */
export function drawCar(ctx, car, isPlayer) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  const L = CAR.length;
  const W = CAR.width;
  // Wheels.
  ctx.fillStyle = '#141519';
  ctx.fillRect(-L / 2 + 4, -W / 2 - 3, 10, 5);
  ctx.fillRect(-L / 2 + 4, W / 2 - 2, 10, 5);
  ctx.fillRect(L / 2 - 14, -W / 2 - 3, 10, 5);
  ctx.fillRect(L / 2 - 14, W / 2 - 2, 10, 5);
  // Rear wing and front wing.
  ctx.fillStyle = car.driver.dark;
  ctx.fillRect(-L / 2 - 3, -W / 2 - 2, 5, W + 4);
  ctx.fillRect(L / 2 - 1, -W / 2 + 1, 4, W - 2);
  // Body.
  ctx.fillStyle = car.driver.color;
  roundRect(ctx, -L / 2, -W / 2, L, W, 7);
  ctx.fill();
  // Nose stripe and cockpit.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-2, -3, L / 2 - 6, 6);
  ctx.fillStyle = '#20242c';
  roundRect(ctx, -6, -7, 16, 14, 4);
  ctx.fill();
  // Number on the roof.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(car.driver.isPlayer ? 1 : car.driver.name === 'NOVA' ? 2 : car.driver.name === 'JADE' ? 3 : 4), 2, 0.5);
  ctx.restore();
  if (isPlayer) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Nitro flame behind the car.
  if (car.nitroActive) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(-CAR.length / 2 - 4, -6);
    ctx.lineTo(-CAR.length / 2 - 20, 0);
    ctx.lineTo(-CAR.length / 2 - 4, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff6a2e';
    ctx.beginPath();
    ctx.moveTo(-CAR.length / 2 - 4, -3);
    ctx.lineTo(-CAR.length / 2 - 13, 0);
    ctx.lineTo(-CAR.length / 2 - 4, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
