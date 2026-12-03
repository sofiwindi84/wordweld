// Word checks for WORDWELD: is a string a word, and can a word be found on a
// board starting with a required letter? The hint finder walks adjacent tiles
// with prefix pruning, so it only ever follows paths that could become words.
import { WORD_LIST } from './words.js';

export const WORD_SET = new Set(WORD_LIST);

/** Every proper prefix of every word, for pruning the board search. */
const PREFIXES = new Set();
for (const word of WORD_LIST) {
  for (let i = 1; i < word.length; i++) PREFIXES.add(word.slice(0, i));
}

export function isWord(text) {
  return text.length >= 3 && WORD_SET.has(text);
}

export function isPrefix(text) {
  return PREFIXES.has(text);
}

const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
];

/**
 * Find a word on the board. `letters` is a 16-letter string (row-major, 4x4).
 * `startLetter` (or null) forces the word's first letter. Returns the word and
 * its tile path as [[row, col], ...], preferring longer words, or null.
 */
export function findWordOnBoard(letters, startLetter) {
  let best = null;
  const seen = new Set();
  const visit = (row, col, path, text) => {
    const key = `${row},${col}`;
    if (seen.has(key)) return;
    const next = text + letters[row * 4 + col].toLowerCase();
    if (next.length > 7) return;
    if (startLetter !== null && next[0] !== startLetter) return;
    if (!isWord(next) && !isPrefix(next)) return;
    seen.add(key);
    path.push([row, col]);
    if (isWord(next) && (best === null || next.length > best.word.length)) {
      best = { word: next, path: path.slice() };
    }
    if (next.length < 7) {
      for (const [dr, dc] of DIRS) {
        const r2 = row + dr;
        const c2 = col + dc;
        if (r2 >= 0 && r2 < 4 && c2 >= 0 && c2 < 4) visit(r2, c2, path, next);
      }
    }
    path.pop();
    seen.delete(key);
  };
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) visit(r, c, [], '');
  }
  return best;
}

/** Every distinct word of 3+ letters findable on the board (for grid quality). */
export function countWordsOnBoard(letters) {
  const found = new Set();
  const seen = new Set();
  const visit = (row, col, text) => {
    const key = `${row},${col}`;
    if (seen.has(key)) return;
    const next = text + letters[row * 4 + col].toLowerCase();
    if (next.length > 7) return;
    if (!isWord(next) && !isPrefix(next)) return;
    seen.add(key);
    if (isWord(next)) found.add(next);
    if (next.length < 7) {
      for (const [dr, dc] of DIRS) {
        const r2 = row + dr;
        const c2 = col + dc;
        if (r2 >= 0 && r2 < 4 && c2 >= 0 && c2 < 4) visit(r2, c2, next);
      }
    }
    seen.delete(key);
  };
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) visit(r, c, '');
  }
  return found.size;
}
