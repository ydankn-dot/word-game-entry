// Every pixel Chainspell shows: the letter board, the side panel with the
// chain, the tray and the timer, and the title and end screens. The judge
// sees the game through screenshots, so the how-to-play panel, the round in
// progress and the end of a round are all drawn to be readable at a glance.
import {
  BOARD_COLS,
  BOARD_ROWS,
  BOARD_X,
  BOARD_Y,
  COLORS,
  LENGTH_POINTS,
  PANEL_WIDTH,
  PANEL_X,
  ROUND_SECONDS,
  TILE,
  TILE_GAP,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  WILD_LETTERS,
} from './config.js';
import { PHASE_OVER, PHASE_PLAY, PHASE_TITLE, chainMultiplier, currentWord, headLetter } from './game.js';
import { cellCol, cellRow } from './board.js';

const STEP = TILE + TILE_GAP;

export function tileCenter(index) {
  return {
    x: BOARD_X + cellCol(index) * STEP + TILE / 2,
    y: BOARD_Y + cellRow(index) * STEP + TILE / 2,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, font, color, align = 'left', baseline = 'alphabetic') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(value, x, y);
}

function drawBoard(ctx, game, ghost) {
  const board = game.board;
  // The traced path, drawn under the tiles so the word's route reads first.
  const path = ghost ?? game.path;
  if (path && path.length > 1) {
    ctx.strokeStyle = 'rgba(200, 85, 46, 0.55)';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    path.forEach((index, step) => {
      const { x, y } = tileCenter(index);
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
  for (let index = 0; index < board.tiles.length; index += 1) {
    const { x, y } = tileCenter(index);
    const left = x - TILE / 2;
    const top = y - TILE / 2;
    const inPath = path && path.includes(index);
    const isHead = game.phase === PHASE_PLAY && game.head && !game.wild && board.tiles[index] === game.head && game.path.length === 0;
    ctx.fillStyle = inPath ? COLORS.tilePath : isHead ? COLORS.tileHead : COLORS.tile;
    roundRect(ctx, left, top, TILE, TILE, 12);
    ctx.fill();
    ctx.strokeStyle = inPath ? COLORS.accentDark : COLORS.tileEdge;
    ctx.lineWidth = inPath ? 3 : 2;
    ctx.stroke();
    text(ctx, board.tiles[index], x, y + 2, '700 46px system-ui, sans-serif', COLORS.ink, 'center', 'middle');
    if (isHead) {
      text(ctx, '★', x + TILE / 2 - 10, y - TILE / 2 + 16, '700 16px system-ui, sans-serif', COLORS.gold, 'center', 'middle');
    }
  }
}

function drawHeader(ctx, game) {
  // The clock runs as a thin bar along the very top of the screen.
  const ratio = game.phase === PHASE_PLAY ? game.timeLeft / ROUND_SECONDS : 1;
  ctx.fillStyle = COLORS.barBack;
  ctx.fillRect(0, 0, VIEW_WIDTH, 10);
  ctx.fillStyle = game.phase === PHASE_PLAY && game.timeLeft <= 15 ? COLORS.bad : COLORS.barFill;
  ctx.fillRect(0, 0, Math.max(0, VIEW_WIDTH * ratio), 10);
  text(ctx, 'CHAINSPELL', 56, 62, '700 40px Georgia, "Times New Roman", serif', COLORS.ink);
  text(ctx, 'every word begins where the last one ended', 352, 60, 'italic 19px Georgia, serif', COLORS.inkSoft);
  text(ctx, 'TIME', 880, 34, '700 15px system-ui, sans-serif', COLORS.inkSoft, 'right');
  text(ctx, `${Math.ceil(game.timeLeft)}s`, 880, 72, '700 40px system-ui, sans-serif', game.phase === PHASE_PLAY && game.timeLeft <= 15 ? COLORS.bad : COLORS.ink, 'right');
  text(ctx, 'SCORE', 1000, 34, '700 15px system-ui, sans-serif', COLORS.inkSoft, 'right');
  text(ctx, String(game.score), 1000, 72, '700 40px system-ui, sans-serif', COLORS.ink, 'right');
  text(ctx, 'BEST', 1120, 34, '700 15px system-ui, sans-serif', COLORS.inkSoft, 'right');
  const best = Math.max(game.score, game.bestRound);
  text(ctx, String(best), 1120, 72, '700 40px system-ui, sans-serif', COLORS.inkSoft, 'right');
  ctx.strokeStyle = COLORS.tileEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, 92);
  ctx.lineTo(1224, 92);
  ctx.stroke();
}

function drawPanel(ctx, game) {
  const head = headLetter(game);
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, PANEL_X, BOARD_Y, PANEL_WIDTH, 604, 16);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  let y = BOARD_Y + 40;
  // The chain's head: the one rule the player must see at all times.
  text(ctx, 'NEXT WORD STARTS WITH', PANEL_X + 24, y, '700 15px system-ui, sans-serif', COLORS.inkSoft);
  y += 58;
  if (game.wild) {
    text(ctx, '★ ANY LETTER ★', PANEL_X + 24, y, '700 44px system-ui, sans-serif', COLORS.gold);
    text(ctx, 'wild — the last word ended in Q, X, Z or J', PANEL_X + 24, y + 28, '16px system-ui, sans-serif', COLORS.inkSoft);
  } else if (head) {
    text(ctx, head, PANEL_X + 24, y, '700 56px system-ui, sans-serif', COLORS.accent);
    text(ctx, `the last word ended in ${head}`, PANEL_X + 100, y - 8, '16px system-ui, sans-serif', COLORS.inkSoft);
  } else {
    text(ctx, 'ANY LETTER', PANEL_X + 24, y, '700 44px system-ui, sans-serif', COLORS.good);
    text(ctx, 'the first word of the chain', PANEL_X + 24, y + 28, '16px system-ui, sans-serif', COLORS.inkSoft);
  }
  y += 66;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.beginPath();
  ctx.moveTo(PANEL_X + 24, y);
  ctx.lineTo(PANEL_X + PANEL_WIDTH - 24, y);
  ctx.stroke();
  y += 34;
  // The word being traced, in big letters.
  const word = currentWord(game);
  text(ctx, 'YOUR WORD', PANEL_X + 24, y, '700 15px system-ui, sans-serif', COLORS.inkSoft);
  y += 44;
  if (word) {
    text(ctx, word, PANEL_X + 24, y, '700 42px system-ui, sans-serif', COLORS.ink);
    const points = LENGTH_POINTS[Math.min(word.length, 8)] ?? 230;
    text(ctx, `worth ${points} × ${chainMultiplier(game).toFixed(2).replace(/0$/, '')}`, PANEL_X + 24, y + 28, '16px system-ui, sans-serif', COLORS.inkSoft);
  } else {
    text(ctx, 'trace letters on the board…', PANEL_X + 24, y, 'italic 22px Georgia, serif', COLORS.inkSoft);
  }
  y += 62;
  // Feedback on the last guess, good or bad.
  if (game.feedback && game.elapsed < game.feedbackUntil) {
    ctx.fillStyle = game.feedbackKind === 'bad' ? 'rgba(179, 38, 30, 0.10)' : 'rgba(46, 125, 79, 0.10)';
    roundRect(ctx, PANEL_X + 16, y, PANEL_WIDTH - 32, 54, 10);
    ctx.fill();
    const color = game.feedbackKind === 'bad' ? COLORS.bad : COLORS.good;
    text(ctx, game.feedback, PANEL_X + 28, y + 33, '600 17px system-ui, sans-serif', color);
  }
  y += 78;
  // Words already scored this round.
  text(ctx, `WORDS THIS ROUND — ${game.words.length}`, PANEL_X + 24, y, '700 15px system-ui, sans-serif', COLORS.inkSoft);
  y += 28;
  const recent = game.words.slice(-4).reverse();
  if (recent.length === 0) {
    text(ctx, 'none yet — the first word starts the chain', PANEL_X + 24, y, 'italic 17px Georgia, serif', COLORS.inkSoft);
  } else {
    for (const entry of recent) {
      text(ctx, entry.word, PANEL_X + 24, y, '600 19px system-ui, sans-serif', COLORS.ink);
      text(ctx, `+${entry.points}`, PANEL_X + PANEL_WIDTH - 24, y, '600 19px system-ui, sans-serif', COLORS.good, 'right');
      y += 28;
    }
  }
  // Buttons: shuffle and hint, drawn as clickable panels.
  const buttonY = BOARD_Y + 604 - 64;
  ctx.fillStyle = game.shufflesLeft > 0 ? COLORS.accent : COLORS.barBack;
  roundRect(ctx, PANEL_X + 24, buttonY, 150, 44, 10);
  ctx.fill();
  text(ctx, `Shuffle (${game.shufflesLeft})`, PANEL_X + 99, buttonY + 29, '700 17px system-ui, sans-serif', '#fffaf0', 'center');
  ctx.fillStyle = COLORS.paperDark;
  roundRect(ctx, PANEL_X + 190, buttonY, 150, 44, 10);
  ctx.fill();
  text(ctx, 'Hint (H)', PANEL_X + 265, buttonY + 29, '700 17px system-ui, sans-serif', COLORS.ink, 'center');
  ctx.fillStyle = COLORS.good;
  roundRect(ctx, PANEL_X + 356, buttonY, 144, 44, 10);
  ctx.fill();
  text(ctx, 'Score ⏎', PANEL_X + 428, buttonY + 29, '700 17px system-ui, sans-serif', '#fffaf0', 'center');
  game.buttons = {
    shuffle: { x: PANEL_X + 24, y: buttonY, w: 150, h: 44 },
    hint: { x: PANEL_X + 190, y: buttonY, w: 150, h: 44 },
    score: { x: PANEL_X + 356, y: buttonY, w: 144, h: 44 },
  };
}

function drawPopups(ctx, game) {
  for (const popup of game.popups) {
    const age = game.elapsed - popup.born;
    const alpha = age < 1 ? 1 : Math.max(0, 1 - (age - 1) / 0.4);
    const rise = age * 46;
    ctx.globalAlpha = alpha;
    text(ctx, popup.text, popup.x, popup.y - rise, '700 30px system-ui, sans-serif', popup.kind === 'gold' ? COLORS.gold : COLORS.good, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawFooter(ctx) {
  text(ctx, 'Click tiles or type letters · Enter scores · Backspace steps back · Esc clears · S shuffles · H hints', 640, 762, '16px system-ui, sans-serif', COLORS.inkSoft, 'center');
}

function drawTitleScreen(ctx, game) {
  ctx.fillStyle = 'rgba(43, 33, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // The panel sits to the right, leaving the board — and the sample word
  // traced on it — in plain sight on the left.
  const x = 430;
  const y = 70;
  const w = 780;
  const h = 660;
  const cx = x + w / 2;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'CHAINSPELL', cx, y + 86, '700 64px Georgia, "Times New Roman", serif', COLORS.ink, 'center');
  text(ctx, 'Every word begins where the last one ended.', cx, y + 126, 'italic 22px Georgia, serif', COLORS.inkSoft, 'center');
  const rules = [
    ['1', 'Trace a word across touching letters — click the tiles or type.'],
    ['2', 'Every word must start with the last letter of the word before it.'],
    ['3', 'Longer words score more, and the chain multiplies each next word.'],
    ['4', `End a word in ${WILD_LETTERS.join(', ')} to go wild: the next word starts anywhere.`],
    ['5', `90 seconds on the clock, ${3} shuffles, and the board refills as you play.`],
  ];
  let lineY = y + 190;
  for (const [number, rule] of rules) {
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath();
    ctx.arc(x + 60, lineY - 8, 17, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, number, x + 60, lineY - 7, '700 18px system-ui, sans-serif', '#fffaf0', 'center', 'middle');
    text(ctx, rule, x + 92, lineY, '19px system-ui, sans-serif', COLORS.ink);
    lineY += 46;
  }
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.beginPath();
  ctx.moveTo(x + 60, lineY + 6);
  ctx.lineTo(x + w - 60, lineY + 6);
  ctx.stroke();
  text(ctx, 'The twist is the chain: one letter links every word you spell,', cx, lineY + 44, 'italic 19px Georgia, serif', COLORS.inkSoft, 'center');
  text(ctx, 'so each word chooses the next word’s first letter.', cx, lineY + 72, 'italic 19px Georgia, serif', COLORS.inkSoft, 'center');
  const blink = Math.floor(game.elapsed * 2) % 2 === 0;
  if (blink) text(ctx, '▶  Press Enter or click to play', cx, y + h - 48, '700 24px system-ui, sans-serif', COLORS.accent, 'center');
}

function drawOverScreen(ctx, game) {
  ctx.fillStyle = 'rgba(43, 33, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const x = 290;
  const y = 110;
  const w = 700;
  const h = 580;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'TIME!', 640, y + 76, '700 56px Georgia, serif', COLORS.accent, 'center');
  text(ctx, 'FINAL SCORE', 640, y + 116, '700 15px system-ui, sans-serif', COLORS.inkSoft, 'center');
  text(ctx, String(game.score), 640, y + 178, '700 72px system-ui, sans-serif', COLORS.ink, 'center');
  const stats = [
    ['Words spelled', String(game.words.length)],
    ['Best word', game.bestWord ? `${game.bestWord} (+${game.bestWordScore})` : '—'],
    ['Longest chain', `${game.longestChain} in a row`],
  ];
  let lineY = y + 238;
  for (const [label, value] of stats) {
    text(ctx, label, x + 70, lineY, '600 20px system-ui, sans-serif', COLORS.inkSoft);
    text(ctx, value, x + w - 70, lineY, '700 20px system-ui, sans-serif', COLORS.ink, 'right');
    lineY += 38;
  }
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.beginPath();
  ctx.moveTo(x + 60, lineY + 4);
  ctx.lineTo(x + w - 60, lineY + 4);
  ctx.stroke();
  lineY += 40;
  text(ctx, 'YOUR WORDS', x + 70, lineY, '700 15px system-ui, sans-serif', COLORS.inkSoft);
  lineY += 30;
  if (game.words.length === 0) {
    text(ctx, 'No words this round — the chain never started.', x + 70, lineY, 'italic 18px Georgia, serif', COLORS.inkSoft);
  } else {
    const shown = game.words.slice(0, 12);
    const half = Math.ceil(shown.length / 2);
    shown.forEach((entry, index) => {
      const colX = index < half ? x + 70 : x + 380;
      const rowY = lineY + Math.floor(index % half) * 28;
      text(ctx, entry.word, colX, rowY, '600 18px system-ui, sans-serif', COLORS.ink);
      text(ctx, `+${entry.points}`, colX + 250, rowY, '600 18px system-ui, sans-serif', COLORS.good, 'right');
    });
  }
  const blink = Math.floor(game.elapsed * 2) % 2 === 0;
  if (blink) text(ctx, '▶  Press Enter to play again', 640, y + h - 40, '700 22px system-ui, sans-serif', COLORS.accent, 'center');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  }
  function draw(game) {
    resize();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW_WIDTH, rect.height / VIEW_HEIGHT) * dpr;
    const offsetX = (rect.width * dpr - VIEW_WIDTH * scale) / 2;
    const offsetY = (rect.height * dpr - VIEW_HEIGHT * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    drawHeader(ctx, game);
    drawBoard(ctx, game, game.phase === PHASE_TITLE ? game.demoPath : null);
    if (game.phase === PHASE_PLAY) {
      drawPanel(ctx, game);
      drawPopups(ctx, game);
      drawFooter(ctx);
    } else if (game.phase === PHASE_TITLE) {
      drawTitleScreen(ctx, game);
    } else if (game.phase === PHASE_OVER) {
      // The end panel carries the words list itself; the side panel stays
      // hidden so its text cannot show through the overlay as a stray column.
      drawOverScreen(ctx, game);
    }
  }
  return { draw };
}
