// Cabin: a leather tub (door lining, dashboard, console), two seats, steering wheel, screen, stitches. Forward is -x, the driver sits at z > 0.
import * as THREE from 'three';
import { smin, smax, st5, bodyF, CABLE } from './shape.js';
import { paint, merge, surface, shadeIn, box, tube, lathe, place, grad, T } from './geo.js';

const LEATHER = 0xae8055, WEAVE = 0x4a2c18, BLACK = 0x0b0b0c, METAL = 0xa9adb3, AMBER_GLOW = 0xffa030;
const ab = Math.abs, hy = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c), mx = Math.max, mn = Math.min;
const qb = (x, y, z, a, b, c, r) => { const u = ab(x) - a + r, v = ab(y) - b + r, w = ab(z) - c + r; return hy(mx(u, 0), mx(v, 0), mx(w, 0)) + mn(mx(u, v, w), 0) - r; };
const capsule = (x, y, z, A, B, r) => { const ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2], t = mx(0, mn(1, ((x - A[0]) * ax + (y - A[1]) * ay + (z - A[2]) * az) / (ax * ax + ay * ay + az * az))); return hy(x - A[0] - ax * t, y - A[1] - ay * t, z - A[2] - az * t) - r; };
const ga = (v) => Math.exp(-v * v);
export const SEAT = { x: .28, z: .37 }, STEERING_WHEEL = { x: -.17, y: .815, z: .37, bending: .40, r: .178 };

// ---------- tub, dashboard and console: one unbroken surface ----------
const X0 = -1.24, X1 = 1.16;
export function tubF(x, y, z0) {
  const z = ab(z0), old = st5(-.74, -1.24, x), waist = .845 - .19 * old - .24 * st5(.70, 1.12, x);
  const side = bodyF(x, mx(y, .30), z) * .96;                         // side wall of the body
  const pulse = smax(smax(side + .058 + .30 * old, y - waist, .05), smax(.200 + .28 * old * old - y, smax(X0 - x, x - X1, .1), .06), .05);
  const pad = .030 * ga((y - .60) / .085) * st5(-.62, -.40, x) * (1 - st5(.62, .85, x)) - .006 * ga((y - .42) / .07);   // armrest and pocket
  let inside = smax(side + .118 + pad, smax(.240 - y, smax(-.80 - x, x - .98, .1), .05), .05);
  let d = smax(pulse, -inside, .022);
  // wheel arches in the rear corners
  d = smax(d, .475 - hy(x - 1.36, y - .385), .03);
  // dashboard: the upper cushion, a groove for the line of light below it, the lower cushion
  const bx = x + .60 - .15 * z * z, edge = smax(z - .74, side + .075, .02);
  const hovered = smax(qb(bx, y - .775, 0, .205, .058, 1, .052), edge, .04), low = smax(qb(bx + .015, y - .625, 0, .165, .062, 1, .055), edge, .04);
  const floor = smax(qb(bx + .10, y - .50, 0, .16, .11, 1, .05), edge, .04);
  d = smin(d, smin(smin(hovered, low, .006), floor, .03), .020);
  // the bulge in front of the knees of the driver and the passenger
  d = smin(d, qb(x + .50, y - .57, z - .40, .10, .06, .25, .06), .05);
  // center console and armrest
  const ky = .395 + .16 * (1 - st5(-.45, -.05, x));
  d = smin(d, qb(x - .16, y - ky * .5 - .09, z, .66, ky * .5 + .02, .105, .035), .03);
  d = smin(d, qb(x - .44, y - .495, z, .25, .052, .098, .042), .008);
  // rear shelf
  d = smin(d, smax(qb(x - .98, y - .50, 0, .16, .07, 1, .05), z - .66, .05), .05);
  return d;
}
function tubColor(x, y, z, N, i) {
  const ny = N.getY(i), a = ab(z);
  if (bodyF(x, mx(y, .30), a) * .96 > -.092) return null;            // outer face of the tub: leather only
  if (y < .262 && x > -.8 && x < 1 && ny > .3 && a > .10) return [0x2a1a10, .95, T.carpet];
  if (y < .225 && ny < -.2) return [0x17181a, .6, 0, .4];
  if (x < -.36 && x > -.80 && y < .575 && a < .74) return [WEAVE, .66];
  return null;
}
// ---------- seat: cushion, side bolsters, curved backrest, headrest ----------
const EG = .30;   // angle of the backrest
export function perchF(x, y, z0) {
  const z = ab(z0);
  let d = qb((x + .02) * .99 + (y - .4) * .1, y - .375 + .07 * x, z, .265, .070, .200, .055);
  d += .0055 * ga(z / .13) * Math.cos(x * 78) * (1 - st5(.12, .20, x)) * st5(-.27, -.2, x);                  // cross folds of the cushion
  d = smin(d, capsule(x, y, z, [-.22, .425, .205], [.20, .425, .215], .052), .045);
  // the backrest in its own axes
  const c = Math.cos(EG), s = Math.sin(EG), px = x - .235, py = y - .385, u = px * c - py * s, v = px * s + py * c;
  const en = .205 - .055 * st5(.34, .60, v) + .012 * ga((v - .30) / .10), w = u - .055 * ga(z / .16) * .35;
  let q = qb(w - .035, v - .275, z, .050, .335, en, .048);
  q += .0060 * ga(z / .12) * Math.cos(v * 74) * st5(.05, .12, v) * (1 - st5(.40, .47, v));
  q = smin(q, capsule(u, v, z, [-.035, .06, .205], [-.030, .42, .185], .050), .045);
  q = smin(q, qb(u - .012, v - .660, z, .042, .088, .122 - .02 * st5(.66, .75, v), .040), .040);
  d = smin(d, q, .030);
  d = smin(d, qb(x - .02, y - .27, z, .22, .045, .17, .03), .03);
  return d;
}
// ---------- hood in front of the driver ----------
function canopyF(x, y, z) {
  const u = x + .60, v = y - .800, w = z - STEERING_WHEEL.z;
  let d = (hy(u * .60, v * 1.12, w * .66) - .118) * .95;                    // a flat egg shape
  d = smax(d, u - .135 + .35 * v, .012);                                    // a slanted cut facing the driver
  d = smax(d, -smax(hy(v * 1.12 - .012, w * .66) - .098, .100 - .35 * v - u, .010), .010);   // recess for the screen
  return d;
}
// pad of the steering wheel
const closedCurve = (P, n) => new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), true).getPoints(n);

