// VELOCITY GP — Sunset Coast Racing: every tuning number, colour and driver
// in one place. The race runs in a fixed 1280x720 logical view; the camera
// scales that view over a much bigger world, so no rule here depends on the
// size of the browser window.

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** The view the renderer paints into (the canvas is scaled to the window). */
export const VIEW = { width: 1280, height: 720 };

/** How many laps make a race. */
export const LAPS = 3;

/** The world the Sunset Coast circuit lives in, in pixels. */
export const WORLD = { width: 2800, height: 1900 };

/** Asphalt width, in pixels, measured across the track. */
export const TRACK_WIDTH = 132;

/** Seconds of the 3-2-1 countdown, and seconds the GO! banner stays up. */
export const COUNTDOWN_SECONDS = 3;
export const GO_BANNER_SECONDS = 0.9;

/** The four drivers on the grid. The player starts last and has to fight up. */
export const DRIVERS = [
  { name: 'YOU', color: '#ff5a3c', dark: '#c22e14', topSpeed: 576, accel: 438, grip: 3.4, skill: 1.0, isPlayer: true },
  { name: 'NOVA', color: '#3fa9ff', dark: '#1d6fc4', topSpeed: 572, accel: 424, grip: 3.3, skill: 0.985, isPlayer: false },
  { name: 'JADE', color: '#2fd6a3', dark: '#14855f', topSpeed: 548, accel: 436, grip: 3.5, skill: 0.96, isPlayer: false },
  { name: 'ORCHID', color: '#b07bff', dark: '#7a3fd1', topSpeed: 530, accel: 448, grip: 3.6, skill: 0.93, isPlayer: false },
];

/** Arcade car tuning shared by every driver (drivers scale these). */
export const CAR = {
  length: 46,
  width: 22,
  /** Steering rate at standstill, radians per second; it falls as speed rises. */
  steerRate: 3.1,
  /** How quickly lateral slide is scrubbed off (grip). Lower off-track. */
  gripOnTrack: 7.5,
  gripOffTrack: 3.2,
  /** Rolling drag, per second, and the extra drag of grass and sand. */
  drag: 0.35,
  dragOffTrack: 1.15,
  /** Top speed multiplier while the road is grass or sand. */
  offTrackSpeed: 0.55,
  /** Nitro: extra top speed, extra acceleration, seconds of boost per tank. */
  nitroTopSpeed: 1.16,
  nitroAccel: 1.45,
  nitroTank: 3.2,
  nitroRegen: 0.45,
  /** Brake force, in px/s^2, and reverse top speed. */
  brake: 760,
  reverseTop: 150,
};

export const PALETTE = {
  grass: '#5d8a3c',
  grassDark: '#567e38',
  sand: '#e8c98a',
  sandDark: '#d9b678',
  sea: '#1e6f8e',
  seaDeep: '#155a75',
  asphalt: '#3b3f46',
  asphaltEdge: '#f4f1e6',
  kerbRed: '#d93b2b',
  kerbWhite: '#f4f1e6',
  centreLine: '#e8e4d2',
  panel: 'rgba(12, 16, 24, 0.72)',
  panelEdge: 'rgba(255, 255, 255, 0.16)',
  text: '#f5f2e8',
  muted: '#c9c4b2',
  accent: '#ffb02e',
  sky: '#2b1e3a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best lap is kept between visits (this browser only). */
export const BEST_KEY = 'velocity-gp.best-lap';
