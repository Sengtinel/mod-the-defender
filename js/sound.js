/* sound.js — tiny synthesized sound effects (no audio files). Browsers only allow sound after a tap/click, so unlock() is called then. */
MTD.Sound = (function () {
  let ac = null;
  function ctx() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); } return ac; }
  /** One short sweep from `from` Hz to `to` Hz. */
  function beep(from, to, dur, type, vol) {
    const a = ctx(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur);
  }
  return {
    unlock() { const a = ctx(); if (a && a.state === 'suspended') a.resume(); },
    shoot() { beep(880, 440, .09, 'triangle', .04); },
    hit()   { beep(320, 90, .16, 'square', .04); },
    hurt()  { beep(220, 50, .4, 'sawtooth', .07); },
    wave()  { beep(440, 880, .3, 'sine', .06); }
  };
})();
