// The orange courier van and its cart. Front towards +x, length 1 (scaled down later)
import * as THREE from 'three';
import { Assembly, place, box, box01, thick, flatShape, cylinder, rotary } from './assembly.js';
import { ease } from '../shared/utils.js';

const YELLOW = 0xdb5a0a, BLUE = 0x0a7f86, BLACK = 0x17120f, PANE = 0x0b1116, BREADTH = .395;
const narrow = (y) => 1 - .13 * ease(.27, .46, y);                 // gets narrower towards the top
const inset = (x) => 1 - .1 * ease(.3, .5, x) ** 2;               // the front gets narrower too

// sticks a flat shape to the surface of the body
function sideways(q, s, exit, kind, color, Y, k = 0) {
  const g = flatShape(q), P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, s * (BREADTH / 2 * narrow(y) * inset(x) + exit)); N.setXYZ(i, 0, .15, s); }
  Y.add(g, kind, color, null, { k });
}
const pull = (x0, y0, x1, y1, n = 8) => { const q = []; for (let i = 0; i <= n; i++) q.push([x0 + (x1 - x0) * i / n, y0]); for (let i = n; i >= 0; i--) q.push([x0 + (x1 - x0) * i / n, y1]); return q; };

function wheel() {
  const Y = new Assembly(), r = .083;
  Y.add(rotary([[r * .62, -.031], [r * .9, -.033], [r, -.022], [r, .022], [r * .9, .033], [r * .62, .031]], 30).rotateX(Math.PI / 2), 'paint', 0x161311);
  Y.add(rotary([[.0005, .012], [r * .2, .014], [r * .26, .004], [r * .52, .008], [r * .6, .026], [r * .66, .028]], 30).rotateX(Math.PI / 2), 'metal', 0x9a948c);
  Y.add(rotary([[.0005, -.012], [r * .2, -.014], [r * .26, -.004], [r * .52, -.008], [r * .6, -.026], [r * .66, -.028]], 30).rotateX(Math.PI / 2), 'metal', 0x9a948c);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const a = i / 8 * Math.PI * 2; Y.add(new THREE.CircleGeometry(r * .07, 8), 'paint', 0x14110f, place(Math.cos(a) * r * .4, Math.sin(a) * r * .4, s * .012, s > 0 ? 0 : Math.PI)); }
  return Y;
}

