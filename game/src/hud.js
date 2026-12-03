// The interface on top of the race: a big lap counter, a big position, a
// big speed readout, the race clock, the nitro meter and the minimap — all
// large enough to read when the screenshot is shrunk to a contact sheet —
// plus the title screen, the countdown, the pause veil and the results table.

import { FONT, LAPS, PALETTE, VIEW, WORLD } from './config.js';
import { formatTime, positionOf, racePositions } from './race.js';
import { speedKmh } from './car.js';

const ORDINAL = ['1st', '2nd', '3rd', '4th'];

/** Paint every overlay for the current screen. */
export function drawHud(ctx, race, screen, bestLap) {
  if (screen === 'title') {
    drawTitle(ctx, race, bestLap);
    return;
  }
  if (screen === 'finished') {
    drawResults(ctx, race);
    return;
  }
  drawRaceHud(ctx, race);
  if (screen === 'countdown') drawCountdown(ctx, race);
  if (screen === 'paused') drawPaused(ctx);
  if (race.bannerTime > 0 && race.banner) drawBanner(ctx, race.banner);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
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

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 700} ${size}px ${FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawRaceHud(ctx, race) {
  const player = race.player;
  const pos = positionOf(race, player);
  // Top-left: the lap, huge, with the best lap under it.
  panel(ctx, 18, 16, 218, 96);
  text(ctx, 'LAP', 34, 44, 17, PALETTE.muted, 700);
  text(ctx, `${player.lap}/${LAPS}`, 34, 92, 46, PALETTE.text, 800);
  text(ctx, `BEST ${race.bestLap > 0 ? formatTime(race.bestLap) : '--:--.---'}`, 150, 44, 15, PALETTE.muted, 600);
  // Top-centre: the position, the biggest thing on the screen.
  const posText = ORDINAL[pos - 1] || `${pos}th`;
  panel(ctx, VIEW.width / 2 - 105, 16, 210, 96);
  text(ctx, 'POSITION', VIEW.width / 2, 44, 17, PALETTE.muted, 700, 'center');
  text(ctx, posText, VIEW.width / 2, 94, 50, pos === 1 ? PALETTE.accent : PALETTE.text, 800, 'center');
  // Top-right: the race clock and the current lap time.
  panel(ctx, VIEW.width - 236, 16, 218, 96);
  text(ctx, 'TIME', VIEW.width - 220, 44, 17, PALETTE.muted, 700);
  text(ctx, formatTime(race.raceTime), VIEW.width - 220, 80, 30, PALETTE.text, 800);
  const lapTime = race.raceTime - player.lapStartTime;
  text(ctx, `LAP ${formatTime(lapTime)}`, VIEW.width - 220, 104, 14, PALETTE.muted, 600);
  // Bottom-right: the speed, huge, with the nitro meter under it.
  panel(ctx, VIEW.width - 236, VIEW.height - 118, 218, 100);
  text(ctx, String(speedKmh(player)), VIEW.width - 96, VIEW.height - 52, 60, PALETTE.text, 800, 'right');
  text(ctx, 'km/h', VIEW.width - 88, VIEW.height - 52, 18, PALETTE.muted, 700);
  const barX = VIEW.width - 220;
  const barY = VIEW.height - 36;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, barX, barY, 186, 12, 6);
  ctx.fill();
  ctx.fillStyle = player.nitroActive ? '#ff8a2e' : '#ffb02e';
  if (player.nitro > 0.01) {
    roundRect(ctx, barX, barY, 186 * player.nitro, 12, 6);
    ctx.fill();
  }
  text(ctx, player.nitroActive ? 'NITRO!' : 'NITRO — SHIFT', barX, barY - 8, 13, PALETTE.muted, 700);
  drawMinimap(ctx, race);
}

