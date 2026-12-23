// The only dimensions of the house: the plan, the wire frame and the finished house all come from this list. In metres.
export const KIND = { stone: 0, brass: 1, cloth: 2, soil: 3, carpet: 4, bark: 5, lamp: 6, wood: 7 };
export const BOXES = [], PANES = [], LINES = [];   // lines: [a, b, width, start, dashed, seed]
export const FLOOR = .8, INNERMOST = 4.1;               // above this height is the second floor, drawn in the air
export const WINDOW = { x: -.95, y: 2.95, r: 2.28, z0: -5.5, z1: -5 };
export const POOL = [{ x0: 3.6, x1: 10.2, z0: 2.6, z1: 6.4, water: .64 }, { x0: -2.6, x1: -1.1, z0: -4.6, z1: .9, water: .7 }];
export const TREE = [
  { x: -7.4, y: 4.6, z: .8, h: 3.7, seed: 5 }, { x: 12.3, y: .85, z: 3.8, h: 3.9, seed: 11 }, { x: -3.15, y: 1, z: -2.5, h: 3.5, seed: 23 }];
export const SHRUB = [   // [x0, x1, y, z0, z1, count, height]
  [-9.9, -6.4, 1.3, 4.7, 5.9, 11, 1.15], [-5.1, -3.3, 1.3, 4.7, 5.9, 6, 1.15], [3.4, 5.9, 8.72, -1.7, .7, 13, .95],
  [11.3, 13.3, .85, 2.7, 4.9, 7, .6], [-3.5, -2.8, .95, -4.4, .4, 9, .55], [-8.4, -6.4, 4.6, -.2, 1.8, 6, .5], [8.4, 10.6, .85, .9, 2.1, 5, .8]];
export const SURFACE = [['left', 5.3 * 6.6], ['mid', 6.6 * 8.1], ['right', 4.3 * 5], ['upper', 7.9 * 6.8]].reduce((s, x) => s + x[1], 0);
export const HOUSE_HEIGHT = 8.6;

let seed = 0;
const draw = (a, b, breadth, head = 0, dashed = 0) => LINES.push([a, b, breadth, head, dashed, (seed = (seed * 7 + 13) % 997) / 997]);

function facets(b, breadth, head, two) {
  const [x0, x1, y0, y1, z0, z1] = b, X = [x0, x1], Y = [y0, y1], Z = [z0, z1], o = two ? .22 : .06;
  for (const y of Y) {
    for (const z of Z) draw([x0 - o, y, z], [x1 + o, y, z], breadth, head);
    for (const x of X) draw([x, y, z0 - o], [x, y, z1 + o], breadth, head);
  }
  for (const x of X) for (const z of Z) draw([x, y0, z], [x, y1 + (two ? .16 : 0), z], breadth, head);
}
// box: bounds, kind, growth time t (0..0.78), the edge it opens from
function q(x0, x1, y0, y1, z0, z1, { kind = 'stone', t = .2, ln = 'base', side = 0, door = 0, pane: glass = false } = {}) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, plank = h < w * .5 && h < d * .5 && h < .7;
  const uq = plank ? (w >= d ? 0 : 2) : 1, lo = [x0, y0, z0], hi = [x1, y1, z1], o = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  o[uq] = side ? hi[uq] : lo[uq];
  (glass ? PANES : BOXES).push({ b: [x0, x1, y0, y1, z0, z1], kind: KIND[kind], t, uq, o, door });
  const head = y0 >= INNERMOST ? y0 : 0, m = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  if (ln === 'base') facets([x0, x1, y0, y1, z0, z1], .085, head, true);
  if (ln === 'delicate') facets([x0, x1, y0, y1, z0, z1], .036, head, false);
  if (ln === 'axis') {   // thin column: a single line
    if (h >= w && h >= d) draw([m[0], y0, m[2]], [m[0], y1, m[2]], .045, head);
    else if (w >= d) draw([x0, m[1], m[2]], [x1, m[1], m[2]], .045, head);
    else draw([m[0], m[1], z0], [m[0], m[1], z1], .045, head);
  }
}
// platform with holes: split into parts around the holes, its line is one outline
function platform(x0, x1, y0, y1, z0, z1, hole, t) {
  const xs = [...new Set([x0, x1, ...hole.flatMap((h) => [h.x0, h.x1])])].sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], b = xs[i + 1], T = hole.filter((h) => h.x0 < b - .01 && h.x1 > a + .01).sort((p, r) => p.z0 - r.z0);
    let z = z0; for (const h of T) { q(a, b, y0, y1, z, h.z0, { t, ln: '' }); z = h.z1; }
    q(a, b, y0, y1, z, z1, { t, ln: '' });
  }
  facets([x0, x1, y0, y1, z0, z1], .075, 0, true);
}

