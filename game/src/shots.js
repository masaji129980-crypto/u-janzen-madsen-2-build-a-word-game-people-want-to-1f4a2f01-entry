// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot (slide the
// basket under the lowest falling letter, and spell the best word the tray can make whenever
// one is there), so the frame is what a short game really looks like and the same seed always
// gives the same frame. The play scene types its next word without spelling it yet, so the
// typed word shows on screen as well as the words already found.
import { STEP } from './config.js';
import { bestWordFromTray } from './words.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 42;
const END_LIMIT_SECONDS = 600;

/** The lowest falling letter's x, or the basket's own centre when none is falling. */
function lowestLetterX(state) {
  let lowest = null;
  for (let index = 0; index < state.letters.length; index += 1) {
    const item = state.letters[index];
    if (item.active && (lowest === null || item.y > lowest.y)) lowest = item;
  }
  if (lowest === null) return state.catcher.x + state.catcher.width / 2;
  return lowest.x + lowest.size / 2;
}

/** Steer toward the lowest falling letter. */
function autopilot(state) {
  const target = lowestLetterX(state);
  const centre = state.catcher.x + state.catcher.width / 2;
  if (target > centre + 10) return 1;
  if (target < centre - 10) return -1;
  return 0;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, null, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const spellEvery = 60; // steps between attempts to spell a word from the tray
  for (let index = 0; index < limit / STEP; index += 1) {
    if (index % spellEvery === 0) world.spellBestFromTray();
    if (world.step(STEP, autopilot(world.state), null, false) & EVENT_OVER) break;
  }
  if (name === 'play') {
    // Keep catching until the tray can spell a word, then type it without spelling it yet,
    // so the typed strip shows letters as well as the words already found.
    for (let extra = 0; extra < 600; extra += 1) {
      const letters = world.state.tray.map((tile) => tile.letter);
      const word = bestWordFromTray(letters);
      if (word !== null) {
        for (const letter of word) world.typeLetter(letter);
        break;
      }
      if (extra % spellEvery === 0) world.spellBestFromTray();
      world.step(STEP, autopilot(world.state), null, false);
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  const over = world.state.timeLeft === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
