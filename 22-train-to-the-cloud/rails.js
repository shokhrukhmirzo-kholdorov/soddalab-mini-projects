// Railway: every confirmed chunk unfolds ahead out of folded paper; hanging folds and a column below, a gate where it was cut
import * as THREE from 'three';
import { ease, lerp, mulberry32 } from '../shared/utils.js';
import { Paper, paperMat, Mesh } from './paper.js';
import { PACE, CHUNKS, UNIT, axisMatrix, point } from './track.js';
import { letterGeo } from './envelope.js';

const PI = Math.PI, M4 = THREE.Matrix4, YH = PACE / 2, K0 = -4, K1 = 35, NK = K1 - K0;
export const GROUND = -.16;   // ground of the cliff and the island: below the rails

function halfGeo() {
  const q = new Paper(9), h = YH + .004;
  for (const z of [-1, 1]) { q.box(0, h, -.31, -.07, z * .54, z * .72, .45); q.box(0, h, -.055, 0, z * .425, z * .475, .9); }
  for (const x of [.22, .66]) q.box(x - .13, x + .13, -.17, -.055, -.54, .54, .3 + x * .5); return q.geo();
}
function hangingGeo() {   // the fold below: hanging triangles like the flap of an envelope
  const q = new Paper(14), h = YH, y = -.31, A = [h * .5, -1.25, 0], c = [[0, y, -.7], [h, y, -.7], [h, y, .7], [0, y, .7]], o = [h / 2, -.5, 0];
  for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], m = [(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2];
    q.face([a, m, A], o);
    q.face([m, b, A], o); }
  for (const s of [-1, 1]) { const u = [h * .62, -.98, s * 1.28], a = [.03, y + .05, s * .7], b = [h - .03, y + .05, s * .7], m = [h * .5, -.62, s * .86];
    q.face([a, m, u], null);
    q.face([m, b, u], null);
    q.face([a, b, m], null);
    } return q.geo();
}
function columnGeo() {
  const q = new Paper(17), sections = [[-.31, 1.6, .62], [-1.15, 1.05, .58], [-2.3, .62, .5], [-4.2, .4, .42], [-8, .34, .38], [-15, .3, .34]].map(([y, x, z]) => [[-x, y, -z], [0, y, -z * 1.12], [x, y, -z], [x * 1.04, y, 0], [x, y, z], [0, y, z * 1.12], [-x, y, z], [-x * 1.04, y, 0]]);
  for (let i = 1; i < sections.length; i++) q.between(sections[i - 1], sections[i], [0, (sections[i][0][1] + sections[i - 1][0][1]) / 2, 0], { trianglesOnly: 1 + i % 2 });
  return q.geo();
}
function gateGeo() {
  const q = new Paper(23), t = .1, x = .11, inside = [[.82, -.3], [.82, 1.92], [.6, 2.16], [-.6, 2.16], [-.82, 1.92], [-.82, -.3]], outer = [[1.02, -.3], [1.02, 2.02], [.7, 2.36], [-.7, 2.36], [-1.02, 2.02], [-1.02, -.3]], P = ([z, y], s) => [s * x, y, z];
  for (let i = 0; i < 5; i++) { const a = inside[i], b = inside[i + 1], c = outer[i + 1], d = outer[i], o = [0, (a[1] + b[1] + c[1] + d[1]) / 4, (a[0] + b[0] + c[0] + d[0]) / 4];
    for (const s of [1, -1]) q.face([P(a, s), P(b, s), P(c, s), P(d, s)], o);
    q.face([P(a, 1), P(b, 1), P(b, -1), P(a, -1)], o);
    q.face([P(d, 1), P(c, 1), P(c, -1), P(d, -1)], o); }
  for (const z of [-1, 1]) q.box(-.2, .2, -.42, -.12, z * .7, z * 1.1); return q.geo(t);
}
function crystalGeo() {
  const q = new Paper(3), n = 6, h = (r, y, b = 0) => Array.from({ length: n }, (_, i) => [Math.cos((i + b) / n * 2 * PI) * r, y, Math.sin((i + b) / n * 2 * PI) * r]), a = h(.13, .4), b = h(.3, .12, .5), c = h(.27, -.08), o = [0, 0, 0];
  q.between(a, b, o, { trianglesOnly: 1 });
  q.between(b, c, o, { trianglesOnly: 2 });
  for (let i = 0; i < n; i++) { q.face([a[i], a[(i + 1) % n], [0, .47, 0]], o); q.face([c[i], c[(i + 1) % n], [0, -.46, 0]], o); } return q.geo();
}

