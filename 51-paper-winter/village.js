// The village: folded mountains, layered pines, houses with lit windows, a blue paper backdrop and clouds
import * as THREE from 'three';
import { mulberry32, ease, lerp, ramp } from './utils.js';
import { Folded, paperMaterial, between } from './paper.js';
import { brightness } from './ridges.js';

const SNOW = 0xe6ecf0, SNOW_SHADE = 0xc3d2dc, ROCK = [0x37697a, 0x447889, 0x5b909f, 0x6fa0ad];
const spring = (x) => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6 * x) * Math.cos(9 * x) * (1 - x);

function mountain(R, h, seed, m) {   // radial folds: ridge and gully take turns; white faces at the top, blue-green slopes below
  const q = new Folded(seed, .32), z = new Folded(seed + 1, .8), r = mulberry32(seed), N = 18, J = [], peak = [0, h, 0], F = [0, .17, .34, .52, .75, 1.06], HQ = [1, .84, .62, .43, .22, 0], HJ = [1, .73, .50, .30, .10, 0];
  for (let i = 0; i < N; i++) { const a = i / N * 6.283 + (r() - .5) * .2, qr = i % 2 === 0, k = qr ? 1 : .80, c = Math.cos(a) * R, s = Math.sin(a) * R * .62; J.push(F.map((f, n) => n ? [c * f * k + (r() - .5) * R * .07, (( qr ? HQ : HJ)[n] + (n < 5 ? (r() - .5) * .07 : 0)) * h, s * f * k + (r() - .5) * R * .07] : peak)); }
  for (let i = 0; i < N; i++) { const A = J[i], B = J[(i + 1) % N], snowLine = .33 + r() * .20; q.shift();   // snow line inside this fold
    const face = (a, b, c) => { const l = brightness(a, b, c), y = (a[1] + b[1] + c[1]) / 3 / h, snowy = y > snowLine; q.tri(a, b, c, snowy ? (l > .62 ? SNOW : l > .3 ? SNOW_SHADE : 0x9fb9c8) : ROCK[(l > .55 ? 2 : 0) + (r() > .5 ? 1 : 0)], { g: snowy && y > .6 ? .45 : r() > .85 ? .4 : 0 }); };
    face(A[0], B[1], A[1]); for (let n = 1; n < 5; n++) if ((i + n) % 2) { face(A[n], B[n], B[n + 1]); face(A[n], B[n + 1], A[n + 1]); } else { face(A[n], B[n], A[n + 1]); face(B[n], B[n + 1], A[n + 1]); } }
  // golden ridge: torn foil from the peak downwards
  for (const i of [2, 4, 6]) { const A = J[i], reach = i === 4 ? 3.2 : 1.8 + r(); for (const S of [J[i - 1], J[i + 1]]) { let p0 = [0, h + .03, .03], e0 = p0; for (let n = 1; n <= 10; n++) { const f = n / 10 * reach, v = Math.min(3, Math.floor(f)), o = between(A[v], A[v + 1], f - v), side = between(v ? S[v] : A[0], S[v + 1], f - v), w = n === 10 ? .02 : .16 + r() * .24, y = (c) => [c[0], c[1] + .03, c[2] + .05], a = y(o), b = y(between(o, side, w)); z.tri(p0, e0, b, 0xffffff); z.tri(p0, b, a, 0xf0e0c8); p0 = a; e0 = b; } } }
  const o = new THREE.Group(); o.add(q.mesh(m.mountain)); const g = z.mesh(m.foil); g.castShadow = false; o.add(g); return o;
}

