// Lesson music: calm chords without words. It plays only after the button is pressed and fades in a pause.
const CHORDS = [[220, 277.18, 329.63, 440], [185, 220, 277.18, 369.99], [146.83, 220, 293.66, 369.99], [164.81, 246.94, 329.63, 415.3]];
export const STEP = .36, BAR = 16;   // seconds in one step, steps in one chord

function tune(c, output, f, t, uz, power, kind) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = kind;
  o.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(power, t + (kind === 'sine' ? .015 : uz * .35));
  g.gain.exponentialRampToValueAtTime(.0004, t + uz);
  g.gain.linearRampToValueAtTime(0, t + uz + .04);
  o.connect(g).connect(output);
  o.start(t);
  o.stop(t + uz + .05);
}
// one step: a pad and a bass at the start of the chord, melody in between (works in any AudioContext, for measuring too)
export function writeStep(c, output, n, t) {
  const a = CHORDS[Math.floor(n / BAR) % CHORDS.length], i = n % BAR;
  if (i === 0) {
    for (const f of a) tune(c, output, f / 2, t, 8.6, .10, 'triangle');
    tune(c, output, a[0] / 2, t, 4.6, .16, 'sine');
  }
  if ([0, 3, 6, 10, 13].includes(i)) tune(c, output, a[(n * 5 + (n >> 4)) % 4] * 2, t, 1.3, .13, 'sine');
}
// shared channel: a low-pass filter, volume and a compressor that holds the peaks
export function buildChannel(c) {
  const filter = c.createBiquadFilter(), master = c.createGain(), squeeze = c.createDynamicsCompressor();
  filter.type = 'lowpass';
  filter.frequency.value = 1500;
  squeeze.threshold.value = -12;
  squeeze.ratio.value = 4;
  filter.connect(master).connect(squeeze).connect(c.destination);
  return { filter, master };
}
export function buildSound() {
  let c = null, Y = null, share = null, lit = false, next = 0, step = 0;
  return {
    get lit() { return lit; },
    toggle() {
      if (!c) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return false;
        c = new A();
        Y = buildChannel(c);
      }
      lit = !lit;
      if (lit) c.resume();
      return lit;
    },
    update(playing, M) {
      if (!c) return;
      const t = c.currentTime;
      Y.filter.frequency.setTargetAtTime(1100 + 1500 * M, t, .4);
      if (!lit || !playing) {   // old notes fade with this share, so they do not pile up when the music is turned on again
        if (share) {
          const u = share;
          share = null;
          u.gain.setTargetAtTime(0, t, .12);
          setTimeout(() => u.disconnect(), 1200);
        }
        return;
      }
      if (!share) {
        share = c.createGain();
        share.gain.setValueAtTime(0, t);
        share.gain.linearRampToValueAtTime(1, t + .15);
        share.connect(Y.filter);
        step -= step % BAR;   // from the start of a chord
        next = t + .05;
      }
      if (next < t) next = t + .05;
      while (next < t + .3) {
        writeStep(c, share, step++, next);
        next += STEP;
      }
    },
  };
}
