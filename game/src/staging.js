// Fixed scenes for screenshots: `?shot=howto|play|combo|end` in the URL puts
// the game into a frozen, readable state so its renders show real gameplay.
// Staging only sets state and calls the game's own renderers; it adds no art.
export function applyShot(shot, api) {
  if (shot === 'howto') {
    api.showHowto();
    return;
  }
  if (shot === 'play') {
    // FORGE spelled across the top two rows; chain x3, fuse at 62s.
    api.stageBoard('FORTALGEWELDSTAR', [0, 1, 2, 6, 7], {
      screen: 'play', level: 1, score: 850, best: 3450, target: 1200,
      chain: 3, linkLetter: 'F', fuse: 62, fuseMax: 95, hintsLeft: 2,
    });
    return;
  }
  if (shot === 'combo') {
    // CRYSTAL down the right side; chain x5, fuse at 41s.
    api.stageBoard('CRYPONSTBELADIOL', [0, 1, 2, 6, 7, 11, 15], {
      screen: 'play', level: 2, score: 2900, best: 3450, target: 2000,
      chain: 5, linkLetter: 'C', fuse: 41, fuseMax: 95, hintsLeft: 1,
    });
    return;
  }
  if (shot === 'end') {
    Object.assign(api.state, {
      screen: 'end', level: 2, score: 3450, best: 3450, target: 2000,
      chain: 5, bestChain: 5, longestWord: 'CRYSTAL', fuse: 0, fuseMax: 95,
      linkLetter: 'L', hintsLeft: 1,
      found: [
        { word: 'FORGE', points: 600 },
        { word: 'WELD', points: 400 },
        { word: 'STAR', points: 300 },
        { word: 'CRYSTAL', points: 1650 },
        { word: 'GLOW', points: 500 },
      ],
    });
    api.showResults(true);
    api.renderAll();
  }
}
