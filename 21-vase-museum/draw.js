// Tools of the floral pattern: leaf, twig, lotus and rose. One drawing is read in two ways: as paint (color) or as relief (height)
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';

export const TAU = Math.PI * 2;
export function canvas(w, h) {
  const k = document.createElement('canvas');
  k.width = Math.round(w);
  k.height = Math.round(h);
  return k;
}

// Paint sets: base, dark edge, light stroke, line of the background
export const PAINT = {
  cobalt: { base: '#1f35b4', dark: '#0b1674', light: '#5d7df0', contour: '#f3ead8' },
  turquoise: { base: '#0f8f9c', dark: '#07525f', light: '#58cfd0', contour: '#f3ead8' },
  ivory: { base: '#efe3cb', dark: '#b89f78', light: '#fffaf0', contour: '#8c744e' },
  golden: { base: '#d39a3a', dark: '#7c4d10', light: '#ffe09a', contour: '#3b2206' },
  copper: { base: '#c8713e', dark: '#6d2f13', light: '#ffb98a', contour: '#3a1608' },
  silver: { base: '#c9d2dc', dark: '#5d6b7c', light: '#ffffff', contour: '#28323e' },
  pomegranate: { base: '#b01c2e', dark: '#5e0813', light: '#f0606a', contour: '#f6e8d2' },
  walnut: { base: '#8a5327', dark: '#40210b', light: '#d99a5a', contour: '#2a1405' },
};

export class Pencil {
  // high: true draws every shape puffed up like a cushion
  constructor(c, { tall = false, seed = 5, strokes = 1 } = {}) {
    Object.assign(this, { c, tall, r: mulberry32(seed), strokes });
  }

