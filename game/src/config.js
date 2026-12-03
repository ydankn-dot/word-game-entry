// Chainspell's tuning: one place for every number the game plays by, so a
// balance change is a one-line edit and never a hunt through the logic.
export const BOARD_COLS = 6;
export const BOARD_ROWS = 6;
export const MIN_WORD = 3;
export const MAX_WORD = 8;
export const ROUND_SECONDS = 90;
export const STEP = 1 / 60;
export const BEST_KEY = 'chainspell-best';
export const SHUFFLES_PER_ROUND = 3;
// A word's base points by length: 3->30, 4->50, 5->80, 6->120, 7->170, 8+->230.
export const LENGTH_POINTS = [0, 0, 0, 30, 50, 80, 120, 170, 230];
// Each step of the chain multiplies the next word: x1.00, x1.25, x1.50, ... capped at x3.
export const CHAIN_STEP = 0.25;
export const CHAIN_MAX = 3;
// Ending a word in one of these letters breaks the chain free: the next word
// may start with any letter, and the word earns a wild bonus.
export const WILD_LETTERS = ['Q', 'X', 'Z', 'J'];
export const WILD_BONUS = 50;
export const SHUFFLE_COST = 0;
// Letters dealt onto the board, weighted the way they turn up in English.
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';
export const VOWELS = ['A', 'E', 'I', 'O', 'U'];
// Canvas layout, in logical pixels; the renderer scales it to the window.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const BOARD_X = 56;
export const BOARD_Y = 118;
export const TILE = 92;
export const TILE_GAP = 10;
export const PANEL_X = 700;
export const PANEL_WIDTH = 524;
// Colours: warm paper, dark ink, terracotta for the chain, gold for the wild.
export const COLORS = {
  paper: '#f7f0dd',
  paperDark: '#efe4c8',
  ink: '#2b2118',
  inkSoft: '#6b5b45',
  tile: '#fffaf0',
  tileEdge: '#d8c9a3',
  tileHead: '#ffe9b0',
  tilePath: '#f6c453',
  tileUsed: '#e3d3ae',
  accent: '#c8552e',
  accentDark: '#a03d1d',
  gold: '#d9a441',
  good: '#2e7d4f',
  bad: '#b3261e',
  panel: '#fffaf0',
  panelEdge: '#d8c9a3',
  barBack: '#e0d3b2',
  barFill: '#c8552e',
};
