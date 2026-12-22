// audio.js — tiny WebAudio bleeps: countdown, pickup, boost, spin and finish.
// Everything is synthesised, so the game ships no sound files and loads nothing.
export function createAudio() {
  let ctx = null, muted = false;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), amp = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    count(final) { tone(final ? 880 : 440, final ? 0.42 : 0.18, 'square', 0.09); },
    pickup() { tone(660, 0.12, 'triangle', 0.14, 990); tone(1320, 0.14, 'triangle', 0.1, null, 0.09); },
    boost() { tone(220, 0.4, 'sawtooth', 0.07, 760); },
    hit() { tone(320, 0.35, 'square', 0.1, 70); },
    lap() { tone(784, 0.16, 'triangle', 0.13); tone(1046, 0.22, 'triangle', 0.13, null, 0.14); },
    finish() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, null, i * 0.16)); },
  };
}
