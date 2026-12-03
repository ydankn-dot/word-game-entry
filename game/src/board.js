// The letter board: a grid of tiles, the paths a word may trace across it, and
// the refill that drops fresh letters in after a word is taken. A word's path
// walks to a neighbouring tile in any of the eight directions, never reusing
// a tile. After a word is scored, its tiles vanish, the tiles above fall, and
// fresh letters rain in from the top — and the refill always leaves the chain's
// head letter on the board, so a chain can never strand itself.
import {
  BOARD_COLS,
  BOARD_ROWS,
  LETTER_BAG,
  MIN_WORD,
  VOWELS,
} from './config.js';
import { createRandom } from './random.js';
import { isPrefix, isWord, wordsStartingWith } from './dictionary.js';

export function cellIndex(col, row) {
  return row * BOARD_COLS + col;
}

export function cellCol(index) {
  return index % BOARD_COLS;
}

export function cellRow(index) {
  return Math.floor(index / BOARD_COLS);
}

export function neighbours(index) {
  const col = cellCol(index);
  const row = cellRow(index);
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const c = col + dc;
      const r = row + dr;
      if (c >= 0 && c < BOARD_COLS && r >= 0 && r < BOARD_ROWS) out.push(cellIndex(c, r));
    }
  }
  return out;
}

export function createBoard(random) {
  const tiles = [];
  for (let index = 0; index < BOARD_COLS * BOARD_ROWS; index += 1) {
    tiles.push(random.pick(LETTER_BAG));
  }
  return { tiles, random };
}

/** The letters on the board as one string, row by row. */
export function boardLetters(board) {
  return board.tiles.join('');
}

function countVowels(board) {
  let count = 0;
  for (const letter of board.tiles) if (VOWELS.includes(letter)) count += 1;
  return count;
}

function hasLetter(board, letter) {
  return board.tiles.includes(letter);
}

/**
 * Refill the board after `taken` tiles were removed: the tiles above each gap
 * fall, fresh letters rain in, and the board is then nudged so the chain can
 * continue — at least one tile of `headLetter` (when the chain names one) and
 * at least two vowels stay on the board.
 */
export function refillBoard(board, taken, headLetter) {
  const takenSet = new Set(taken);
  for (let col = 0; col < BOARD_COLS; col += 1) {
    let write = BOARD_ROWS - 1;
    for (let row = BOARD_ROWS - 1; row >= 0; row -= 1) {
      const index = cellIndex(col, row);
      if (takenSet.has(index)) continue;
      board.tiles[cellIndex(col, write)] = board.tiles[index];
      write -= 1;
    }
    for (let row = write; row >= 0; row -= 1) {
      board.tiles[cellIndex(col, row)] = board.random.pick(LETTER_BAG);
    }
  }
  if (headLetter && !hasLetter(board, headLetter)) {
    const index = board.random.int(board.tiles.length);
    board.tiles[index] = headLetter;
  }
  let guard = 0;
  while (countVowels(board) < 2 && guard < 12) {
    const index = board.random.int(board.tiles.length);
    if (!VOWELS.includes(board.tiles[index])) board.tiles[index] = VOWELS[board.random.int(VOWELS.length)];
    guard += 1;
  }
  ensurePlayable(board, headLetter);
}

/**
 * Guarantee the chain can continue: when no wordbook word starting with
 * `headLetter` can be traced on the board, write a short one onto a row in
 * plain sight, so a chain never strands the player on a board with its head
 * letter but no word to spell from it.
 */
export function ensurePlayable(board, headLetter) {
  if (!headLetter) return;
  if (findWord(board, headLetter)) return;
  const candidates = wordsStartingWith(headLetter.toLowerCase()).filter(
    (word) => word.length >= 3 && word.length <= 5,
  );
  if (candidates.length === 0) return;
  const word = candidates[board.random.int(candidates.length)].toUpperCase();
  const row = board.random.int(BOARD_ROWS);
  const startCol = board.random.int(BOARD_COLS - word.length + 1);
  for (let index = 0; index < word.length; index += 1) {
    board.tiles[cellIndex(startCol + index, row)] = word[index];
  }
}

/** The word a path of tile indexes spells, or '' when the path is empty. */
export function pathWord(board, path) {
  return path.map((index) => board.tiles[index]).join('');
}

/** True when each step of `path` walks to a neighbouring tile, never reused. */
export function isLegalPath(path) {
  const seen = new Set();
  for (let step = 0; step < path.length; step += 1) {
    const index = path[step];
    if (seen.has(index)) return false;
    seen.add(index);
    if (step > 0 && !neighbours(path[step - 1]).includes(index)) return false;
  }
  return true;
}

/**
 * Find a word the board can spell from `headLetter` (or any letter when the
 * head is wild): depth-first over neighbouring tiles, pruned to wordbook
 * prefixes, keeping the longest word found, so the autopilot and the hint
 * both play a real word the board holds.
 */
export function findWord(board, headLetter) {
  const starts = [];
  for (let index = 0; index < board.tiles.length; index += 1) {
    if (!headLetter || board.tiles[index] === headLetter) starts.push(index);
  }
  let best = null;
  const visited = new Set();
  const path = [];
  function search(prefix) {
    const lower = prefix.toLowerCase();
    if (prefix.length >= MIN_WORD && isWord(lower)) {
      if (!best || prefix.length > best.word.length) best = { word: prefix, path: [...path] };
    }
    if (prefix.length >= 8 || !isPrefix(lower)) return;
    const last = path[path.length - 1];
    for (const next of neighbours(last)) {
      if (visited.has(next)) continue;
      visited.add(next);
      path.push(next);
      search(prefix + board.tiles[next]);
      path.pop();
      visited.delete(next);
    }
  }
  for (const start of starts) {
    visited.clear();
    path.length = 0;
    visited.add(start);
    path.push(start);
    search(board.tiles[start]);
    if (best && best.word.length >= 6) break;
  }
  return best ? best.path : null;
}

/** A fresh board from a seed, for the screenshot scenes and for tests. */
export function seededBoard(seed) {
  return createBoard(createRandom(seed));
}
