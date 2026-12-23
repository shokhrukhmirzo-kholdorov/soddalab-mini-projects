// Large drawings: the vase, the portal, a piece of the dome, the floor rosette, the oculus, the courtyard tiles, a petal
import { Pencil, PAINT as B, canvas, TAU } from './draw.js';
import { mulberry32 } from '../shared/utils.js';

// a curved arch: half width w, springing at ys, top at ys + rise; center shift c
export const archC = (w, rise) => (rise * rise - w * w) / (2 * w);
export function archPoint(w, ys, rise, y0 = 0, n = 14) {
  const c = archC(w, rise), R = w + c, a1 = Math.atan2(rise, c), P = [[-w, y0]];
  for (let i = 0; i <= n; i++) {
    const a = a1 * i / n;
    P.push([-(Math.cos(a) * R - c), ys + Math.sin(a) * R]);
  }
  for (let i = n - 1; i >= 0; i--) {
    const a = a1 * i / n;
    P.push([Math.cos(a) * R - c, ys + Math.sin(a) * R]);
  }
  P.push([w, y0]);
  return P;
}
const blotch = (c, w, h, n, colors, r, layer = 60, a = .07) => {
  for (let i = 0; i < n; i++) {
    c.globalAlpha = a * r();
    c.fillStyle = colors[Math.floor(r() * colors.length)];
    c.beginPath();
    c.ellipse((r() - .5) * w * 1.1, r() * h, layer * (.3 + r()), layer * (.2 + r() * .6), r() * 3, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
};

// ---------- vase: half of the circle, repeated twice. 1 unit = 1 m, height 1.5 ----------
export function drawVase(N) {
  const k = canvas(N, N), c = k.getContext('2d'), S = N / 1.5708, r = mulberry32(4);
  c.fillStyle = '#f2e9d8';
  c.fillRect(0, 0, N, N);
  c.translate(N / 2, N);
  c.save();
  c.translate(0, -N);
  blotch(c, N, N, 120, ['#d9c8a4', '#ffffff', '#e6d8bd'], r, N * .05, .22);
  c.restore();
  const Y = N / S / 1.5, q = new Pencil(c, { seed: 9, strokes: 1.5 });        // y in meters -> drawing units
  c.scale(S, S);
  const y = (m) => -m * Y;
  const yo = (m, h, color) => {
    c.fillStyle = color;
    c.fillRect(-.8, y(m) - h, 1.6, h);
  };
  // the lower band and the leaves that grow from it
  yo(.05, .012, '#16268e');
  yo(.075, .006, '#16268e');
  for (let i = -4; i < 4; i++) {
    const x = (i + .5) * .19635;
    q.leaf(x, y(.1), -Math.PI / 2, .23, .052, 0, i % 2 ? B.turquoise : B.cobalt, { edge: .004 });
    for (const s of [-1, 1]) q.leaf(x, y(.1), -Math.PI / 2 + s * .55, .15, .028, -s * .5, i % 2 ? B.cobalt : B.turquoise, { edge: .004 });
  }
  // the large rose at the edge of the waist: the seam runs through it
  for (const s of [-1, 1]) {
    q.lotus(s * .7854, y(.79), .2, -Math.PI / 2, B.cobalt, { innermost: B.turquoise });
    q.twig([[s * .7854, y(.36)], [s * .7854, y(.6)], [s * .7854, y(.78)]], .008, .006);
    q.leaf(s * .7854, y(.62), -Math.PI / 2 - s * .75, .17, .04, s * .8, B.cobalt);
  }
  q.eye(() => {
    q.leafy([[.005, y(.36)], [.12, y(.45)], [.27, y(.50)], [.36, y(.62)], [.29, y(.72)], [.22, y(.66)]], .009, 6, .12, B.cobalt, { breadth: .3 });
    q.leafy([[.02, y(.56)], [.18, y(.68)], [.36, y(.80)], [.47, y(.96)], [.42, y(1.1)], [.31, y(1.12)], [.27, y(1.04)]], .009, 8, .13, B.cobalt, { breadth: .3 });
    q.leafy([[.36, y(.8)], [.50, y(.72)], [.58, y(.58)], [.52, y(.46)], [.44, y(.5)]], .008, 5, .1, B.cobalt, { leaf: B.turquoise });
    q.leafy([[.47, y(.96)], [.6, y(1.0)], [.70, y(1.09)], [.64, y(1.17)]], .007, 4, .08, B.cobalt);
    q.rose(.265, y(.66), .066, 7, B.cobalt, B.turquoise);
    q.lotus(.30, y(1.0), .11, -1.9, B.cobalt, { innermost: B.turquoise });
    q.rose(.505, y(.485), .06, 7, B.cobalt, B.turquoise);
    q.leaf(.05, y(.5), -.95, .17, .036, -.7, B.turquoise);
  });
  q.twig([[0, y(.34)], [0, y(.55)], [0, y(.84)]], .010, .007);
  q.lotus(0, y(.8), .27, -Math.PI / 2, B.cobalt, { innermost: B.turquoise, wide: 1.5, n: 4 });
  // shoulder band and neck leaves
  yo(1.205, .007, '#16268e');
  yo(1.225, .013, '#16268e');
  for (let i = -5; i < 5; i++) {
    const x = (i + .5) * .15708;
    q.leaf(x, y(1.245), -Math.PI / 2, .13, .034, 0, i % 2 ? B.turquoise : B.cobalt, { edge: .004 });
    q.leaf(x + .0785, y(1.245), -Math.PI / 2, .07, .018, 0, B.cobalt, { edge: .003 });
  }
  yo(1.42, .008, '#16268e');
  yo(1.455, .05, '#1c2f9f');
  return k;
}

// ---------- portal: width .56, height .8; the inner arch holds the door leaves ----------
export const PT = { W: .28, YS: .5, RISE: .3, H: .8, w: .135, y0: .03, ys: .3, rise: .17 };
const arcPath = (c, w, ys, rise, y0) => {
  c.beginPath();
  archPoint(w, ys, rise, y0, 20).forEach(([x, y], i) => (i ? c.lineTo(x, -y) : c.moveTo(x, -y)));
};
export function* drawPortal(b, N, tall) {
  const k = canvas(N * .7, N), c = k.getContext('2d', { willReadFrequently: tall }), S = N / PT.H, r = mulberry32(21), q = new Pencil(c, { tall, seed: 31, strokes: 1.2 });
  c.fillStyle = tall ? '#404040' : b.ground;
  c.fillRect(0, 0, k.width, N);
  c.translate(k.width / 2, N);
  c.scale(S, S);
  if (!tall) {
    c.save();
    c.translate(0, -.8);
    blotch(c, .56, .8, 160, ['#000000', '#ffffff', b.tone.base], r, .035, .13);
    c.restore();
    // the upper corners take the accent color
    c.save();
    arcPath(c, .245, .49, .275, .45);
    c.lineTo(.17, -.45);
    c.quadraticCurveTo(.15, -.56, 0, -.665);
    c.quadraticCurveTo(-.15, -.56, -.17, -.45);
    c.closePath();
    c.fillStyle = b.tone.base;
    c.fill();
    c.restore();
  }
  yield;
  const R = b.relief;
  // side twigs: wave upwards, with a leaf and a bud at every bend
  q.eye(() => {
    q.leafy([[.19, -.03], [.235, -.09], [.165, -.17], [.235, -.26], [.17, -.35], [.225, -.43], [.18, -.50]], .0075, 13, .062, R, { breadth: .3, curve: 1.3, opened: .8 });
    for (const [x, y, a] of [[.222, -.135, -.5], [.172, -.225, -2.5], [.225, -.31, -.6], [.175, -.405, -2.6]]) q.lotus(x, y, .028, a, b.tone === B.turquoise ? B.turquoise : b.tone, { n: 2 });
    q.leafy([[.18, -.50], [.155, -.565], [.085, -.60], [.05, -.565], [.075, -.535]], .0075, 7, .055, R, { breadth: .3, curve: 1.4 });
    q.leafy([[.155, -.565], [.19, -.60], [.16, -.66], [.10, -.69], [.06, -.735]], .006, 6, .046, R, { breadth: .3 });
    q.point(.075, -.535, .009, R);
  });
  q.lotus(0, -.575, .078, -Math.PI / 2, R, { innermost: b.tone, wide: 1.45, n: 4 });
  q.leaf(0, -.68, -Math.PI / 2, .07, .015, 0, R);
  yield;
  // door leaves
  c.save();
  arcPath(c, PT.w + .002, PT.ys, PT.rise + .003, 0);
  c.closePath();
  c.clip();
  c.fillStyle = tall ? '#505050' : b.door;
  c.fillRect(-.2, -.5, .4, .5);
  if (!tall) {
    c.save();
    c.translate(0, -.5);
    blotch(c, .3, .5, 90, ['#000000', '#ffffff'], r, .03, .12);
    c.restore();
  }
  // girih lattice
  c.lineWidth = .0022;
  c.strokeStyle = tall ? '#a0a0a0' : b.decoration.base;
  c.globalAlpha = tall ? 1 : .55;
  for (let j = 0; j < 13; j++) for (let i = -4; i <= 4; i++) {
    const x = i * .034, y = -.05 - j * .034;
    c.beginPath();
    for (let e = 0; e <= 8; e++) {
      const a = e * TAU / 8 + TAU / 16;
      c.lineTo(x + Math.cos(a) * .0184, y + Math.sin(a) * .0184);
    }
    c.stroke();
    c.beginPath();
    c.rect(x + .0125, y + .0125, .009, .009);
    c.stroke();
  }
  c.globalAlpha = 1;
  yield;
  // a tree-like floral pattern, split down the middle
  q.eye(() => {
    q.leafy([[.004, -.05], [.03, -.10], [.095, -.13], [.10, -.19], [.055, -.20], [.05, -.165]], .005, 6, .044, b.decoration, { breadth: .32 });
    q.leafy([[.004, -.17], [.03, -.23], [.09, -.26], [.095, -.315], [.055, -.325], [.05, -.295]], .005, 6, .04, b.decoration, { breadth: .32 });
    q.leaf(.006, -.33, -1.2, .07, .014, -.5, b.decoration);
    c.fillStyle = tall ? '#d0d0d0' : b.decoration.base;
    c.fillRect(0, -.5, .0028, .5);                // edge of the middle board
  });
  q.lotus(0, -.225, .05, -Math.PI / 2, b.decoration, { innermost: b.tone });
  q.lotus(0, -.36, .052, -Math.PI / 2, b.decoration, { innermost: b.tone });
  c.restore();
  yield;
  // frame of the arch and the outer rope border
  const wrapBand = (w, ys, rise, y0, L, h) => {
    arcPath(c, w, ys, rise, y0);
    for (const [m, g, rg] of [[1, .55, R.dark], [.72, .82, R.base], [.34, 1, R.light]]) {
      c.lineWidth = L * m;
      c.strokeStyle = tall ? `rgb(${h * g},${h * g},${h * g})` : rg;
      c.stroke();
    }
  };
  wrapBand(PT.w + .012, PT.ys, PT.rise + .017, -.02, .022, 240);
  wrapBand(PT.w + .0275, PT.ys, PT.rise + .039, -.02, .011, 195);
  wrapBand(.246, .49, .278, -.02, .008, 210);
  wrapBand(.266, .497, .288, -.02, .024, 250);
  c.fillStyle = tall ? '#e8e8e8' : R.base;
  c.fillRect(-.28, -.0325, .56, .036);
  const P = archPoint(.266, .497, .288, .01, 40);
  let under = 0;
  c.lineWidth = .0026;
  c.strokeStyle = tall ? '#707070' : R.dark;
  for (let i = 1; i < P.length; i++) {        // twist of the rope
    const [a, b1] = [P[i - 1], P[i]], L = Math.hypot(b1[0] - a[0], b1[1] - a[1]), ux = (b1[0] - a[0]) / L, house = (b1[1] - a[1]) / L;
    for (; under < L; under += .011) {
      const x = a[0] + ux * under, y = a[1] + house * under;
      c.beginPath();
      c.moveTo(x - house * .010 - ux * .004, -(y + ux * .010 - house * .004));
      c.lineTo(x + house * .010 + ux * .004, -(y - ux * .010 + house * .004));
      c.stroke();
    }
    under -= L;
  }
  return k;
}

// ---------- piece of the dome: its edges are ribs ----------
export function drawDome(W, H) {
  const k = canvas(W, H), c = k.getContext('2d'), r = mulberry32(8), q = new Pencil(c, { seed: 3 });
  c.fillStyle = '#e9e6e0';
  c.fillRect(0, 0, W, H);
  c.translate(W / 2, 0);
  blotch(c, W, H, 90, ['#b9c4d8', '#ffffff', '#d8d2c4'], r, W * .14, .3);
  c.translate(0, H);
  c.scale(W, W);
  const Y = H / W;
  q.twig([[0, 0], [.03, -Y * .25], [-.03, -Y * .55], [0, -Y * .94]], .012, .005);
  q.eye(() => {
    for (let i = 0; i < 6; i++) {
      const y = -Y * (.03 + i * .15), s = 1 - i * .075;
      q.leafy([[0, y], [.13 * s, y - .06], [.30 * s, y - .12], [.36 * s, y - .28], [.25 * s, y - .37], [.17 * s, y - .29]], .008, 7, .15 * s, B.cobalt, { breadth: .3, leaf: B.cobalt });
      q.rose(.19 * s, y - .27, .062 * s, 6, B.cobalt, B.ivory);
      q.leaf(.34 * s, y - .2, -.6, .12 * s, .03, .8, B.turquoise);
    }
    c.fillStyle = '#2a3fae';
    c.fillRect(.455, -Y, .012, Y);
    c.fillStyle = '#8fb2d8';
    c.fillRect(.474, -Y, .03, Y);
  });
  for (let i = 0; i < 5; i++) q.lotus(0, -Y * (.17 + i * .165), .15 - i * .015, -Math.PI / 2, B.cobalt, { innermost: B.turquoise });
  return k;
}

// ---------- floor rosette and the glass of the oculus ----------
export function drawRosette(N, pane = false) {
  const k = canvas(N, N), c = k.getContext('2d'), q = new Pencil(c, { seed: 14 });
  c.translate(N / 2, N / 2);
  c.scale(N / 2, N / 2);
  c.beginPath();
  c.arc(0, 0, 1, 0, TAU);
  c.fillStyle = pane ? '#dff1ff' : '#d9d5cb';
  c.fill();
  const resolve = (R, w, rg) => {
    c.beginPath();
    c.arc(0, 0, R, 0, TAU);
    c.lineWidth = w;
    c.strokeStyle = rg;
    c.stroke();
  };
  resolve(.965, .05, '#1d33a8');
  resolve(.915, .012, '#2f8fa0');
  resolve(.66, .012, '#1d33a8');
  const n = pane ? 8 : 12;
  for (let i = 0; i < n; i++) {
    c.save();
    c.rotate(i * TAU / n);
    q.leafy([[.24, 0], [.38, .09], [.55, .06], [.64, -.04], [.56, -.1]], .010, 5, .13, B.cobalt, { breadth: .32 });
    q.lotus(.67, 0, .19, 0, B.cobalt, { innermost: B.turquoise });
    c.rotate(TAU / n / 2);
    q.leaf(.68, 0, 0, .2, .05, 0, B.cobalt);
    q.leaf(.68, 0, .8, .14, .03, -.6, B.turquoise);
    q.leaf(.68, 0, -.8, .14, .03, .6, B.turquoise);
    c.restore();
  }
  q.rose(0, 0, .27, 12, B.cobalt, B.ivory);
  resolve(.29, .012, '#1d33a8');
  return k;
}

// ---------- courtyard tiles: a repeating band ----------
export function drawMosaic(W, H) {
  const k = canvas(W, H), c = k.getContext('2d'), q = new Pencil(c, { seed: 40 }), r = mulberry32(3);
  c.fillStyle = '#1c2f86';
  c.fillRect(0, 0, W, H);
  c.translate(W / 2, 0);
  blotch(c, W, H, 60, ['#0c1656', '#3a56c8'], r, H * .2, .35);
  c.translate(0, H / 2);
  c.scale(H, H);
  const L = W / H / 2;
  for (const s of [-1, 1]) {
    c.fillStyle = '#2aa0a8';
    c.fillRect(-L, s * .46 - .035, 2 * L, .07);
    c.fillStyle = '#e9ddc2';
    c.fillRect(-L, s * .405 - .008, 2 * L, .016);
  }
  const n = 3;
  for (let i = -n; i <= n; i++) {
    const x = i * L * 2 / n;
    q.eye((s) => {
      if (s < 0) return;
      q.leafy([[x, .02], [x + L / n * .5, -.24], [x + L / n, 0], [x + L / n * 1.5, .24], [x + L / n * 2, .02]], .014, 9, .17, B.ivory, { breadth: .28 });
    });
    q.lotus(x, .1, .24, -Math.PI / 2, B.ivory, { innermost: B.turquoise });
    q.rose(x + L / n, 0, .13, 8, B.turquoise, B.ivory);
  }
  return k;
}

// ---------- shoulder of the portal: one floral pattern above the arch. 1 unit = 1 m, x from 0 to both sides, bottom at y = 4.2 ----------
export function drawShoulder(N) {
  const k = canvas(N, N * 7.2 / 7.44), c = k.getContext('2d'), S = N / 7.44, q = new Pencil(c, { seed: 61, strokes: 1.2 }), r = mulberry32(17);
  c.fillStyle = '#1c2f86';
  c.fillRect(0, 0, N, N);
  c.translate(N / 2, 0);
  blotch(c, N, N, 90, ['#0c1656', '#3a56c8'], r, N * .06, .3);
  c.scale(S, S);
  const y = (m) => 11.4 - m;
  for (const [o, w, rg] of [[.13, .16, '#2aa0a8'], [.25, .05, '#e9ddc2']]) {
    c.strokeStyle = rg;
    c.lineWidth = w;
    c.strokeRect(-3.72 + o, o, 7.44 - 2 * o, 9);
  }
  q.eye(() => {
    // the main twig climbs from below to the lotus above the peak; curls branch off it
    q.leafy([[3.36, y(5.0)], [3.30, y(6.4)], [3.12, y(7.6)], [2.55, y(8.7)], [1.75, y(9.5)], [.85, y(9.75)]], .05, 13, .50, B.ivory, { breadth: .28 });
    q.leafy([[2.95, y(8.0)], [3.22, y(8.9)], [3.18, y(10.0)], [2.62, y(10.72)], [1.95, y(10.45)], [2.02, y(9.88)], [2.48, y(9.86)]], .045, 11, .44, B.ivory, { breadth: .28, leaf: B.turquoise });
    q.leafy([[1.75, y(9.5)], [1.25, y(10.1)], [1.35, y(10.8)], [.80, y(10.92)], [.55, y(10.6)]], .04, 7, .36, B.ivory, { breadth: .28 });
    q.rose(2.52, y(10.08), .34, 8, B.ivory, B.turquoise);
    q.lotus(3.14, y(7.2), .36, -1.9, B.ivory, { innermost: B.turquoise });
    q.lotus(1.62, y(9.62), .36, -1.2, B.ivory, { innermost: B.turquoise });
    q.rose(3.33, y(5.9), .15, 7, B.turquoise, B.ivory);
  });
  q.lotus(0, y(9.55), .92, -Math.PI / 2, B.ivory, { innermost: B.turquoise, wide: 1.5 });
  return k;
}

// ---------- petal: u = width, v = length. The strokes go from the base to the tip ----------
export function* drawPetal(g, W, H) {
  const k = canvas(W, H), c = k.getContext('2d'), r = mulberry32(66);
  c.fillStyle = g.background;
  c.fillRect(0, 0, W, H);
  c.translate(W / 2, H);
  c.scale(W, H);
  const stroke = (n, breadth, colors, a, uz) => {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = (r() * 2 - 1), y0 = r() * .35, L = uz * (.35 + r() * .65), t = y0 + L;
      c.beginPath();
      c.moveTo(x * breadth * .35, -y0);
      c.bezierCurveTo(x * breadth * .75, -(y0 + L * .35), x * breadth * (.95 + r() * .1), -(y0 + L * .7), x * breadth * (.82 - .4 * t), -t);
      c.strokeStyle = colors[Math.floor(r() * colors.length)];
      c.globalAlpha = a * (.4 + r() * .6);
      c.lineWidth = .004 + r() * .024;
      c.stroke();
    }
    c.globalAlpha = 1;
  };
  // main paint: the background stays open at the edge
  for (const [w, a] of [[.46, .6], [.43, .7], [.30, .5]]) {
    c.globalAlpha = a;
    c.beginPath();
    c.moveTo(-.03, 0);
    c.bezierCurveTo(-w * 1.05, -.22, -w * 1.15, -.62, -.02, -.60 - w * .72);
    c.bezierCurveTo(w * 1.15, -.62, w * 1.05, -.22, .03, 0);
    c.fillStyle = w > .35 ? g.base : g.dark;
    if (w < .31) c.globalAlpha = .25;
    c.fill();
  }
  c.globalAlpha = 1;
  stroke(170, .40, [g.base, g.base, g.dark], .55, .62);
  yield;
  stroke(260, .40, [g.base, g.dark], .5, .5);
  yield;
  stroke(120, .34, [g.light, g.base], .3, .66);
  stroke(70, .50, [g.base], .3, .8);
  stroke(60, .2, [g.dark], .4, .42);
  // middle vein
  c.strokeStyle = g.dark;
  c.globalAlpha = .55;
  c.lineWidth = .012;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, -.8);
  c.stroke();
  c.globalAlpha = 1;
  return k;
}
