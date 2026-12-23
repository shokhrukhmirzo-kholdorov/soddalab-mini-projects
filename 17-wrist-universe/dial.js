// Dial: stone disk, hour marks, hands; the disks cut from the planet
import * as THREE from 'three';
import { ease } from '../shared/utils.js';
import { stoneMat, stoneU, metalMat } from './materials.js';
import { ring, merge } from './casing.js';

export const DR = .982;
// a faceted mark or hand: its length along y, a ridge in the middle. K: [y, half width]
function faceted(K, h) {
  const P = [], I = [], n = K.length;
  for (const [y, w] of K) P.push(-w, y, 0, 0, y, w > .001 ? h : h * .3, w, y, 0, -w, y, -h * .5, w, y, -h * .5);
  for (let i = 0; i < n - 1; i++) { const a = i * 5, b = a + 5; I.push(a, a + 1, b, b, a + 1, b + 1, a + 1, a + 2, b + 1, b + 1, a + 2, b + 2, a + 3, a, b + 3, b + 3, a, b, a + 2, a + 4, b + 2, b + 2, a + 4, b + 4); }
  for (const [i, s] of [[0, 1], [(n - 1) * 5, -1]]) for (const t of [[0, 3, 1], [3, 4, 1], [4, 2, 1]]) I.push(...(s > 0 ? t : [t[0], t[2], t[1]]).map((k) => k + i));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I);
  const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
const disk = (r, q = 96) => { const g = new THREE.CylinderGeometry(r, r, .022, q, 1).rotateX(Math.PI / 2).translate(0, 0, -.011); return g; };

export function buildDial() {
  const G = new THREE.Group(), u = stoneU(), hand = metalMat(0xffbe5c, .34, 2);
  const surface = new THREE.Mesh(disk(DR, 128), stoneMat(u)); surface.castShadow = surface.receiveShadow = true; G.add(surface);
  const edge = new THREE.Mesh(ring([[DR - .012, -.022, .003], [DR + .001, -.022, .003], [DR + .001, .010, .004], [DR - .012, .010, .004]], 128), hand); G.add(edge);
  const mark = []; for (let i = 0; i < 12; i++) {
    const b = new THREE.Mesh(faceted(i % 3 ? [[-.082, .0105], [.082, .017]] : [[-.105, .013], [.105, .021]], .024), hand), a = i / 12 * Math.PI * 2, o = new THREE.Group();
    b.position.set(0, .80, .008); o.rotation.z = -a; o.add(b); b.castShadow = true; G.add(o); mark.push(b);
  }
  const minuteMarks = new THREE.Mesh(merge(...Array.from({ length: 60 }, (_, i) => { const a = i / 60 * Math.PI * 2; return new THREE.CircleGeometry(.0052, 10).translate(Math.sin(a) * .935, Math.cos(a) * .935, .0015); })), hand); G.add(minuteMarks);
  // hands
  const handG = new THREE.Group(); G.add(handG);
  const make = (z, ...g) => { const o = new THREE.Group(), m = new THREE.Mesh(merge(...g), hand); m.castShadow = true; o.add(m); o.position.z = z; handG.add(o); return o; };
  const cap = (r, h) => new THREE.LatheGeometry([[r, -.5], [r, .02], [r * .96, .16], [r * .84, .32], [r * .62, .44], [r * .34, .50], [0, .52]].map(([x, y]) => new THREE.Vector2(x, y * h)), 40).rotateX(Math.PI / 2);   // domed: a flat surface would flash all at once
  const clock = make(.040, faceted([[-.02, .012], [.06, .014], [.34, .044], [.50, .004]], .020), cap(.062, .022));
  const minute = make(.072, faceted([[-.02, .010], [.06, .012], [.50, .036], [.79, .003]], .018), cap(.050, .022));
  const seconds = make(.100, faceted([[-.24, .009], [-.10, .009], [-.09, .0036], [.88, .0022]], .006), cap(.032, .018), new THREE.SphereGeometry(.024, 24, 12).scale(1, 1, .6).translate(0, 0, .008));
  return {
    group: G, u, hand, surface, handG,
    // marks grow 0..1; height of the hands (0 = in place)
    put({ markK, fall, sB, dB, nB }) {
      mark.forEach((b, i) => { const k = ease(i * .05, i * .05 + .4, markK); b.scale.set(1, Math.max(.001, k), Math.max(.001, k)); b.visible = k > .002; }); minuteMarks.visible = markK > .02; minuteMarks.scale.setScalar(1); edge.visible = true;
      handG.visible = fall < 3.3; [clock, minute, seconds].forEach((o, i) => { o.position.z = [.040, .072, .100][i] + Math.max(0, fall + (fall > 0 ? i * .22 * Math.min(1, fall) : 0)); });
      clock.rotation.z = -sB; minute.rotation.z = -dB; seconds.rotation.z = -nB;
    },
  };
}

// the planet and the slices that leave it
export const SR = 1.02;
export function planetCrossSection() {
  const u = stoneU(); u.uAir.value = .75; const ball = new THREE.Mesh(new THREE.SphereGeometry(SR, 96, 64), stoneMat(u, { clearcoat: .1 })); ball.castShadow = true;
  const slices = [0, 1, 2].map((i) => {
    const G = new THREE.Group(), ku = stoneU(); ku.uZ.value = .16 + i * .16; ku.uSoft.value = .5; const d = new THREE.Mesh(disk(DR, 96), stoneMat(ku, { transparent: true, depthWrite: false, blending: THREE.NormalBlending }));
    const h = new THREE.Mesh(new THREE.TorusGeometry(DR, .007, 8, 128), metalMat(0xffb95a, .25, 2, { emissive: 0x7a3d08, emissiveIntensity: .8 })); G.add(d, h); d.renderOrder = 4 - i; return { G, u: ku };
  });
  return { ball, u, slices };
}