function pineGeometry(seed, tiers) {   // layers of folded skirts; the top and the left shoulder are snowy
  const q = new Folded(seed, .8), r = mulberry32(seed), N = 9, Y = [0x1f5e4c, 0x174a3d, 0x276f59, 0x123d33];
  for (let n = 0; n < tiers; n++) {
    const f = n / (tiers - 1), y1 = lerp(.17, .70, f), y2 = lerp(.52, 1, f), R = lerp(.40, .20, f), C = [0, y2, 0], b0 = r() * 6.283, H = [];
    for (let i = 0; i < N * 2; i++) { const a = b0 + i / (N * 2) * 6.283, k = i % 2 ? .66 : 1 + r() * .1, y = y1 + (i % 2 ? .055 : -.012 * r()); H.push([Math.cos(a) * R * k, y, Math.sin(a) * R * k]); }
    for (let i = 0; i < N * 2; i++) { const A = H[i], B = H[(i + 1) % (N * 2)], top = n === tiers - 1, snowed = top || r() < .30 + f * .25, s = snowed ? (top ? .80 + r() * .14 : .55 + r() * .3) : 0, k = Y[(i % 2) * 1 + (r() > .7 ? 2 : 0)];
      if (snowed) { const a = between(C, A, s * (i % 2 ? .8 : 1)), b = between(C, B, s * (i % 2 ? 1 : .8)); q.tri(C, b, a, i % 2 ? SNOW_SHADE : 0xf3f6f8); q.quad(a, b, B, A, k); } else q.tri(C, B, A, k);
      q.tri(A, B, [0, y1 + .10, 0], 0x0c2c25); }
  }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, b = (i + 1) / 5 * 6.283, p = (u, y, R) => [Math.cos(u) * R, y, Math.sin(u) * R]; q.quad(p(b, -.1, .05), p(a, -.1, .05), p(a, .3, .035), p(b, .3, .035), 0x5a3a28); }
  return q.geo();
}

function house(seed, m, { w = 1, d = .8, h = .5 } = {}) {   // w: front side; the ridge of the roof runs along x, with a triangular gable at both ends
  const o = new THREE.Group(), q = new Folded(seed, .8), t = new Folded(seed + 1, .8), D = new Folded(seed + 2, 1), a = w / 2, b = d / 2, T = h + .42 * d + .05, V = 0xf0ece3;
  q.quad([-a, -.3, b], [a, -.3, b], [a, h, b], [-a, h, b], V).quad([a, -.3, b], [a, -.3, -b], [a, h, -b], [a, h, b], 0xe4dfd4).quad([-a, -.3, -b], [-a, -.3, b], [-a, h, b], [-a, h, -b], 0xe4dfd4).quad([a, -.3, -b], [-a, -.3, -b], [-a, h, -b], [a, h, -b], V);
  q.tri([a, h, b], [a, h, -b], [a, T, 0], 0xb3151d); q.tri([-a, h, -b], [-a, h, b], [-a, T, 0], 0xb3151d);
  // roof: a red board with a zigzag sheet of snow on it
  const e = .13, ny = (T - h) / b, E = b + e, eY = T - ny * E, x = a + .13;
  for (const s of [1, -1]) { const P = (u, k, dz = 0) => { const X = u * x, z = s * E * k; return [X, T + (eY - T) * k + dz, z]; }, roof = (p, ...r2) => t.board(s > 0 ? p : [...p].reverse(), ...r2);
    roof([P(-1, 1), P(1, 1), P(1, 0, .02), P(-1, 0, .02)], .045, 0xc41c24, { rim: 0x9c1018 });
    const n = 5, K = Array.from({ length: n + 1 }, (_, i) => i % 2 ? .52 : .80); for (let i = 0; i < n; i++) { const u = -1.02 + i / n * 2.04, v = -1.02 + (i + 1) / n * 2.04; roof([P(u, K[i], .045), P(v, K[i + 1], .045), P(v, 0, .075), P(u, 0, .075)], .035, i % 2 ? 0xf4f6f8 : 0xe9eef2, { rim: 0xffffff }); } }
  t.board([[a * .35, T - .05, .1], [a * .35 + .11, T - .05, .1], [a * .35 + .11, T + .2, .1], [a * .35, T + .2, .1]], .12, 0xb3151d);
  // windows: light in a recess, white frames
  const pane = (fx, y, k, ww) => { const f = (u, v, z) => fx > 0 ? [k + u, y + v, b + z] : [a + z, y + v, k - u]; D.quad(f(-ww, -.11, .006), f(ww, -.11, .006), f(ww, .11, .006), f(-ww, .11, .006), 0xffffff);
    const bar = (u0, v0, u1, v1) => q.board([f(u0, v0, .026), f(u1, v0, .026), f(u1, v1, .026), f(u0, v1, .026)], .022, 0xfaf6ee); bar(-ww - .03, -.14, ww + .03, -.11); bar(-ww - .03, .11, ww + .03, .135); bar(-ww - .03, -.11, -ww, .11); bar(ww, -.11, ww + .03, .11); bar(-.012, -.11, .012, .11); bar(-ww, -.012, ww, .012); };
  pane(1, h * .52, -w * .24, .09); pane(1, h * .52, w * .24, .09); pane(-1, h * .52, 0, .10);
  o.add(q.mesh(m.wall), t.mesh(m.wall)); const c = D.mesh(m.lamp); c.castShadow = false; o.add(c); return o;
}