  // leaf edges: bent along the axis (b), the width is close to a sine and the tip is sharp
  flank(x, y, a, L, w, b, k = 1, n = 16) {
    const ch = [], right = [], white = [];
    let px = x, py = y;
    for (let i = 0; i <= n; i++) {
      const t = i / n, q = a + b * t * t, e = w * k * Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .9) * (1 - .15 * t);
      ch.push([px + Math.sin(q) * e, py - Math.cos(q) * e]);
      right.push([px - Math.sin(q) * e, py + Math.cos(q) * e]);
      white.push([px, py, q]);
      px += Math.cos(q) * L / n;
      py += Math.sin(q) * L / n;
    }
    return { ch, right, white };
  }

  path(P, close = true) {
    const { c } = this;
    c.beginPath();
    P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (close) c.closePath();
  }

  leaf(x, y, a, L, w, b = 0, B = PAINT.cobalt, { vein = true, edge = 0 } = {}) {
    const { c, r } = this;
    if (this.tall) {
      for (const [k, h] of [[1, 120], [.78, 165], [.55, 205], [.3, 240]]) {
        const s = this.flank(x, y, a, L, w, b, k);
        this.path([...s.ch, ...s.right.reverse()]);
        c.fillStyle = `rgb(${h},${h},${h})`;
        c.fill();
      }
      return;
    }
    const m = c.getTransform(), px1 = .8 / Math.hypot(m.a, m.b);
    const s = this.flank(x, y, a, L, w, b), P = [...s.ch, ...[...s.right].reverse()], u = s.white[s.white.length - 1];
    this.path(P);
    if (edge) {
      c.strokeStyle = B.contour;
      c.lineWidth = edge * 2;
      c.lineJoin = 'round';
      c.stroke();
    }
    const g = c.createLinearGradient(x, y, u[0], u[1]);
    g.addColorStop(0, B.dark);
    g.addColorStop(.45, B.base);
    g.addColorStop(.85, B.base);
    g.addColorStop(1, B.dark);
    c.fillStyle = g;
    c.fill();
    c.save();
    c.clip();
    // brush marks: half-transparent strokes along the leaf
    const n = Math.round(7 * this.strokes);
    for (let i = 0; i < n; i++) {
      const o = (r() * 2 - 1) * .85, d = .35 + r() * .65;
      c.beginPath();
      s.white.forEach(([px, py, q], j) => {
        const e = w * o * Math.sin(Math.PI * Math.pow(j / 16, .72));
        const X = px + Math.sin(q) * e, Y = py - Math.cos(q) * e;
        if (j / 16 <= d) j ? c.lineTo(X, Y) : c.moveTo(X, Y);
      });
      c.strokeStyle = r() < .55 ? B.light : B.dark;
      c.globalAlpha = .1 + r() * .22;
      c.lineWidth = Math.max(px1, w * (.06 + r() * .16));
      c.stroke();
    }
    c.globalAlpha = .75;
    this.path(P);
    c.strokeStyle = B.dark;
    c.lineWidth = Math.max(px1, w * .16);
    c.stroke();
    c.restore();
    if (vein) {
      c.beginPath();
      s.white.slice(1, 13).forEach(([px, py], j) => (j ? c.lineTo(px, py) : c.moveTo(px, py)));
      c.strokeStyle = B.contour;
      c.globalAlpha = .8;
      c.lineWidth = Math.max(px1, w * .08);
      c.stroke();
      c.globalAlpha = 1;
    }
  }

  // twig: a smooth curve through the points, narrower towards the end
  twig(P, w0, w1 = w0 * .5, B = PAINT.cobalt) {
    const { c } = this, e = new THREE.CatmullRomCurve3(P.map(([x, y]) => new THREE.Vector3(x, y, 0)));
    const n = P.length * 12, S = e.getPoints(n);
    const draw = (k, r) => {
      const a = [], b = [];
      S.forEach((p, i) => {
        const q = S[Math.min(n, i + 1)], o = S[Math.max(0, i - 1)], L = Math.hypot(q.x - o.x, q.y - o.y) || 1, w = (w0 + (w1 - w0) * i / n) * k;
        a.push([p.x + (q.y - o.y) / L * w, p.y - (q.x - o.x) / L * w]);
        b.push([p.x - (q.y - o.y) / L * w, p.y + (q.x - o.x) / L * w]);
      });
      this.path([...a, ...b.reverse()]);
      c.fillStyle = r;
      c.fill();
    };
    if (this.tall) for (const [k, h] of [[1, 120], [.7, 175], [.4, 225]]) draw(k, `rgb(${h},${h},${h})`);
    else {
      draw(1, B.dark);
      draw(.6, B.base);
    }
    return (t) => {
      const p = e.getPoint(t), d = e.getTangent(t);
      return [p.x, p.y, Math.atan2(d.y, d.x)];
    };
  }

  // leaves on both sides along the twig
  leafy(P, w, n, L, B = PAINT.cobalt, { leaf = B, curve = .9, t0 = .12, t1 = .95, opened = .75, breadth = .26 } = {}) {
    const f = this.twig(P, w, w * .45, B);
    for (let i = 0; i < n; i++) {
      const [x, y, a] = f(t0 + (t1 - t0) * (n > 1 ? i / (n - 1) : 1)), y1 = i % 2 ? 1 : -1, k = 1 - .3 * i / n;
      this.leaf(x, y, a + y1 * opened, L * k, L * breadth * k, y1 * curve, leaf);
    }
    return f;
  }

  // lotus: petals opened like a fan, two curls below
  lotus(x, y, R, a = -Math.PI / 2, B = PAINT.cobalt, { innermost = null, wide = 1.35, n = 4 } = {}) {
    for (let q = n; q >= 1; q--) {
      const t = q / n, L = R * (1.02 - .34 * t);
      for (const s of [-1, 1]) this.leaf(x, y, a + s * wide * t, L, R * .19, -s * .55 * t, B, { edge: R * .022 });
    }
    this.leaf(x, y, a, R * 1.12, R * .22, 0, B, { edge: R * .022 });
    if (innermost) for (const s of [-1, 0, 1]) this.leaf(x, y, a + s * .42, R * (.6 - .1 * Math.abs(s)), R * .1, -s * .3, innermost, { edge: R * .018 });
    for (const s of [-1, 1]) this.leaf(x, y, a + s * 1.95, R * .5, R * .1, -s * 1.6, B, { vein: false });
  }

  // rose: n petals in a circle and a seed head in the middle
  rose(x, y, R, n = 8, B = PAINT.cobalt, innermost = PAINT.ivory, turn = 0) {
    const { c } = this;
    for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) this.leaf(x, y, turn + (i + q * .5) * TAU / n, R * (q ? .72 : 1), R * (q ? .16 : .24), .12, B, { edge: R * .02 });
    for (const [k, h, rg] of [[.2, 170, innermost.dark], [.15, 235, innermost.base]]) {
      c.beginPath();
      c.arc(x, y, R * k, 0, TAU);
      c.fillStyle = this.tall ? `rgb(${h},${h},${h})` : rg;
      c.fill();
    }
  }

  point(x, y, r, B) {
    const { c } = this;
    for (const [k, h, rg] of this.tall ? [[1, 130], [.7, 190], [.4, 235]] : [[1, 0, B.dark], [.72, 0, B.base]]) {
      c.beginPath();
      c.arc(x, y, r * k, 0, TAU);
      c.fillStyle = this.tall ? `rgb(${h},${h},${h})` : rg;
      c.fill();
    }
  }

  // twice about the axis x = 0: exact symmetry
  eye(f) {
    const { c } = this;
    for (const s of [1, -1]) {
      c.save();
      c.scale(s, 1);
      f(s);
      c.restore();
    }
  }
}

