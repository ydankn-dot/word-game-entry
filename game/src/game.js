// Chainspell's round: the state a game moves through, and the one rule that
// makes it Chainspell — every word must begin with the last letter of the
// word before it, and the chain is what multiplies the score.
import {
  BOARD_COLS,
  BOARD_ROWS,
  CHAIN_MAX,
  CHAIN_STEP,
  LENGTH_POINTS,
  MIN_WORD,
  ROUND_SECONDS,
  SHUFFLES_PER_ROUND,
  WILD_BONUS,
  WILD_LETTERS,
} from './config.js';
import { createRandom } from './random.js';
import { createBoard, ensurePlayable, findWord, pathWord, refillBoard } from './board.js';
import { isWord } from './dictionary.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_OVER = 'over';

export function createGame(seed) {
  const random = createRandom(seed);
  const board = createBoard(random);
  return {
    seed,
    random,
    board,
    phase: PHASE_TITLE,
    timeLeft: ROUND_SECONDS,
    score: 0,
    chain: 0,
    head: null,
    wild: false,
    path: [],
    words: [],
    bestWord: null,
    bestWordScore: 0,
    bestRound: 0,
    longestChain: 0,
    shufflesLeft: SHUFFLES_PER_ROUND,
    feedback: '',
    feedbackKind: '',
    feedbackUntil: 0,
    popups: [],
    elapsed: 0,
    demoPath: null,
  };
}

/** The head letter the next word must start with, or null for a free start. */
export function headLetter(game) {
  if (game.wild || !game.head) return null;
  return game.head;
}

export function chainMultiplier(game) {
  return Math.min(CHAIN_MAX, 1 + CHAIN_STEP * Math.max(0, game.chain - 1));
}

function scoreWord(game, word) {
  const base = LENGTH_POINTS[Math.min(word.length, 8)] ?? 230;
  const points = Math.round(base * chainMultiplier(game));
  return WILD_LETTERS.includes(word[word.length - 1]) ? points + WILD_BONUS : points;
}

export function startRound(game) {
  game.board = createBoard(game.random);
  game.phase = PHASE_PLAY;
  game.timeLeft = ROUND_SECONDS;
  game.score = 0;
  game.chain = 0;
  game.head = null;
  game.wild = false;
  game.path = [];
  game.words = [];
  game.bestWord = null;
  game.bestWordScore = 0;
  game.bestRound = game.bestRound || 0;
  game.longestChain = 0;
  game.shufflesLeft = SHUFFLES_PER_ROUND;
  game.feedback = 'Spell a word — any letter to start.';
  game.feedbackKind = 'good';
  game.feedbackUntil = game.elapsed + 4;
  game.popups = [];
  game.demoPath = null;
}

function setFeedback(game, text, kind) {
  game.feedback = text;
  game.feedbackKind = kind;
  game.feedbackUntil = game.elapsed + 3.5;
}

function addPopup(game, text, x, y, kind) {
  game.popups.push({ text, x, y, kind, born: game.elapsed });
}

/** The word the player has traced so far, in capitals. */
export function currentWord(game) {
  return pathWord(game.board, game.path);
}

/** Trace one more tile onto the word, when it neighbours the last one. */
export function traceTile(game, index) {
  if (game.phase !== PHASE_PLAY) return false;
  if (game.path.includes(index)) {
    // Tapping the last tile again steps back one letter.
    if (game.path[game.path.length - 1] === index) game.path.pop();
    return true;
  }
  if (game.path.length === 0) {
    game.path.push(index);
    return true;
  }
  const last = game.path[game.path.length - 1];
  const col = index % BOARD_COLS;
  const row = Math.floor(index / BOARD_COLS);
  const lastCol = last % BOARD_COLS;
  const lastRow = Math.floor(last / BOARD_COLS);
  if (Math.abs(col - lastCol) <= 1 && Math.abs(row - lastRow) <= 1) {
    game.path.push(index);
    return true;
  }
  return false;
}

