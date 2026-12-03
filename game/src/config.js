// Every tuning number and colour in one place for Letterfall. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. Letters rain over the play area (x 0..1020); the right strip (x 1020..1280)
// holds the words-found panel.

export const FIELD = { width: 1280, height: 720, playWidth: 1020, hudHeight: 56, groundY: 556 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One round lasts this long, in seconds. */
export const ROUND_SECONDS = 90;

/** Letters the tray can hold at once; a caught letter past this is lost. */
export const TRAY_MAX = 8;

/** Shortest word the word book accepts. */
export const MIN_WORD = 3;

export const CATCHER = {
  width: 132,
  height: 26,
  speed: 620,
};

export const LETTER = {
  size: 46,
  /** Seconds between spawns at the start of a round; shrinks as the round goes on. */
  interval: 0.85,
  intervalEnd: 0.42,
  /** Fall speed at the start and end of a round (pixels per second). */
  speedStart: 150,
  speedEnd: 300,
  speedJitter: 60,
  /** Chance a falling letter is golden (worth double points). */
  goldenChance: 0.08,
};

/** How many falling letters can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 48;

/** Seconds a "+points" float and a feedback message stay on screen. */
export const FLOAT_SECONDS = 1.4;
export const MESSAGE_SECONDS = 2.2;

/** Combo multiplier caps at this many consecutive good words. */
export const COMBO_MAX = 4;

export const PALETTE = {
  backdrop: '#14161d',
  skyTop: '#232946',
  skyBottom: '#3d4a7a',
  panel: '#1e2233',
  panelEdge: '#3a4160',
  text: '#f4f1e6',
  muted: '#aab0c6',
  accent: '#ffd166',
  gold: '#f2c94c',
  goldDark: '#b8860b',
  tile: '#f4f1e6',
  tileEdge: '#c9c2a8',
  tileText: '#232946',
  tileGold: '#ffe08a',
  catcher: '#5ec8a6',
  catcherEdge: '#2f8f74',
  danger: '#ef6461',
  good: '#7bd88a',
  hudBar: '#232946',
  timerLow: '#ef6461',
  timerOk: '#7bd88a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letterfall.best';