// ---------- platform, stairs, pools ----------
const P = FLOOR;
platform(-10.4, 11, 0, P, -5.8, 7, POOL, 0);
for (const h of POOL) { q(h.x0, h.x1, .02, .16, h.z0, h.z1, { t: .02, ln: '' }); facets([h.x0, h.x1, .16, P, h.z0, h.z1], .06, 0, false); facets([h.x0 - .28, h.x1 + .28, P, P + .02, h.z0 - .28, h.z1 + .28], .03, 0, false); }
for (let i = 0; i < 4; i++) q(-2.4, 2, 0, .2 * (i + 1), 7, 9 - .5 * i, { t: .03 * i, ln: 'delicate' });
q(-2.7, -2.4, 0, .8, 7, 9.1, { t: .05, ln: 'delicate' }); q(2, 2.3, 0, .8, 7, 9.1, { t: .05, ln: 'delicate' });

// ---------- low wing on the left ----------
q(-9.4, -8.95, P, 3.7, -3.4, 3.2, { t: .1 }); q(-8.95, -4.1, P, 3.7, -3.4, -3, { t: .12 });
q(-8.95, -7.3, P, 3.7, 2.75, 3.2, { t: .14 }); q(-9.65, -4.1, 3.7, 4.25, -3.65, 3.55, { t: .36 });
q(-8.7, -6.1, 4.25, 4.68, -.5, 2.1, { t: .5, ln: 'delicate' }); q(-8.55, -6.25, 4.6, 4.72, -.35, 1.95, { t: .52, ln: '', kind: 'soil' });
for (let i = 0; i <= 4; i++) q(-7.3 + i * .78, -7.22 + i * .78, P, 3.7, 2.86, 2.96, { kind: 'brass', t: .3, ln: 'axis' });
q(-7.3, -4.1, P, P + .08, 2.86, 2.96, { kind: 'brass', t: .3, ln: '' });
q(-7.25, -4.14, P, 3.7, 2.9, 2.93, { pane: true, t: .4, ln: '' });
q(-7.7, -5.4, 1.5, 1.58, -.7, .5, { kind: 'wood', t: .55, ln: 'delicate' }); q(-6.7, -6.4, P, 1.5, -.3, .1, { kind: 'brass', t: .5, ln: '' });
for (const x of [-7.4, -6.55, -5.7]) for (const z of [-1.3, .75]) { q(x - .22, x + .22, 1.2, 1.28, z - .02, z + .4, { kind: 'cloth', t: .6, ln: 'delicate' }); q(x - .22, x + .22, 1.28, 1.75, z < 0 ? z - .02 : z + .34, z < 0 ? z + .06 : z + .42, { kind: 'cloth', t: .62, ln: '' }); q(x - .18, x + .18, P, 1.2, z + .1, z + .28, { kind: 'brass', t: .6, ln: '' }); }

