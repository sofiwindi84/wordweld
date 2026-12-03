// Board building for WORDWELD: seed words are laid along wandering adjacent
// paths, the rest of the board fills with weighted letters, and a board is
// only kept when enough real words can be found on it. Deterministic per seed.
import { WORD_LIST } from './words.js';
import { countWordsOnBoard } from './dictionary.js';
import { makeRng, randInt, shuffle } from './rng.js';

const SIZE = 4;
const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
];

// Common letters appear more often in the filler, so boards stay word-rich.
const FILLER = 'EEEEAAAAIIOOOOUUURSTNLCDGMPBHFYKWVZXJQ';
const LONG_WORDS = WORD_LIST.filter((w) => w.length >= 5);

/** A random adjacent walk of `length` fresh cells, or null when boxed in. */
function randomWalk(rng, length) {
  const startR = randInt(rng, SIZE);
  const startC = randInt(rng, SIZE);
  const path = [[startR, startC]];
  const used = new Set([`${startR},${startC}`]);
  while (path.length < length) {
    const [r, c] = path[path.length - 1];
    const options = [];
    for (const [dr, dc] of DIRS) {
      const r2 = r + dr;
      const c2 = c + dc;
      if (r2 >= 0 && r2 < SIZE && c2 >= 0 && c2 < SIZE && !used.has(`${r2},${c2}`)) {
        options.push([r2, c2]);
      }
    }
    if (options.length === 0) return null;
    const [nr, nc] = options[randInt(rng, options.length)];
    used.add(`${nr},${nc}`);
    path.push([nr, nc]);
  }
  return path;
}

function buildOnce(rng) {
  const cells = new Array(16).fill(null);
  const seeds = shuffle(rng, LONG_WORDS).slice(0, 3);
  for (const word of seeds) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const path = randomWalk(rng, word.length);
      if (path === null) continue;
      if (path.some(([r, c]) => cells[r * 4 + c] !== null)) continue;
      path.forEach(([r, c], i) => {
        cells[r * 4 + c] = word[i].toUpperCase();
      });
      break;
    }
  }
  for (let i = 0; i < 16; i++) {
    if (cells[i] === null) cells[i] = FILLER[randInt(rng, FILLER.length)];
  }
  return cells.join('');
}

/**
 * Build a board for `seed`. Retries with nearby seeds until the board holds
 * at least 14 findable words (200 tries max; the fallback is the richest seen).
 */
export function makeGrid(seed) {
  let best = null;
  let bestCount = -1;
  for (let t = 0; t < 200; t++) {
    const letters = buildOnce(makeRng(seed + t * 7919));
    const count = countWordsOnBoard(letters);
    if (count > bestCount) {
      best = letters;
      bestCount = count;
    }
    if (count >= 14) return { letters, seed: seed + t * 7919, findable: count };
  }
  return { letters: best, seed, findable: bestCount };
}

/** The 8 neighbours of a cell index, as indices. */
export function neighbours(index) {
  const r = Math.floor(index / 4);
  const c = index % 4;
  const out = [];
  for (const [dr, dc] of DIRS) {
    const r2 = r + dr;
    const c2 = c + dc;
    if (r2 >= 0 && r2 < 4 && c2 >= 0 && c2 < 4) out.push(r2 * 4 + c2);
  }
  return out;
}
