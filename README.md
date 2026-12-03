# Letterfall — catch letters, spell words

![Letterfall](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)
![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/masaji129980-crypto/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-entry/rank.svg)
![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/masaji129980-crypto/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-entry/reward.svg)

[Make.fun bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

## What it is

Letterfall is a small, complete browser word game with a fresh twist on wordplay: **the
letters rain down and you have to catch them before you can spell with them.**

Letters fall from the sky over a 90-second round. You slide a basket along the bottom to
catch them into your tray (8 letters at most), then type letters from the tray and press
ENTER to spell a real word from the game's word book of 2,300+ common English words. Every
spelled word scores its letter values plus a length bonus, golden ★ letters pay double, and
chaining words without a dud raises a combo multiplier up to ×4. A full tray never stalls
the game: its oldest letter drops out to make room for the next catch.

## How to play

- **Move the basket:** ← → or A D, or move the mouse.
- **Type a word:** A–Z keys, using only the letters in your tray (spent letters dim).
- **Spell it:** ENTER. A word outside the book shakes the tray, says so, and resets the combo.
- **Erase:** Backspace. **Pause:** P or Esc.
- **Start / play again:** Space or click.

The game shows its rules, controls and twist on the title screen, a live words-found list
and combo meter on the right while you play, and your score, best word, longest word, best
streak and best score on the game-over screen. The best score is kept in the browser
between visits.

## The twist

Most word games hand you the letters. Letterfall makes you **catch** them first, in real
time, while the clock runs: every catch is a small decision (do I need that E, or do I
wait for a consonant?), every tray is a puzzle that keeps changing, and the 90-second
timer turns spelling into a sprint. Catching, spelling and the combo feed each other, so
a round is always one more word away from a better score.

## Running it

No install, no build step, no network. Serve `game/` with any static server and open
`index.html` in desktop Chrome:

```sh
node serve.ts        # then open http://localhost:8080
```

## Layout

- `game/index.html` — the page (canvas + status line).
- `game/src/config.js` — every tuning number and colour.
- `game/src/words.js` — the word book (2,300+ words), letter values, spawn weights, and the
  tray-word finder the autopilot uses.
- `game/src/world.js` — the rules: falling letters, the basket, the tray, scoring, combo,
  timer.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/render.js` — drawing: tiles, basket, tray, typed word, side panel, screens.
- `game/src/shots.js` — the staged screenshot scenes (title, mid-round, game over).
- `game/src/main.js` — boot and the fixed-step loop.
- `game/src/random.js` — seeded random (mulberry32), so `?seed=N` repeats a round.
- `screenshots/` — 3 real renders of the game: the title screen, a round in progress, and
  the end of a round (seed 1).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the output and writes
  `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the dossier library, unchanged from the kit.
- `shots.json` — the screenshot scenes (`?shot=start|play|end` with `&seed=1`).

## Screenshots

- `1-start.jpg` — title screen with the rules, controls and twist.
- `2-play.jpg` — a round in progress: falling letters, a typed word, the tray, and the
  words-found list with the combo.
- `3-end.jpg` — the end of a round: score, words spelled, best word, longest word, best
  streak.

## License

MIT — see `LICENSE`.