// ---------- middle part: a hall two floors high ----------
q(-4.1, -3.65, P, 7.1, -5.5, -.6, { t: .2 }); q(-4.1, -3.55, P, 7.1, 2.05, 2.65, { t: .22 });
q(2.5, 3.1, P, 8.55, -5.5, 2.75, { t: .24 }); q(-4.35, 2.5, 7.1, 7.7, -5.7, 2.95, { t: .5 });
q(-4.35, 2.5, 7.7, 7.86, 2.72, 2.95, { t: .56, ln: '' }); q(-4.35, -4.12, 7.7, 7.86, -5.7, 2.72, { t: .56, ln: '' });
for (const x of [-3.55, -1.58, 1.14, 2.42]) q(x, x + .08, P, 7.1, 2.3, 2.42, { kind: 'brass', t: .34, ln: 'axis' });
for (const x of [-2.56, -.22]) q(x, x + .05, 3.75, 7.1, 2.32, 2.4, { kind: 'brass', t: .36, ln: 'axis' });
for (const y of [3.7, 5.4, 7.0]) q(-3.55, 2.5, y, y + .08, 2.3, 2.42, { kind: 'brass', t: .38, ln: 'axis' });
q(-3.5, -1.55, P, 7, 2.34, 2.37, { pane: true, t: .42, ln: '' }); q(1.18, 2.46, P, 7, 2.34, 2.37, { pane: true, t: .42, ln: '' }); q(-1.55, 1.18, 3.75, 7, 2.34, 2.37, { pane: true, t: .44, ln: '' });
// upper left window: the sun comes in here
for (const z of [-.6, .3, 1.2]) q(-3.92, -3.84, P, 7.1, z, z + .08, { kind: 'brass', t: .34, ln: 'axis' });
for (const y of [4.3, 5.7]) q(-3.94, -3.84, y, y + .08, -.6, 2.05, { kind: 'brass', t: .38, ln: '' });
q(-3.9, -3.87, P, 7.1, -.6, 2.05, { pane: true, t: .44, ln: '' });
// door leaves: they slide to both sides
for (const e of [-1, 1]) {
  const a = e < 0 ? -1.5 : -.19, b = e < 0 ? -.21 : 1.1;
  q(a, b, P + .03, 3.68, 2.2, 2.23, { pane: true, t: .5, ln: '', door: e });
  for (const x of [a, b - .07]) q(x, x + .07, P + .02, 3.69, 2.17, 2.26, { kind: 'brass', t: .5, ln: 'axis', door: e });
  for (const y of [P + .02, 3.62]) q(a, b, y, y + .07, 2.17, 2.26, { kind: 'brass', t: .5, ln: '', door: e });
  const d = e < 0 ? -.34 : -.09; q(d, d + .035, 1.5, 2.6, 2.27, 2.31, { kind: 'brass', t: .55, ln: '', door: e });
}
// inside: the fireplace line, the stairs, the rug
q(-3.65, -2.6, P, P + .18, -4.8, 1, { t: .5, ln: '' }); q(-3.55, -2.72, P + .16, P + .2, -4.7, .9, { kind: 'soil', t: .54, ln: '' });
for (let i = 0; i < 11; i++) q(1.35, 2.5, 1.2 + i * .44, 1.36 + i * .44, -4.75 + i * .5, -4.2 + i * .5, { t: .56 + i * .012, ln: 'delicate', side: 1 });
for (let i = 0; i < 26; i++) q(2.36, 2.44, P, 7.1, -4.9 + i * .26, -4.8 + i * .26, { kind: 'brass', t: .5, ln: '' });
q(-.85, 2.3, P, P + .03, -4.3, .5, { kind: 'carpet', t: .6, ln: 'delicate' });
q(-3.6, 2.5, 6.98, 7.1, -5, 2.3, { t: .52, ln: '' });

// ---------- low wing on the right ----------
q(3.1, 7.4, P, 4.2, -4.6, -4.2, { t: .14 }); q(7.1, 7.4, P, 4.2, -4.2, -2.6, { t: .16, ln: 'delicate' });
for (let i = 0; i < 13; i++) q(3.2 + i * .17, 3.27 + i * .17, P, 4.2, .28, .4, { kind: 'brass', t: .3, ln: i % 3 ? '' : 'axis' });
for (const x of [5.4, 6.35, 7.3]) q(x, x + .08, P, 4.2, .28, .38, { kind: 'brass', t: .3, ln: 'axis' });
q(7.3, 7.38, P, 4.2, -2.6, -2.5, { kind: 'brass', t: .3, ln: 'axis' });
q(5.45, 7.32, P, 4.2, .32, .35, { pane: true, t: .4, ln: '' }); q(7.32, 7.35, P, 4.2, -2.5, .3, { pane: true, t: .4, ln: '' });

