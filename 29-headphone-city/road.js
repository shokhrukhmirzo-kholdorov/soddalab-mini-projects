// The road that grows out of the wire: one ribbon, a braided wire at first, then a wide road; arches below
import * as THREE from 'three';
import { mat, part, unite, mesh } from './materials.js';
import { ease, mulberry32 } from '../shared/utils.js';

const W = .62, WATER = -2.2, WIRE = .055;
export const WIRE_LENGTH = 2.1;   // length of wire that shows while the headphones stand
const V = (...a) => new THREE.Vector3(...a);
const VACANT = [V(-2.13, .62, -6.80), V(-1.94, .625, -6.42), V(-1.62, .625, -6.08), V(-1.22, .60, -5.86), V(-.72, .40, -5.80)];
export const COURIER = new THREE.CatmullRomCurve3([...VACANT, V(.35, .22, -6.05), V(1.75, .24, -6.9), V(2.75, .38, -8.6), V(1.9, .62, -10.6), V(-.1, .86, -12.0), V(-1.0, 1.12, -13.8), V(.1, 1.42, -15.7), V(1.25, 1.72, -17.6), V(.75, 2.12, -19.6), V(-.75, 2.365, -20.9), V(-1.5, 2.37, -22.35)], false, 'centripetal');
export const PICKUP = new THREE.CatmullRomCurve3([...VACANT, V(-.02, .40, -6.75), V(.62, .50, -8.4), V(1.15, .72, -10.4), V(1.95, .95, -12.4), V(2.65, 1.06, -13.9), V(3.15, 1.06, -15.4), V(3.3, 1.05, -16.95)], false, 'centripetal');
COURIER.arcLengthDivisions = PICKUP.arcLengthDivisions = 600;

// profile: 16 points. A circle on the wire, a flat board with two edges on the road
const PATH = [[-W + .1, 0], [-W / 2, 0], [0, 0], [W / 2, 0], [W - .1, 0], [W - .1, .1], [W, .1], [W, 0], [W, -.17], [W / 2, -.17], [0, -.17], [-W / 2, -.17], [-W, -.17], [-W, 0], [-W, .1], [-W + .1, .1]];
const DISC = PATH.map((_, i) => { const a = Math.PI / 2 - (i - 2) * Math.PI / 8; return [Math.cos(a) * WIRE, Math.sin(a) * WIRE]; });
const SIDE = PATH.map((p, i) => { const q = PATH[(i + 1) % 16], nx = -(q[1] - p[1]), ny = q[0] - p[0], l = Math.hypot(nx, ny); return [nx / l, ny / l]; });

