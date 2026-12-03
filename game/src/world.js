// The game's rules and state, with no drawing and no browser in it: the falling letters, the
// catcher's basket, the tray of caught letters, the word the player is typing, scoring, the
// combo and the round timer. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react without the world knowing about screens or sound. Nothing
// here allocates after createWorld returns, except the small found-words list.

import { CATCHER, COMBO_MAX, FIELD, FLOAT_SECONDS, LETTER, MESSAGE_SECONDS, MIN_WORD, POOL_SIZE, ROUND_SECONDS, TRAY_MAX } from './config.js';
import { bestWordFromTray, isWord, letterValue, pickLetter } from './words.js';

export const EVENT_CATCH = 1;
export const EVENT_WORD = 2;
export const EVENT_INVALID = 4;
export const EVENT_MISS = 8;
export const EVENT_OVER = 16;
export const EVENT_FULL = 32;

function overlapsLetter(letter, catcher) {
  return (
    letter.x < catcher.x + catcher.width &&
    letter.x + letter.size > catcher.x &&
    letter.y + letter.size > catcher.y &&
    letter.y < catcher.y + catcher.height
  );
}

export function createWorld(random) {
  const catcher = { x: (FIELD.playWidth - CATCHER.width) / 2, y: FIELD.groundY, width: CATCHER.width, height: CATCHER.height };
  const letters = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    letters.push({ active: false, letter: 'E', golden: false, x: 0, y: 0, size: LETTER.size, speed: 0 });
  }
  const tray = [];
  const found = [];
  const floats = [];
  const state = {
    catcher,
    letters,
    tray,
    typed: '',
    found,
    floats,
    score: 0,
    combo: 0,
    bestCombo: 0,
    timeLeft: ROUND_SECONDS,
    elapsed: 0,
    wordsSpelled: 0,
    bestWord: '',
    bestWordPoints: 0,
    longestWord: '',
    message: '',
    messageTimer: 0,
    shakeTimer: 0,
    spawnTimer: LETTER.interval,
    spawnCount: 0,
    caughtCount: 0,
    missedCount: 0,
  };

  function reset() {
    catcher.x = (FIELD.playWidth - CATCHER.width) / 2;
    for (const letter of letters) letter.active = false;
    tray.length = 0;
    found.length = 0;
    floats.length = 0;
    state.typed = '';
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.timeLeft = ROUND_SECONDS;
    state.elapsed = 0;
    state.wordsSpelled = 0;
    state.bestWord = '';
    state.bestWordPoints = 0;
    state.longestWord = '';
    state.message = '';
    state.messageTimer = 0;
    state.shakeTimer = 0;
    state.spawnTimer = LETTER.interval;
    state.spawnCount = 0;
    state.caughtCount = 0;
    state.missedCount = 0;
  }

  function setMessage(text) {
    state.message = text;
    state.messageTimer = MESSAGE_SECONDS;
  }

  function addFloat(text, x, color) {
    floats.push({ text, x, y: FIELD.groundY - 8, timer: FLOAT_SECONDS, color });
    if (floats.length > 6) floats.shift();
  }

  function freeLetter() {
    for (let index = 0; index < letters.length; index += 1) if (!letters[index].active) return letters[index];
    return null;
  }

  function spawnLetter() {
    const item = freeLetter();
    if (item === null) return;
    const progress = state.elapsed / ROUND_SECONDS;
    item.active = true;
    item.letter = pickLetter(random, state.spawnCount);
    item.golden = random() < LETTER.goldenChance;
    item.size = LETTER.size;
    item.x = random() * (FIELD.playWidth - item.size);
    item.y = -item.size;
    item.speed = LETTER.speedStart + (LETTER.speedEnd - LETTER.speedStart) * progress + random() * LETTER.speedJitter;
    state.spawnCount += 1;
  }

  /** How many of `letter` the tray still has free for the typed word. */
  function trayFree(letter) {
    let inTray = 0;
    for (const tile of tray) if (tile.letter === letter) inTray += 1;
    let inTyped = 0;
    for (const typed of state.typed) if (typed === letter) inTyped += 1;
    return inTray - inTyped;
  }

  /** Type one letter into the word being spelled; ignored when the tray has none free. */
  function typeLetter(letter) {
    if (state.typed.length >= TRAY_MAX) return false;
    if (trayFree(letter) <= 0) return false;
    state.typed += letter;
    return true;
  }

  function backspace() {
    if (state.typed.length > 0) state.typed = state.typed.slice(0, -1);
  }

  function clearTyped() {
    state.typed = '';
  }

  /** Points a word earns before the combo multiplier: letter values plus 2 per letter. */
  function wordBasePoints(word, tiles) {
    let sum = 0;
    for (const tile of tiles) sum += letterValue(tile.letter, tile.golden);
    return sum + word.length * 2;
  }

  /**
   * Spell the typed word. A word in the book, built from the tray, scores its letter values
   * plus a length bonus, times the combo multiplier, and the letters leave the tray. A word
   * outside the book shakes the tray, shows why, and resets the combo.
   */
  function submitWord() {
    const word = state.typed;
    if (word.length < MIN_WORD) {
      setMessage(`Too short — spell ${MIN_WORD} letters or more.`);
      return { ok: false, reason: 'short', points: 0 };
    }
    if (!isWord(word)) {
      state.combo = 0;
      state.shakeTimer = 0.35;
      setMessage(`“${word}” is not in the word book.`);
      clearTyped();
      return { ok: false, reason: 'invalid', points: 0 };
    }
    // Take the matching tiles out of the tray, golden ones first for the same letter.
    const used = [];
    const remaining = [];
    const need = {};
    for (const letter of word) need[letter] = (need[letter] ?? 0) + 1;
    const sorted = [...tray].sort((a, b) => Number(b.golden) - Number(a.golden));
    for (const tile of sorted) {
      if ((need[tile.letter] ?? 0) > 0) {
        need[tile.letter] -= 1;
        used.push(tile);
      } else remaining.push(tile);
    }
    tray.length = 0;
    for (const tile of remaining) tray.push(tile);
    const multiplier = Math.min(state.combo + 1, COMBO_MAX);
    const points = wordBasePoints(word, used) * multiplier;
    state.score += points;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.wordsSpelled += 1;
    if (points > state.bestWordPoints) {
      state.bestWordPoints = points;
      state.bestWord = word;
    }
    if (word.length > state.longestWord.length) state.longestWord = word;
    found.push({ word, points });
    if (found.length > 7) found.shift();
    addFloat(`+${points}`, catcher.x + catcher.width / 2, multiplier > 1 ? '#ffd166' : '#7bd88a');
    setMessage(multiplier > 1 ? `${word}! Combo ×${multiplier}` : `${word}! +${points}`);
    clearTyped();
    return { ok: true, reason: 'word', points };
  }

  /** The autopilot's helper: spell the best word the tray can make, if any. */
  function spellBestFromTray() {
    const lettersOnly = tray.map((tile) => tile.letter);
    const word = bestWordFromTray(lettersOnly);
    if (word === null) return null;
    state.typed = '';
    for (const letter of word) typeLetter(letter);
    return submitWord();
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (left, still, right); `targetX` moves the basket
   * straight to a pointer position when given. With `harmless` set (the title screen's
   * backdrop) letters fall but nothing is caught and nothing scores.
   */
  function step(dt, direction, targetX, harmless) {
    let events = 0;
    if (state.timeLeft > 0 && !harmless) {
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      state.elapsed += dt;
      if (state.timeLeft === 0) events |= EVENT_OVER;
    } else if (harmless) {
      state.elapsed += dt;
    }

    if (targetX === null || targetX === undefined) {
      catcher.x = Math.min(FIELD.playWidth - catcher.width, Math.max(0, catcher.x + direction * CATCHER.speed * dt));
    } else {
      catcher.x = Math.min(FIELD.playWidth - catcher.width, Math.max(0, targetX - catcher.width / 2));
    }

    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    for (let index = floats.length - 1; index >= 0; index -= 1) {
      floats[index].timer -= dt;
      floats[index].y -= 34 * dt;
      if (floats[index].timer <= 0) floats.splice(index, 1);
    }

    if (!harmless) {
      const progress = state.elapsed / ROUND_SECONDS;
      const interval = LETTER.interval + (LETTER.intervalEnd - LETTER.interval) * progress;
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnLetter();
        state.spawnTimer += interval;
      }
    } else {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnLetter();
        state.spawnTimer += LETTER.interval;
      }
    }

    for (let index = 0; index < letters.length; index += 1) {
      const item = letters[index];
      if (!item.active) continue;
      item.y += item.speed * dt;
      if (item.y > FIELD.groundY + item.size) {
        item.active = false;
        if (!harmless) {
          state.missedCount += 1;
          events |= EVENT_MISS;
        }
        continue;
      }
      if (harmless || !overlapsLetter(item, catcher)) continue;
      item.active = false;
      state.caughtCount += 1;
      if (tray.length >= TRAY_MAX) {
        // A full tray never stalls the game: the oldest letter drops out to make room.
        tray.shift();
        setMessage('Tray full — oldest letter dropped!');
        events |= EVENT_FULL;
      }
      tray.push({ letter: item.letter, golden: item.golden });
      events |= EVENT_CATCH;
    }
    return events;
  }

  reset();
  return { state, reset, step, typeLetter, backspace, clearTyped, submitWord, spellBestFromTray, trayFree };
}
