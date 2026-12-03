// The wordbook as a lookup set, plus the two questions the game asks of it:
// is this a word, and which words could a board spell from a given letter.
import { WORDS } from './words.js';

const WORD_SET = new Set(WORDS);
const PREFIX_SET = new Set();
for (const word of WORDS) {
  for (let end = 1; end <= word.length; end += 1) PREFIX_SET.add(word.slice(0, end));
}
const BY_FIRST = new Map();
for (const word of WORDS) {
  const first = word[0];
  if (!BY_FIRST.has(first)) BY_FIRST.set(first, []);
  BY_FIRST.get(first).push(word);
}

export function isWord(text) {
  return WORD_SET.has(text);
}

/** True when some wordbook word begins with `text`. */
export function isPrefix(text) {
  return PREFIX_SET.has(text);
}

export function wordCount() {
  return WORDS.length;
}

/** Every wordbook word starting with `letter`, longest first. */
export function wordsStartingWith(letter) {
  const list = BY_FIRST.get(letter) ?? [];
  return [...list].sort((a, b) => b.length - a.length);
}
