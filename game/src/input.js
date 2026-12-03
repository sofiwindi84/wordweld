// Input for WORDWELD: mouse clicks on tiles and buttons, and keyboard play.
// Both routes emit the same semantic actions, so the game logic never knows
// whether a word came from a click or a keypress.
export function bindBoard(boardEl, actions) {
  boardEl.addEventListener('click', (event) => {
    const tile = event.target.closest('[data-tile]');
    if (tile === null) return;
    actions.onTile(Number(tile.dataset.tile));
  });
  document.getElementById('submitBtn').addEventListener('click', actions.onSubmit);
  document.getElementById('undoBtn').addEventListener('click', actions.onUndo);
  document.getElementById('hintBtn').addEventListener('click', actions.onHint);
  document.getElementById('clearBtn').addEventListener('click', actions.onClear);
  document.getElementById('soundBtn').addEventListener('click', actions.onSound);
}

/**
 * Keyboard play: letters pick tiles, Enter welds, Backspace undoes one tile,
 * H asks for a hint, Escape clears the word. `onConfirm` fires for Enter/Space
 * while an overlay (how-to or results) is up, so one key starts the game.
 */
export function bindKeys(actions) {
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (actions.overlayUp()) actions.onConfirm();
      else actions.onSubmit();
      return;
    }
    if (key === 'Backspace') {
      event.preventDefault();
      actions.onUndo();
      return;
    }
    if (key === 'Escape') {
      actions.onClear();
      return;
    }
    if (key === 'h' || key === 'H') {
      actions.onHint();
      return;
    }
    if (/^[a-zA-Z]$/.test(key)) {
      actions.onLetter(key.toUpperCase());
    }
  });
}
