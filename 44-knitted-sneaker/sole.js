// Sole: sculpted foam, an inner lattice, an insole and pieces of rubber
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { curve, clip, roundOff, lattice, assemble, colorize } from './curve.js';
import { sink, wideT, core, X0, X1 } from './upper.js';

const S0 = -1.505, S1 = 1.53;
const lipOf = curve([[-1.5, .425], [-1.3, .385], [-.95, .325], [-.5, .315], [-.1, .36], [.3, .455], [.7, .59], [1.0, .66], [1.3, .70], [1.53, .66]]);
const underside = curve([[-1.5, .235], [-1.25, .095], [-.95, .02], [-.6, 0], [-.15, .04], [.25, .105], [.6, .06], [.95, 0], [1.25, .04], [1.56, .215]]);
const add = curve([[-1.5, .06], [-.9, .05], [-.2, .05], [.3, .07], [.8, .115], [1.2, .125], [1.56, .12]]);
const bottomOf = curve([[-1.42, .06], [-.7, .085], [.2, .13], [1.33, .20]]);
const raw = (x, side) => wideT(clip(x, -1.08, .9), side);
export const wideS = (x, side) => (raw(x, side) + add(x)) * roundOff(x - S0, .58, 2.5, .5) * roundOff(S1 - x, .56, 2.4, .5);
export const underY = underside, bottomY = (x) => sink(x) - bottomOf(x);

// flowing grooves in the side wall: [x start, x end, h start, h end, half width, depth]. h: 0 top, 1 bottom
const GROOVE = [[-1.32, -.42, .52, .42, .17, .020], [-.92, .34, .80, .30, .20, .062], [-.34, .98, .86, .32, .23, .108],
  [.36, 1.54, .84, .38, .25, .140], [.74, 1.55, .36, .16, .10, .05]];
function groove(x, h) {
  let g = 0;
  for (const [a, b, ha, hb, w, d] of GROOVE) {
    const u = (x - a) / (b - a); if (u <= 0 || u >= 1) continue;
    const s = Math.sin(Math.PI * u), hc = lerp(ha, hb, ease(0, 1, u)) + .05 * Math.sin(u * 6.28), f = (h - hc) / (w * s ** .75);
    if (f <= -1 || f >= 1) continue;
    const q = f < 0 ? 1 - (-f) ** 2.6 : (1 - f) ** 1.25 * (1 + f * .9);   // the upper edge is sharp, the lower one soft
    g = Math.max(g, d * s ** .6 * clip(q));
  }
  return g;
}

export function foamGeo(quality = 1) {
  const NT = Math.round(420 * quality), ND = Math.round(64 * quality), NV = ND + 9, W = NT * 2 - 1, place = new Float32Array(W * NV * 3),
    color = new Float32Array(W * NV * 3), white = new THREE.Color(0xeee3d0);
  for (const side of [1, -1]) for (let i = 0; i < NT; i++) {
    const t = i / (NT - 1), x = S0 + (S1 - S0) * (1 - Math.cos(Math.PI * t)) / 2, w = wideS(x, side), I = side > 0 ? i : W - 1 - i, e = .004;
    const x2 = clip(x + e, S0, S1), x1 = clip(x - e, S0, S1);
    let nx = -(wideS(x2, side) - wideS(x1, side)), nz = x2 - x1;
    const l = Math.hypot(nx, nz);
    nx /= l;
    nz /= l;
    if (i === 0) { nx = -1; nz = 0; } if (i === NT - 1) { nx = 1; nz = 0; }
    const yT = lipOf(x), yB = underside(x), inside = x > X0 + .002 && x < X1 - .002 ? wideT(x, side) + .014 : 0, within = ease(0, .12, inside),
      yF = lerp(yT - .004, bottomY(x), within), oz = core(x);
    const Q = [], add1 = (d, z, y, s) => Q.push([x + nx * d, y, oz + side * (z + nz * d), s]);
    add1(0, 0, yF, lerp(1, .55, within));
    const so = (s) => lerp(1, s, within);
    add1(0, inside * .96, yF, so(.5));
    add1(0, inside, yF + .015 * within, so(.5));
    add1(0, inside, yT - .004 - .016 * within, so(.8));
    add1(0, lerp(inside, w, .35), yT - .002, 1);
    const flare = ease(.1, 1.3, x);
    for (let j = 0; j <= ND; j++) {
      const h = j / ND, g = groove(x, h), soft = .022 * (1 - ease(0, .07, h)) + .045 * ease(.86, 1, h) ** 2,
        snow = lerp(.018, .038, flare) * Math.sin(h * Math.PI) - .035 * flare * (1 - h) ** 1.5;
      add1(snow - g - soft, w, lerp(yT, yB, h), Math.max(.34, 1 - g * 4.8) * (1 - .1 * h));
    }
    add1(0, w * .86, yB - .004, .72); add1(0, w * .45, yB - .004, .6); add1(0, 0, yB - .004, .6);
    Q.forEach(([px, py, pz, s], j) => { const k = (I * NV + j) * 3; place[k] = px; place[k + 1] = py; place[k + 2] = pz; color[k] = white.r * s;
      color[k + 1] = white.g * s ** 1.12; color[k + 2] = white.b * s ** 1.3; });
  }
  return lattice(W, NV, place, { color, reversed: true });
}

