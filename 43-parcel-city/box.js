// The parcel box: four flaps, each of corrugated cardboard with three creases. The same flaps make both the box and the opened star.
import * as THREE from 'three';
import { ease } from '../shared/utils.js';
import { Assembly, place, thick, flatShape } from './assembly.js';


export const RX = 3, RZ = 2.2, H = 1.8, THICK = .04;
const SLIT = .01, IL = [.62, .5];       // the slit of the cut; height of the lower crease (front/back, side)

// a sheet of many rows: lighter near edges and creases (worn paper). breadth(y) from left to right
function sheet(Y, L, x0, x1, uv0, creaseEnd) {
  const q = [0, .035, L * .5, L - .035, L], X = [0, .02, .5, .98, 1], isEdge = (i, j) => (i === 0 || (creaseEnd && i === 4)) ? 1.32 : (j === 0 || j === 4 || i === 4) ? 1.22 : 1;
  for (const front of [1, 0]) {            // front = the outer face (z = 0), the inner face is z = -THICK
    const p = [], n = [], u = [], c = [], ix = [];
    q.forEach((y, i) => X.forEach((k, j) => {
      const a = x0(y), b = x1(y), x = a + (b - a) * k; p.push(x, y, front ? 0 : -THICK); n.push(0, 0, front ? 1 : -1); u.push(x + uv0[0], y + uv0[1]); const s = isEdge(i, j); c.push(s, s, s);
      if (i && j) { const m = i * 5 + j; if (front) ix.push(m - 6, m - 5, m, m - 6, m, m - 1); else ix.push(m - 6, m, m - 5, m - 6, m - 1, m); }
    }));
    const g = new THREE.BufferGeometry(), f = (m, d, k) => g.setAttribute(m, new THREE.Float32BufferAttribute(d, k)); f('position', p, 3); f('normal', n, 3); f('uv', u, 2); f('color', c, 3); g.setIndex(ix);
    Y.add(g, front ? 'kraft' : 'innermost');
  }
  // corrugated edges
  for (const [a, b] of [[[x0(0), 0], [x0(L), L]], [[x1(L), L], [x1(0), 0]], [[x0(L), L], [x1(L), L]], [[x1(0), 0], [x0(0), 0]]]) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < .02) continue;
    const g = new THREE.BufferGeometry(), f = (m, d, k) => g.setAttribute(m, new THREE.Float32BufferAttribute(d, k));
    f('position', [a[0], a[1], 0, b[0], b[1], 0, b[0], b[1], -THICK, a[0], a[1], -THICK], 3); f('normal', Array(4).fill([-dy / l, dx / l, 0]).flat(), 3); f('uv', [0, 0, l, 0, l, 1, 0, 1], 2); g.setIndex([0, 1, 2, 0, 2, 3]);
    Y.add(g, 'corrugation', 0xffffff, null, { uv: [.55, 1] });
  }
}
// pieces of tiles and dashed lines printed on the inner face (seen only while the city is open)
function printed(Y, L, x0, x1, seed, q = .3) {
  const o = -THICK - .002, g = new THREE.BufferGeometry(), y0 = L * (x1(L) < .1 ? .12 : .5), y1 = L * (x1(L) < .1 ? .5 : .86), a = x0(y0), b = x1(y0), c = x0(y1), d = x1(y1), s = seed % 2 ? 1 : 0, B0 = q > .5 ? (1 - q) / 2 : s * .5 + .06, A = a + (b - a) * (B0), B = a + (b - a) * (B0 + q), C = c + (d - c) * (B0), D = c + (d - c) * (B0 + q);
  g.setAttribute('position', new THREE.Float32BufferAttribute([A, y0, o, B, y0, o, D, y1, o, C, y1, o], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(4).fill([0, 0, -1]).flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([A, y0, B, y0, D, y1, C, y1], 2)); g.setIndex([0, 2, 1, 0, 3, 2]);
  Y.add(g, 'mosaic', 0xc9a888, null, { uv: [4.2, 4.2] });
}

// kinds of flaps: front, back (width 6), right, left (width 4.4)
export const SIDE = [
  { heading: 'front', corner: 0, R: RZ, W: RX, il: 0 }, { heading: 'back', corner: Math.PI, R: RZ, W: RX, il: 0 },
  { heading: 'right', corner: Math.PI / 2, R: RX, W: RZ, il: 1 }, { heading: 'left', corner: -Math.PI / 2, R: RX, W: RZ, il: 1 },
];
const TIP = [1.25, 1.38];                       // the second crease in the triangle
// angles from the upright: 0 is vertical, positive outwards. [lower, wall, lid, tip]
const CLOSED = [0, 0, -Math.PI / 2, -Math.PI / 2];
const OPENED = { front: [1.5, 1.53, 1.6, 1.38], back: [.25, .42, 1.5, 1.0], right: [.55, .72, 1.93, 1.42], left: [.55, .76, 1.9, 1.38] };
const CREASE = { front: [0, -1.57, 1.571, 2.04], back: [0, -1.57, 1.571, 2.06], right: [0, -1.57, 1.571, 1.9], left: [0, -1.57, 1.571, 1.91] };
const STACK = [[0, -1.57, 1.571, -1.571], [0, -1.57, 1.571, 1.571]];   // the tips of front and back fold over, the side sheets slide under them

// lining sheets inside the lid: spread to the sides like a fan before the parcel lands. [x, y, turn]
const ARC = { front: [[-.35, .85, .2], [.45, .7, -.27]], back: [[-.4, .7, .24], [.4, .8, -.2]], right: [[-.3, .75, .26], [.35, .85, -.2]], left: [[-.35, .8, .22], [.3, .7, -.28]] };
const LINING = [-THICK - .02, -THICK - .006];
export const spreading = (v) => ease(32.0, 32.75, v) * (1 - ease(34.45, 34.95, v));
export const tuck = (v, side) => ease(34.95, 35.75 + side * .1, v);

function liningSheet(M, s, w0, w1, seed) {
  const x = (k, y) => s * (w0 - .3 + (w1 - w0 + .1) * k * y), pt = [[s * .04, .07], [x(1, .06), .07], [x(1, .95), 1.12], [s * .04, 1.17]], Y = new Assembly();
  if (s < 0) pt.reverse();
  const g = thick(pt, LINING[1] - LINING[0]).translate(0, 0, LINING[0]), n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(1.12), 3)); Y.add(g, seed % 2 ? 'kraft' : 'innermost');
  const a = flatShape([[-.62, -.2], [.62, -.24], [.55, .24], [-.6, .2]]).rotateY(Math.PI); Y.add(a, 'mosaic', 0xc9a888, place(s * (w0 * .42), .66, LINING[0] - .002, 0, 1, 0, s * .12), { uv: [4.2, 4.2] });
  const o = Y.mesh(M); o.userData.pt = pt.flatMap(([a, b]) => LINING.map((z) => [a, b, z])); return o;
}