/** Type a letter from the keyboard: the first free neighbouring tile of it. */
export function traceLetter(game, letter) {
  if (game.phase !== PHASE_PLAY) return false;
  const upper = letter.toUpperCase();
  const last = game.path.length === 0 ? null : game.path[game.path.length - 1];
  for (let index = 0; index < game.board.tiles.length; index += 1) {
    if (game.board.tiles[index] !== upper || game.path.includes(index)) continue;
    if (last === null) {
      game.path.push(index);
      return true;
    }
    const col = index % BOARD_COLS;
    const row = Math.floor(index / BOARD_COLS);
    const lastCol = last % BOARD_COLS;
    const lastRow = Math.floor(last / BOARD_COLS);
    if (Math.abs(col - lastCol) <= 1 && Math.abs(row - lastRow) <= 1) {
      game.path.push(index);
      return true;
    }
  }
  return false;
}

export function clearPath(game) {
  game.path = [];
}

/** Shuffle the board's letters (a few per round) without breaking the chain. */
export function shuffleBoard(game) {
  if (game.phase !== PHASE_PLAY || game.shufflesLeft <= 0) return false;
  game.shufflesLeft -= 1;
  const tiles = [...game.board.tiles];
  for (let index = tiles.length - 1; index > 0; index -= 1) {
    const swap = game.random.int(index + 1);
    [tiles[index], tiles[swap]] = [tiles[swap], tiles[index]];
  }
  game.board.tiles = tiles;
  game.path = [];
  const head = headLetter(game);
  if (head && !game.board.tiles.includes(head)) {
    const index = game.random.int(game.board.tiles.length);
    game.board.tiles[index] = head;
  }
  ensurePlayable(game.board, head);
  setFeedback(game, 'Board shuffled — the chain holds.', 'good');
  return true;
}

/**
 * Submit the traced word. Returns true when it scores. A word scores when it
 * is long enough, in the wordbook, and starts with the chain's head letter;
 * anything else is refused with the reason on screen, and the chain breaks.
 */
export function submitWord(game) {
  if (game.phase !== PHASE_PLAY) return false;
  const word = currentWord(game);
  const head = headLetter(game);
  if (word.length < MIN_WORD) {
    setFeedback(game, `Too short — words need ${MIN_WORD} letters or more.`, 'bad');
    game.path = [];
    return false;
  }
  if (head && word[0] !== head) {
    setFeedback(game, `The chain needs a word starting with ${head}.`, 'bad');
    game.chain = 0;
    game.wild = false;
    game.path = [];
    return false;
  }
  if (!isWord(word.toLowerCase())) {
    setFeedback(game, `"${word}" is not in the wordbook — try another.`, 'bad');
    game.path = [];
    return false;
  }
  const points = scoreWord(game, word);
  const wasWild = WILD_LETTERS.includes(word[word.length - 1]);
  const lastIndex = game.path[game.path.length - 1];
  const col = lastIndex % BOARD_COLS;
  const row = Math.floor(lastIndex / BOARD_COLS);
  game.score += points;
  game.chain += 1;
  game.longestChain = Math.max(game.longestChain, game.chain);
  game.head = word[word.length - 1];
  game.wild = wasWild;
  game.words.push({ word, points, chain: game.chain });
  if (points > game.bestWordScore) {
    game.bestWordScore = points;
    game.bestWord = word;
  }
  addPopup(game, `+${points}`, 56 + col * 102, 118 + row * 102, 'good');
  if (wasWild) addPopup(game, 'WILD! Next word starts anywhere.', 700, 300, 'gold');
  setFeedback(
    game,
    wasWild
      ? `"${word}" — wild! ${points} points, and the next word starts anywhere.`
      : `"${word}" — ${points} points. Next word starts with ${game.head}.`,
    'good',
  );
  const taken = [...game.path];
  game.path = [];
  refillBoard(game.board, taken, game.wild ? null : game.head);
  return true;
}

/** Advance the round clock by `dt` seconds; the round ends at zero. */
export function tick(game, dt) {
  game.elapsed += dt;
  if (game.phase !== PHASE_PLAY) return;
  game.timeLeft = Math.max(0, game.timeLeft - dt);
  game.popups = game.popups.filter((popup) => game.elapsed - popup.born < 1.4);
  // A hair under zero counts as zero: fixed 1/60 s steps never sum to exactly 90.
  if (game.timeLeft <= 0.000001) {
    game.timeLeft = 0;
    game.phase = PHASE_OVER;
    game.path = [];
    setFeedback(game, '', '');
  }
}

/** A word the board can spell from the chain's head, for the hint button. */
export function hintWord(game) {
  const path = findWord(game.board, headLetter(game));
  return path ? pathWord(game.board, path) : null;
}
