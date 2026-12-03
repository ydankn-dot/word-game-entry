// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh board for a fixed stretch of game time, steered
// by a simple autopilot that finds a word the board holds and scores it, so
// every frame is what a short game really looks like and the same seed always
// gives the same frame.
import { PHASE_OVER, PHASE_PLAY, PHASE_TITLE, shuffleBoard, startRound, submitWord, tick } from './game.js';
import { cellIndex, findWord } from './board.js';

const STEP = 1 / 60;
/** A word about every 3 seconds of play: a brisk human pace, not a machine's. */
const WORD_EVERY_STEPS = 180;
const PLAY_SECONDS = 25;

/** One autopilot move: score a word the board holds from the chain's head. */
function playWord(game) {
  const head = game.wild || !game.head ? null : game.head;
  let path = findWord(game.board, head);
  if (!path && game.shufflesLeft > 0) {
    shuffleBoard(game);
    const retryHead = game.wild || !game.head ? null : game.head;
    path = findWord(game.board, retryHead);
  }
  if (!path) return false;
  game.path = [...path];
  return submitWord(game);
}

/** Run the autopilot for `seconds` of game time, one fixed step at a time. */
function autoPlay(game, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let step = 0; step < steps; step += 1) {
    if (game.phase !== PHASE_PLAY) break;
    if (step % WORD_EVERY_STEPS === 0) playWord(game);
    tick(game, STEP);
  }
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, game) {
  game.phase = PHASE_TITLE;
  game.elapsed = 0;
  if (name !== 'play' && name !== 'end') {
    // Stage a sample word down the board's first column, in plain sight left
    // of the how-to-play panel: the word CHAIN, traced tile by tile.
    const demo = 'CHAIN';
    for (let index = 0; index < demo.length; index += 1) {
      game.board.tiles[cellIndex(0, 1 + index)] = demo[index];
    }
    game.demoPath = [0, 1, 2, 3, 4].map((step) => cellIndex(0, 1 + step));
    return { screen: PHASE_TITLE };
  }
  startRound(game);
  if (name === 'play') {
    autoPlay(game, PLAY_SECONDS);
    // Leave a word half-traced in the tray, so the shot shows a round in
    // progress with the player's word and the chain's head letter.
    const head = game.wild || !game.head ? null : game.head;
    const path = findWord(game.board, head);
    if (path) game.path = path.slice(0, Math.min(3, path.length));
    return { screen: PHASE_PLAY };
  }
  autoPlay(game, 90);
  // The clock, not the autopilot, ends the round: run the timer out.
  while (game.phase === PHASE_PLAY) tick(game, STEP);
  return { screen: PHASE_OVER };
}
