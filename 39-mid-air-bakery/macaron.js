// Six macarons: each one comes together from ingredients (p 0..1), moves from the air to above its slot (q) and into it (j). When p falls, it comes apart again.
import * as THREE from 'three';
import { mulberry32, ease, lerp } from '../shared/utils.js';
import { mat, KIND } from './materials.js';
import { shellGeo, creamGeo, dome, itemGeo, grainGeo, cutOutGeo, raspberryGeo, almondGeo, pistachioGeo, kernelGeo } from './geo.js';
import { SEATS, COLOR, BOX, FAST } from './data.js';

export const CENTER = new THREE.Vector3(0, 5.5, 0);
const CRUMB = 58, GRAIN = 170, PIECE = 8, V = (x, y, z) => new THREE.Vector3(x, y, z);
const CRUMB_LAYER = [1, 1.3, 1.6];   // pistachio and chocolate pieces are larger
const CRUMB_COLOR = [[0xc01530, 0xd83048, 0xa80f28], [0xb9bb4e, 0x93a238, 0xc9bf62], [0x4a2114, 0x613220, 0x391509]];
const GRAIN_COLOR = [[0xf0d2a6, 0xe9bf90, 0xc22a48, 0xe07a92], [0xc4c26a, 0xe6d3a0, 0x8f9a34, 0xd8d08c], [0x5a2a1b, 0x7a4128, 0x3a170d, 0x9a5a38]];