export class Ribbon {
  constructor(curve, material, { deck, edge, wireColor = 0xe5662a, edgeY = .1, n = 260 }) {
    this.L = curve.getLength(); this.n = n; const K = 32, g = this.g = new THREE.BufferGeometry(), nv = (n + 1) * K, ix = [];
    // denser points along the wire
    this.C = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, p = curve.getPointAt(u), t = curve.getTangentAt(u), s = V(-t.z, 0, t.x).normalize(), b = V().crossVectors(s, t).normalize(); return { u, d: u * this.L, p, t, s, b }; });
    for (const [a, k] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(nv * k), k));
    for (let i = 0; i < n; i++) for (let j = 0; j < 16; j++) { const a = i * K + j * 2, b = a + K; ix.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(ix);
    const c1 = new THREE.Color(deck), c2 = new THREE.Color(edge), c0 = new THREE.Color(wireColor); this.color = { c0, r: PATH.map((_, j) => j < 4 ? c1 : c2) };
    this.mesh = mesh(g, material); this.mesh.frustumCulled = false; this.bend = curve; this.previous = ''; this.road = PATH.map(([x, y]) => [x, y === .1 ? edgeY : y]);
  }
  // b..g: the visible part of the road (0..1.12), cut: how much of the wire is gathered in from its start (length)
  update(b, g, cut = 0) {
    const keys = `${b.toFixed(4)}|${g.toFixed(4)}|${cut.toFixed(3)}`; if (keys === this.previous) return; this.previous = keys;
    const A = this.g.attributes, P = A.position.array, N = A.normal.array, U = A.uv.array, R = A.color.array, { L, n } = this, uB = Math.max(cut / L, b), uG = Math.max(uB, Math.min(1, g)), u0 = 2.3 / L, u1 = 4.0 / L;
    this.mesh.visible = uG - uB > 1e-4;
    for (let i = 0; i <= n; i++) {
      const uu = Math.min(uG, Math.max(uB, i / n)), f = uu * n, i0 = Math.min(n - 1, Math.floor(f)), h = f - i0, a = this.C[i0], c = this.C[i0 + 1];
      let k = ease(u0, u1, uu) * ease(g, g - .11, uu); if (b > 0) k *= ease(b, b + .08, uu); const detail = i / n > uG + 1 / n || i / n < uB - 1 / n ? 0 : 1, thick = b > 0 && uu < b + .02 ? ease(b, b + .02, uu) : 1;
      const Z = this.road, px = a.p.x + (c.p.x - a.p.x) * h, py = a.p.y + (c.p.y - a.p.y) * h, pz = a.p.z + (c.p.z - a.p.z) * h, sx = a.s.x + (c.s.x - a.s.x) * h, sz = a.s.z + (c.s.z - a.s.z) * h, B = a.b, d = uu * L;
      for (let j = 0; j < 32; j++) {
        const e = j >> 1, q = (e + (j & 1)) % 16, x = (DISC[q][0] + (Z[q][0] - DISC[q][0]) * k) * detail * thick, y = (DISC[q][1] + (Z[q][1] - DISC[q][1]) * k) * detail * thick, o = (i * 32 + j) * 3;
        P[o] = px + sx * x + B.x * y; P[o + 1] = py + B.y * y; P[o + 2] = pz + sz * x + B.z * y;
        const nx = DISC[q][0] / WIRE * (1 - k) + SIDE[e][0] * k, ny = DISC[q][1] / WIRE * (1 - k) + SIDE[e][1] * k; N[o] = sx * nx + B.x * ny; N[o + 1] = B.y * ny; N[o + 2] = sz * nx + B.z * ny;
        U[(i * 32 + j) * 2] = k > .5 ? PATH[q][0] / W : q / 16 * .4; U[(i * 32 + j) * 2 + 1] = d;
        const r = this.color.r[e], z = this.color.c0; R[o] = z.r + (r.r - z.r) * k; R[o + 1] = z.g + (r.g - z.g) * k; R[o + 2] = z.b + (r.b - z.b) * k;
      }
    }
    A.position.needsUpdate = A.normal.needsUpdate = A.uv.needsUpdate = A.color.needsUpdate = true;
  }
}

// ---------- arched support: spans bent along the curve, rising out of the water ----------
export function archShape(l, h, strut, q = 12) {
  const s = new THREE.Shape(), r = (l - 2 * strut) / 2, y = -.34 - r; s.moveTo(0, -h); for (let i = 0; i <= 6; i++) s.lineTo(i / 6 * l, 0); s.lineTo(l, -h); s.lineTo(l - strut, -h);
  for (let i = 0; i <= q; i++) { const a = i / q * Math.PI; s.lineTo(l / 2 + Math.cos(a) * r, y + Math.sin(a) * r); } s.lineTo(strut, -h); s.closePath(); return s;
}
export class Arches {
  constructor(curve, material, { d0, d1, breadth = 1.06, quantity, h = 5.2, color = 0xf6e9e2 }) {
    const L = curve.getLength(), l = (d1 - d0) / quantity, g0 = new THREE.ExtrudeGeometry(archShape(l, h, l * .13), { depth: 1, bevelEnabled: false }), list = [], waist = new THREE.BoxGeometry(l, .09, 1.1, 6, 1, 1).translate(l / 2, -.30, .5);
    for (let k = 0; k < quantity; k++) for (const g1 of [g0, waist]) {
      const g = part(g1, color), P = g.attributes.position, u = new Float32Array(P.count);
      for (let i = 0; i < P.count; i++) { const uu = Math.min(1, (d0 + k * l + P.getX(i)) / L), p = curve.getPointAt(uu), t = curve.getTangentAt(uu), q = 1 / Math.hypot(t.x, t.z), z = (P.getZ(i) - .5) * breadth; P.setXYZ(i, p.x - t.z * q * z, p.y - .16 + P.getY(i), p.z + t.x * q * z); u[i] = (d0 + k * l + l * .5) / L; }
      g.computeVertexNormals(); g.setAttribute('aU', new THREE.BufferAttribute(u, 1)); list.push(g);
    }
    this.mesh = mesh(unite(list), material); this.mesh.frustumCulled = false; const g = this.mesh.geometry; this.original = g.attributes.position.array.slice(); this.u = g.attributes.aU.array; g.deleteAttribute('aU'); this.previous = '';
  }
  update(b, g) {
    const k = `${b.toFixed(3)}|${g.toFixed(3)}`; if (k === this.previous) return; this.previous = k; const P = this.mesh.geometry.attributes.position; let goTo = false, ou = -1, y = 0;
    for (let i = 0; i < this.u.length; i++) { const u = this.u[i]; if (u !== ou) { ou = u; const q = ease(u - .10, u + .05, g) * (1 - ease(u - .05, u + .14, b)); y = -(1 - q) * 6; if (q > .01) goTo = true; } P.array[i * 3 + 1] = this.original[i * 3 + 1] + y; }
    P.needsUpdate = true; this.mesh.visible = goTo;
  }
}

