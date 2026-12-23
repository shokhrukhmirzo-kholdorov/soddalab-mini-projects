// Camera: every view is given by target, turn, tilt and distance; the way between them is a smooth orbit
import * as THREE from 'three';
import { lerp, ease, keys } from '../shared/utils.js';
import { LAND } from './planet.js';
import { D, TOTAL } from './state.js';
import { SEATS } from './seats.js';
import { TOTAL_SEAT, COLUMN } from './data.js';
import { EK } from './screen.js';

export const SLOW = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const PR = new THREE.Vector3(-.1, 11.8, 15.2);          // place of the projector
const og = (a, b, k) => ({ n: a.n.clone().lerp(b.n, k), y: lerp(a.y, b.y, k), p: lerp(a.p, b.p, k), d: Math.exp(lerp(Math.log(a.d), Math.log(b.d), k)), e: lerp(a.e, b.e, k), z: lerp(a.z, b.z, k) });
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Hall view: the tilt and distance at which the screen and all 48 armchairs fit into the space (px) the panel leaves free. The armchairs are as large as possible and the rows do not hide each other
const ZN = V(0, 1, 3.4), EDGE = [-1, 1].flatMap((t) => [[t * EK.w, EK.y + EK.h, EK.z], [t * EK.w, EK.y - EK.h, EK.z]]), CHAIR_POINTS = SEATS.slice(0, TOTAL_SEAT).flatMap((j) => [[j.x - .33, j.y, j.z - .3], [j.x + .33, j.y, j.z + .3], [j.x - .33, j.y + 1.14, j.z], [j.x + .33, j.y + 1.14, j.z]]);
export function hallFrameOf(px, { x0, x1, y0, y1 }) {
  const W = x1 - x0, h = y1 - y0; let most = null;
  for (let p = .40; p < 1.0; p += .02) {
    const build = (d) => {
      const cy = ZN.y + d * Math.sin(p), cz = ZN.z + d * Math.cos(p); let q = p, a, b, en, s, c; const pt = ([x, y, z]) => { const m = (cz - z) * c + (cy - y) * s; return [x / m, ((cy - y) * c - (cz - z) * s) / m, m]; };
      for (let i = 0; i < 3; i++) { if (i) q += (Math.atan(a) + Math.atan(b)) / 2; s = Math.sin(q); c = Math.cos(q); a = 9; b = -9; en = 0; for (const n of [...EDGE, ...CHAIR_POINTS]) { const [u, v] = pt(n); a = Math.min(a, v); b = Math.max(b, v); en = Math.max(en, Math.abs(u)); } }
      return { q, a, b, en, pt };
    };
    let k = 7, u = 80; for (let i = 0; i < 16; i++) { const d = (k + u) / 2, r = build(d); if ((r.b - r.a) * px > h || r.en * 2 * px > W) k = d; else u = d; }
    const r = build(u), head = (i) => { const j = SEATS[i]; return r.pt([j.x, j.y + 1, j.z]); }, o = head(3), o2 = head(3 + COLUMN), rating = Math.min((o2[1] - o[1]) * 1.4, .66 / o[2]);
    if (!most || rating > most.rating) { const my = y0 + (h - (r.b - r.a) * px) / 2 - r.a * px; most = { rating, p: -p, d: u, e: p - r.q, mx: (x0 + x1) / 2, my, between: my + (r.pt(EDGE[1])[1] + r.pt([0, 1.14, SEATS[3].z])[1]) / 2 * px }; }
  }
  return most;   // gap: the middle of the space between the screen and the first row
}

