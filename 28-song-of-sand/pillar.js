// Golden pillar: faceted, with a thin waist and a spear tip; a grain of light sits in its "eye"
import * as THREE from 'three';
import { brass } from './record.js';
import { ease } from '../shared/utils.js';

export const PILLAR_H = .78, EYE_Y = .505;
// along y: half width, half depth, half width of the eye (the hole)
const profileAt = (y) => {
  const K = [[0, .108], [.02, .106], [.06, .090], [.14, .068], [.26, .053], [.36, .056], [.43, .078], [.50, .098], [.54, .090], [.62, .056], [.70, .026], [.78, .001]]; let i = 1; while (i < K.length - 1 && K[i][0] < y) i++;
  const f = (y - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), w = K[i - 1][1] + (K[i][1] - K[i - 1][1]) * Math.min(1, f), e = y > .415 && y < .60 ? .058 * Math.sin(Math.PI * Math.min(1, y < EYE_Y ? (y - .415) / (2 * (EYE_Y - .415)) : .5 + (y - EYE_Y) / (2 * (.60 - EYE_Y)))) ** 1.05 : 0;
  return [w, w * .74, e];
};
function geo() {
  const p = [], uv = [], n = 72, single = (s) => {         // s: the left (-1) or right (+1) half, with a six-sided section
    const h = Array.from({ length: n + 1 }, (_, i) => { const y = PILLAR_H * (i / n), [w, d, e] = profileAt(y), t = Math.max(0, 1 - e / .058 * .35);
      return [[e, d * .80 * t], [e + (w - e) * .42, d * t], [w, d * .30], [w, -d * .30], [e + (w - e) * .42, -d * t], [e, -d * .80 * t]].map(([x, z]) => [x * s, y, z]); });
    for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const a = h[i][k], b = h[i][(k + 1) % 6], c = h[i + 1][k], d = h[i + 1][(k + 1) % 6], q = s > 0 ? [a, b, c, c, b, d] : [a, c, b, b, c, d]; for (const v of q) { p.push(...v); uv.push(0, 0); } }
  };
  single(1); single(-1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
let G0 = null;
export function buildPillar() {
  const G = new THREE.Group(), m = brass(0xe6b04e, .25, .12); m.side = THREE.DoubleSide; const t = new THREE.Mesh(G0 ||= geo(), m); t.castShadow = t.receiveShadow = true; G.add(t);
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffffff }), ray = new THREE.Mesh(new THREE.SphereGeometry(.036, 24, 16), glowM); ray.position.y = EYE_Y - .004; G.add(ray); const eye = new THREE.Vector3();
  return Object.assign(G, { eye, update(j, k, clock) {      // k 0..1: rises out of the sand
    const e = ease(.04, .92, k), y = j.y - (1 - e) * (PILLAR_H + .10); G.visible = k > .001; G.position.set(j.x, y - .035, j.z); G.rotation.y = j.turn - (1 - e) * 1.5; const l = ease(.6, 1, k) * (.9 + .1 * Math.sin(clock)); glowM.color.setRGB(.5 + 5.5 * l, .16 + 2.4 * l, .03 + .45 * l); eye.set(j.x, y + EYE_Y - .035, j.z); return l; } });
}
