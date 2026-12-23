// Garden lamps and string lights on the ground: they light up one after another when the sun is low
import * as THREE from 'three';
import { ease, mulberry32 } from '../shared/utils.js';
import { V3, surface, surfaceNormal, headed } from './size.js';
import { M, Builder } from './materials.js';
import { head } from './planet.js';

export const LAMP_SHADE = [[.36, 1.2], [-.34, 1.62], [.68, 1.92], [-.36, 2.42], [1.45, 1.12], [-1.62, .86], [-1.5, 1.78]];
const GARLAND = [[[-1.95, -.5], [-1.78, .5], [-1.62, .94], [-1.35, 1.35], [-1.58, 1.74], [-1.2, 2.12]], [[.42, 1.14], [.85, 1.28], [1.42, 1.2], [1.95, .95], [2.2, .5]], [[-1.15, 2.42], [-.75, 2.5], [-.32, 2.36], [.25, 2.12], [.7, 1.98], [1.3, 1.92], [1.75, 1.6]]];

export function buildLamp() {
  const G = new THREE.Group(), A = new Builder(), d = V3(), n = V3(), UP = V3(0, 1, 0), place = [], q = new THREE.Quaternion(), r = mulberry32(14);
  const al = { r: .5, m: .7 }, FN = 0x4a4238, b = .088, h = .15;
  LAMP_SHADE.forEach(([x, z], i) => {
    const p = surface(headed(x, z, d)); surfaceNormal(d, n); n.lerp(UP, .75).normalize(); q.setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, i * .7 + .3)); const m = new THREE.Matrix4().compose(p, q, V3(1, 1, 1)), F = new Builder();
    F.box(b + .02, .014, b + .02, FN, { ...al, p: [0, .02, 0] }).box(b + .03, .012, b + .03, FN, { ...al, p: [0, h + .03, 0] }).box(b * .6, .02, b * .6, FN, { ...al, p: [0, h + .044, 0] }).add(new THREE.TorusGeometry(.018, .003, 6, 16), FN, { ...al, p: [0, h + .066, 0] });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.box(.009, h, .009, FN, { ...al, p: [sx * b / 2, .02 + h / 2, sz * b / 2] });
    F.box(b - .012, h - .012, b - .012, 0xff9a34, { r: .4, e: -1.25, p: [0, .022 + h / 2, 0] }).cylinder(.014, .016, .05, 0xffc070, { e: -2.6, p: [0, .05, 0], n: 10 });
    F.geo().applyMatrix4(m); A.g.push(F.geo().applyMatrix4(m)); place.push(V3(0, .1, 0).applyMatrix4(m));
  });
  // string lights: a thin wire and small bulbs
  const pt = []; GARLAND.forEach((S, k) => {
    const L = new THREE.CatmullRomCurve3(S.map(([x, z]) => { const p = surface(headed(x, z, d)); return p.addScaledVector(surfaceNormal(d, n), .05); })), P = L.getSpacedPoints(120).map((p, i) => { surface(headed(p.x, p.z, d), p); surfaceNormal(d, n); return head(p) ? p.addScaledVector(n, .078 + .012 * Math.sin(i * .9 + k) + .012 * Math.sin(i * .37)) : p.addScaledVector(n, -.01); });   // at the path the wire runs under the stones
    A.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 220, .0028, 5), 0x2b2a22, { r: .8 });
    for (let i = 1; i < 120; i += 2) if (head(P[i], .03)) pt.push({ p: P[i].clone().add(V3((r() - .5) * .02, .008, (r() - .5) * .02)), t: k * .16 + i / 120 * .5, o: .0085 + r() * .005 });
  });
  const I = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), pt.length), m = new THREE.Matrix4(), c = new THREE.Color(); I.frustumCulled = false;
  pt.forEach((o, i) => { I.setMatrixAt(i, m.makeScale(o.o, o.o, o.o).setPosition(o.p)); I.setColorAt(i, c.set(0)); }); G.add(A.mesh(), I);
  return { group: G, place, garland: GARLAND, update(k, wave) { pt.forEach((o, i) => { const y = .05 + ease(o.t, o.t + .2, k) * (1.9 + .5 * wave(9, i * 1.7)); I.setColorAt(i, c.setRGB(1.5 * y, .6 * y, .11 * y)); }); I.instanceColor.needsUpdate = true; } };
}
