// Two states of one room: old plaster and concrete; new plaster, an oak floor and an arched shell. The window frame is shared
import * as THREE from 'three';
import { Assembly, surface, box, cushion, place } from './geo.js';
import { ROOM, WINDOW, roofY } from './size.js';

const { W, EAVE, APEX, ZB, ZF, ZR, Z1 } = ROOM, D = WINDOW, SLANTED = Math.atan2(APEX - EAVE, W);
const hole = (pt) => {   // back wall: a pentagon with the window in the middle
  const s = new THREE.Shape(pt.map(([x, y]) => new THREE.Vector2(x, y))), h = new THREE.Path(); h.moveTo(-D.x, D.y0); h.lineTo(-D.x, D.y1); h.lineTo(D.x, D.y1); h.lineTo(D.x, D.y0); h.closePath(); s.holes.push(h); return new THREE.ShapeGeometry(s);
};
const roundSmall = (g, z) => g.translate(0, 0, z);

// line of the new shell (right half, from the floor to the ridge): an upright wall, a large arc, the slope of the roof
export function arcStripe(n = 40) {
  const x0 = W - .2, o = .15, P = [], yq = (x) => roofY(x, o), x2 = 1.35, y0 = .75;
  P.push([x0, 0], [x0, y0 * .5]);
  for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; P.push([a * x0 + b * x0 + c * x2, a * y0 + b * yq(x0) + c * yq(x2)]); }
  P.push([.7, yq(.7)], [0, yq(0)]); return P;
}
const pane = (P) => [...P, ...P.slice(0, -1).reverse().map(([x, y]) => [-x, y])];

function windowShelf(Y, kind, old, color) {   // depth of the window opening
  const z = ZB - .13, h = .26, my = (D.y0 + D.y1) / 2, H = D.y1 - D.y0;
  const t = (w, d, m) => Y.add(new THREE.PlaneGeometry(w, d, 8, 2), { kind, old, color, m, exF: null, ex: 0 });
  t(D.x * 2, h, place(0, D.y0, z, -Math.PI / 2)); t(D.x * 2, h, place(0, D.y1, z, Math.PI / 2)); t(h, H, place(-D.x, my, z, 0, Math.PI / 2)); t(h, H, place(D.x, my, z, 0, -Math.PI / 2));
}

