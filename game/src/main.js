// Boot and the one loop: input is read every frame, the round advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between three screens: title, play and game over.
//
// ?seed=N fixes the board's letters. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createGame, PHASE_OVER, PHASE_PLAY, PHASE_TITLE, startRound, tick } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { findWord } from './board.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(seed);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  game.phase = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(canvas, game);
  let best = readBest();
  game.bestRound = best;
  game.demoPath = findWord(game.board, null);
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      if (game.phase === PHASE_PLAY) {
        const wasOver = game.phase === PHASE_OVER;
        tick(game, STEP);
        if (game.phase === PHASE_OVER && !wasOver) {
          if (game.score > best) {
            best = game.score;
            saveBest(best);
          }
          game.bestRound = best;
          announce(`Time! Final score ${game.score}. Best ${best}.`);
        }
      } else {
        game.elapsed += STEP;
      }
      accumulator -= STEP;
    }
    renderer.draw(game);
  }

  announce('Chainspell. Every word begins where the last one ended. Press Enter or click to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
