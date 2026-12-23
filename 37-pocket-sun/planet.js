// Tiny planet: ball of soil, rocks, stone path
import * as THREE from 'three';
import { mulberry32, ease } from '../shared/utils.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, KIND, Builder, markOut } from './materials.js';
import { V3, surface, surfaceNormal, headed, pole } from './size.js';

export const LANE = [[.1, .98, .2], [.02, 1.22, .19], [.16, 1.46, .2], [.02, 1.72, .21], [.2, 1.98, .21], [.08, 2.24, .22], [.26, 2.48, .2], [.14, 2.7, .19]];
export const TREE = [1.86, -.62];

// large rock: a ball cut by planes
function cliff(seed) {
  const r = mulberry32(seed), g = mergeVertices(new THREE.IcosahedronGeometry(1, 8).deleteAttribute('normal').deleteAttribute('uv')), P = g.attributes.position, v = V3();
  const cut = Array.from({ length: 13 }, () => [V3(r() - .5, r() - .5, r() - .5).normalize(), .62 + r() * .26]);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); for (const [n, h] of cut) { const d = v.dot(n) - h; if (d > 0) v.addScaledVector(n, -d * .9); }
    v.multiplyScalar(1 + .035 * Math.sin(v.x * 9 + seed) * Math.sin(v.y * 8) + .02 * Math.sin(v.z * 19 + v.x * 13)); P.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.count * 2), 2)); return markOut(g, 0x84837f, { t: KIND.stone, r: .92 });
}

export function buildPlanet({ lite }) {
  const G = new THREE.Group(), ball = mergeVertices(new THREE.IcosahedronGeometry(1, lite ? 44 : 70).deleteAttribute('uv').deleteAttribute('normal')), P = ball.attributes.position, d = V3(), p = V3();
  for (let i = 0; i < P.count; i++) { surface(d.fromBufferAttribute(P, i).normalize(), p); P.setXYZ(i, p.x, p.y - .012, p.z); }
  ball.computeVertexNormals(); markOut(ball, 0xffffff, { t: KIND.spotAt, r: 1 }); const spotAt = new THREE.Mesh(ball, M.base); spotAt.castShadow = spotAt.receiveShadow = true; G.add(spotAt);

  // rocks: [azimuth, angle from the top, size]; the front and the sides are placed by hand, the others are random
  const Q = [[-4, 66, .62], [14, 71, .4], [-19, 73, .42], [-31, 60, .44], [-44, 68, .52], [-54, 52, .34], [-62, 62, .5], [-78, 55, .44], [-92, 66, .5], [34, 68, .5], [47, 60, .46], [60, 66, .5], [72, 50, .42], [58, 44, .3], [88, 60, .5], [-53, 47, .22], [-47, 39, .2], [-70, 38, .24], [-100, 40, .34], [104, 48, .4], [24, 80, .55], [0, 88, .6], [-28, 86, .55], [-52, 82, .6], [50, 84, .6], [76, 80, .55], [-80, 80, .6], [44, 36, .2], [38, 31, .13], [-24, 47, .16]], r = mulberry32(5);
  for (let i = 0; i < 26; i++) Q.push([110 + r() * 140, 38 + r() * 55, .25 + r() * .35]);
  for (let i = 0; i < 46; i++) Q.push([r() * 360, 92 + r() * 80, .3 + r() * .5]);
  const places = [], kind = 4, counter = Array.from({ length: kind }, (_, k) => Q.filter((_, i) => i % kind === k)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), n = V3(), s = V3(), UP = V3(0, 1, 0), c = new THREE.Color();
  counter.forEach((L, k) => {
    const I = new THREE.InstancedMesh(cliff(11 + k * 7), M.base, L.length); I.castShadow = I.receiveShadow = true; I.frustumCulled = false;
    L.forEach(([a, b, o], i) => {
      pole(a, b, d); surface(d, p); surfaceNormal(d, n); q.setFromUnitVectors(UP, n).multiply(qa.setFromAxisAngle(UP, r() * 6.3)); s.set(o * (.95 + r() * .4), o * (.62 + r() * .25), o * (.85 + r() * .3));
      places.push({ p: p.clone(), o, n: n.clone() }); I.setMatrixAt(i, m.compose(p.addScaledVector(n, -o * .1), q, s)); I.setColorAt(i, c.setHSL(.09, .03, .38 + r() * .16).multiplyScalar(2.1));
    }); G.add(I);
  });

  // path: flat stones with rounded edges
  const Y = new Builder(), stone = (o) => { const S = new THREE.Shape(), k = 11; const B = Array.from({ length: k }, (_, i) => { const a = i / k * 6.2832, w = o * (.86 + r() * .24); return new THREE.Vector2(Math.cos(a) * w * 1.16, Math.sin(a) * w * .74); }); S.setFromPoints(new THREE.SplineCurve([...B, B[0]]).getPoints(40)); const g = new THREE.ExtrudeGeometry(S, { depth: .03, bevelEnabled: true, bevelSize: .018, bevelThickness: .014, bevelSegments: 3, curveSegments: 20 }); g.rotateX(-Math.PI / 2); return g; };
  for (const [x, z, o] of LANE) { headed(x, z, d); surface(d, p); surfaceNormal(d, n); Y.add(stone(o * .72), 0xb9b2a6, { t: KIND.plain, r: .88, M: new THREE.Matrix4().compose(p.addScaledVector(n, .012), q.setFromUnitVectors(UP, n), s.setScalar(1)) }); }
  G.add(Y.mesh()); return { group: G, places };
}
// for grass, flowers and lamps: is this spot free (no house, no path)
export function head(p, edge = 0) {
  if (p.y > -.5 && Math.abs(p.x) < 1.27 + edge && p.z < .97 + edge && p.z > -.8 - edge) return false;
  return !LANE.some(([x, z, o]) => p.y > -2 && Math.hypot((p.x - x) / 1.12, p.z - z) < o * .78 + edge);
}
export const front = (d) => ease(-.75, .1, d.y);