// n: target, y: turn (0 = looking to -z), p: orbit tilt (positive: from below), d: distance, e: extra tilt, z: zoom
export function cameraTally(v, a, upright, wave) {
  const { house, flyers, quantity, arc, eye } = a, en = Math.max(1, quantity);
  const A = { n: V(PR.x, PR.y + (upright ? .22 : .16), PR.z - (upright ? .75 : 1.15)), y: 1.92, p: -.03, d: upright ? 9.4 : 6.6, e: 0, z: 1 };
  const A2 = { ...A, y: 1.80, d: A.d * .93, n: A.n.clone().add(V(0, 0, -.25)) };
  const Z1 = { n: ZN, y: 0, p: a.hall.p, d: a.hall.d, e: a.hall.e, z: 1 }, B2 = a.plan > 0 ? og(Z1, { n: V(0, 1.9, -4.6), y: .02, p: -.214, d: 24.3, e: .03, z: 1 }, a.plan) : Z1, Bk = { ...B2, d: B2.d * 1.08 };
  const C = { n: house.clone().add(V(0, .80, 0)), y: Math.PI + arc, p: -.24, d: (upright ? 3.5 : 2.55) * (upright ? keys(en, [[1, 1.12], [2, 1.25], [3, 1.8], [4, 1.9]]) : .72 + .14 * en) * a.width, e: 0, z: 1 }, C2 = { ...C, d: C.d * .93, y: C.y - .10 };
  const F1 = { n: flyers.clone().add(V(.1, .75, 0)), y: .55, p: -.10, d: upright ? 5.4 : 4.2, e: 0, z: 1 }, Dk = { n: flyers.clone().add(V(upright ? .25 : .95, upright ? 1.2 : 1.15, 0)), y: .10, p: .02, d: (upright ? 5.9 : 5.3) + (en - 2) * .5, e: upright ? .02 : .03, z: upright ? .95 : 1 };
  const E = { n: eye.clone().add(V(0, 0, -.4)), y: 0, p: 0, d: .4, e: -.075, z: upright ? .80 : .72 };
  const F = { n: V(LAND.x, flyers.y + .72, flyers.z), y: .0, p: -.075, d: (upright ? 5.6 : 4.3) * (.70 + .15 * en), e: upright ? .10 : .115, z: 1 }, F2 = { ...F, d: F.d * 1.06, y: -.05 };
  const G = { ...F2, y: .5, p: -.05, e: 1.22 }, Gb = { ...A, n: A.n.clone(), y: .5, p: -.05, e: 1.22 };
  let k;
  if (v < 3.5) k = og(A, A2, ease(.1, 3.7, v)); else if (v < 6.2) k = og(og(A, A2, 1), Bk, ease(3.5, 6.2, v)); else if (v < D.pair) k = og(Bk, B2, ease(6.2, D.pair, v));
  else if (v < 12.6) k = og(B2, C, ease(D.pair, 12.6, v)); else if (v < D.takeSeats) k = og(C, C2, ease(12.6, D.takeSeats, v));
  else if (v < 16.8) k = og(C2, F1, ease(D.takeSeats, 16.8, v)); else if (v < D.confirm) k = og(F1, Dk, ease(16.8, 18.9, v));
  else if (v < 26.2) k = og(Dk, E, ease(20.7, 22.5, v)); else if (v < 34.2) k = og(og(E, F, ease(26.2, 29.3, v)), F2, ease(29.3, 34.2, v));
  else if (v < 36.2) k = og(F2, G, ease(34.2, 36.2, v)); else k = og(Gb, A, ease(36.2, TOTAL - .2, v));
  const quiet = SLOW ? .15 : 1; k.y += wave(1) * .025 * quiet; k.p += wave(2, 1) * .010 * quiet; return k;
}
const f = new THREE.Vector3(), qa = new THREE.Vector3();
export function putCamera(camera, k) {
  f.set(-Math.sin(k.y) * Math.cos(k.p), Math.sin(k.p), -Math.cos(k.y) * Math.cos(k.p)); camera.position.copy(k.n).addScaledVector(f, -k.d);
  const p = Math.min(1.45, k.p + k.e); qa.set(-Math.sin(k.y) * Math.cos(p), Math.sin(p), -Math.cos(k.y) * Math.cos(p)).add(camera.position); camera.up.set(0, 1, 0); camera.lookAt(qa);
}
