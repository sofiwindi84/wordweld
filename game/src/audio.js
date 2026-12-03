// Tiny synthesized sounds for WORDWELD: no audio files, just the Web Audio
// oscillator. Every sound is a short blip, and the player can mute them.
let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, ms, type, when, loud) {
  if (muted) return;
  try {
    if (ctx === null) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime + (when ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(loud ?? 0.08, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + ms / 1000 + 0.02);
  } catch {
    // Sound is garnish: a browser without Web Audio still plays fine.
  }
}

/** A tile clicks into place. */
export function soundSelect() {
  tone(620, 70, 'triangle', 0, 0.06);
}

/** A word welds: a rising two-note chime. */
export function soundWeld() {
  tone(523, 110, 'triangle', 0, 0.09);
  tone(784, 160, 'triangle', 0.09, 0.09);
}

/** A long word or big chain: a three-note flourish. */
export function soundBig() {
  tone(523, 100, 'triangle', 0, 0.09);
  tone(659, 100, 'triangle', 0.08, 0.09);
  tone(880, 200, 'triangle', 0.16, 0.1);
}

/** A rejected word: a low buzz. */
export function soundBad() {
  tone(160, 160, 'sawtooth', 0, 0.05);
}

/** A hint fires: a soft ping. */
export function soundHint() {
  tone(980, 120, 'sine', 0, 0.06);
}

/** A level clears: a four-note fanfare. */
export function soundLevel() {
  tone(523, 120, 'triangle', 0, 0.09);
  tone(659, 120, 'triangle', 0.11, 0.09);
  tone(784, 120, 'triangle', 0.22, 0.09);
  tone(1047, 260, 'triangle', 0.33, 0.1);
}

/** The fuse runs out: a falling tone. */
export function soundEnd() {
  tone(392, 300, 'triangle', 0, 0.08);
  tone(262, 420, 'triangle', 0.22, 0.08);
}