export const GATE = 6;
export function buildRails(scene, Q, glowMat) {
  const white = paperMat(0xf1f0ee, { title: 'track', fold: .02, tone: .12, seam: .66, dense: 1.3, creaseGlow: 1.03 }), im = (g, n) => { const m = new THREE.InstancedMesh(g, white, n);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
    return m; };
  const A = im(halfGeo(), NK * 2), B = im(hangingGeo(), NK * 2), C = im(columnGeo(), 14), r = mulberry32(77), kinds = Array.from({ length: NK * 2 }, () => [.75 + r() * .5, r() < .5 ? 1 : -1]);
  const flying = Mesh(letterGeo(), white); scene.add(flying);
  const crystalMat = new THREE.MeshPhysicalMaterial({ color: 0xffb325, emissive: 0xff8a08, emissiveIntensity: .75, roughness: .16, clearcoat: 1, flatShading: true }), dg = gateGeo(), bg = crystalGeo();
  const D = Array.from({ length: GATE }, () => { const g = new THREE.Group(), t = Mesh(dg, white), b = Mesh(bg, crystalMat), h = new THREE.Sprite(glowMat.clone());
    h.material.color.setRGB(1, .52, .12);
    h.scale.setScalar(3.4);
    g.add(t, b);
    g.visible = false;
    scene.add(g);
    b.add(h);
    return { g, t, b, h }; });
  const m1 = new M4(), m2 = new M4(), ko = new M4(), r1 = new M4(), sk = new M4(), v = new THREE.Vector3(), Y = new THREE.Vector3(), O = new M4().makeScale(0, 0, 0), stepAhead = new M4().makeTranslation(YH, 0, 0);
  // joint q of the accordion: o 0 folded, 1 fully flat
  const HOME = -4.5, border = (q, o, g) => lerp(HOME + (q - 4) * .15 * g, K0 * PACE + q * YH, o);
  const accordion = (q, o, m) => {
    const g = ease(0, .22, o), a = border(q, o, g), b = border(q + 1, o, g), uz = YH * Math.max(.01, g), t = Math.acos(Math.min(1, (b - a) / uz)), weave = q % 2;
    axisMatrix(a, b, m);
    m.multiply(r1.makeTranslation(0, weave ? uz * Math.sin(t) : 0, 0)).multiply(r1.makeRotationZ(weave ? -t : t));
    const e = lerp(.4, 1, ease(.25, .95, o)) * g;
    return m.multiply(sk.makeScale(g, e, lerp(.7, 1, g) * g));
  };
  return {
    D, mat: white,
    update(H, s, cam) {
      for (let i = 0; i < NK; i++) {
        const k = i + K0, a = k * PACE, o = k < 0 ? H.qk : k < CHUNKS ? H.ok[k] : 1, j = i * 2;
        if (k < 0 && o > 0 && o < 1) {   // the track on the cliff: unfolds from the envelope to both sides like an accordion
          for (const q of [j, j + 1]) { accordion(q, o, m1); A.setMatrixAt(q, m1); B.setMatrixAt(q, O); }
          continue;
        }
        if (o <= 0) { for (const q of [j, j + 1]) { A.setMatrixAt(q, O); B.setMatrixAt(q, O); } continue; }
        // accordion: the first joint opens forward from below, the second over the top again
        const onGround = k < 0, a1 = -2.75 * (1 - ease(0, .72, o)), a2 = 2.95 * (1 - ease(.22, 1, o)), k0 = lerp(.45, 1, ease(0, .35, o));
        axisMatrix(a, a + YH, m1); axisMatrix(a + YH, a + PACE, m2); ko.copy(m1).invert().multiply(m2);
        m1.multiply(r1.makeRotationZ(a1));
        m2.copy(m1).multiply(ko).multiply(r1.makeRotationZ(a2));
        if (k0 < 1) { sk.makeScale(1, k0, k0);
          m1.multiply(sk);
          m2.multiply(sk); }
        A.setMatrixAt(j, m1); A.setMatrixAt(j + 1, m2); const hanging = onGround || k >= 27 ? 0 : ease(.45, 1, o);
        for (const [q, m] of [[j, m1], [j + 1, m2]]) { if (hanging <= 0) { B.setMatrixAt(q, O);
            continue;
            } const [x, z] = kinds[q];
          B.setMatrixAt(q, r1.copy(m).multiply(sk.makeScale(1, Math.max(.02, hanging * x), z * lerp(.6, 1, hanging)))); }
      }
      for (let j = 0; j < 14; j++) { const k = 2 * j, o = k + 1 < CHUNKS ? ease(.6, 1, H.ok[k + 1]) : k + 1 === CHUNKS ? ease(.6, 1, H.ok[k]) : k > CHUNKS ? 1 : 0, a = (k + 1) * PACE;
        if (o <= 0 || k > 26) { C.setMatrixAt(j, O);
          continue;
          } axisMatrix(a - .5, a + .5, m1, true);
        v.setFromMatrixPosition(m1);
        const e = m1.elements, b = Math.atan2(-e[2], e[0]);
        m1.makeRotationY(b).setPosition(v.x, v.y - .02, v.z).multiply(sk.makeScale(1, o, 1));
        C.setMatrixAt(j, m1); }
      A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = C.instanceMatrix.needsUpdate = true;
      // a chunk on its way: flies over the chimney to the end of the open track; when cut off it returns
      const p = H.partMb / 4; flying.visible = p > .02 && H.conf < CHUNKS * 4; if (flying.visible) {
        const num = H.conf / 4 * PACE, u = ease(0, 1, p);
        point(H.x - .3, v);
        v.y += 1.7;
        point(num + .1, Y);
        Y.y -= .1;
        flying.position.lerpVectors(v, Y, u);
        flying.position.y += Math.sin(u * PI) * (.7 + .1 * v.distanceTo(Y));
        flying.lookAt(cam.position);
        flying.rotateZ(.35 * Math.sin(p * 5.2));
        flying.rotateX(-.5 + .35 * Math.sin(p * 9) - .5 * ease(.7, 1, p));
        flying.scale.setScalar(lerp(.25, 1.6, ease(0, .5, p)));
      }
      D.forEach((d, i) => { const q = H.cuts[i], a = q ? q.a : 0;
        d.g.visible = a > .002;
        if (!d.g.visible) return;
        const x = q.mb * UNIT - .42;
        axisMatrix(x - .2, x + .2, d.g.matrix, true);
        d.g.matrixAutoUpdate = false;
        d.t.scale.set(1, ease(0, .7, a), 1);
        const c = ease(.5, 1, a), f = q.glow;
        d.b.position.y = 2.36 * ease(0, .7, a) + .62 * c + .035 * Math.sin(s.clock * 2.1 + i);
        d.b.scale.setScalar(Math.max(.001, c));
        d.b.rotation.y = s.clock * .7 + i + (1 - c) * 3;
        d.h.material.opacity = c * (.16 + .42 * f);
        d.g.matrixWorldNeedsUpdate = true; });
    },
  };
}