function cloud(seed, w, h, mat) {   // a cloud cut from thick paper: two layers with a flat bottom
  const o = new THREE.Group();
  for (const [k, z] of [[1, 0], [.78, .22]]) {
    const r = mulberry32(seed + z * 50), n = 5, c = Array.from({ length: n }, (_, i) => { const f = (i + .5) / n * 2 - 1; return [f * w * .40, (.20 + .16 * r()) * h, (.24 + .30 * (1 - f * f) + .08 * r()) * h]; }), s = new THREE.Shape(), a = c[0], b = c[n - 1], N = 64, x0 = a[0] - a[2], x1 = b[0] + b[2];
    for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * (.5 - .5 * Math.cos(i / N * Math.PI)); let y = 0; for (const [cx, cy, R] of c) { const d = R * R - (x - cx) ** 2; if (d > 0) y = Math.max(y, cy + Math.sqrt(d)); } if (i) s.lineTo(x * k, y * k); else s.moveTo(x * k, y * k); }
    s.lineTo(x1 * k - .12 * h, -.02 * h); s.lineTo(x0 * k + .12 * h, -.02 * h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 1, curveSegments: 4 }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .42 + r() * 0 + seed * .13, uv.getY(i) * .42 + z);
    const m = new THREE.Mesh(g, mat[z ? 1 : 0]); m.position.set((z ? .1 : 0) * w, z ? -.05 * h : 0, z); m.castShadow = m.receiveShadow = true; o.add(m);
  }
  return o;
}

