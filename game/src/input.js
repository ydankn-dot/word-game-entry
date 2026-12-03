// Keyboard and mouse, translated into game actions: click or type to trace a
// word, Enter to score it, Backspace to step back, Esc to clear, S to shuffle,
// H for a hint. Buttons on the side panel are clickable too.
import { BOARD_COLS, BOARD_ROWS, BOARD_X, BOARD_Y, TILE, TILE_GAP, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import {
  PHASE_OVER,
  PHASE_PLAY,
  PHASE_TITLE,
  clearPath,
  shuffleBoard,
  startRound,
  submitWord,
  traceLetter,
  traceTile,
} from './game.js';
import { cellIndex, findWord, pathWord } from './board.js';

function tileAt(x, y) {
  const step = TILE + TILE_GAP;
  const col = Math.floor((x - BOARD_X) / step);
  const row = Math.floor((y - BOARD_Y) / step);
  if (col < 0 || col >= BOARD_COLS || row < 0 || row >= BOARD_ROWS) return -1;
  const withinX = x - BOARD_X - col * step;
  const withinY = y - BOARD_Y - row * step;
  if (withinX > TILE || withinY > TILE) return -1;
  return cellIndex(col, row);
}

export function createInput(canvas, game) {
  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW_WIDTH, rect.height / VIEW_HEIGHT);
    const offsetX = (rect.width - VIEW_WIDTH * scale) / 2;
    const offsetY = (rect.height - VIEW_HEIGHT * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  function hint() {
    if (game.phase !== PHASE_PLAY) return;
    const path = findWord(game.board, game.head && !game.wild ? game.head : null);
    if (path) {
      game.path = [...path];
      game.feedback = `Hint: "${pathWord(game.board, path)}" — press Enter to score it.`;
      game.feedbackKind = 'good';
      game.feedbackUntil = game.elapsed + 3.5;
    } else {
      game.feedback = 'No word found — shuffle the board.';
      game.feedbackKind = 'bad';
      game.feedbackUntil = game.elapsed + 3.5;
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = toView(event);
    if (game.phase === PHASE_TITLE || game.phase === PHASE_OVER) {
      startRound(game);
      return;
    }
    if (game.phase !== PHASE_PLAY) return;
    const tile = tileAt(x, y);
    if (tile >= 0) {
      traceTile(game, tile);
      return;
    }
    const buttons = game.buttons;
    if (buttons) {
      for (const [name, box] of Object.entries(buttons)) {
        if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) {
          if (name === 'shuffle') shuffleBoard(game);
          else if (name === 'hint') hint();
          else if (name === 'score') submitWord(game);
          return;
        }
      }
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (game.phase === PHASE_TITLE || game.phase === PHASE_OVER) {
      if (key === 'Enter' || key === ' ') {
        event.preventDefault();
        startRound(game);
      }
      return;
    }
    if (game.phase !== PHASE_PLAY) return;
    if (/^[a-zA-Z]$/.test(key)) {
      traceLetter(game, key);
    } else if (key === 'Enter') {
      event.preventDefault();
      submitWord(game);
    } else if (key === 'Backspace') {
      event.preventDefault();
      game.path.pop();
    } else if (key === 'Escape') {
      clearPath(game);
    } else if (key === 's' || key === 'S') {
      shuffleBoard(game);
    } else if (key === 'h' || key === 'H') {
      hint();
    }
  });

  return { hint };
}