const ar = (a, b, k) => a.map((x, i) => x + (b[i] - x) * (Array.isArray(k) ? k[i] : k));
export function angles(side, i, v) {
  const O = OPENED[side.heading], s = i * .13, flank = side.il;
  if (v < 20) {                           // opening: first the lid, then the walls
    const q = ease(5.2 + s, 6.5 + s, v), d = ease(5.9 + s, 7.3 + s, v);
    return ar(CLOSED, O, [d, d, q, ease(5.35 + s, 6.95 + s, v)]);
  }
  const t = 30.4 + (1 - flank) * .75, b = ease(t, t + 1.1, v), u = tuck(v, flank);
  return ar(ar(O, CREASE[side.heading], [ease(t, t + .7, v), b, b, b]), STACK[flank], flank ? [u, u, u, ease(0, .35, u)] : u);
}

export function buildFlaps(M) {
  const g = new THREE.Group(), T = SIDE.map((t, i) => {
    const w = t.W - (t.il ? THICK + .001 : 0), il = IL[t.il] + (i % 2) * .02, tL = t.R, detail = TIP[t.il], count = [il, H - il, detail, tL - detail], over = (y) => Math.max(.001, t.W * (1 - y / tL) - SLIT * 1.6);
    const breadth = [() => w, () => w, (y) => Math.min(w, over(y)), (y) => over(y + detail)], joint = [], root = new THREE.Group();
    root.rotation.y = t.corner; g.add(root);
    let parent = root;
    count.forEach((L, k) => {
      const Y = new Assembly(), f = breadth[k]; sheet(Y, L, (y) => -f(y), f, [i * 7.3, count.slice(0, k).reduce((a, b) => a + b, 0)], k < 3); if (k) printed(Y, L, (y) => -f(y), f, i + k, k > 2 ? .62 : .3);
      const o = Y.mesh(M), h = new THREE.Group(); h.add(o); o.userData.pt = [[0, -1], [0, 1], [L, 1], [L, -1]].flatMap(([y, s]) => [0, -THICK].map((z) => [s * f(y), y, z])); parent.add(h); h.position.set(0, k ? count[k - 1] : .03, k ? 0 : t.R); joint.push(h); parent = h;
    });
    const lining = [-1, 1].map((s, j) => { const o = liningSheet(M, s, breadth[2](0), breadth[2](detail), i + j); joint[2].add(o); return o; });
    return { t, joint, lining, wall: H - il };
  });
  return {
    group: g, T,
    put(angle) { T.forEach(({ t, joint }, i) => { const b = angle(t, i); joint.forEach((h, k) => { h.rotation.x = b[k] - (k ? b[k - 1] : 0); }); }); },
    closed() { this.put(() => CLOSED); },
    // the lining sheets spread; a folded tip moves by the thickness of the cardboard, otherwise it would pass through the lid
    sheets(v) {
      const k = spreading(v);
      T.forEach(({ t, joint, lining, wall }) => {
        joint[2].position.y = wall + (v > 34 ? (t.il ? 1.7 * ease(.3, 1, tuck(v, 1)) : .1 * tuck(v, 0)) : 0);
        joint[3].position.z = v > 34 && !t.il ? -.104 * tuck(v, t.il) : 0;
        lining.forEach((o, j) => { const [x, y, a] = ARC[t.heading][j]; o.position.set(x * k, y * k, 0); o.rotation.z = a * k; });
      });
    },
  };
}
// casts the closed flaps into one geometry (for the tiny box and the lid)
export function castPart(flapSet, M, extra = []) {
  flapSet.closed(); flapSet.group.updateMatrixWorld(true); const Q = [], reversed = new THREE.Matrix4().copy(flapSet.group.matrixWorld).invert();
  flapSet.group.traverse((o) => { if (o.isMesh) Q.push([o.geometry, reversed.clone().multiply(o.matrixWorld)]); });
  for (const o of extra) Q.push([o.geometry, new THREE.Matrix4()]);
  const p = [], n = [], u = [], c = [], t = [], ix = [], V = new THREE.Vector3(), N = new THREE.Matrix3();
  for (const [g, m] of Q) {
    const A = g.attributes, b = p.length / 3; N.getNormalMatrix(m);
    for (let i = 0; i < A.position.count; i++) { V.fromBufferAttribute(A.position, i).applyMatrix4(m); p.push(V.x, V.y, V.z); V.fromBufferAttribute(A.normal, i).applyMatrix3(N).normalize(); n.push(V.x, V.y, V.z); u.push(A.uv.getX(i), A.uv.getY(i)); c.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); t.push(A.aT.getX(i), A.aT.getY(i), A.aT.getZ(i)); }
    for (let i = 0; i < g.index.count; i++) ix.push(b + g.index.getX(i));
  }
  const g = new THREE.BufferGeometry(), f = (m, d, k) => g.setAttribute(m, new THREE.Float32BufferAttribute(d, k)); f('position', p, 3); f('normal', n, 3); f('uv', u, 2); f('color', c, 3); f('aT', t, 3); g.setIndex(ix);
  const o = new THREE.Mesh(g, M.mat); o.castShadow = o.receiveShadow = true; o.customDepthMaterial = M.shadow; o.frustumCulled = false; return o;
}

