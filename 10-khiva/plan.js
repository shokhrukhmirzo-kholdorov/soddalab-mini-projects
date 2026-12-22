// City plan: layout, dune relief, path of the drawn trail and the texture of the plan drawn in the sand
import * as THREE from 'three';
import { mulberry32, ease } from './utils.js';

export const PERIOD = 24, LEAD = .8;              // T = t + LEAD, so the seam of the loop stays out of the cover frame
export const X0 = 15, Z1 = 11, Z0 = -21, ZM = (Z0 + Z1) / 2, ZR = (Z1 - Z0) / 2;   // bounds of the city wall
export const KALTA = { x: -4.95, z: 1.2, r: 2.75, h: 9.4 };
export const KHOJA = { x: 5.2, z: -7.5, r: 1.12, h: 15.5 };
export const DOME = { x: 9.7, z: -3.2, r: 2.1 };

// path of the trail: from the camera to the gate
export const trail = (z) => -2.5 * Math.sin((z - 12) * .21) * ease(12, 20, z);
export const headZ = (T) => T > 12 ? 49 + 1.2 * (24 - T) ** 2 : Math.max(11, 49 - 38 * (T / 5) ** 1.25);

// city wall: a closed, slightly bulging line with rounded corners
const ROUND = 3.1;
export const edge = (x, z) => ((Math.abs(x) / X0) ** ROUND + (Math.abs(z - ZM) / ZR) ** ROUND) ** (1 / ROUND);
export function wallPoints() {
  const p = [];
  for (let i = 0; i <= 720; i++) { const a = Math.PI / 2 - i / 720 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** ROUND + Math.abs(s) ** ROUND) ** (-1 / ROUND); p.push([X0 * c * k, ZM + ZR * s * k]); }
  const q = p.filter(([x, z]) => z < 0 || Math.abs(x) > 3.1), L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const n = 51, r = []; let j = 0;
  for (let i = 0; i <= n; i++) { const l = L[L.length - 1] * i / n; while (j < L.length - 2 && L[j + 1] < l) j++; const t = (l - L[j]) / (L[j + 1] - L[j]); r.push([q[j][0] + (q[j + 1][0] - q[j][0]) * t, q[j][1] + (q[j + 1][1] - q[j][1]) * t]); }
  return r;
}

// big dunes: sharp crests, one side in the sun, one in the shade
const crest = (s) => { const q = 1 - Math.abs(Math.sin(s)); return q * q * (1.6 - .6 * q); };
export function ground(x, z) {
  const c = edge(x, z), d = c > 1 ? Math.hypot(x, z - ZM) * (1 - 1 / c) : 0; if (d < .8) return 0;
  const m = ease(.8, 11, d), y = ease(.8, 9, Math.abs(x - trail(z))) * .85 + .15, calm = z > 0 ? y : 1;
  const a = Math.sin(x * .11 + z * .07 + 1.3) + Math.sin(x * .05 - z * .13 + .4) * .9;
  const o = crest(x * .085 + z * .06 + .5 + .5 * Math.sin(z * .09 + x * .03)) * 2.3 + crest(z * .1 - x * .045 + .9 + .4 * Math.sin(x * .13)) * 1.3;
  const far = ease(20, 90, d) * ease(30, 0, z);
  return m * calm * (a * .55 + o - .5) + (far ? far * (4.6 * crest(x * .031 + z * .058 + .6 * Math.sin(x * .045)) + 2.8 * crest(z * .083 - x * .036 + 1. + .7 * Math.sin(x * .06)) - 2.) : 0);
}

