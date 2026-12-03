// Painting for WORDWELD: every DOM update lives here. The game state is a
// plain object (see main.js); these functions read it and paint the page, so
// a screenshot always shows exactly what the player sees.
import { isWord } from './dictionary.js';
import { chainMultiplier } from './scoring.js';

const $ = (id) => document.getElementById(id);

let bannerTimer = 0;

/** Create the 16 tile buttons for a fresh board. */
export function buildTiles(letters) {
  const board = $('board');
  board.innerHTML = '';
  for (let i = 0; i < 16; i++) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.dataset.tile = String(i);
    tile.setAttribute('aria-label', `tile ${letters[i]}`);
    const letter = document.createElement('span');
    letter.className = 'tile-letter';
    letter.textContent = letters[i];
    const order = document.createElement('span');
    order.className = 'tile-order';
    tile.append(letter, order);
    board.append(tile);
  }
}

/** Repaint tile classes: selected order, hint path, chain-link starters. */
export function paintBoard(state) {
  const tiles = $('board').children;
  const orderOf = new Map(state.selected.map((index, pos) => [index, pos + 1]));
  const hintSet = new Set(state.hintPath ?? []);
  for (let i = 0; i < 16; i++) {
    const tile = tiles[i];
    const order = orderOf.get(i);
    tile.classList.toggle('sel', order !== undefined);
    tile.classList.toggle('hint', hintSet.has(i));
    tile.classList.toggle('link', state.linkLetter !== null && state.letters[i] === state.linkLetter && order === undefined);
    tile.querySelector('.tile-order').textContent = order === undefined ? '' : String(order);
  }
}

/** Score, level, fuse, chain link, combo and hints. */
export function renderHud(state) {
  $('level').textContent = String(state.level);
  $('score').textContent = String(state.score);
  $('target').textContent = String(state.target);
  $('best').textContent = String(state.best);
  const pct = Math.max(0, Math.min(100, (state.fuse / state.fuseMax) * 100));
  $('fuseBar').style.width = `${pct}%`;
  $('fuseBar').classList.toggle('low', state.fuse <= 15);
  $('fuseText').textContent = `${Math.ceil(state.fuse)}s`;
  $('linkLetter').textContent = state.linkLetter ?? 'ANY';
  $('linkLetter').classList.toggle('any', state.linkLetter === null);
  $('chainCount').textContent = String(state.chain);
  $('combo').textContent = `×${chainMultiplier(Math.max(1, state.chain))}`;
  $('hintCount').textContent = String(state.hintsLeft);
  $('soundBtn').textContent = state.muted ? '🔇 SOUND OFF' : '🔊 SOUND ON';
}

/** The word being built, with a live dictionary preview. */
export function renderTray(state) {
  const tray = $('tray');
  tray.innerHTML = '';
  const word = state.selected.map((i) => state.letters[i]).join('');
  if (word === '') {
    tray.textContent = 'Pick adjacent tiles to spell a word…';
    tray.className = 'tray-empty';
    $('trayNote').textContent = state.linkLetter === null
      ? 'Any word of 3+ letters starts the chain.'
      : `Next word must start with ${state.linkLetter}.`;
    return;
  }
  tray.className = 'tray-word';
  for (const ch of word) {
    const chip = document.createElement('span');
    chip.className = 'tray-chip';
    chip.textContent = ch;
    tray.append(chip);
  }
  const ok = isWord(word.toLowerCase());
  const startsOk = state.linkLetter === null || word[0] === state.linkLetter;
  tray.classList.toggle('good', ok && startsOk);
  tray.classList.toggle('bad', word.length >= 3 && (!ok || !startsOk));
  $('trayNote').textContent = word.length < 3
    ? 'Keep going — words need 3+ letters.'
    : !startsOk
      ? `Must start with ${state.linkLetter} to keep the chain!`
      : ok
        ? 'A real word — WELD it!'
        : 'Not in the word list — try another path.';
}

/** A short feedback line under the board; kind is 'good', 'bad' or 'info'. */
export function banner(text, kind) {
  const el = $('banner');
  el.textContent = text;
  el.className = `show ${kind ?? 'info'}`;
  window.clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => {
    el.className = '';
    el.textContent = '';
  }, 2400);
}

/** A floating "+600" that rises and fades over the tray. */
export function floatPoints(text) {
  const el = document.createElement('span');
  el.className = 'float-points';
  el.textContent = text;
  $('trayRow').append(el);
  window.setTimeout(() => el.remove(), 950);
}

/** Show an overlay panel (how-to or results) with the given HTML. */
export function showPanel(html) {
  $('panel').innerHTML = html;
  $('overlay').classList.remove('hidden');
  const first = $('panel').querySelector('button');
  if (first !== null) first.focus();
}

/** Hide the overlay panel. */
export function hidePanel() {
  $('overlay').classList.add('hidden');
  $('panel').innerHTML = '';
}

/** Repaint everything from the state. */
export function renderAll(state) {
  paintBoard(state);
  renderHud(state);
  renderTray(state);
}