function buildSteeringWheel() {
  const L = [], R = STEERING_WHEEL.r, P = [];
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; let y = Math.sin(a) * R; const z = Math.cos(a) * R * 1.03; if (y < -.62 * R) y = -.62 * R + (y + .62 * R) * .42; P.push([0, y, z]); }
  L.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), true), 110, .0165, 14, true), LEATHER, { r: .58, kind: T.leather }));
  // center pad and spokes (the screen is on the +x side)
  L.push(paint(lathe([[0, .030], [.036, .029], [.054, .022], [.062, .010], [.062, -.012], [.040, -.030], [0, -.032]], 40).rotateY(Math.PI / 2), LEATHER, { r: .58, kind: T.leather }));
  L.push(paint(lathe([[.0625, .012], [.0665, .008], [.0665, -.010], [.0625, -.012]], 40).rotateY(Math.PI / 2), METAL, { r: .22, m: 1 }));
  for (const s of [-1, 1]) {
    L.push(paint(box(.014, .036, .112, .006).applyMatrix4(place(-.004, .012, s * .115, .06 * s)), METAL, { r: .26, m: 1 }));
    L.push(paint(box(.008, .022, .046, .004).applyMatrix4(place(.006, .013, s * .098, .06 * s)), BLACK, { r: .3 }));
    L.push(paint(box(.012, .080, .020, .005).applyMatrix4(place(-.004, -.086, s * .022, s * .16)), METAL, { r: .26, m: 1 }));
  }
  L.push(paint(new THREE.CylinderGeometry(.030, .038, .20, 20).rotateZ(Math.PI / 2).translate(-.12, 0, 0), BLACK, { r: .6 }));
  return { geo: merge(L), rim: P };
}
// polished black panel on the console: a plate with smooth edges that lies on the leather
function consolePanel() {
  const n = 26, m = 8, P = [], I = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const x = -.335 + .515 * i / n, z = -.084 + .168 * j / m; let y = .80;
    for (let k = 0; k < 40; k++) { const d = tubF(x, y, z * .8); if (d < .0012) break; y -= d * .8; }
    const edge = j === 0 || j === m || i === 0 || i === n; P.push(x, y + (edge ? -.004 : .005), z);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return paint(g, 0x0c0d0f, { r: .16, m: .2 });
}
export function buildCabin(low) {
  const h = low ? .021 : .0175, L = [];
  const v = shadeIn(paint(surface(tubF, [-1.30, .16, 0], [1.22, .90, .92], h, true), LEATHER, { r: .60, kind: T.leather }), tubF, tubColor, true); L.push(v);
  const s = shadeIn(paint(surface(perchF, [-.36, .19, 0], [.62, 1.11, .29], low ? .0165 : .0135, true), LEATHER, { r: .56, kind: T.leather }), perchF, null, true);
  for (const q of [-1, 1]) L.push(s.clone().applyMatrix4(place(SEAT.x, 0, q * SEAT.z)));
  L.push(shadeIn(paint(surface(canopyF, [-.82, .74, .16], [-.40, .94, .58], .0125), LEATHER, { r: .60, kind: T.leather }), canopyF));
  // instrument screen and center screen
  L.push(paint(box(.010, .092, .245, .004).applyMatrix4(place(-.512, .822, STEERING_WHEEL.z, 0, 0, .34)), BLACK, { r: .12 }));
  const ek = new THREE.PlaneGeometry(.235, .10).rotateY(Math.PI / 2); L.push({ screen: ek });
  const kl = [];
  kl.push(paint(box(.018, .165, .215, .008).applyMatrix4(place(-.375, .665, 0, 0, 0, .34)), BLACK, { r: .10 }));
  for (const q of [-1, 1]) kl.push(paint(box(.022, .30, .010, .004).applyMatrix4(place(-.345, .60, q * .118, 0, 0, .40)), METAL, { r: .24, m: 1 }));
  kl.push(paint(box(.38, .008, .014, .003).applyMatrix4(place(-.02, .533, .100, 0, 0, -.10)), METAL, { r: .24, m: 1 }), paint(box(.38, .008, .014, .003).applyMatrix4(place(-.02, .533, -.100, 0, 0, -.10)), METAL, { r: .24, m: 1 }));
  // gear lever and rotary knob
  kl.push(paint(lathe([[0, .034], [.020, .033], [.029, .026], [.031, .008], [.034, 0]], 32).rotateX(-Math.PI / 2).translate(-.06, .537, 0), METAL, { r: .2, m: 1, kind: T.smooth }));
  kl.push(paint(box(.10, .030, .05, .013).applyMatrix4(place(.075, .555, 0, 0, 0, -.12)), BLACK, { r: .3 }));
  kl.push(consolePanel());
  // amber line of light and metal trim along the dashboard
  const spread = (y, dx, k) => { const P = []; for (let i = 0; i <= 24; i++) { const z = -.70 + 1.40 * i / 24; P.push([-.60 + .205 + .15 * z * z + dx, y, z * k]); } return P; };
  kl.push(paint(tube(spread(.7005, -.012, 1), .0052, 60, 8), AMBER_GLOW, { r: 1, kind: T.ray }));
  kl.push(paint(tube(spread(.7120, .000, 1), .0028, 60, 6), METAL, { r: .2, m: 1 }));
  for (const q of [-1, 1]) {   // line of light and handle on the door
    const P = []; for (let i = 0; i <= 14; i++) { const x = -.36 + 1.0 * i / 14; let z = .5; for (let k = 0; k < 24; k++) { const f = tubF(x, .715, z); z += mx(f * .8, .0004); if (f < .0015) break; } P.push([x, .715, q * (z + .001)]); }
    kl.push(paint(tube(P, .0042, 40, 8), AMBER_GLOW, { r: .8, kind: T.ray }));
    kl.push(paint(box(.11, .018, .012, .005).applyMatrix4(place(-.14, .665, q * (P[3][2] - .012 * 1 - .012))), METAL, { r: .22, m: 1 }));
  }
  for (const q of [-.53, -.24, .24, .53]) { kl.push(paint(box(.012, .024, .115, .005).applyMatrix4(place(-.375 + .15 * q * q, .672, q)), 0x141517, { r: .35, m: .5 })); for (const e of [-.005, .003]) kl.push(paint(box(.016, .0025, .106, .001).applyMatrix4(place(-.372 + .15 * q * q, .672 + e, q)), METAL, { r: .25, m: 1 })); }
  const geo = merge([...L.filter((g) => !g.screen), ...kl]);
  const screen = paint(ek, 0xffffff, { r: .2, kind: T.screen });
  return { geo, screen, steeringWheel: buildSteeringWheel(), seam: seams(), low };
}