export function buildPlan() {
  const r = mulberry32(1709), houses = [], trees = [], lamps = [];
  const taken = (x, z, a) => Math.hypot(x - KALTA.x, z - KALTA.z) < KALTA.r + .75 + a || Math.hypot(x - KHOJA.x, z - KHOJA.z) < 1.9 + a
    || Math.hypot(x - DOME.x, z - DOME.z) < 3. + a || (Math.abs(x) < 1.15 + a && z > 1.6) || (z > 7.6 && Math.abs(x) < 3.7 + a)
    || (Math.abs(x + 10.9) < 2.3 + a && Math.abs(z + 1.2) < 1.6 + a) || (Math.abs(x + 4.5) < 3. + a && Math.abs(z + 8.6) < 2.1 + a)
    || (Math.abs(x - 5) < 2.4 + a && Math.abs(z - 2.6) < 1.6 + a) || (Math.abs(z - 5.5) < .42 + a * .4) || (Math.abs(z + 5) < .4 + a * .35);
  for (let gx = -7; gx <= 7; gx++) for (let gz = -9; gz <= 4; gz++) {
    const x = gx * 2.12 + (r() - .5) * .4, z = gz * 2.18 + 1 + (r() - .5) * .4, w = 1.6 + r() * .6, d = 1.6 + r() * .6;
    if (edge(Math.abs(x) + w / 2 + .9, z) > 1 || edge(x, z - d / 2 - .9) > 1 || edge(x, z + d / 2 + .9) > 1) continue;
    if (taken(x, z, .85)) { if (!taken(x, z, .2) && r() < .85) trees.push([x, z, .8 + r() * .55]); continue; }
    if (r() < .07) { trees.push([x, z, 1 + r() * .5], [x + .7, z + .5, .8 + r() * .3]); continue; }
    houses.push({ x, z, w, d, h: 1.25 + r() * r() * 1.9, s: r(), twoStory: r() < .36, porch: r() < .3, dome: r() < .2 });
    if (r() < .68) lamps.push([x + (r() - .5) * w, .62, z + d / 2 + .12]);
    if (r() < .13) trees.push([x + w * .62, z + d * .55, .75 + r() * .4]);
  }
  trees.push([-1.55, 8.6, 1.1], [2.1, 6.6, 1.], [-8.4, 5.7, 1.25], [7.9, 1.4, 1.2], [-1.6, -4.2, 1.1], [1.7, -1.4, 1.], [8, 6.2, 1.3], [-11.5, 6.1, 1.3], [11.4, 5.4, 1.2],
    [-13.5, 13.2, 1.25], [-14.6, 12.2, .95], [10.8, 13.6, 1.15], [16.6, 5.8, 1.2], [-17.2, 2.4, 1.1]);          // trees behind the wall, seen at dusk
  for (let z = 9; z > 1.5; z -= 2.6) for (const s of [-1, 1]) lamps.push([s * 1.1, .75, z + s * .6]);
  const wall = wallPoints(), towers = wall.filter((_, i) => i % 3 === 0 && i > 0 && i < wall.length - 1);
  const r2 = mulberry32(88); for (const [i, u] of houses.entries()) if (i % 2 === 1 && u.z < 8.5) trees.push([u.x + u.w * (r2() < .5 ? .6 : -.6), u.z + u.d * .62, 1.15 + r2() * .5]); // courtyard trees
  return { houses, trees, lamps, towers, wall };
}