// ---------- second floor: the part that reaches out over the pool ----------
q(3.1, 11, 4.2, 4.75, -5, 1.95, { t: .42 }); q(3.1, 11, 7.5, 8.05, -5.1, 2.05, { t: .66 });
q(3.1, 11, 4.75, 7.5, -4.95, -4.5, { t: .54 }); q(3.1, 3.7, 4.75, 7.5, 1.1, 1.8, { t: .56, ln: 'delicate' });
for (const x of [3.7, 5.5, 7.3, 9.1, 10.78]) q(x, x + .09, 4.75, 7.5, 1.45, 1.57, { kind: 'brass', t: .58, ln: 'axis' });
for (const z of [-4.5, -2.55, -.55]) q(10.78, 10.88, 4.75, 7.5, z, z + .09, { kind: 'brass', t: .58, ln: 'axis' });
for (const y of [4.75, 7.42]) { q(3.7, 10.86, y, y + .08, 1.45, 1.57, { kind: 'brass', t: .58, ln: '' }); q(10.78, 10.88, y, y + .08, -4.5, 1.5, { kind: 'brass', t: .58, ln: '' }); }
q(3.75, 10.8, 4.8, 7.45, 1.5, 1.53, { pane: true, t: .62, ln: '' }); q(10.81, 10.84, 4.8, 7.45, -4.5, 1.45, { pane: true, t: .62, ln: '' });
q(3.1, 6.2, 8.05, 8.6, -2, 1, { t: .7, ln: 'delicate' }); q(3.25, 6.05, 8.58, 8.66, -1.85, .85, { kind: 'soil', t: .72, ln: '' });
q(6.4, 9.2, 5.1, 5.4, -2.6, -1.5, { kind: 'cloth', t: .66, ln: 'delicate' }); q(6.4, 9.2, 5.4, 5.95, -2.75, -2.4, { kind: 'cloth', t: .68, ln: '' });
q(6.9, 8.3, 4.75, 5.02, -.7, .2, { t: .68, ln: 'delicate' }); q(4.6, 5.1, 4.75, 5.5, -2.4, -1.9, { t: .66, ln: 'delicate' });

// ---------- flower beds ----------
q(-10.1, -6.2, P, 1.35, 4.5, 6.1, { t: .3, ln: 'delicate' }); q(-9.98, -6.32, 1.28, 1.38, 4.62, 5.98, { kind: 'soil', t: .34, ln: '' });
q(-5.3, -3.1, P, 1.35, 4.5, 6.1, { t: .32, ln: 'delicate' }); q(-5.18, -3.22, 1.28, 1.38, 4.62, 5.98, { kind: 'soil', t: .35, ln: '' });
q(11, 13.6, 0, .9, 2.4, 5.2, { t: .1, ln: 'delicate' }); q(11.12, 13.48, .84, .93, 2.52, 5.08, { kind: 'soil', t: .2, ln: '' });

// ---------- lines of the round window and of the ripples in the pool ----------
for (const z of [WINDOW.z0, WINDOW.z1]) for (let i = 0; i < 44; i++) {
  const f = (k) => { const a = -Math.PI * .28 + k / 44 * Math.PI * 1.56; return [WINDOW.x + Math.cos(a) * WINDOW.r, Math.max(P, WINDOW.y + Math.sin(a) * WINDOW.r), z]; };
  draw(f(i), f(i + 1), .06, 0);
}
facets([-4.1, 2.5, P, 7.1, -5.5, -5], .06, 0, false);
for (const [n, h] of POOL.entries()) {
  const count = n ? 5 : 12;
  for (let j = 0; j < count; j++) for (let i = 0; i < 22; i++) {
    const w = h.x1 - h.x0, f = (k) => { const x = k / 22; return [h.x0 + .15 + x * (w - .3), h.water, h.z0 + (j + .6) / count * (h.z1 - h.z0) + .11 * Math.sin(x * (n ? 8 : 25) + j * 1.9) * (.6 + .4 * Math.sin(j * 2.3 + x * 9))]; };
    draw(f(i), f(i + 1), .028, 0);
  }
}
