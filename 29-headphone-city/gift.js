// Cardboard box (opens like a flower), wrapping paper, ribbon, bow and coin
import * as THREE from 'three';
import { mat, rayMat, part, unite, mesh, box, crossSectionPath, crossSectionSoft } from './materials.js';
import { ease, lerp } from '../shared/utils.js';

export const HALF = 1.12, SCORE = 1.28;
const CREAM = 0xf6e5cc, TAPE = 0xd9481f;
export function buildGift() {
  const G = new THREE.Group(), q = .05, dev = [];
  // walls: slightly wider at the top, with soft edges
  for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(HALF * 2, SCORE, q, 8, 8, 1).translate(0, SCORE / 2, HALF - q / 2), P = g.attributes.position; for (let j = 0; j < P.count; j++) P.setZ(j, P.getZ(j) - .012 * Math.sin(P.getY(j) / SCORE * Math.PI)); g.computeVertexNormals(); dev.push(part(g, i % 2 ? CREAM : 0xfaebd4, { r: [0, i * Math.PI / 2, 0] })); }
  dev.push(part(new THREE.BoxGeometry(HALF * 2, .05, HALF * 2), 0xe8cfae, { p: [0, .025, 0] }));
  const mD = mat('paper', { r: .78, env: .7 }), mQ = mat('paper', { r: .78, env: .7 }); G.add(mesh(unite(dev), mD));
  // flaps: a triangle on each side, the tip reaches just past the middle; with side folds
  const fl = [];
  for (let i = 0; i < 4; i++) {
    const o = new THREE.Group(), h = new THREE.Group(); o.rotation.y = i * Math.PI / 2; h.position.set(0, SCORE, HALF - .02); o.add(h); G.add(o);
    const s = new THREE.Shape(), a = HALF - .015, l = HALF + .03; s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a * .5, l * .5); s.lineTo(.035, l - .02); s.quadraticCurveTo(0, l + .01, -.035, l - .02); s.lineTo(-a * .5, l * .5); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2 }).rotateX(-Math.PI / 2);
    h.add(mesh(unite([part(g, i % 2 ? CREAM : 0xfcefda)]), mQ)); h.userData.y = i % 2 ? .014 : 0; fl.push(h);
  }
  // ribbon: rises from below and meets at the top
  const lm = mat('plain', { r: .32, env: 1.2 }), side = [], kick = [], LW = .36;
  for (let i = 0; i < 4; i++) { const o = new THREE.Group(); o.rotation.y = i * Math.PI / 2; const a = mesh(unite([part(box(LW, 1, .022, .01).translate(0, .5, 0), TAPE)]), lm), b = mesh(unite([part(box(LW, .022, 1, .01).translate(0, 0, -.5), TAPE)]), lm); a.position.set(0, 0, HALF + .012); b.position.set(0, SCORE + .062, HALF + .02); o.add(a, b); G.add(o); side.push(a); kick.push(b); }
  // bow: two loops, a knot, two tails
  const B = new THREE.Group(), bl = [], wide = (k) => [[-.19 * k, -.011], [.19 * k, -.011], [.19 * k, .011], [-.19 * k, .011]];
  for (const s of [-1, 1]) {
    const H = new THREE.CatmullRomCurve3([[0, .06], [.24, .24], [.58, .44], [.86, .40], [.90, .20], [.66, .08], [.32, .05], [0, .03]].map(([x, y]) => new THREE.Vector3(s * x, y, s * .05)), false, 'centripetal');
    bl.push(part(crossSectionPath((u, o) => H.getPoint(u, o), 48, wide(1), (u) => .55 + .55 * Math.sin(u * Math.PI)), 0xe2552a));
    const D = new THREE.CatmullRomCurve3([[0, .05], [.28, .07], [.58, .035], [.86, .05], [1.02, .02]].map(([x, y]) => new THREE.Vector3(s * x, y, .18 + x * .34)), false, 'centripetal'); bl.push(part(crossSectionPath((u, o) => D.getPoint(u, o), 26, wide(.8), (u) => .7 + .4 * u), TAPE));
  }
  bl.push(part(box(.26, .19, .34, .08, 4), 0xe65c30, { p: [0, .09, 0] })); B.add(mesh(unite(bl), lm)); B.position.y = SCORE + .07; G.add(B);
  return { G, update(y) {   // y: 0 open, 1 wrapped
    fl.forEach((h, i) => { const k = ease(i % 2 ? .10 : 0, i % 2 ? .46 : .36, y); h.rotation.x = lerp(2.12 + (i % 2) * .16, 0, k); h.position.y = SCORE + h.userData.y * k; });
    const w = lerp(-.25, SCORE + .2, ease(.42, .72, y)); mD.userData.u.cutU.value = w; mQ.userData.u.cutU.value = w > SCORE - .02 ? lerp(-.2, .3, ease(SCORE - .02, SCORE + .2, w)) : -.2;
    const a = ease(.60, .78, y), b = ease(.75, .88, y), c = ease(.84, 1, y); for (const o of side) { o.visible = a > .001; o.scale.y = Math.max(.001, a * (SCORE + .07)); } for (const o of kick) { o.visible = b > .001; o.scale.z = Math.max(.001, b * (HALF + .02)); } B.visible = c > .001; B.scale.set(Math.max(.001, c), Math.max(.001, c * (1 + .18 * Math.sin(c * Math.PI))), Math.max(.001, .4 + .6 * c));
  } };
}

export function buildCoin() {
  const G = new THREE.Group(), p = [[0, .036], [.24, .036], [.262, .040], [.272, .058], [.312, .062], [.322, .052]], n = [...p, ...p.map(([r, z]) => [r, -z]).reverse()], g = new THREE.LatheGeometry(n.map(([r, z]) => new THREE.Vector2(r, z)), 80).rotateX(Math.PI / 2), l = [part(g, 0xeebb5c)];
  const t = 72; for (let i = 0; i < t; i++) { const a = i / t * Math.PI * 2; l.push(part(new THREE.BoxGeometry(.014, .013, .092), 0xe9a52c, { r: [0, 0, a], p: [Math.cos(a) * .323, Math.sin(a) * .323, 0] })); }
  // pattern on its face: an abstract eight-pointed star (not a copy of real money)
  for (const z of [-1, 1]) { const s = new THREE.Shape(); for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? .105 : .165; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } l.push(part(new THREE.ExtrudeGeometry(s, { depth: .010, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 2 }), 0xffcb5c, { r: [0, z < 0 ? Math.PI : 0, 0], p: [0, 0, z * .036] }));
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; l.push(part(new THREE.SphereGeometry(.008, 6, 5), 0xffd070, { p: [Math.cos(a) * .222, Math.sin(a) * .222, z * .038] })); } }
  G.add(mesh(unite(l), mat('plain', { r: .24, m: 1, env: 1.35 }))); return G;
}
