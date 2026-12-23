// A cliff of folded paper, the island in the clouds and the station: depot, towers, conveyors, shrubs
import * as THREE from 'three';
import { mulberry32, lerp } from '../shared/utils.js';
import { Paper, paperMat, Mesh } from './paper.js';
import { axisMatrix, DOOR } from './track.js';
import { GROUND } from './rails.js';

const PI = Math.PI, M4 = THREE.Matrix4;
// the upper outline [x, z], then the layers: [y, narrowing, shift]
function cliff(q, edge, y0, layers, seed, mk = [0, 0]) {
  const r = mulberry32(seed), n = edge.length, over = edge.map(([x, z]) => [x, y0, z]), inside = (y) => [mk[0], y, mk[1]];
  const ring = (k, dy) => edge.map(([x, z]) => [mk[0] + (x - mk[0]) * (k + (r() - .5) * .07), y0 + dy * r(), mk[1] + (z - mk[1]) * (k + (r() - .5) * .07)]), h1 = ring(.74, -.035), h2 = ring(.36, 0).map(([x, , z]) => [x, y0 - .02, z]);
  q.between(over, h1, null, { trianglesOnly: 1 }); q.between(h1, h2, null, { trianglesOnly: 2 }); q.face(h2.map(([x, , z]) => [x, y0 - .02, z]), null, .5);
  let a = over;
  layers.forEach(([y, k, s], i) => { const b = edge.map(([x, z]) => { const e = k + (r() - .5) * s;
      return [mk[0] + (x - mk[0]) * e, y0 + y * (1 + (r() - .5) * .35), mk[1] + (z - mk[1]) * e];
      });
    q.between(a, b, inside(y0 + y * .6), { trianglesOnly: 1 + i % 2 });
    a = b; });
}
const oval = (n, cx, cz, a, b, d, seed, jit = .06) => { const r = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => { const t = (i + (r() - .5) * .55) / n * 2 * PI, c = Math.cos(t), s = Math.sin(t), k = 1 + (r() - .5) * jit * 2;
    return [cx + Math.sign(c) * Math.abs(c) ** d * a * k, cz + Math.sign(s) * Math.abs(s) ** d * b * k]; }); };

