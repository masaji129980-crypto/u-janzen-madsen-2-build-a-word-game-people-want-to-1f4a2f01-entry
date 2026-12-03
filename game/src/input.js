// Keyboard and pointer input. Held keys steer the basket; one-shot presses (start or
// restart, pause, submit a word, erase a letter) are queued as bit flags and taken once by
// the loop, so a press between two frames is never lost and never counted twice. Letter keys
// are queued as typed letters, so typing a word never drops a keystroke. Moving the mouse
// over the canvas steers the basket straight to the pointer.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SUBMIT = 4;
export const ACTION_BACKSPACE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let actions = 0;
  let typed = [];
  let pointerX = null;
  let pointerActive = false;

  /** The pointer's x in the playfield's logical coordinates, or null when it is off the field. */
  function logicalX(clientX) {
    const rect = target.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const x = (clientX - rect.left - offsetX) / scale;
    return x >= 0 && x <= FIELD.width ? x : null;
  }

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) {
        actions |= ACTION_CONFIRM;
        // Enter also submits a word mid-round; the loop decides by screen.
        if (event.code === 'Enter') actions |= ACTION_SUBMIT;
      }
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'Backspace') {
      if (!event.repeat) actions |= ACTION_BACKSPACE;
    } else if (/^Key[A-Z]$/.test(event.code) && !event.repeat) {
      typed.push(event.code.slice(3));
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
  });
  target.addEventListener('pointermove', (event) => {
    pointerX = logicalX(event.clientX);
    pointerActive = pointerX !== null;
  });
  target.addEventListener('pointerdown', (event) => {
    pointerX = logicalX(event.clientX);
    pointerActive = pointerX !== null;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointerleave', () => {
    pointerActive = false;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The basket's pointer target in logical x, or null when the mouse is not steering. */
    pointerTarget() {
      return pointerActive ? pointerX : null;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The letters typed since the last call, in order. */
    takeTyped() {
      const taken = typed;
      typed = [];
      return taken;
    },
  };
}
