// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Letter
// tiles are rounded rectangles with the letter and its value; the basket, the tray and the typed
// word sit below the falling letters, and the right strip lists the words found. Text that holds
// a number is rebuilt only when the number changes, so a frame allocates nothing.
import { FIELD, FONT, LETTER, PALETTE, ROUND_SECONDS, TRAY_MAX } from './config.js';
import { letterValue } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 780, top: 118, line: 32, bottom: 64 };
const SIDE_X = FIELD.playWidth;
const SIDE_W = FIELD.width - FIELD.playWidth;
const TRAY_TILE = 42;
const TRAY_GAP = 8;
const TYPED_TILE = 48;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const timeLabel = cachedLabel('');
  const wordsLabel = cachedLabel('Words ');
  const comboLabel = cachedLabel('Combo ×');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + width, y, x + width, y + height, radius);
    context.arcTo(x + width, y + height, x, y + height, radius);
    context.arcTo(x, y + height, x, y, radius);
    context.arcTo(x, y, x + width, y, radius);
    context.closePath();
  }

  function drawTile(x, y, size, letter, value, golden, dim) {
    context.globalAlpha = dim ? 0.45 : 1;
    roundRect(x, y, size, size, 9);
    context.fillStyle = golden ? PALETTE.tileGold : PALETTE.tile;
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = golden ? PALETTE.goldDark : PALETTE.tileEdge;
    context.stroke();
    context.fillStyle = PALETTE.tileText;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const letterFont = `${Math.round(size * 0.58)}px ${FONT}`;
    context.font = `700 ${letterFont}`;
    context.fillText(letter, x + size / 2, y + size / 2 + 1);
    if (value) {
      context.font = `700 ${Math.round(size * 0.24)}px ${FONT}`;
      context.textAlign = 'right';
      context.fillText(String(value), x + size - 5, y + size - 6);
    }
    if (golden) {
      context.font = `${Math.round(size * 0.26)}px ${FONT}`;
      context.textAlign = 'left';
      context.fillStyle = PALETTE.goldDark;
      context.fillText('★', x + 5, y + 11);
    }
    context.globalAlpha = 1;
  }

  function drawBackground() {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.playWidth, FIELD.height);
    // The ground line the basket sits on.
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, FIELD.groundY + 26, FIELD.playWidth, 3);
  }

  function drawLetters(state) {
    const items = state.letters;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      drawTile(item.x, item.y, item.size, item.letter, letterValue(item.letter, item.golden), item.golden, false);
    }
  }

  function drawBasket(state) {
    const catcher = state.catcher;
    roundRect(catcher.x, catcher.y, catcher.width, catcher.height, 10);
    context.fillStyle = PALETTE.catcher;
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.catcherEdge;
    context.stroke();
    // Basket slats.
    context.fillStyle = PALETTE.catcherEdge;
    for (let slat = 1; slat < 4; slat += 1) {
      context.fillRect(catcher.x + (catcher.width / 4) * slat - 2, catcher.y + 4, 4, catcher.height - 8);
    }
  }

  function drawHud(state, best) {
    context.fillStyle = PALETTE.hudBar;
    context.fillRect(0, 0, FIELD.width, FIELD.hudHeight);
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 14, 28, PALETTE.text, 'left', true);
    const seconds = Math.ceil(state.timeLeft);
    const low = state.timeLeft <= 15;
    text(timeLabel(seconds), FIELD.width / 2, 14, 28, low ? PALETTE.timerLow : PALETTE.text, 'center', true);
    text('s left', FIELD.width / 2 + 34, 20, 20, PALETTE.muted, 'left');
    text(bestLabel(best), FIELD.width - 24, 14, 28, PALETTE.text, 'right', true);
    // The timer bar under the HUD.
    const fraction = Math.max(0, state.timeLeft / ROUND_SECONDS);
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, FIELD.hudHeight - 6, FIELD.playWidth, 6);
    context.fillStyle = low ? PALETTE.timerLow : PALETTE.timerOk;
    context.fillRect(0, FIELD.hudHeight - 6, FIELD.playWidth * fraction, 6);
  }

  function drawTypedWord(state) {
    const y = 606;
    const typed = state.typed;
    const shake = state.shakeTimer > 0 ? Math.sin(state.shakeTimer * 60) * 6 : 0;
    const totalWidth = typed.length * (TYPED_TILE + 6) - 6;
    let x = (FIELD.playWidth - Math.max(totalWidth, 220)) / 2 + shake;
    context.textBaseline = 'alphabetic';
    if (typed.length === 0) {
      text('Type letters from your tray, then ENTER to spell', FIELD.playWidth / 2, y + 30, 20, PALETTE.muted, 'center');
      return;
    }
    for (let index = 0; index < typed.length; index += 1) {
      drawTile(x, y, TYPED_TILE, typed[index], 0, false, false);
      x += TYPED_TILE + 6;
    }
    // The hint lives in the empty state and on the title screen; here the tiles speak for
    // themselves, and a line under them would collide with the tray row.
  }

  function drawTray(state) {
    const y = 664;
    const slotsWidth = TRAY_MAX * (TRAY_TILE + TRAY_GAP) - TRAY_GAP;
    const startX = (FIELD.playWidth - slotsWidth) / 2;
    const shake = state.shakeTimer > 0 ? Math.sin(state.shakeTimer * 60) * 5 : 0;
    context.textBaseline = 'alphabetic';
    text('TRAY', 24, y + 28, 16, PALETTE.muted, 'left', true);
    // Tiles already spent on the typed word are dimmed, so the player sees what is left.
    const spent = {};
    for (const letter of state.typed) spent[letter] = (spent[letter] ?? 0) + 1;
    for (let slot = 0; slot < TRAY_MAX; slot += 1) {
      const x = startX + slot * (TRAY_TILE + TRAY_GAP) + shake;
      if (slot < state.tray.length) {
        const tile = state.tray[slot];
        const dimmed = (spent[tile.letter] ?? 0) > 0;
        if (dimmed) spent[tile.letter] -= 1;
        drawTile(x, y, TRAY_TILE, tile.letter, letterValue(tile.letter, tile.golden), tile.golden, dimmed);
      } else {
        roundRect(x, y, TRAY_TILE, TRAY_TILE, 8);
        context.strokeStyle = PALETTE.panelEdge;
        context.lineWidth = 2;
        context.setLineDash([5, 5]);
        context.stroke();
        context.setLineDash([]);
      }
    }
  }

  function drawSidePanel(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(SIDE_X, FIELD.hudHeight, SIDE_W, FIELD.height - FIELD.hudHeight);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(SIDE_X, FIELD.hudHeight, 2, FIELD.height - FIELD.hudHeight);
    const x = SIDE_X + 18;
    context.textBaseline = 'alphabetic';
    text('WORDS FOUND', x, 96, 20, PALETTE.accent, 'left', true);
    text(wordsLabel(state.wordsSpelled), x, 122, 16, PALETTE.muted, 'left');
    let y = 152;
    for (let index = state.found.length - 1; index >= 0; index -= 1) {
      const entry = state.found[index];
      text(entry.word, x, y, 24, PALETTE.text, 'left', true);
      text(`+${entry.points}`, SIDE_X + SIDE_W - 18, y, 22, PALETTE.good, 'right', true);
      y += 34;
    }
    if (state.found.length === 0) {
      text('No words yet —', x, y, 18, PALETTE.muted, 'left');
      text('catch letters and spell!', x, y + 26, 18, PALETTE.muted, 'left');
    }
    const comboY = 470;
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(x, comboY, SIDE_W - 36, 2);
    text('COMBO', x, comboY + 30, 18, PALETTE.muted, 'left', true);
    const multiplier = Math.min(state.combo + 1, 4);
    text(comboLabel(multiplier), x, comboY + 66, 34, state.combo >= 2 ? PALETTE.accent : PALETTE.text, 'left', true);
    text(state.combo >= 1 ? `${state.combo} word${state.combo === 1 ? '' : 's'} in a row` : 'spell words in a row', x, comboY + 94, 16, PALETTE.muted, 'left');
    const hintY = 606;
    text('★ Golden letter', x, hintY, 17, PALETTE.gold, 'left', true);
    text('pays double points', x, hintY + 24, 17, PALETTE.muted, 'left');
    text('Missed letters are lost —', x, hintY + 58, 17, PALETTE.muted, 'left');
    text('catch what you need!', x, hintY + 82, 17, PALETTE.muted, 'left');
  }

  function drawFloats(state) {
    context.textBaseline = 'alphabetic';
    for (const float of state.floats) {
      context.globalAlpha = Math.min(1, float.timer / 0.5);
      text(float.text, float.x, float.y, 30, float.color, 'center', true);
    }
    context.globalAlpha = 1;
  }

  function drawMessage(state) {
    if (state.messageTimer <= 0 || state.message === '') return;
    context.globalAlpha = Math.min(1, state.messageTimer / 0.4);
    // A dark pill behind the message, so it stays readable over falling tiles.
    context.font = `700 28px ${FONT}`;
    const width = context.measureText(state.message).width + 36;
    roundRect(FIELD.playWidth / 2 - width / 2, 272, width, 52, 12);
    context.fillStyle = 'rgba(20, 22, 29, 0.88)';
    context.fill();
    text(state.message, FIELD.playWidth / 2, 308, 28, PALETTE.text, 'center', true);
    context.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    roundRect(x, y, PANEL.width, height, 16);
    context.fillStyle = 'rgba(20, 22, 29, 0.94)';
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.panelEdge;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 76, 52, accent ?? PALETTE.accent, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 24, PALETTE.good, 'center', true);
  }

  const TITLE_LINES = [
    'Letters rain from the sky — catch them in your basket.',
    'Type letters from your tray, then press ENTER to spell a word.',
    'Real words score: letter values + a length bonus. Golden letters pay double.',
    'A full tray drops its oldest letter to make room for the next catch.',
    'Chain words without a dud to raise your COMBO multiplier — up to ×4.',
    '90 seconds on the clock. How many words can you spell?',
    '',
    'Move: ← → or A D, or the mouse  ·  Type: A–Z  ·  Spell: ENTER',
    'Erase: Backspace  ·  Pause: P',
  ];
  const PAUSED_LINES = ['The letters will wait for you.', ''];
  const OVER_LINES = ['', '', '', '', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackground();
    drawLetters(state);
    drawBasket(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('LETTERFALL', TITLE_LINES, 'Press Space or click to start', PALETTE.accent);
      return;
    }
    drawHud(state, best);
    drawTypedWord(state);
    drawTray(state);
    drawSidePanel(state);
    drawFloats(state);
    drawMessage(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to resume', PALETTE.text);
    } else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = `Score ${state.score}  ·  ${state.wordsSpelled} word${state.wordsSpelled === 1 ? '' : 's'} spelled`;
      OVER_LINES[1] = state.bestWord === '' ? 'No word spelled this round.' : `Best word: ${state.bestWord} (+${state.bestWordPoints})`;
      OVER_LINES[2] = state.longestWord === '' ? '' : `Longest word: ${state.longestWord}`;
      OVER_LINES[3] = `Best streak: ${state.bestCombo} word${state.bestCombo === 1 ? '' : 's'} in a row  ·  Letters caught: ${state.caughtCount}`;
      OVER_LINES[4] = `Best score: ${best}`;
      OVER_LINES[5] = '';
      drawPanel('Time’s up!', OVER_LINES, 'Press Space or click to play again', PALETTE.accent);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