// R: distance to the nearest line of the plan, G: street lamps, B: shadow of the buildings (AO)
export const PLAN_W = 44, PLAN_C = [0, -5];
export function planTexture(R, N) {
  const D = new Uint8Array(N * N * 4), k = N / PLAN_W; for (let i = 0; i < N * N; i++) { D[i * 4] = 255; D[i * 4 + 3] = 255; }
  const stamp = (x0, z0, x1, z1, q, f) => {
    const a = (x) => (x - PLAN_C[0] + PLAN_W / 2) * k, b = (z) => (z - PLAN_C[1] + PLAN_W / 2) * k;
    for (let j = Math.max(0, Math.floor(b(z0 - q))); j < Math.min(N, b(z1 + q)); j++) for (let i = Math.max(0, Math.floor(a(x0 - q))); i < Math.min(N, a(x1 + q)); i++)
      f((j * N + i) * 4, (i + .5) / k - PLAN_W / 2 + PLAN_C[0], (j + .5) / k - PLAN_W / 2 + PLAN_C[1]);
  };
  const Q = .8, nearest = (o, d) => { const v = Math.min(255, Math.max(0, d / Q * 255)); if (v < D[o]) D[o] = v; };
  const circle = (x, z, r) => stamp(x - r, z - r, x + r, z + r, Q, (o, a, b) => { const d = Math.hypot(a - x, b - z) - r; nearest(o, Math.abs(d)); shadow(o, d); });
  const shadow = (o, d) => { const v = 255 * Math.exp(-Math.max(0, d) * 2.4); if (v > D[o + 2]) D[o + 2] = v; };
  const box = (x, z, w, d) => stamp(x - w / 2, z - d / 2, x + w / 2, z + d / 2, Q, (o, a, b) => {
    const p = Math.abs(a - x) - w / 2, q = Math.abs(b - z) - d / 2, s = Math.min(Math.max(p, q), 0) + Math.hypot(Math.max(p, 0), Math.max(q, 0)); nearest(o, Math.abs(s)); shadow(o, s);
  });
  const line = (x0, z0, x1, z1) => stamp(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), Q, (o, a, b) => { const u = x1 - x0, v = z1 - z0, t = Math.min(1, Math.max(0, ((a - x0) * u + (b - z0) * v) / (u * u + v * v))); nearest(o, Math.hypot(a - x0 - u * t, b - z0 - v * t)); });
  for (const u of R.houses) { box(u.x, u.z, u.w, u.d); if (u.s < .3 || u.s > .7) continue; const c = u.x + (u.s - .5) * .9, e = u.z + (u.h - 1.4) * .5; line(c, u.z - u.d / 2, c, u.z + u.d / 2); line(u.s < .5 ? u.x - u.w / 2 : c, e, u.s < .5 ? c : u.x + u.w / 2, e); }
  for (const s of [-1, 1]) { line(s * 1.05, 9.6, s * 1.05, 2); line(s * 1.7, 5.05, s * (Math.abs(5.05) < 5 ? 13.6 : 12.6), 5.05); line(s * 1.7, 5.95, s * (Math.abs(5.95) < 5 ? 13.6 : 12.6), 5.95); line(s * 1.7, -4.55, s * (Math.abs(-4.55) < 5 ? 13.6 : 12.6), -4.55); line(s * 1.7, -5.45, s * (Math.abs(-5.45) < 5 ? 13.6 : 12.6), -5.45); }
  circle(KALTA.x, KALTA.z, KALTA.r); circle(KALTA.x, KALTA.z, KALTA.r + .55); circle(KHOJA.x, KHOJA.z, KHOJA.r); circle(DOME.x, DOME.z, 2.3);
  box(DOME.x, DOME.z, 5.2, 5.2); box(-10.9, -1.2, 4.4, 2.9); box(-4.5, -8.6, 5.6, 3.8); box(5, 2.6, 4.4, 2.8);
  // the wall and its towers are added as one solid outline, so no lines cross inside a tower
  const S = new Float32Array(N * N).fill(9), join = (o, d) => { if (d < S[o >> 2]) S[o >> 2] = d; };
  for (let i = 1; i < R.wall.length; i++) {
    const [x0, z0] = R.wall[i - 1], [x1, z1] = R.wall[i], u = x1 - x0, v = z1 - z0;
    stamp(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), 1.5, (o, a, b) => { const t = Math.min(1, Math.max(0, ((a - x0) * u + (b - z0) * v) / (u * u + v * v))); join(o, Math.hypot(a - x0 - u * t, b - z0 - v * t) - .5); });
  }
  for (const [x, z, r] of [...R.towers.map((q) => [...q, .98]), [-2.55, Z1 + .3, 1.05], [2.55, Z1 + .3, 1.05]]) stamp(x, z, x, z, r + 1, (o, a, b) => join(o, Math.hypot(a - x, b - z) - r));
  for (let i = 0; i < N * N; i++) if (S[i] < 1.5) { nearest(i * 4, Math.abs(S[i])); shadow(i * 4, S[i]); }
  line(-1.5, Z1 + .75, 1.5, Z1 + .75);
  for (const [x, , z] of R.lamps) stamp(x, z, x, z, 2.4, (o, a, b) => { const v = 235 * Math.exp(-((a - x) ** 2 + (b - z) ** 2) * 2.); D[o + 1] = Math.min(255, D[o + 1] + v); });
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