// ---------- break-up: small pieces of the road fly down ----------
export class Fragments {
  constructor(curve, material, count) {
    const g = unite([part(new THREE.BoxGeometry(.17, .05, .14), 0xffffff)]), r = mulberry32(75), c = new THREE.Color(); this.m = new THREE.InstancedMesh(g, material, count); this.m.castShadow = true; this.m.frustumCulled = false;
    this.q = Array.from({ length: count }, (_, i) => { const u = .15 + .85 * (i + r()) / count, p = curve.getPointAt(u), t = curve.getTangentAt(u), s = (r() - .5) * 1.0; p.x += -t.z * s; p.z += t.x * s; p.y -= .085; this.m.setColorAt(i, c.set(r() < .3 ? 0xf79a7c : 0xe96a48)); return { u, p, a: r() * 6.28, h: .7 + r() * 1.5, k: .5 + r() * 1.6, o: .45 + r() * .8, w: 2 + r() * 5, ax: V(r() - .5, r() - .5, r() - .5).normalize() }; });
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.P = V(); this.S = V();
  }
  update(b, g) {
    this.m.visible = b > 0 && b < 1.12; if (!this.m.visible) return;
    this.q.forEach((q, i) => {
      const a = Math.min(1, Math.max(0, (b * 1.42 - q.u - .02) / .42)), e = a * a * (3 - 2 * a), y = q.h * 4 * a * (1 - a) * .55 - e * a * (q.p.y - WATER + .5), f = q.a + a * 3.2;
      this.P.set(q.p.x + Math.cos(f) * q.k * e, q.p.y + y, q.p.z + Math.sin(f) * q.k * e); this.Q.setFromAxisAngle(q.ax, a * q.w * 2); const s = q.u > g ? 0 : q.o * (a > 0 ? 1 : .8); this.m.setMatrixAt(i, this.M.compose(this.P, this.Q, this.S.setScalar(s)));
    }); this.m.instanceMatrix.needsUpdate = true;
  }
}

export function buildPath(scene, marble, Q) {
  const mk = mat('leather', { r: .78, zi: 22, env: .6 }), my = mat('mint', { r: .6, env: .7 });
  const courierRoad = new Ribbon(COURIER, mk, { deck: 0xf2a08c, edge: 0xe67a52 }), mintRoad = new Ribbon(PICKUP, my, { deck: 0x58c4a9, edge: 0x5fd8bb, n: 200, edgeY: .035 });
  const rk = new Arches(COURIER, marble, { d0: 4.0, d1: COURIER.getLength() - .4, quantity: 13 }), ry = new Arches(PICKUP, marble, { d0: 3.7, d1: PICKUP.getLength() - 3.1, quantity: 5, h: 5.6 }), pa = new Fragments(COURIER, mat('leather', { r: .7, zi: 12 }), Q.amount(520));
  scene.add(courierRoad.mesh, mintRoad.mesh, rk.mesh, ry.mesh, pa.m);
  return { courierRoad, mintRoad, my,
    // kg: courier road grows, kb: breaks up, yg: mint road grows, cut: the wire is gathered in
    update({ kg, kb, yg, cut }) {
      const s = WIRE_LENGTH / courierRoad.L, sy = WIRE_LENGTH / mintRoad.L, G = s + (1.13 - s) * kg, b = kb * 1.12, Y = yg > 0 ? sy + (1.13 - sy) * yg : 0;
      courierRoad.update(kb > 0 ? b : 0, G, cut); mintRoad.update(0, Y, cut); if (yg === 0) mintRoad.mesh.visible = false;
      my.userData.u.uRay.value = .35 + .75 * ease(.3, 1, yg); rk.update(kb > 0 ? b : 0, kg > 0 ? G : 0); ry.update(0, Y); pa.update(b, G);
    } };
}