export function buildCar(M) {
  const Y = new Assembly(), G = [[-.305, 0], [.312, 0]], GR = .099;
  const arc = (cx) => { const q = []; for (let i = 0; i <= 12; i++) { const a = Math.PI - i / 12 * Math.PI; q.push([cx + Math.cos(a) * GR, .083 + Math.sin(a) * GR]); } return q; };
  const profile = [[-.49, .083], ...arc(G[0][0]), ...arc(G[1][0]), [.485, .083], [.497, .13], [.49, .2], [.462, .238], [.372, .278], [.33, .325], [.232, .43], [.2, .45], [.14, .459], [-.2, .462], [-.45, .458], [-.482, .44], [-.492, .4]];
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(profile.map(([x, y]) => new THREE.Vector2(x, y))), { depth: BREADTH - .04, bevelEnabled: true, bevelSize: .014, bevelThickness: .02, bevelOffset: -.014, bevelSegments: 4, steps: 1 }).translate(0, 0, -(BREADTH - .04) / 2);
  { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) * narrow(P.getY(i)) * inset(P.getX(i))); g.computeVertexNormals(); }
  Y.add(g, 'paint', YELLOW);
  for (const s of [-1, 1]) {
    sideways(pull(-.478, .232, .3, .288, 20), s, .0022, 'paint', BLUE, Y);
    sideways([[.105, .3], [.342, .3], [.318, .325], [.224, .425], [.105, .43]], s, .0026, 'paint', BLACK, Y);
    sideways([[.118, .31], [.325, .31], [.305, .332], [.216, .416], [.118, .42]], s, .0036, 'glass', PANE, Y);
    for (const [x0, y0, x1, y1] of [[.088, .12, .091, .44], [-.13, .1, -.127, .44], [-.42, .1, -.417, .44], [-.417, .205, -.13, .208], [.352, .12, .355, .27]]) sideways(pull(x0, y0, x1, y1, 2), s, .003, 'paint', 0x7a2f05, Y);
    sideways(pull(-.19, .1, .2, .128, 6), s, .004, 'paint', BLACK, Y);
    sideways(pull(.105, .208, .145, .222, 1), s, .008, 'paint', BLACK, Y); sideways(pull(-.118, .262, -.075, .274, 1), s, .008, 'paint', BLACK, Y);
    // wheel arch
    for (const [cx] of G) { const t = [], i = []; for (let k = 0; k <= 12; k++) { const a = Math.PI - k / 12 * Math.PI; t.push([cx + Math.cos(a) * (GR + .012), .083 + Math.sin(a) * (GR + .012)]); i.push([cx + Math.cos(a) * GR, .083 + Math.sin(a) * GR]); } sideways([...t, ...i.reverse()], s, .005, 'paint', BLACK, Y); }
    // mirror
    Y.add(box(.012, .012, .05), 'paint', BLACK, place(.268, .318, s * .195)); Y.add(thick([[-.012, -.03], [.014, -.03], [.018, .028], [-.01, .032]], .03, .006), 'paint', BLACK, place(.268, .335, s * .222 - .015));
    // headlights
    Y.add(thick([[-.034, -.02], [.038, -.024], [.032, .012], [-.03, .026]], .014, .005), 'ray', 0xffe9c4, place(.474, .2, s * .125, Math.PI / 2 - s * .28, 1, -.3), { k: 2.6 });
    Y.add(box(.012, .1, .026), 'ray', 0xa01208, place(-.497, .2, s * .166), { k: .55 });
    Y.add(box(.008, .012, .04), 'ray', 0xff9a20, place(.5, .115, s * .14), { k: .6 });
  }
  // windscreen: a slanted surface
  const a = [.235, .428], b = [.336, .322], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L * 1;
  for (const [exit, k, kind, c] of [[.002, 1.03, 'paint', BLACK], [.0035, .95, 'glass', PANE]]) {
    const w1 = BREADTH / 2 * .86 * k, w2 = BREADTH / 2 * .93 * k, e = (1 - k) * .5, P = [[a[0] + dx * e, a[1] + dy * e, w1], [b[0] - dx * e, b[1] - dy * e, w2]], gg = new THREE.BufferGeometry(), v = [];
    for (const [x, y, w] of P) for (const s of [-1, 1]) v.push(x + Math.abs(nx) * exit * 2, y + Math.abs(ny) * exit * 2, s * w);
    gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); gg.setIndex([0, 1, 2, 2, 1, 3]);
    gg.setAttribute('normal', new THREE.Float32BufferAttribute(Array(4).fill([.72, .69, 0]).flat(), 3)); Y.add(gg, kind, c);
  }
  for (const z of [-.06, .07]) Y.add(box(.004, .11, .004), 'paint', BLACK, place(.338, .328, z, 0, 1, z * 4, .76));
  // grille, bumper, number plate
  Y.add(box(.016, .058, .19), 'paint', BLACK, place(.49, .172, 0)); for (let i = 0; i < 4; i++) Y.add(box(.006, .004, .18), 'metal', 0x9a948c, place(.5, .18 + i * .013, 0));
  Y.add(thick([[-.05, 0], [.03, 0], [.034, .035], [.02, .062], [-.05, .062]], .35, .012), 'paint', BLACK, place(.478, .078, -.175)); Y.add(box(.006, .02, .09), 'paint', 0xd8d2c4, place(.516, .098, 0));
  Y.add(box(.04, .05, .36), 'paint', BLACK, place(-.488, .078, 0)); Y.add(box(.004, .33, .004), 'paint', 0x7a2f05, place(-.494, .12, 0));
  for (const z of [-.085, .085]) Y.add(box(.004, .09, .11), 'glass', PANE, place(-.4955, .32, z));
  Y.add(box(.9, .06, .3), 'paint', 0x0d0b0a, place(0, .06, 0));
  const g0 = new THREE.Group(), carBody = Y.mesh(M), W = wheel(), gg = [], single = W.mesh(M); g0.add(carBody);
  for (const [x] of G) for (const s of [-1, 1]) { const o = new THREE.Mesh(single.geometry, M.mat); o.castShadow = true; o.customDepthMaterial = M.shadow; o.position.set(x, .083, s * .168); g0.add(o); gg.push(o); }
  return { group: g0, spin(path) { for (const o of gg) o.rotation.z = -path / .083; } };
}

export function buildCart(M) {
  const Y = new Assembly();
  Y.add(box(.9, .07, .56), 'paint', YELLOW, place(0, .2, 0)); Y.add(box(.92, .03, .58), 'paint', BLACK, place(0, .18, 0));
  for (const x of [-.3, .3]) for (const s of [-1, 1]) { Y.add(new THREE.CylinderGeometry(.12, .12, .07, 18).rotateX(Math.PI / 2), 'paint', 0x161311, place(x, .12, s * .25)); Y.add(new THREE.CylinderGeometry(.055, .055, .074, 12).rotateX(Math.PI / 2), 'metal', 0x9a948c, place(x, .12, s * .25)); }
  for (const s of [-1, 1]) Y.add(cylinder(.022, .022, .62, 8), 'metal', 0x9a948c, place(-.42, .25, s * .22)); Y.add(new THREE.CylinderGeometry(.026, .026, .5, 8).rotateX(Math.PI / 2), 'paint', BLUE, place(-.42, .86, 0));
  Y.add(box01(.6, .3, .46), 'cardboard', 0xffffff, place(.06, .27, 0)); Y.add(box(.61, .31, .045), 'paint', BLUE, place(.06, .268, 0)); Y.add(box(.045, .312, .47), 'paint', BLUE, place(.06, .268, 0));
  return Y.mesh(M);
}
