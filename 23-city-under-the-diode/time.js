// Two kinds of time: V = event (demo) time, L = the time of the lesson itself (in seconds).
// The "video" frame depends only on L: when L stops, the city and the light freeze as well.
export const TOTAL = 37;        // demo loop
export const LESSON = 270;       // lesson length, 04:30
export const DIODE_L = 96;      // 01:36, the second when the diode lights up
export const CHAPTERS = [
  { t: 0, key: 'board' },
  { t: 80, key: 'connecting' },
  { t: 180, key: 'testing' },
  { t: 240, key: 'result' },
];
export const SPEED = [1, 1.25, 1.5, 2];
export const RIBBON_TIME = 3.7;   // the ribbon comes down from the sky and is tied
export const DESK_TIME = 2.9;      // the return from the city to the desk

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const clockText = (t) => {
  const n = Math.floor(t + 1e-6);
  return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
};
export const chapterIndex = (t) => {
  let n = 0;
  CHAPTERS.forEach((b, i) => { if (t >= b.t - 1e-6) n = i; });
  return n;
};
// the view catching up after a jump: a gap that dies out
export const decay = (tau, w = 3.2) => (1 + w * tau) * Math.exp(-w * tau);

// ---------- demo script ----------
const T = { playing: .9, rush: 2.4, connecting: 4, letter: 13.3, write: 14, save: 16.6, next: 21.2, ribbon: 28, erase: 33.9, restart: 34.2 };
export const MOMENTS = { ...T, pause: T.connecting + (DIODE_L - 80) / 2 };
const L1 = T.rush - T.playing, L2 = L1 + 2 * (T.connecting - T.rush), L5 = 180 + 2 * (T.ribbon - T.next);

function lessonTimeAt(v) {
  if (v < T.playing) return 0;
  if (v < T.rush) return v - T.playing;
  if (v < T.connecting) return L1 + 2 * (v - T.rush);
  if (v < MOMENTS.pause) return 80 + 2 * (v - T.connecting);
  if (v < T.next) return DIODE_L;
  if (v < T.ribbon) return 180 + 2 * (v - T.next);
  if (v < T.restart) return DIODE_L;
  return 0;
}
const JUMPS = [[T.connecting, L2 - 80], [T.next, DIODE_L - 180], [T.ribbon, L5 - DIODE_L], [T.restart, DIODE_L]];
const PRESSES = [[T.playing, 'playing'], [T.rush, 'speed'], [T.connecting, 'chapter1'], [MOMENTS.pause, 'playing'], [T.letter, 'bookmark'], [T.save, 'save'],
  [T.next, 'chapter2'], [T.ribbon, 'tag'], [T.erase, 'erase'], [T.restart, 'chapter0']];

export function demo(v, text) {
  const L = lessonTimeAt(v);
  let gap = 0, sinceJump = 99;   // sinceJump: seconds since the last long jump
  for (const [t, f] of JUMPS) if (v >= t) {
    gap = f * decay(v - t);
    sinceJump = v - t;
  }
  if (Math.abs(gap) < .004) gap = 0;
  let pressed = null;
  for (const [t, n] of PRESSES) if (v > t - .22 && v < t + .22) pressed = n;
  const mark = v >= T.save && v < T.erase;
  const arrival = v < 25 ? clamp((v - T.save) / RIBBON_TIME) : 1 - clamp((v - T.erase) / 2.4);
  return {
    L, Lv: L + gap, sinceJump,
    playing: (v >= T.playing && v < MOMENTS.pause) || (v >= T.next && v < T.ribbon),
    speed: v >= T.rush && v < T.restart ? 2 : 1,
    form: v >= T.letter + .1 && v < T.save,
    text: text.slice(0, Math.floor(clamp((v - T.write) / 1.9) * text.length + .001)),
    mark, arrival,
    toDesk: v < T.restart ? clamp((v - T.ribbon) / DESK_TIME) : 1 - clamp((v - T.restart) / 2.4),
    pause: v < T.next ? clamp((v - MOMENTS.pause) / 1.2) : 1 - clamp((v - T.next) / 1),
    near: v < T.next ? clamp((v - T.save + .4) / 2.6) : 1 - clamp((v - T.next) / 1.2),
    pressed,
  };
}