// ---------- stitches: short pieces of thread along a path laid on the surface ----------
function lower(f, p, o) { for (let k = 0; k < 8; k++) { const d = grad(f, p[0], p[1], p[2], o); for (let i = 0; i < 3; i++) p[i] -= o[i] * Math.max(-.02, Math.min(.02, d)); } return p; }
function seams() {
  const M = [], o = [0, 0, 0], X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), Q = .0105;   // the number of stitches is the same on every device
  const path = (f, N, dx = 0, dy = 0, dz = 0) => {   // a function of the point: u -> [x,y,z]
    let e = null, assemble = 0;
    for (let i = 0; i <= 700; i++) {
      const p = N(i / 700);
      if (e) { assemble += hy(p[0] - e[0], p[1] - e[1], p[2] - e[2]); if (assemble > Q) {
        assemble = 0; const a = lower(f, [...e], o), b = lower(f, [...p], o); X.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (X.lengthSq() < 1e-12) { e = p; continue; } X.normalize(); Y.set(...o); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X);
        M.push(new THREE.Matrix4().makeBasis(X.clone(), Y.clone(), Z.clone()).setPosition(b[0] + o[0] * .0008 + dx, b[1] + o[1] * .0008 + dy, b[2] + o[2] * .0008 + dz));
      } }
      e = p;
    }
  };
  for (const q of [-1, 1]) {
    for (const s of [-1, 1]) {
      const D = [SEAT.x, 0, q * SEAT.z], c = Math.cos(EG), n = Math.sin(EG);
      path(perchF, (u) => [-.25 + .42 * u, .47, s * (.142 + .008 * u)], ...D);                                      // cushion
      path(perchF, (u) => { const v = .10 + .47 * u, w = -.02; return [.235 + w * c + v * n, .385 - w * n + v * c, s * (.138 - .030 * u * u)]; }, ...D);   // front of the backrest
      path(perchF, (u) => { const v = .20 + .42 * u, w = .10; return [.235 + w * c + v * n, .385 - w * n + v * c, s * (.120 - .02 * u)]; }, ...D);   // back of the backrest
    }
    path(perchF, (u) => { const v = .585, w = -.02; return [.235 + w * c0 + v * n0, .385 - w * n0 + v * c0, -.10 + .20 * u]; }, SEAT.x, 0, q * SEAT.z);
    path(tubF, (u) => [-.34 + .98 * u, .80, q * .80]);
    path(tubF, (u) => [-.30 + .86 * u, .645, q * .74]);
    path(tubF, (u) => [.20 + .46 * u, .56, q * .074]);
    for (const [y0, e] of [[.70, 0], [.692, 0], [.34, 0]]) path(tubF, (u) => [-.80 + 1.70 * u, y0 - .05 * (1 - u), q * 1.0]);   // outer side
  }
  for (const [y, w] of [[.80, -.36], [.792, -.36]]) path(tubF, (u) => { const z = -.68 + 1.36 * u; return [w + .15 * z * z, y, z]; });
  path(tubF, (u) => { const z = -.66 + 1.32 * u; return [-.38 + .15 * z * z, .655, z]; });
  path(canopyF, (u) => { const a = Math.PI * (.08 + .84 * u); return [-.53, .79 + .14 * Math.sin(a), STEERING_WHEEL.z + .18 * Math.cos(a)]; });
  return M;
}
const c0 = Math.cos(EG), n0 = Math.sin(EG);