export function commonGeo(lite) {
  return {
    raspberry: raspberryGeo(lite ? 1 : 2), almond: almondGeo(), pistachio: pistachioGeo(), kernel: kernelGeo(), fragment: cutOutGeo(11, lite ? 1 : 2, 5, [.3, .72], 1.25), item: itemGeo(3), grain: grainGeo(5), broken: cutOutGeo(29, lite ? 1 : 2, 9, [.26, .58], 1.35),
  };
}
export function buildMacarons({ G, lite }) {
  const g = new THREE.Group(), shell = shellGeo(lite ? 88 : 132), cream = creamGeo(lite ? 120 : 176), M = new THREE.Matrix4(),
    q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(0, 0, 0), s = V(1, 1, 1), c = new THREE.Color();
  const uvG = [G.item, G.fragment, G.broken], splitG = [G.raspberry, G.kernel, G.broken];
  const S = SEATS.map((seat, k) => {
    const r = mulberry32(100 + k * 7), o = new THREE.Group(), inside = new THREE.Group(); o.add(inside); g.add(o);
    const mq = [0, 1].map((i) => mat(KIND.shell, { r: .74, round: .2, seed: k * 3.7 + i * 1.9 })),
      mk = mat(KIND.cream, { r: .42, round: .26 }), mu = mat(KIND.plain, { r: .5, round: .1 }), md = mat(KIND.plain, { r: .85, round: .12 }),
      mb = mat(KIND.fruit, { r: .42, round: .1 });
    const low = new THREE.Mesh(shell, mq[0]), over = new THREE.Mesh(shell, mq[1]), kr = new THREE.Mesh(cream, mk),
      uv = new THREE.InstancedMesh(uvG[0], mu, CRUMB), grain = new THREE.InstancedMesh(G.grain, md, GRAIN),
      split = new THREE.InstancedMesh(splitG[0], mb, PIECE);
    low.rotation.x = Math.PI;
    for (const m of [low, over, kr, uv, grain, split]) { m.castShadow = m.receiveShadow = true; inside.add(m); } grain.castShadow = false;
    for (const m of [uv, grain, split]) m.frustumCulled = false;
    const pt = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    return {
      o, inside, low, over, kr, uv, grain, split, mq, mk, mu, mb, f: -1, seat, oldP: -1, phaseShift: r() * 6.28,
      U: pt(CRUMB, (i) => {
        const a = r() * 6.283, R = Math.min(.4, Math.abs(r() + r() + r() - 1.5) * .34 + (i < 18 ? 0 : .02)),
          z = (i < 18 ? .036 : .017) * (.7 + r() * .75);
        return { x: Math.cos(a) * R, z: Math.sin(a) * R, y: dome(R) + z * .35 + (i < 6 ? z * .8 : 0), s: z, a: [r() * 6, r() * 6, r() * 6], t: r(), h: r() };
      }),
      D: pt(GRAIN, () => ({ a: r() * 6.283, R: .85 + r() * .75, h: (r() - .5) * 1.3, d: r(), s: .010 + r() * r() * .034, x: (r() - .5) * .62, y: (r() - .5) * .44, z: (r() - .5) * .62, t: r() * 3 })),
      B: pt(PIECE, (i) => ({ a: i / PIECE * 6.283 + r() * .5, R: .95 + r() * .5, h: (r() - .5) * 1.1, d: r(), s: .75 + r() * .45, t: r() * 5 })),
    };
  });
  const colorize = (k, f) => {
    const x = S[k]; if (x.f === f) return; x.f = f;
    for (const m of x.mq) m.color.set(COLOR.shell[f]); x.mk.color.set(COLOR.cream[f]); x.mk.roughness = [.4, .44, .24][f];
    x.uv.geometry = uvG[f];
    x.split.geometry = splitG[f];
    x.mb.u.uKind.value = [KIND.fruit, KIND.walnut, KIND.plain][f];
    x.mb.color.set(f === 0 ? 0xc8102f : f === 1 ? 0xffffff : 0x4a2114);
    x.mb.roughness = f === 2 ? .35 : .45;
    x.mu.roughness = f === 0 ? .42 : f === 1 ? .68 : .52;
    x.U.forEach((u, i) => x.uv.setColorAt(i, c.set(CRUMB_COLOR[f][Math.floor(u.h * 3)]))); x.uv.instanceColor.needsUpdate = true;
    x.D.forEach((u, i) => x.grain.setColorAt(i, c.set(GRAIN_COLOR[f][Math.floor(u.d * 4)]))); x.grain.instanceColor.needsUpdate = true;
    x.oldP = -1;
  };
  S.forEach((_, k) => colorize(k, 0));
  g.basin = (k) => SEATS[k][1] < 0 ? 2.02 : 1.42;
  const H0 = V(0, 0, 0), H1 = V(0, 0, 0);
  // D.slot[k] = {f, p, q, j, seat}; D.couple 0..1; wide: the gap between the two perches
  g.update = (D, clock, wide, over) => {
    S.forEach((x, k) => {
      const d = D.slot[k]; x.o.visible = d.p > .002 && d.f >= 0; if (!x.o.visible) return; colorize(k, d.f);
      const pp = d.p, side = d.seat ? 1 : -1, w = D.pair;
      H0.set(CENTER.x + side * .5 * wide * w, CENTER.y - side * .31 * w + .035 * Math.sin(clock * FAST(8) + x.phaseShift), CENTER.z + (d.seat ? .3 : 0) * w);
      const hy = g.basin(k) + .03 * Math.sin(clock * FAST(9) + x.phaseShift) * (1 - d.j);
      H1.set(x.seat[0], lerp(hy, BOX.h - BOX.depth + .335, ease(0, 1, d.j)), x.seat[1]);
      const u = ease(0, 1, d.q), b = Math.sin(u * Math.PI); x.o.position.lerpVectors(H0, H1, u); x.o.position.z += b * .7;
      const hr = 1 - u;
      x.inside.rotation.set(lerp(.0, .34, hr) + .04 * Math.sin(clock * FAST(5) + x.phaseShift) * hr, b * 1.2 + x.phaseShift * .3, -side * -.24 * w * hr + (1 - w) * .14 * hr, 'ZXY');
      // parts
      const pb = ease(.1, .48, pp), pk = ease(.32, .64, pp), pt = ease(.42, .8, pp), fall = 1 - ease(.6, .92, pp), lower = 1 - ease(.5, .78, pp) * 1;
      x.low.visible = pb > .01; x.kr.visible = pk > .01; x.over.visible = pt > .01;
      x.mq[0].u.uEri.value = pb; x.mq[1].u.uEri.value = pt; x.mk.u.uEri.value = pk;
      x.low.position.y = -.088 - .1 * (1 - pb); x.low.scale.set(1, .86, 1).multiplyScalar(lerp(.82, 1, pb));
      x.kr.scale.set(lerp(.8, 1, pk), lerp(.6, 1.04, pk) + .12 * fall * pk, lerp(.8, 1, pk));
      x.over.position.y = .088 + fall * .42;
      x.over.scale.setScalar(lerp(.86, 1, pt));
      x.over.rotation.y = lower * 1.4;
      if (Math.abs(pp - x.oldP) > 1e-4) {
        x.oldP = pp;
        x.U.forEach((v, i) => {
          const t = ease(.72 + v.t * .16, .82 + v.t * .18, pp), h = (1 - t);
          const kf = CRUMB_LAYER[x.f];
          p.set(v.x * (1 + h * 2.4), .088 + v.y + v.s * (kf - 1) * .35 + h * (.7 + v.h * .5) + (t < 1 ? fall * .42 : 0), v.z * (1 + h * 2.4));
          q.setFromEuler(e.set(v.a[0] + h * 5, v.a[1] + h * 4, v.a[2]));
          x.uv.setMatrixAt(i, M.compose(p, q, s.setScalar(v.s * kf * ease(0, .3, t))));
        });
        x.uv.instanceMatrix.needsUpdate = true;
        const absent = pp >= .9999; x.grain.visible = !absent; x.split.visible = !absent;
        if (!absent) {
          x.D.forEach((v, i) => {
            const t = ease(v.d * .5, v.d * .5 + .34, pp), h = 1 - t, a = v.a + h * h * 3.6 + pp * 2;
            p.set(lerp(v.x, Math.cos(a) * v.R, h), lerp(v.y, v.h + Math.sin(a) * .5, h), lerp(v.z, Math.sin(a) * v.R * .8, h));
            q.setFromEuler(e.set(v.t + h * 5, v.t * 2 + h * 3, 0));
            x.grain.setMatrixAt(i, M.compose(p, q, s.setScalar(v.s * ease(0, .1, pp) * (1 - ease(.75, 1, t)))));
          });
          x.grain.instanceMatrix.needsUpdate = true;
          x.B.forEach((v, i) => {
            const t = ease(v.d * .22, v.d * .22 + .34, pp), h = 1 - t, a = v.a + h * h * 3 + pp * 1.4;
            p.set(Math.cos(a) * v.R * h, v.h * h + Math.sin(a) * .5 * h, Math.sin(a) * v.R * .8 * h);
            q.setFromEuler(e.set(v.t + h * 4, v.t * 2 + h * 3, v.t));
            const as = d.f === 0 ? .62 : d.f === 1 ? .95 : .075;
            x.split.setMatrixAt(i, M.compose(p, q, s.setScalar(as * v.s * ease(0, .1, pp) * (1 - ease(.55, 1, t)))));
          });
          x.split.instanceMatrix.needsUpdate = true;
        }
      }
    });
  };
  g.place = (k, o) => S[k].o.getWorldPosition(o);
  return g;
}