// runs the generator to the end and returns its result (when there is no time to wait)
export function finish(g) {
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}

export function tex(k, { color = true, repeat = null, exact = 8 } = {}) {
  const t = new THREE.CanvasTexture(k);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = exact;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

// a normal map from a height canvas (independent of the scale). strength: the rise in pixels when the height is 1
export function normalMap(k, power, repeat = false) {
  const w = k.width, h = k.height, S = k.getContext('2d').getImageData(0, 0, w, h).data, o = canvas(w, h), c = o.getContext('2d'), I = c.createImageData(w, h), D = I.data, m = power * .5 / 255;
  for (let y = 0, i = 0; y < h; y++) {
    const u = (y ? y - 1 : repeat ? h - 1 : 0) * w, p = (y < h - 1 ? y + 1 : repeat ? 0 : h - 1) * w, q = y * w;
    for (let x = 0; x < w; x++, i += 4) {
      const a = x ? x - 1 : repeat ? w - 1 : 0, b = x < w - 1 ? x + 1 : repeat ? 0 : w - 1;
      const dx = (S[(q + a) * 4] - S[(q + b) * 4]) * m, dy = (S[(p + x) * 4] - S[(u + x) * 4]) * m, L = 127.5 / Math.sqrt(dx * dx + dy * dy + 1);
      D[i] = dx * L + 127.5;
      D[i + 1] = dy * L + 127.5;
      D[i + 2] = L + 127.5;
      D[i + 3] = 255;
    }
  }
  c.putImageData(I, 0, 0);
  return tex(o, { color: false, ...(repeat ? { repeat: [1, 1] } : {}) });
}

// cracks of the glaze: a repeating voronoi. R: closeness to a crack, G: tone of the piece
let crackle = null;
export function crackleTex(N = 512, K = 13) {
  if (crackle) return crackle;
  const r = mulberry32(77), P = Array.from({ length: K * K }, () => [r(), r(), r()]), D = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * K, v = y / N * K, i = Math.floor(u), j = Math.floor(v);
    let a = 9, b = 9, g = 0;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) {
      const s = P[(j + q + K) % K * K + (i + p + K) % K], d = Math.hypot(i + p + s[0] - u, j + q + s[1] - v);
      if (d < a) {
        b = a;
        a = d;
        g = s[2];
      } else if (d < b) b = d;
    }
    const o = (y * N + x) * 4;
    D[o] = Math.max(0, 1 - (b - a) / .09) * 255;
    D[o + 1] = g * 255;
    D[o + 3] = 255;
  }
  crackle = new THREE.DataTexture(D, N, N);
  Object.assign(crackle, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  return crackle;
}