function drawMinimap(ctx, race) {
  const w = 216;
  const h = 146;
  const x = 18;
  const y = VIEW.height - h - 18;
  panel(ctx, x, y, w, h);
  const scale = Math.min((w - 24) / WORLD.width, (h - 24) / WORLD.height);
  const ox = x + (w - WORLD.width * scale) / 2;
  const oy = y + (h - WORLD.height * scale) / 2;
  const pts = race.track.points;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(ox + pts[0][0] * scale, oy + pts[0][1] * scale);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(ox + pts[i][0] * scale, oy + pts[i][1] * scale);
  ctx.closePath();
  ctx.stroke();
  // The chequered line's spot, so the finish is findable at a glance.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + pts[0][0] * scale - 4, oy + pts[0][1] * scale - 4, 8, 8);
  for (const car of race.cars) {
    const isPlayer = car === race.player;
    ctx.fillStyle = car.driver.color;
    ctx.beginPath();
    ctx.arc(ox + car.x * scale, oy + car.y * scale, isPlayer ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox + car.x * scale, oy + car.y * scale, 8.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  text(ctx, 'SUNSET COAST', x + 12, y + h - 10, 12, PALETTE.muted, 700);
}

function drawCountdown(ctx, race) {
  const number = Math.ceil(race.countdown);
  ctx.fillStyle = 'rgba(10, 12, 18, 0.35)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, String(number), VIEW.width / 2, VIEW.height / 2 + 70, 190, PALETTE.text, 800, 'center');
  text(ctx, 'GET READY — HOLD W TO LAUNCH', VIEW.width / 2, VIEW.height / 2 + 130, 24, PALETTE.accent, 700, 'center');
}

function drawBanner(ctx, message) {
  ctx.save();
  ctx.globalAlpha = 0.92;
  text(ctx, message, VIEW.width / 2, 190, 54, PALETTE.accent, 800, 'center');
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 12, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'PAUSED', VIEW.width / 2, VIEW.height / 2 + 20, 72, PALETTE.text, 800, 'center');
  text(ctx, 'P to resume  •  R to restart', VIEW.width / 2, VIEW.height / 2 + 70, 22, PALETTE.muted, 600, 'center');
}

function drawTitle(ctx, race, bestLap) {
  ctx.fillStyle = 'rgba(16, 10, 26, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'VELOCITY GP', VIEW.width / 2, 168, 92, PALETTE.text, 800, 'center');
  text(ctx, 'S U N S E T   C O A S T   R A C I N G', VIEW.width / 2, 212, 26, PALETTE.accent, 700, 'center');
  text(ctx, '3 laps around the coast  •  4 cars  •  beat NOVA, JADE and ORCHID', VIEW.width / 2, 268, 22, PALETTE.muted, 600, 'center');
  panel(ctx, VIEW.width / 2 - 250, 300, 500, 150);
  text(ctx, 'W / ↑  accelerate      S / ↓  brake & reverse', VIEW.width / 2, 340, 20, PALETTE.text, 600, 'center');
  text(ctx, 'A D / ← →  steer      SHIFT  nitro boost', VIEW.width / 2, 376, 20, PALETTE.text, 600, 'center');
  text(ctx, 'P  pause      R  restart      click or ENTER to race', VIEW.width / 2, 412, 20, PALETTE.text, 600, 'center');
  if (bestLap > 0) text(ctx, `YOUR BEST LAP  ${formatTime(bestLap)}`, VIEW.width / 2, 490, 22, PALETTE.accent, 700, 'center');
  text(ctx, 'PRESS ENTER OR CLICK TO RACE', VIEW.width / 2, 560, 30, PALETTE.text, 800, 'center');
}

function drawResults(ctx, race) {
  ctx.fillStyle = 'rgba(10, 12, 18, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const results = race.results || [];
  const playerRow = results.find((r) => r.isPlayer);
  const title = playerRow && playerRow.position === 1 ? 'YOU WIN THE SUNSET COAST GP!' : `YOU FINISH ${ORDINAL[(playerRow?.position ?? 4) - 1] || '4th'}`;
  text(ctx, 'RACE COMPLETE', VIEW.width / 2, 108, 30, PALETTE.accent, 700, 'center');
  text(ctx, title, VIEW.width / 2, 168, 44, PALETTE.text, 800, 'center');
  const tableX = VIEW.width / 2 - 330;
  const tableY = 210;
  panel(ctx, tableX, tableY, 660, 250);
  text(ctx, 'POS', tableX + 30, tableY + 40, 17, PALETTE.muted, 700);
  text(ctx, 'DRIVER', tableX + 110, tableY + 40, 17, PALETTE.muted, 700);
  text(ctx, 'BEST LAP', tableX + 330, tableY + 40, 17, PALETTE.muted, 700);
  text(ctx, 'TOTAL', tableX + 490, tableY + 40, 17, PALETTE.muted, 700);
  results.forEach((row, i) => {
    const y = tableY + 84 + i * 42;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255, 176, 46, 0.16)';
      roundRect(ctx, tableX + 10, y - 28, 640, 38, 8);
      ctx.fill();
    }
    text(ctx, ORDINAL[row.position - 1] || `${row.position}th`, tableX + 30, y, 22, row.isPlayer ? PALETTE.accent : PALETTE.text, 800);
    ctx.fillStyle = row.color;
    ctx.beginPath();
    ctx.arc(tableX + 96, y - 7, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, row.name, tableX + 116, y, 22, PALETTE.text, 700);
    text(ctx, row.bestLap > 0 ? formatTime(row.bestLap) : '—', tableX + 330, y, 22, PALETTE.text, 600);
    text(ctx, row.totalTime > 0 ? formatTime(row.totalTime) : '—', tableX + 490, y, 22, PALETTE.text, 600);
  });
  text(ctx, `YOUR BEST LAP  ${formatTime(race.player.bestLap)}`, VIEW.width / 2, 510, 22, PALETTE.accent, 700, 'center');
  text(ctx, 'R to race again  •  ENTER for the title screen', VIEW.width / 2, 552, 22, PALETTE.text, 700, 'center');
}
