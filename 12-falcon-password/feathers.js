// The place of every feather in the egg, on the sitting bird, over the face, while peeking and on the spread wing
import * as THREE from 'three';
import { mulberry32, lerp, keys } from '../shared/utils.js';
import { BODY, MANTLE, CURTAIN, EGG, place, pose } from './surface.js';
import { headFeathersOf } from './head-feather.js';

const V3 = THREE.Vector3,
  PI = Math.PI;
export const H2Q = (h) => BODY.y0 + h * (BODY.y1 - BODY.y0),
  H2T = (h) => 0.04 + h * 3.05;
const bend = (L, rho, R = 1.15) => L * (Math.sin(rho) ** 2 / R + Math.cos(rho) ** 2 / 2.1);
const SHOULDER = [
  [0.5, 2.8, 0.1],
  [1.02, 2.86, 0.02],
  [1.62, 3.2, -0.08],
  [2.2, 3.78, -0.04],
  [2.62, 4.28, 0.06],
].map((p) => new V3(...p));
const bone = new THREE.CatmullRomCurve3(SHOULDER);
export const SHOULDER_O = SHOULDER[0];

export function buildFeathers() {
  const r = mulberry32(58),
    F = [],
    add = (o) => {
      o.phase = o.phase ?? r();
      o.shade = 0.82 + r() * 0.3;
      o.i = F.length;
      F.push(o);
      return o;
    };

  // ---------- body: 12 rows ----------
  const J = 9;
  for (let j = 0; j < J; j++) {
    const h = (j + 0.75) / J,
      n = Math.round(lerp(11, 9, h)),
      L = lerp(0.8, 0.72, h);
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2 ? 0.5 : 0)) / n) * 2 * PI - PI + 1e-3,
        side = a < 0 ? -1 : 1,
        A = Math.abs(a),
        rho = 0.62 * Math.sin((Math.min(1, A / 1.2) * PI) / 2) * (h > 0.2 ? 1 : 0.4),
        Lt = L * 1.3;
      const e = place(EGG, side, A, H2T(h), rho, 0.05, 0.012 + 0.006 * (j % 3));
      e.ls = 1.3;
      e.bend = bend(Lt, rho, 1.2);
      const b = place(BODY, side, A, H2Q(h), 0, 0.15 + 0.05 * r(), 0.012);
      b.ls = 1;
      b.bend = L * 0.42;
      add({ kind: 'body', L, W: lerp(0.28, 0.265, h), e, b, h, A, side, neck: Math.max(0, (h - 0.8) / 0.2) * 0.62, late: 0.25 + (1 - h) * 0.5 });
    }
  }
  // collar: long feathers falling from the neck to the shoulder
  for (const [y, n, L, W, qi, w] of [
    [3.4, 9, 0.7, 0.24, 0.3, 0.5],
    [3.18, 10, 0.86, 0.28, 0.4, 0.3],
    [2.98, 11, 0.92, 0.29, 0.4, 0.12],
  ])
    for (let i = 0; i < n; i++) {
      if (y < 3.1 && Math.abs(Math.sin((((i + 0.5) / n) * 2 - 1) * PI)) > 0.94) continue; // the fold of the wing stays open at the shoulder
      const a = ((i + (y < 3.2 ? 0.5 : 0)) / n) * 2 * PI - PI + 1e-3,
        side = a < 0 ? -1 : 1,
        A = Math.abs(a),
        sideK = Math.sin(A),
        b = place(BODY, side, A, y, 0, qi * (0.42 + 0.58 * sideK), 0.05);
      b.ls = 1;
      b.bend = 0.1 + 0.42 * sideK;
      const e = place(EGG, side, A, y - 0.42, 0.3, 0.04, 0.03);
      e.ls = 1;
      e.bend = bend(L, 0.3, 0.9);
      add({ kind: 'body', L, W, e, b, h: 0.9, A, side, neck: w, late: 0.3 });
    }
  // ---------- thighs (small feathers above the shank) ----------
  for (const side of [-1, 1])
    for (const [q, y, n, R, L] of [
      [0, 1.42, 9, 0.285, 0.42],
      [1, 1.22, 9, 0.265, 0.38],
      [2, 1.03, 8, 0.225, 0.34],
      [3, 0.86, 7, 0.175, 0.3],
    ])
      for (let i = 0; i < n; i++) {
        const a = ((i + (q % 2) * 0.5) / n) * 2 * PI,
          nn = new V3(Math.sin(a), 0, Math.cos(a)),
          p = new V3(side * 0.36 + nn.x * R, y, 0.06 + nn.z * R),
          d = new V3(nn.x * 0.02, -1, nn.z * 0.02),
          b = pose(p, d.normalize(), nn);
        b.ls = 1;
        b.bend = 0.12;
        b.upright = p;
        const e = place(EGG, side, 0.3 + (2.4 * i) / n, 0.42 + q * 0.1, 0, 0.04, -0.05);
        e.ls = 1;
        e.bend = 0.2;
        add({ kind: 'amount', L, W: 0.115, e, b, late: 0.5 });
      }
  // ---------- tail ----------
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1,
      k = Math.floor(i / 2),
      a = 0.07 + k * 0.035,
      y = 1.28 - k * 0.02,
      p = new V3(side * (0.03 + k * 0.035), y, -0.4 - (5 - k) * 0.012);
    const b = pose(p, new V3(side * a, -1, -0.34).normalize(), new V3(0, -0.34, 1).normalize());
    b.ls = 0.98;
    b.bend = -0.1;
    const u = 0.1 + k * 0.155,
      s = pose(p, new V3(side * Math.sin(u), -Math.cos(u), -0.12).normalize(), new V3(side * 0.1, -0.12, 1).normalize());
    s.ls = 1.18;
    s.bend = -0.08;
    const e = place(EGG, side, 2.5 + k * 0.1, 1.5, 0.1, 0.03, 0.0);
    e.ls = 1;
    e.bend = 0.6;
    add({ kind: 'tail', L: 1.12, W: 0.155, ridge: 0.75, e, b, s, u: 0.3, late: 0.15 });
  }
  // ---------- wings ----------
  const KIND = [
    // count, length (first, last), width, blade, range along the bone, offset, z
    [10, 1.62, 1.3, 0.205, 0.62, [1, 0.66], 0.06, 0.0],
    [11, 1.24, 0.98, 0.205, 0.5, [0.64, 0.1], 0.05, 0.015],
    [15, 0.9, 0.72, 0.195, 0.2, [0.97, 0.06], 0.02, 0.055],
    [14, 0.66, 0.56, 0.18, 0.05, [0.98, 0.04], -0.05, 0.095],
    [13, 0.48, 0.42, 0.16, 0, [0.99, 0.03], -0.12, 0.135],
    [12, 0.37, 0.33, 0.135, 0, [1, 0.02], -0.19, 0.165],
  ];
  const corner = (u) =>
    keys(u, [
      [0, -1.78],
      [0.3, -1.6],
      [0.55, -1.18],
      [0.72, -0.62],
      [0.86, 0.05],
      [1, 0.92],
    ]);
  for (const side of [-1, 1])
    KIND.forEach(([n, L0, L1, W, ridge, [u0, u1], wipe, z], q) => {
      for (let i = 0; i < n; i++) {
        const f = n > 1 ? i / (n - 1) : 0,
          L = lerp(L0, L1, f),
          u = lerp(u0, u1, f),
          o = { kind: 'wing', q, f, u, side, L, W, ridge };
        if (q < 2) o.phase = (q ? 0.76 : 0.01) + 0.22 * ((i * 0.618) % 1); // the long feathers have the same pattern on both wings
        // spread
        const P = bone.getPoint(u),
          th = corner(u),
          d = new V3(side * Math.cos(th), Math.sin(th), 0.05 + 0.05 * q * 0.3),
          n0 = new V3(side * 0.16 * Math.sin(-th), 0.16, 1);
        n0.normalize();
        const p = new V3(side * P.x, P.y, P.z).addScaledVector(d, wipe);
        p.z += z + 0.0025 * i;
        o.s = pose(p, d.normalize(), n0);
        o.s.ls = [1.16, 1.5, 1.42, 1.34, 1.25, 1.2][q];
        o.s.ws = [1.3, 1.45, 1.3, 1.25, 1.2, 1.2][q];
        o.s.bend = 0.1 + 0.12 * (q === 0 ? 1 : 0.5);
        o.s.p = p;
        // sitting: covers the shoulder and the side
        const Y = [1.95, 2.14, 2.36, 2.56, 2.72, 2.86][q],
          a0 = [1.25, 0.78, 0.52, 0.44, 0.4, 0.42][q],
          a1 = [2.15, 2.0, 1.95, 1.9, 1.9, 1.9][q],
          af = lerp(a0, a1, q < 2 ? 1 - f : f);
        o.b = place(
          MANTLE,
          side,
          af,
          Y + (q > 3 ? 0.1 : 0) - 0.1 * Math.sin(af) - (q > 2 ? 0.13 * (i % 2) : 0),
          -0.12,
          0.05 + 0.012 * q,
          (q > 3 ? 0.035 : 0.03 + 0.017 * q) + 0.0015 * i,
        );
        o.b.ls = [0.92, 1, 1.1, 1.25, 1.45, 1.6][q];
        o.b.ws = [1.15, 1.2, 1.4, 1.5, 1.7, 1.9][q];
        o.b.bend = bend(L, 0.3, 1.2);
        // covering the face: the long feathers meet over the eyes, the rest flow down from the shoulder
        if (q === 0) {
          const at = 0.02 + 0.46 * f ** 1.3,
            yt = lerp(4.02, 2.92, f),
            ar = lerp(1.4, 1.46, f),
            y = lerp(3.08, 2.02, f),
            eg2 = (ar - at) * 1.04,
            tk = yt - y,
            rho = Math.atan2(eg2, -tk);
          o.c = place(CURTAIN, side, ar, y, rho, 0.02, 0.19 - 0.014 * i + (side > 0 ? 0.007 : 0));
          o.c.ls = (Math.hypot(eg2, tk) / L) * 1.03;
          o.c.ws = 1.75;
          o.c.bend = bend(L * 0.95, rho, 1.0);
          const rm = i < 3 ? rho + 0.24 - 0.04 * i : rho - 0.66 + 0.045 * i;
          o.m = place(CURTAIN, side, ar + 0.06, y + (i < 3 ? 0.15 : -0.16), rm, 0.03, 0.17 - 0.014 * i);
          o.m.ls = o.c.ls;
          o.m.ws = 1.7;
          o.m.bend = bend(L * 0.95, rm, 1.0);
        } else {
          const yy = [0, 2.5, 3.02, 3.22, 3.34, 3.45][q] - f * [0, 0.9, 0.95, 0.75, 0.62, 0.5][q],
            ra = [0, 0.5, 1.25, 1.1, 0.95, 0.85][q] * (1 - 0.8 * f),
            aa = lerp([0, 0.86, 1.12, 1.32, 1.42, 1.5][q], [0, 2.1, 1.75, 1.85, 1.95, 2.0][q], f);
          o.c = place(CURTAIN, side, aa, yy, ra, 0.06, 0.05 + 0.03 * q + 0.001 * i);
          o.c.ls = 1.08;
          o.c.ws = 1.45;
          o.c.bend = bend(L, ra, 1.05);
          o.m = o.c;
        }
        // egg: large feathers wrap over one another toward the front middle
        const left = side < 0 ? 0.045 : 0,
          re = [1.02, 0.86, 0.92, 0.8, 0.7, 0.6][q],
          ye = [2.55, 2.0, 2.78, 2.62, 2.75, 2.88][q] - f * [1.55, 1.45, 2.05, 1.6, 1.3, 0.9][q],
          ae = [1.05, 1.5, 1.35, 1.75, 2.05, 2.3][q] + (q > 1 ? 0.25 * f : 0.1 * Math.sin(f * 3)) + (side > 0 ? 0.14 : 0);
        o.e = place(EGG, side, ae, Math.max(0.35, ye), re * (1 - 0.3 * f), 0.03, 0.05 + left + 0.012 * q + (q === 0 ? 0.055 - 0.008 * i : 0.001 * i));
        o.e.ls = q === 0 ? 0.92 : 1;
        o.e.ws = q < 3 ? 1.4 : 1.2;
        o.e.bend = bend(L, re, 1.28);
        o.late = (1 - u) * 0.35 + 0.02 * q;
        add(o);
      }
    });
  headFeathersOf(add);
  return F;
}
