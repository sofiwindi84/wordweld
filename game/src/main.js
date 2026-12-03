// WORDWELD: weld words into a chain. Every word you spell must start with
// the last letter of the word before it. Chains multiply points, welded
// words feed the fuse, and the fuse is always burning down.
import { hashSeed } from './rng.js';
import { makeGrid, neighbours } from './grid.js';
import { isWord, findWordOnBoard } from './dictionary.js';
import {
  wordPoints, chainMultiplier, fuseStartSeconds, levelTarget,
  HINTS_PER_LEVEL, FUSE_BONUS_SECONDS, FUSE_MAX_SECONDS,
} from './scoring.js';
import * as sound from './audio.js';
import { bindBoard, bindKeys } from './input.js';
import {
  buildTiles, renderAll, banner, floatPoints, showPanel, hidePanel,
} from './render.js';
import { applyShot } from './staging.js';

const shot = new URLSearchParams(window.location.search).get('shot');

const state = {
  screen: 'howto',
  level: 1,
  score: 0,
  best: 0,
  target: levelTarget(1),
  letters: 'AAAAAAAAAAAAAAAA',
  selected: [],
  chain: 0,
  linkLetter: null,
  fuse: fuseStartSeconds(1),
  fuseMax: FUSE_MAX_SECONDS,
  hintsLeft: HINTS_PER_LEVEL,
  found: [],
  bestChain: 0,
  longestWord: '',
  hintPath: null,
  muted: false,
  levelStartScore: 0,
};

let runSeed = (Date.now() % 100000) | 0;
let timerId = 0;

try {
  state.best = Number(window.localStorage.getItem('wordweld-best') ?? 0) || 0;
} catch {
  state.best = 0;
}

function saveBest() {
  if (state.score > state.best) {
    state.best = state.score;
    try {
      window.localStorage.setItem('wordweld-best', String(state.best));
    } catch {
      // Best score is a nicety; the game plays on without storage.
    }
  }
}

function howtoHtml() {
  return `
    <h1 class="panel-title">WORDWELD</h1>
    <p class="panel-tag">Weld words into a chain. Feed the reactor. Beat the fuse.</p>
    <div class="howto-twist">THE TWIST — every word must start with the <b>last letter</b> of the word before it. Chain words and the multiplier grows: ×2, ×3, up to ×5.</div>
    <ol class="howto-rules">
      <li>Click adjacent tiles (or type letters) to spell a word of <b>3+ letters</b> from the real word list.</li>
      <li>Press <b>WELD</b> (Enter) to bank it. Longer words pay far more: 3 letters 100, 4 letters 200, 5 letters 400, 6 letters 700, 7 letters 1100 — times your chain.</li>
      <li>Each welded word adds <b>5 seconds</b> to the fuse. When the fuse hits zero, the round ends.</li>
      <li>Reach the <b>target score</b> before the fuse dies to clear the level. Stuck? A <b>hint</b> lights up a word (3 per level).</li>
    </ol>
    <p class="howto-controls">CONTROLS — Mouse: click tiles, WELD / UNDO / HINT buttons &nbsp;•&nbsp; Keyboard: type letters, Enter = weld, Backspace = undo, H = hint, Esc = clear.</p>
    <button class="big-btn" data-action="start">START WELDING ▶</button>
    <p class="panel-foot">No network. No install. Just words.</p>`;
}

function resultsHtml(cleared) {
  const words = state.found.map((f) => `<span class="word-chip">${f.word} <b>+${f.points}</b></span>`).join('') || '<span class="word-chip">No words welded yet.</span>';
  return `
    <h1 class="panel-title">${cleared ? 'LEVEL CLEAR!' : "TIME'S UP!"}</h1>
    <p class="panel-tag">${cleared ? 'Target smashed — the reactor roars on.' : 'The fuse burned out. The chain is waiting.'}</p>
    <div class="stats-grid">
      <div><span>SCORE</span><b>${state.score}</b></div>
      <div><span>TARGET</span><b>${state.target}</b></div>
      <div><span>WORDS</span><b>${state.found.length}</b></div>
      <div><span>LONGEST</span><b>${state.longestWord || '—'}</b></div>
      <div><span>BEST CHAIN</span><b>×${chainMultiplier(Math.max(1, state.bestChain))}</b></div>
      <div><span>LEVEL</span><b>${state.level}</b></div>
    </div>
    <div class="word-list">${words}</div>
    <button class="big-btn" data-action="${cleared ? 'next' : 'retry'}">${cleared ? 'NEXT LEVEL ▶' : 'TRY AGAIN ↻'}</button>
    <button class="ghost-btn" data-action="howto">HOW TO PLAY</button>`;
}