export function shells() {
  const Y = new Assembly(), L = ZF - ZB, zm = (ZF + ZB) / 2, slantedU = Math.hypot(W, APEX - EAVE);
  const wall = (old, kind, color) => {
    for (const s of [-1, 1]) Y.add(surface((a, b) => [s * W, b * EAVE, old ? ZB + a * L : Z1 + (a ** 1.8) * (ZF - Z1)], 40, 6, s > 0), { kind, old, color, uvK: [0, 0] });
  };
  // ---------- old ----------
  wall(1, 0, 0xffffff);
  Y.add(roundSmall(hole([[-W, 0], [W, 0], [W, EAVE], [0, APEX], [-W, EAVE]]), ZB), { kind: 0, old: 1 });
  Y.add(new THREE.PlaneGeometry(W * 2, L), { kind: 1, old: 1, m: place(0, 0, zm, -Math.PI / 2) });
  for (const s of [-1, 1]) Y.add(surface((a, b) => [s * W * (1 - b), EAVE + (APEX - EAVE) * b, ZB + a * L], 4, 8, s < 0), { kind: 2, old: 1, uvK: [1, slantedU] });
  const crossbeam = (kind, old, color, ex) => {
    for (const s of [-1, 1]) { const m = place(s * W / 2, (EAVE + APEX) / 2 - .17, ZR, 0, 0, -s * SLANTED); Y.add(box(slantedU + .1, .30, .30, kind === 5 ? .025 : .035, 6), { kind, old, color, m, ex }); }
    Y.add(box(.22, .36, L, 0), { kind, old, color, ex: kind === 5 ? 2 : 1, m: place(0, APEX - .26, zm) });
  };
  crossbeam(2, 1, 0xffffff, 1);
  windowShelf(Y, 2, 1, 0xffffff);
  // ---------- new ----------
  const CREAM = 0xdfc8a8, arc = arcStripe(), T = pane(arc);
  wall(0, 3, CREAM);
  for (const g of [Y]) { // hidden light on the wall: the distance from the edge of the shell is in aU.x
    const t = g.t, u = g.u, p = g.p; for (let i = 0; i < t.length / 4; i++) if (t[i * 4] === 3) u[i * 2] = p[i * 3 + 2] - Z1;
  }
  for (const s of [-1, 1]) Y.add(surface((a, b) => [s * W * (1 - b), EAVE + (APEX - EAVE) * b, Z1 + (a ** 1.8) * (ZF - Z1)], 30, 6, s < 0), { kind: 3, color: CREAM, uvK: [0, 0] });
  { const u = Y.u, p = Y.p, t = Y.t; for (let i = 0; i < t.length / 4; i++) if (t[i * 4] === 3) u[i * 2] = p[i * 3 + 2] - Z1; }
  const far = (g) => { const n = g.attributes.position.count; for (let i = 0; i < n; i++) g.attributes.uv.setX(i, 9); return g; };
  // the inside of the shell (along the arc), its front edge, and light along the line of the arc on the back wall
  const yr = (a) => { const f = a * (T.length - 1), i = Math.min(T.length - 2, Math.floor(f)), k = f - i; return [T[i][0] + (T[i + 1][0] - T[i][0]) * k, T[i][1] + (T[i + 1][1] - T[i][1]) * k]; };
  const na = (T.length - 1) * 2;
  Y.add(far(surface((a, b) => [...yr(a), ZB + b * (Z1 - ZB)], na, 6, false)), { kind: 3, color: CREAM });
  Y.add(far(surface((a, b) => { const [x, y] = yr(a), k = b; const X = Math.abs(x) / (W - .2) * W, yT = Math.min(roofY(X), 9); return [x + (Math.sign(x) * X - x) * k, y + (y > .1 && Math.abs(x) < W - .21 ? (yT - y) * k : y <= .1 ? 0 : (Math.min(y, EAVE) - y) * k), Z1 - .001 * k]; }, na, 2, true)), { kind: 3, color: 0xe6d0b0 });
  const back = hole(T); far(back); Y.add(roundSmall(back, ZB), { kind: 3, color: CREAM });
  const innermost = (x, y, d) => { const mx = 0, my = 1.55, e = Math.hypot(x - mx, y - my) || 1; return [x + (mx - x) / e * d, y + (my - y) / e * d]; };
  const deep = (x, y) => { let d = 0; while (d < .85) { const [X, Yy] = innermost(x, y, d + .02); if (Math.abs(X) < D.x + .02 && Yy > D.y0 - .02 && Yy < D.y1 + .02) break; d += .02; } return d; };
  const ny = surface((a, b) => { const [x, y] = yr(a), d = b * deep(x, y), [X, Yy] = innermost(x, y, d); return [X, y < .01 ? 0 : Yy, ZB + .003]; }, na, 8, true);
  { const P = ny.attributes.position, uv = ny.attributes.uv; for (let i = 0; i < P.count; i++) uv.setX(i, .05 + uv.getY(i) * deep(...yr(uv.getX(i)))); }
  Y.add(ny, { kind: 3, color: CREAM });
  windowShelf(Y, 3, 0, 0xead6b8);
  Y.add(cushion(D.x * 2 + .16, .045, .34, .015, 0, 5), { kind: 5, color: 0xb98350, ex: 0, m: place(0, D.y0 - .02, ZB - .02) });
  Y.add(new THREE.PlaneGeometry(W * 2, L), { kind: 4, m: place(0, 0, zm, -Math.PI / 2) });
  crossbeam(5, 0, 0xc4a27c, 0);
  for (const s of [-1, 1]) Y.add(box(.022, .09, ZF - Z1, 0), { kind: 5, color: 0xb98350, ex: 2, m: place(s * (W - .011), .045, (ZF + Z1) / 2) });
  // ---------- shared: the black metal frame ----------
  const metal = (w, h, d, x, y, z = ZB - .13) => Y.add(box(w, h, d, .006, 3), { kind: 10, old: 2, color: 0x1d1c1a, m: place(x, y, z) }), H = D.y1 - D.y0, my = (D.y0 + D.y1) / 2;
  metal(D.x * 2, .065, .09, 0, D.y0 + .03); metal(D.x * 2, .065, .09, 0, D.y1 - .03); metal(.065, H, .09, -D.x + .03, my); metal(.065, H, .09, D.x - .03, my);
  for (let i = 1; i < D.column; i++) metal(i === 2 ? .062 : .042, H, .075, -D.x + i * D.x * 2 / D.column, my); for (let j = 1; j < D.row; j++) metal(D.x * 2, .038, .07, 0, D.y0 + j * H / D.row);
  return Y.finish();
}