export function buildCliffs(scene) {
  const stone = paperMat(0xcfc4b6, { title: 'stone', fold: .06, tone: .26, add: 'diffuseColor.rgb*=mix(vec3(.44,.47,.56),vec3(1.),smoothstep(-7.5,.1,vP.y))*(vP.y<-.32?.84:1.);', seam: .62, dense: .62, creaseGlow: 1.12 }), white = paperMat(0xf2f3f4, { title: 'building', fold: .035, tone: .1, seam: .62, dense: .9, creaseGlow: 1.05 });
  // the cliff of the visitor
  let q = new Paper(41);
  cliff(q, oval(30, -6.35, -.35, 6.6, 5.2, .72, 5, .035), GROUND, [[-1.5, .97, .10], [-3.6, .84, .2], [-6.5, .62, .22], [-11, .4, .2], [-17, .2, .1]], 12, [-6.35, -.35]);
  const m = new M4(), cliffM = Mesh(q.geo(), stone);
  axisMatrix(-7, -6.8, m);
  const e = m.elements, b = Math.atan2(-e[2], e[0]);
  cliffM.rotation.y = b;
  scene.add(cliffM);
  // island: its own origin is in the middle of the door, +x goes on along the track
  const island = new THREE.Group();
  axisMatrix(DOOR - .1, DOOR + .1, m);
  island.position.setFromMatrixPosition(m);
  island.rotation.y = Math.atan2(-m.elements[2], m.elements[0]);
  scene.add(island);
  q = new Paper(43);
  cliff(q, oval(34, 4.4, 0, 10.2, 10.6, .85, 8, .07), GROUND, [[-1.3, .99, .10], [-3.2, .86, .24], [-5.6, .62, .26], [-9, .36, .2], [-13, .16, .1]], 19, [4.4, 0]);
  const step = (cx, cz, a, b2, h, s) => cliff(q, oval(12, cx, cz, a, b2, .8, s, .06), GROUND + h, [[-h * .5, 1.03, .08], [-h - .1, 1.08, .08]], s, [cx, cz]);
  step(3.2, 5.9, 2.7, 2.2, .5, 3);
  step(6.8, -6.2, 3.4, 2.4, .7, 4);
  step(-2.6, 6.6, 1.5, 1.3, .3, 6);
  step(-2.2, -5.6, 1.9, 1.7, .36, 7);
  island.add(Mesh(q.geo(), stone));
  // depot
  q = new Paper(47);
  const W = 3.1, H = 3.3, T = 5.1, D = 8.4, dw = 1.62, dh = 2.75, y0 = GROUND, roof = (z) => T - (T - H) * Math.abs(z) / W, o = [D / 2, 1, 0];
  const front = (x, inside, deep) => { for (const s of [-1, 1]) { const zz = [dw, (dw + W) / 2, W];
      for (let i = 0; i < 2; i++) q.face([[x, y0, s * zz[i]], [x + deep * i * 0, y0, s * zz[i + 1]], [x, roof(zz[i + 1]), s * zz[i + 1]], [x, roof(zz[i]), s * zz[i]]], inside);
      q.face([[x, dh, 0], [x, dh, s * dw], [x, roof(dw), s * dw], [x, T, 0]], inside); } };
  front(0, o, 0);
  front(.22, [-9, 1, 0], 0);
  for (const s of [-1, 1]) { q.box(-.1, .26, y0, dh + .16, s * dw, s * (dw + .18));
    } q.box(-.1, .26, dh, dh + .18, -dw, dw);
  const P = 18;
  for (const s of [-1, 1]) for (let i = 0; i < P; i++) { const x0 = i / P * D, x1 = (i + 1) / P * D, z = (j) => s * (W + (j % 2 ? .1 : 0));
    q.face([[x0, y0, z(i)], [x1, y0, z(i + 1)], [x1, H, z(i + 1)], [x0, H, z(i)]], o); }
  for (const s of [-1, 1]) for (let i = 0; i < P; i++) { const f = (j) => -.35 + j / P * (D + .7), h = (j) => (j % 2 ? .09 : 0), kz = (W + .42), ky = H - .24, a = [f(i), T + .1 + h(i), 0], b2 = [f(i + 1), T + .1 + h(i + 1), 0], c = [f(i + 1), ky + .1 + h(i + 1), s * kz], d = [f(i), ky + .1 + h(i), s * kz];
    q.face([a, b2, c, d], [D / 2, 0, 0]);
    q.face([[a[0], a[1] - .14, 0], [b2[0], b2[1] - .14, 0], [c[0], c[1] - .14, c[2]], [d[0], d[1] - .14, d[2]]], [D / 2, 99, 0]);
    q.face([d, c, [c[0], c[1] - .14, c[2]], [d[0], d[1] - .14, d[2]]], [D / 2, 2, 0]);
    if (i === 0) q.face([a, d, [d[0], d[1] - .14, d[2]], [a[0], a[1] - .14, 0]], o);
    if (i === P - 1) q.face([b2, c, [c[0], c[1] - .14, c[2]], [b2[0], b2[1] - .14, 0]], o); }
  q.face([[D, y0, -W], [D, y0, W], [D, H, W], [D, T, 0], [D, H, -W]], o);
  q.face([[.1, y0 + .02, -W], [D, y0 + .02, -W], [D, y0 + .02, W], [.1, y0 + .02, W]], [4, -9, 0], .2);
  const ark = (x, z, w, h, t, yaw) => { q.m = new M4().makeTranslation(x, 0, z).multiply(new M4().makeRotationY(yaw));
    q.box(-w, -w + t, 4.2, T + h, -t * .7, t * .7);
    q.box(w - t, w, 4.2, T + h, -t * .7, t * .7);
    q.box(-w - .12, w + .12, T + h, T + h + t, -t * .9, t * .9);
    q.m = null; };
  ark(2.4, 0, .85, 1.0, .3, 0); ark(5.2, 0, 1.1, .7, .28, 0);
  // towers
  const tower = (x, z, r, h, s) => { const n = 6, p = (k, y, d = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos((i + d) / n * 2 * PI + s) * r * k, y, z + Math.sin((i + d) / n * 2 * PI + s) * r * k]), a = p(1.08, y0), b2 = p(.94, h * .72), oo = [x, h * .4, z];
    q.between(a, b2, oo, { trianglesOnly: 1 });
    for (let i = 0; i < n; i++) q.face([b2[i], b2[(i + 1) % n], [x, h, z]], oo); };
  const rr = mulberry32(9);
  for (const [cx, cz, n, h] of [[9.6, 6.6, 8, 8.4], [9.8, -5.6, 9, 9.6], [-1.6, -7.8, 5, 5.4], [6.2, -8.2, 5, 6.6]]) for (let i = 0; i < n; i++) { const a = rr() * 6.28, d = Math.sqrt(i / n) * 2.1;
    tower(cx + Math.cos(a) * d, cz + Math.sin(a) * d, lerp(.55, .28, i / n), h * lerp(1, .38, i / n) * (.9 + rr() * .2), rr()); }
  // conveyors
  const conveyor = (cx, cz, r, a0, a1, y0b, y1, w) => { const N = 22, k = (i) => { const t = i / N, a = lerp(a0, a1, t), y = lerp(y0b, y1, t) + Math.sin(t * PI) * 1.1;
      return [r - w, r + w].map((q2) => [cx + Math.cos(a) * q2, y, cz + Math.sin(a) * q2]);
      };
    for (let i = 0; i < N; i++) { const [a, b2] = k(i), [d, c] = k(i + 1), p = (v, h) => [v[0], v[1] - h, v[2]], oo = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - .16, (a[2] + c[2]) / 2];
      q.face([a, b2, c, d], oo);
      q.face([p(a, .3), p(b2, .3), p(c, .3), p(d, .3)], oo);
      q.face([a, d, p(d, .3), p(a, .3)], oo);
      q.face([b2, c, p(c, .3), p(b2, .3)], oo);
      if (i % 5 === 2) q.box((a[0] + b2[0]) / 2 - .1, (a[0] + b2[0]) / 2 + .1, y0, a[1] - .25, (a[2] + b2[2]) / 2 - .1, (a[2] + b2[2]) / 2 + .1); } };
  conveyor(3.4, 6.4, 3.3, -.5, 3.9, .1, 1.3, .34); conveyor(5.6, -6.6, 4.1, .1, -3.9, .2, 1.6, .36);
  // blocks on the yard
  for (let i = 0; i < 22; i++) { const a = rr() * 2 * PI, d = 5.4 + rr() * 3.6, x = 3.4 + Math.cos(a) * d, z = Math.sin(a) * d * 1.02, w = .14 + rr() * .26, h = .2 + rr() * .55;
    if (Math.abs(z) < 3.7) continue;
    q.m = new M4().makeTranslation(x, 0, z).multiply(new M4().makeRotationY(rr() * .6));
    q.box(-w, w, y0 - .1, y0 + h, -w * .8, w * .8);
    q.m = null; }
  island.add(Mesh(q.geo(), white));
  // boxes inside
  q = new Paper(53);
  for (const [x, z, n] of [[1.6, 2.3, 2], [2.5, 2.35, 3], [3.4, 2.3, 2], [4.4, 2.2, 3], [1.9, -2.3, 3], [2.9, -2.35, 2], [3.9, -2.3, 3], [5.2, -2.2, 3], [7.4, 1.0, 3], [7.5, 0, 2], [7.4, -1.1, 3], [6.4, 2.3, 2]]) for (let i = 0; i < n; i++) { const w = .4 - i * .03, dx = (rr() - .5) * .12;
    q.box(x + dx - w, x + dx + w, y0 + i * .62, y0 + .6 + i * .62, z - w, z + w); }
  const box = Mesh(q.geo(), paperMat(0xe9c794, { title: 'box', fold: .04, tone: .16 })); island.add(box);
  // shrubs
  q = new Paper(59);
  const ico = new THREE.IcosahedronGeometry(1, 1).attributes.position;
  for (const [x, z, n, y] of [[1.6, 4.9, 5, .5], [4.4, 5.2, 6, .5], [-2.6, 6.4, 4, .3], [4.6, -4.7, 6, .7], [7.8, -4.9, 6, .7], [-2.0, -5.0, 5, .36], [-2.6, -6.3, 4, .36], [3.2, 7.0, 4, .5]]) for (let i = 0; i < n; i++) { const r = .3 + rr() * .28, px = x + (rr() - .5) * 1.5, pz = z + (rr() - .5) * 1.0, py = GROUND + y + r * .6;
    for (let k = 0; k < ico.count; k += 3) q.face([0, 1, 2].map((v) => { const X = ico.getX(k + v), Y = ico.getY(k + v), Z = ico.getZ(k + v), d = 1 + .22 * Math.sin(X * 7 + i * 3) * Math.cos(Z * 6 + Y * 5);
      return [px + X * r * d, py + Y * r * d * .85, pz + Z * r * d];
      }), [px, py, pz]); }
  island.add(Mesh(q.geo(), paperMat(0x5f9a3c, { title: 'shrub', fold: .03, tone: .24, seam: .6, creaseGlow: 1.25 })));
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(.1, .07, 2.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.1, 1.3) }));
  lamp.position.set(3.0, 3.0, 0);
  island.add(lamp);
  const ch2 = lamp.clone();
  ch2.position.x = 6;
  island.add(ch2);
  const ray = new THREE.PointLight(0xffb46a, 26, 11, 1.7); ray.position.set(3.6, 2.5, 0); island.add(ray);
  return { island, ray, stone, white };
}
