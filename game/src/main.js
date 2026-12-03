// VELOCITY GP — boot and the one loop. Input is read every frame, the race
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between five
// screens: title, countdown, racing, paused and finished.
//
// ?seed=N fixes the AI brains and the scenery. ?shot=start|race|finish|results
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { buildTrack } from './track.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRace, resetRace, startCountdown, stepRace } from './race.js';
import { SCREEN_COUNTDOWN, SCREEN_FINISHED, SCREEN_PAUSED, SCREEN_RACING, SCREEN_TITLE } from './race.js';
import { drawHud } from './hud.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const track = buildTrack(createRandom(seed));
const race = createRace(track, createRandom(seed));
race.seed = seed;
const input = createInput(canvas);

function readBest() {
  try {
    return Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best lap then lasts one visit.
  }
}

// The canvas is always 1280x720 inside; its CSS box fits the window.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function draw() {
  const ctx = canvas.getContext('2d');
  drawWorld(ctx, race, race.screen);
  drawHud(ctx, race, race.screen, race.bestLap);
}

function runShot(name) {
  const screen = stageShot(name, race);
  race.screen = screen;
  let painted = 0;
  function paint() {
    draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  race.bestLap = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function handleActions() {
    const actions = input.takeActions();
    input.takeClick();
    if (actions & ACTION_RESTART && (race.screen === SCREEN_RACING || race.screen === SCREEN_PAUSED || race.screen === SCREEN_FINISHED)) {
      resetRace(race, createRandom(seed));
      race.bestLap = readBest();
      announce('Restart. Countdown.');
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (race.screen === SCREEN_TITLE) {
        startCountdown(race, createRandom(seed));
        announce('Countdown. Hold W to launch.');
      } else if (race.screen === SCREEN_FINISHED) {
        race.screen = SCREEN_TITLE;
        announce('Velocity GP. Press Enter or click to race.');
      }
    }
    if (actions & ACTION_PAUSE) {
      if (race.screen === SCREEN_RACING) {
        race.screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (race.screen === SCREEN_PAUSED) {
        race.screen = SCREEN_RACING;
        announce('Racing.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (race.screen === SCREEN_COUNTDOWN || race.screen === SCREEN_RACING) {
      while (accumulator >= STEP && (race.screen === SCREEN_COUNTDOWN || race.screen === SCREEN_RACING)) {
        const before = race.screen;
        stepRace(race, input.drive(), STEP);
        if (before === SCREEN_RACING && race.screen === SCREEN_FINISHED && race.player.bestLap > 0) {
          const best = readBest();
          if (best === 0 || race.player.bestLap < best) saveBest(race.player.bestLap);
          race.bestLap = readBest();
          announce(`Finished ${race.results.find((r) => r.isPlayer)?.position ?? 4}th. Best lap ${race.player.bestLap.toFixed(3)} seconds.`);
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    draw();
  }

  // Leaving the tab pauses a running race rather than letting it run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && race.screen === SCREEN_RACING) {
      race.screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Velocity GP. Press Enter or click to race.');
  requestAnimationFrame(frame);
}

// The playtest and the screenshot driver read the live race from here.
window.__game = race;

if (shot) runShot(shot);
else runGame();