// a flat layer: its outline has the shape of the foot, its thickness is q
export function storyGeo(small, yFn, q, color, quality = 1, uvK = 12) {
  const NT = Math.round(110 * quality), R = [], c = new THREE.Color(color);
  const page = (dy, flip, facet) => {
    const NV = facet ? 5 : 17, place = new Float32Array(NT * NV * 3), uv = new Float32Array(NT * NV * 2), rg = new Float32Array(NT * NV * 3);
    for (let i = 0; i < NT; i++) {
      const t = i / (NT - 1), x = X0 + small + (X1 - X0 - small * 2) * (1 - Math.cos(Math.PI * t)) / 2, u1 = (x - X0) / (X1 - X0),
        wy = (y) => Math.max(0, wideT(x, y) - small) * roundOff(x - X0 - small, .2) * roundOff(X1 - small - x, .2);
      for (let j = 0; j < NV; j++) {
        const f = j / (NV - 1), k = i * NV + j; let z, y, s = 1;
        if (facet) { const a = Math.PI * f; z = facet * (wy(facet) + Math.sin(a) * q * .45); y = yFn(x, facet) - q / 2 + Math.cos(a) * q / 2;
          s = .85; }
        else { const v = f * 2 - 1; z = v * wy(v >= 0 ? 1 : -1); y = yFn(x, v) + dy; s = .82 + .18 * (1 - v * v); }
        place[k * 3] = x;
        place[k * 3 + 1] = y;
        place[k * 3 + 2] = z + core(x);
        uv[k * 2] = u1 * uvK * 3;
        uv[k * 2 + 1] = z * uvK;
        rg[k * 3] = c.r * s;
        rg[k * 3 + 1] = c.g * s;
        rg[k * 3 + 2] = c.b * s;
      }
    }
    R.push(lattice(NT, NV, place, { uv, color: rg, reversed: flip }));
  };
  page(0, true, 0); page(-q, false, 0); page(0, true, 1); page(0, false, -1);
  return assemble(R);
}
export const innermostTag = (s) => { const g = storyGeo(.012, (x, v) => sink(x) + .035 + .035 * v * v * ease(-.3, .9, x), .04, 0xffffff, s, 12);
  g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };
export const ashStory = (s) => storyGeo(.05, (x) => sink(x) - .012, .028, 0xb9b6bd, s);

// inner lattice: two bands along the outline and slanted struts between them
export function latticeGeo(quality = 1) {
  const R = [], tube = (a, r, n, closed) => R.push(colorize(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a, closed), n, r, 5, closed), 0xf2e8d6));
  const outline = (y) => { const P = [], n = 40;
    for (const side of [1, -1]) for (let i = 0; i < n; i++) { const t = side > 0 ? i / n : 1 - i / n, k = .085,
      x = X0 + k + (X1 - X0 - 2 * k) * (1 - Math.cos(Math.PI * t)) / 2, w = Math.max(0, wideT(x, side) - k);
      P.push(new THREE.Vector3(x, y(x), core(x) + side * w)); } return P;
    };
  const yP = (x) => bottomY(x) + .022, yU = (x) => sink(x) - .062, A = outline(yP), B = outline(yU), N = A.length;
  tube(A, .014, Math.round(150 * quality), true); tube(B, .014, Math.round(150 * quality), true);
  const ca = new THREE.CatmullRomCurve3(A, true), cb = new THREE.CatmullRomCurve3(B, true), m = 84;
  for (let i = 0; i < m; i++) { const a = ca.getPointAt(i / m), b = cb.getPointAt((i + 1) % m / m), c = cb.getPointAt(i / m),
    d = ca.getPointAt((i + 1) % m / m);
    for (const [p, q] of [[a, b], [c, d]]) { const g = new THREE.CylinderGeometry(.008, .008, p.distanceTo(q), 4, 1, true);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
      g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); R.push(colorize(g, 0xe7dac4)); } }
  return assemble(R);
}

// pieces of rubber: each a rounded cushion of its own. parts: centers and ranges that move apart in the exploded view
export function rubberGeo() {
  const R = [], parts = [], XB = [-1.40, -1.10, -.80, -.50, -.16, .20, .58, .94, 1.44]; let s = 0;
  for (let i = 0; i < XB.length - 1; i++) for (const side of [1, -1]) {
    if (i === 4 && side < 0) continue;   // no piece below the inner arch
    const a = XB[i] + .02, b = XB[i + 1] - .02, na = 36,
      H = [[1, 0, .9], [1, -.03, 1], [.93, -.044, 1], [.82, -.036, .62], [.72, -.044, 1], [.55, -.036, .66], [.42, -.044, 1], [.2, -.036, .7],
        [0, -.044, 1]],
      place = new Float32Array((na + 1) * H.length * 3), rg = place.slice(), c = new THREE.Color(0x9a948f);
    const nq = (f, r) => { const cs = Math.cos(f), sn = Math.sin(f), e = .36, u = Math.sign(cs) * Math.abs(cs) ** e * r,
      v = Math.sign(sn) * Math.abs(sn) ** e * r, x = (a + b) / 2 + u * (b - a) / 2 + .05 * v * side * (i > 4 ? -1 : 1),
      w = wideS(clip(x, S0 + .05, S1 - .05), side) - .045; return [x, core(x) + side * lerp(.025, Math.max(.05, w), (v + 1) / 2)]; };
    for (let k = 0; k <= na; k++) H.forEach(([r, dy, q], j) => { const [x, z] = nq(k / na * Math.PI * 2, r), o = (k * H.length + j) * 3; place[o] = x;
      place[o + 1] = underside(x) + dy; place[o + 2] = z; rg[o] = c.r * q; rg[o + 1] = c.g * q; rg[o + 2] = c.b * q; });
    const g = lattice(na + 1, H.length, place, { color: rg, reversed: side < 0 }); R.push(g);
    const m = nq(0, 0);
    parts.push({ s, n: g.attributes.position.count, m: new THREE.Vector3(m[0], underside(m[0]), m[1]) });
    s += g.attributes.position.count;
  }
  const g = assemble(R); return { g, parts, original: g.attributes.position.array.slice(), originalN: g.attributes.normal.array.slice() };
}