export function makeCabin(S, mat) {
  const g = new THREE.Group(), steeringWheel = new THREE.Group();
  const mesh = (geo, parent, shadow = true) => { const o = new THREE.Mesh(geo, mat); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o; };
  mesh(S.geo, g);
  const ek = mesh(S.screen, g, false); ek.position.set(-.5060, .824, STEERING_WHEEL.z); ek.rotation.z = .34;
  steeringWheel.position.set(STEERING_WHEEL.x, STEERING_WHEEL.y, STEERING_WHEEL.z); steeringWheel.rotation.z = STEERING_WHEEL.bending; g.add(steeringWheel);
  const ay = new THREE.Group(); steeringWheel.add(ay); mesh(S.steeringWheel.geo, ay);
  const ipG = paint(new THREE.CapsuleGeometry(.00085, .0052, 1, S.low ? 3 : 4).rotateZ(Math.PI / 2), 0xf3dcb8, { r: .7 });
  const thread = new THREE.InstancedMesh(ipG, mat, S.seam.length + 72); S.seam.forEach((m, i) => thread.setMatrixAt(i, m));
  // the inner seam of the steering wheel rim; it does not turn because the wheel hardly moves
  const E = new THREE.Matrix4().multiplyMatrices(place(STEERING_WHEEL.x, STEERING_WHEEL.y, STEERING_WHEEL.z), new THREE.Matrix4().makeRotationZ(STEERING_WHEEL.bending));
  const P = closedCurve(S.steeringWheel.rim, 72);
  for (let i = 0; i < 72; i++) {
    const a = P[i], b = P[(i + 1) % 72], X = b.clone().sub(a).normalize(), Y = a.clone().negate().normalize(), Z = X.clone().cross(Y).normalize(); Y.crossVectors(Z, X);
    const n = Y.clone().multiplyScalar(.6).add(new THREE.Vector3(.8, 0, 0)).normalize(), z2 = X.clone().cross(n);
    thread.setMatrixAt(S.seam.length + i, E.clone().multiply(new THREE.Matrix4().makeBasis(X, n, z2).setPosition(a.clone().addScaledVector(n, .0170))));
  }
  thread.frustumCulled = false; g.add(thread);
  return { g, steeringWheel: ay, thread };
}
export { CABLE };