export function buildVillage(ctx, terrain) {
  const { scene } = ctx, G = new THREE.Group(), r = mulberry32(17), M = new THREE.Matrix4(), Kq = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), EY = new THREE.Euler();
  const m = { mountain: paperMaterial({ gold: .75, relief: 1.1, edge: .30, scale: .9 }), foil: paperMaterial({ tint: 0xf2ab42, relief: 2, edge: .4, r: .36, fibre: 1.2 }), wall: paperMaterial({ relief: .7, edge: .2 }), lamp: new THREE.MeshStandardMaterial({ color: 0x5a3a10, emissive: 0xffb02e, emissiveIntensity: 2, roughness: .6 }), pine: paperMaterial({ relief: .8, edge: .42 }) };
  m.foil.metalness = .95;
  const T = [[-1.1, -9.2, 4.0, 4.6, 0], [2.2, -10.2, 3.9, 5.3, 1], [-4.6, -10.4, 4.2, 4.4, 2], [5.4, -9.6, 3.9, 4.2, 3], [-8.6, -11, 4.6, 5.0, 4], [9.2, -11, 4.6, 5.4, 5], [.7, -7.6, 1.9, 2.0, 6], [-13, -11, 4.5, 4.4, 7], [13.4, -11, 4.6, 4.5, 8]].map(([x, z, R, h, i]) => { const o = mountain(R, h, 100 + i * 7, m); o.position.set(x, 3.1, z); o.d = i; o.b = r() * 6; G.add(o); return o; });
  const U = [[-1.62, -2.7, 1.30, .42, { w: 1.12, d: .86, h: .50 }], [.55, -4.7, .85, -.35, {}], [1.95, -3.5, 1.0, -.45, { w: 1.05 }], [-4.4, -3.2, 1.2, .3, { w: 1.2 }], [4.9, -3.0, 1.25, -.4, { w: 1.15 }], [7.8, -4, 1.1, -.3, {}], [-7.6, -4.2, 1.1, .4, {}]].map(([x, z, k, a, c], i) => { const o = house(200 + i * 5, m, c); o.position.set(x, terrain.y(x, z) + .04, z); o.rotation.y = -a; o.k = k; o.d = i; G.add(o); return o; });
  const A = [[-2.35, -.35, 2.7, 0], [2.75, -1.5, 2.3, 1], [-2.55, -4.2, 1.7, 2], [-.42, -4.4, 1.15, 0], [-.05, -5.0, .95, 1], [1.25, -4.9, 1.0, 2], [2.75, -4.4, 1.6, 0], [3.4, -3.3, 1.7, 1], [-3.7, -2.0, 2.3, 1], [-5.7, -2.6, 2.4, 0], [-6.4, -.6, 3.0, 2], [3.9, -.5, 2.9, 2], [6.3, -2.2, 2.5, 0], [6.9, -.1, 3.1, 1], [-8.8, -2.4, 2.8, 1], [9.2, -2.3, 2.7, 2], [-3.2, -5.2, 1.5, 0], [4.2, -5.2, 1.6, 1], [-10.5, -.5, 3.1, 0], [11, -.6, 3.2, 1], [-1.75, 1.7, .95, 1], [-1.28, 2.15, .6, 2], [1.05, 2.0, .62, 0], [-3.1, 1.2, 1.5, 2], [3.3, 1.5, 1.4, 1]];
  const ag = [0, 1, 2].map((i) => pineGeometry(60 + i, 4 + (i === 0))), I = ag.map((g, i) => { const L = A.map((a, n) => [...a, n]).filter((a) => a[3] === i), o = new THREE.InstancedMesh(g, m.pine, L.length); o.L = L.map(([x, z, h, , n]) => ({ x, y: terrain.y(x, z) - .02, z, h, n, a: r() * 6, f: r() * 6 })); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; G.add(o); return o; });
  const L = [new THREE.PointLight(0xffa63c, 0, 3.4, 1.6), new THREE.PointLight(0xffa63c, 0, 3, 1.6)]; L[0].position.set(-1.35, U[0].position.y + .28, -1.85); L[1].position.set(1.75, U[2].position.y + .3, -2.7); G.add(...L); scene.add(G);
  // the blue paper backdrop curves up from the floor to the wall
  const profile = [[16, 0], [6, 0], [0, 0], [-8, 0], [-14, 0]]; for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; profile.push([-14 - Math.sin(a) * 7, 7 - Math.cos(a) * 7]); } profile.push([-21, 16], [-21, 34]);
  const fp = [], fu = [], flap = [], FX = 24; let run = 0; profile.forEach(([z, y], j) => { if (j) run += Math.hypot(z - profile[j - 1][0], y - profile[j - 1][1]); for (let i = 0; i <= FX; i++) { const x = (i / FX - .5) * 90; fp.push(x, y, z + x * x * .004 * (z < -10 ? 1 : 0)); fu.push(x * .19, run * .19); } });
  for (let j = 0; j + 1 < profile.length; j++) for (let i = 0; i < FX; i++) { const a = j * (FX + 1) + i, b = a + FX + 1; flap.push(a, a + 1, b, a + 1, b + 1, b); }
  const fg = new THREE.BufferGeometry(); fg.setIndex(flap); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); fg.computeVertexNormals();
  const backdrop = new THREE.Mesh(fg, paperMaterial({ tint: 0x5b9ab9, folded: false, flat: false, relief: .32, fibre: .55, r: .95 })); backdrop.receiveShadow = true; scene.add(backdrop);
  // clouds: between the mountains during the flight
  const bm = [paperMaterial({ tint: 0xcfe0ea, folded: false, flat: false, relief: .9 }), paperMaterial({ tint: 0xf4f6f7, folded: false, flat: false, relief: .9, lit: .06 })];
  const B = [[-2.9, 8.35, -7.5, 2.5, 1.15], [2.9, 9.3, -8.5, 2.9, 1.25], [.2, 10.6, -10, 2.0, .85], [-6.8, 9.2, -8, 3.2, 1.4], [7.4, 8.4, -7.5, 3.2, 1.4], [5.2, 11.2, -11, 2.6, 1.1], [-10.5, 7.6, -7, 3.4, 1.5], [11, 9.8, -8, 3.2, 1.4], [-3.2, 4.75, -5.9, 3.0, .85], [2.6, 5.0, -6.3, 3.3, .9], [-1.9, 2.0, -.6, 2.4, .62], [4.6, 2.2, -.2, 2.9, .75], [-7, 4.6, -5.6, 3.4, .95], [7.8, 4.9, -5.8, 3.4, .95], [.9, 1.35, 2.35, 1.9, .46]].map(([x, y, z, w, h], i) => { const o = cloud(700 + i, w, h, bm); o.position.set(x, y, z); o.x0 = x; o.y0 = y; o.d = i % 4 * .09; o.low = i > 7; scene.add(o); return o; });

  // o: 0..1 opening; ch: lamps; cl: clouds
  return { G, backdrop, U, m, update(s, o, ch, cl) {
    G.visible = o > .001; if (G.visible) {
      T.forEach((g) => { const p = ramp(o, .10 + g.d * .035, .52 + g.d * .035), e = spring(p); g.visible = p > 0; const n = ease(0, .12, p); g.scale.set(n * lerp(.12, 1, ease(0, .8, p)) + 1e-4, Math.max(.01, e), n * lerp(.3, 1, ease(0, .8, p)) + 1e-4); });
      U.forEach((g) => { const p = ramp(o, .50 + g.d * .035, .74 + g.d * .035), e = spring(p); g.visible = p > 0; const n = ease(0, .12, p); g.scale.set(g.k * n * lerp(1.12, 1, ease(0, .7, p)) + 1e-4, g.k * Math.max(.02, e), g.k * n * lerp(.2, 1, ease(0, .5, p)) + 1e-4); });
      I.forEach((g) => { g.L.forEach((a, i) => { const d = a.z > .4 ? .6 : .32 + (a.n % 10) * .034, p = ramp(o, d, d + .3), e = spring(p), w = ease(.3, 1, p) * (1 + .12 * Math.sin(p * Math.PI)), n = ease(0, .1, p) + 1e-4; P.set(a.x, a.y, a.z); EY.set(.012 * s.wave(5, a.f), a.a + (1 - p) * 2.4, .016 * s.wave(4, a.f)); Kq.setFromEuler(EY); S.set(a.h * n * lerp(.12, 1, w), a.h * Math.max(.001, e), a.h * n * lerp(.12, 1, w)); M.compose(P, Kq, S); g.setMatrixAt(i, M); }); g.instanceMatrix.needsUpdate = true; });
    }
    const flicker = ch * (1 + .05 * s.wave(37) + .04 * s.wave(23, 1)); m.lamp.emissiveIntensity = 2.6 * flicker; m.lamp.color.setScalar(.25); L[0].intensity = 5 * flicker; L[1].intensity = 3.4 * flicker;
    B.forEach((b, i) => { const p = ramp(cl, b.d, b.d + .7), e = spring(p); b.visible = p > 0; b.scale.setScalar(Math.max(.001, e)); b.position.set(b.x0 + (b.low ? .8 : .45) * s.wave(1, i * 1.7), b.y0 + .07 * s.wave(3, i), b.position.z); b.rotation.z = .035 * s.wave(3, i + 1); });
  } };
}