function stopTimer() {
  if (timerId !== 0) {
    window.clearInterval(timerId);
    timerId = 0;
  }
}

function startTimer() {
  stopTimer();
  let last = Date.now();
  timerId = window.setInterval(() => {
    if (state.screen !== 'play') return;
    const now = Date.now();
    state.fuse -= (now - last) / 1000;
    last = now;
    if (state.fuse <= 0) {
      state.fuse = 0;
      endRound(false);
      return;
    }
    renderAll(state);
  }, 200);
}

function startLevel(level, keepScore) {
  const grid = makeGrid(hashSeed(`wordweld-${runSeed}-${level}`));
  state.level = level;
  state.letters = grid.letters;
  state.target = levelTarget(level);
  state.fuse = fuseStartSeconds(level);
  state.fuseMax = FUSE_MAX_SECONDS;
  state.hintsLeft = HINTS_PER_LEVEL;
  state.selected = [];
  state.hintPath = null;
  if (!keepScore) {
    state.score = state.levelStartScore;
  }
  state.screen = 'play';
  hidePanel();
  buildTiles(state.letters);
  renderAll(state);
  if (shot === null) startTimer();
}

function newRun() {
  runSeed = (Date.now() % 100000) | 0;
  state.score = 0;
  state.levelStartScore = 0;
  state.chain = 0;
  state.linkLetter = null;
  state.found = [];
  state.bestChain = 0;
  state.longestWord = '';
  startLevel(1, false);
}

function endRound(cleared) {
  stopTimer();
  saveBest();
  state.screen = 'end';
  state.selected = [];
  state.hintPath = null;
  if (cleared) sound.soundLevel();
  else sound.soundEnd();
  showPanel(resultsHtml(cleared));
  renderAll(state);
}

function currentWord() {
  return state.selected.map((i) => state.letters[i]).join('');
}

function selectTile(index) {
  if (state.screen !== 'play') return;
  const pos = state.selected.indexOf(index);
  if (pos !== -1) {
    if (pos === state.selected.length - 1) {
      state.selected.pop();
      state.hintPath = null;
      renderAll(state);
    }
    return;
  }
  if (state.selected.length > 0) {
    const last = state.selected[state.selected.length - 1];
    if (!neighbours(last).includes(index)) {
      const tiles = document.getElementById('board').children;
      tiles[index].classList.add('deny');
      window.setTimeout(() => tiles[index].classList.remove('deny'), 300);
      return;
    }
  }
  state.selected.push(index);
  state.hintPath = null;
  sound.soundSelect();
  renderAll(state);
}

function submitWord() {
  if (state.screen !== 'play' || state.selected.length === 0) return;
  const word = currentWord();
  const lower = word.toLowerCase();
  if (word.length < 3) {
    banner('Too short — words need 3+ letters.', 'bad');
    sound.soundBad();
    return;
  }
  if (state.linkLetter !== null && word[0] !== state.linkLetter) {
    banner(`The chain needs a word starting with ${state.linkLetter}! Chain broken.`, 'bad');
    sound.soundBad();
    state.chain = 0;
    state.linkLetter = null;
    state.selected = [];
    renderAll(state);
    return;
  }
  if (!isWord(lower)) {
    banner(`"${word}" is not in the word list. Chain broken.`, 'bad');
    sound.soundBad();
    state.chain = 0;
    state.linkLetter = null;
    state.selected = [];
    renderAll(state);
    return;
  }
  const chainNow = state.chain + 1;
  const points = wordPoints(word.length, chainNow);
  state.chain = chainNow;
  state.score += points;
  state.fuse = Math.min(FUSE_MAX_SECONDS, state.fuse + FUSE_BONUS_SECONDS);
  state.found.push({ word, points });
  state.bestChain = Math.max(state.bestChain, chainNow);
  if (word.length > state.longestWord.length) state.longestWord = word;
  state.linkLetter = word[word.length - 1];
  state.selected = [];
  state.hintPath = null;
  if (word.length >= 6 || chainNow >= 4) sound.soundBig();
  else sound.soundWeld();
  banner(`WELDED! ${word} +${points}  •  chain ×${chainMultiplier(chainNow)}  •  next starts with ${state.linkLetter}`, 'good');
  floatPoints(`+${points}`);
  if (state.score >= state.target) {
    state.levelStartScore = state.score;
    renderAll(state);
    endRound(true);
    return;
  }
  renderAll(state);
}

