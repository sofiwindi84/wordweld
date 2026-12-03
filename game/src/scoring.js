// Points, chains and the fuse for WORDWELD. Longer words pay much more, and
// every chained word multiplies the next: the chain is the whole game.
const BASE_POINTS = { 3: 100, 4: 200, 5: 400, 6: 700, 7: 1100 };

/** Base points for a word of `length` letters. */
export function basePoints(length) {
  return BASE_POINTS[Math.min(length, 7)] ?? 1100;
}

/** Chain multiplier: the chain count, capped at x5. */
export function chainMultiplier(chain) {
  return Math.max(1, Math.min(chain, 5));
}

/** Points for a word at the current chain count. */
export function wordPoints(length, chain) {
  return basePoints(length) * chainMultiplier(chain);
}

/** Seconds a welded word adds back to the fuse. */
export const FUSE_BONUS_SECONDS = 5;
/** The fuse never grows past this many seconds. */
export const FUSE_MAX_SECONDS = 95;

/** Fuse seconds a level starts with (shorter fuse, higher target, each level). */
export function fuseStartSeconds(level) {
  return Math.max(45, 95 - (level - 1) * 10);
}

/** Score target that clears a level. */
export function levelTarget(level) {
  return 1200 + (level - 1) * 800;
}

/** Hints per level. */
export const HINTS_PER_LEVEL = 3;