function useHint() {
  if (state.screen !== 'play') return;
  if (state.hintsLeft <= 0) {
    banner('No hints left this level.', 'bad');
    return;
  }
  const found = findWordOnBoard(state.letters, state.linkLetter);
  if (found === null) {
    banner('No word on this board fits the chain.', 'bad');
    return;
  }
  state.hintsLeft -= 1;
  state.hintPath = found.path;
  sound.soundHint();
  banner(`Hint: a ${found.word.length}-letter word is glowing on the board.`, 'info');
  renderAll(state);
}

function onLetter(ch) {
  if (state.screen !== 'play') return;
  let candidates;
  if (state.selected.length === 0) {
    candidates = [...state.letters].map((letter, i) => ({ letter, i })).filter((t) => t.letter === ch);
  } else {
    const last = state.selected[state.selected.length - 1];
    candidates = neighbours(last)
      .filter((i) => !state.selected.includes(i))
      .map((i) => ({ letter: state.letters[i], i }))
      .filter((t) => t.letter === ch);
  }
  if (candidates.length > 0) selectTile(candidates[0].i);
}

// Panel buttons (how-to / results) share one delegated listener.
document.getElementById('panel').addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (button === null) return;
  const action = button.dataset.action;
  if (action === 'start') newRun();
  else if (action === 'next') {
    state.levelStartScore = state.score;
    startLevel(state.level + 1, true);
  } else if (action === 'retry') {
    state.chain = 0;
    state.linkLetter = null;
    state.found = [];
    state.bestChain = 0;
    state.longestWord = '';
    startLevel(state.level, false);
  } else if (action === 'howto') {
    state.screen = 'howto';
    showPanel(howtoHtml());
  }
});

bindBoard(document.getElementById('board'), {
  onTile: selectTile,
  onSubmit: submitWord,
  onUndo: () => {
    if (state.screen !== 'play') return;
    state.selected.pop();
    renderAll(state);
  },
  onHint: useHint,
  onClear: () => {
    if (state.screen !== 'play') return;
    state.selected = [];
    renderAll(state);
  },
  onSound: () => {
    state.muted = sound.toggleMute();
    renderAll(state);
  },
});

bindKeys({
  overlayUp: () => state.screen !== 'play',
  onConfirm: () => {
    if (state.screen === 'howto') newRun();
    else if (state.screen === 'end') {
      if (state.score >= state.target) {
        state.levelStartScore = state.score;
        startLevel(state.level + 1, true);
      } else {
        state.chain = 0;
        state.linkLetter = null;
        state.found = [];
        state.bestChain = 0;
        state.longestWord = '';
        startLevel(state.level, false);
      }
    }
  },
  onSubmit: submitWord,
  onUndo: () => {
    if (state.screen !== 'play') return;
    state.selected.pop();
    renderAll(state);
  },
  onHint: useHint,
  onClear: () => {
    if (state.screen !== 'play') return;
    state.selected = [];
    renderAll(state);
  },
  onLetter,
});

// First paint: a real level-1 board behind the how-to panel.
{
  const grid = makeGrid(hashSeed(`wordweld-${runSeed}-1`));
  state.letters = grid.letters;
  buildTiles(state.letters);
  renderAll(state);
  showPanel(howtoHtml());
}

if (shot !== null) {
  applyShot(shot, {
    state,
    renderAll: () => renderAll(state),
    showHowto: () => showPanel(howtoHtml()),
    showResults: (cleared) => showPanel(resultsHtml(cleared)),
    stageBoard: (letters, selected, patch) => {
      state.letters = letters;
      Object.assign(state, patch);
      state.selected = selected;
      hidePanel();
      buildTiles(letters);
      renderAll(state);
    },
  });
}
