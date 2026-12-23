// Events: the state of every body is a pure function of v (event time) and the sizes
import * as THREE from 'three';
import { ease, lerp, keys } from '../shared/utils.js';
import { KNIT, SOLE, LACE } from './times.js';
import { X0, X1 } from './upper.js';
import { buildSneaker, moldGeo, threadPoints } from './sneaker.js';
import { footGeo } from './foot.js';
import { glassSolid } from './glass.js';
import { buildThreads } from './threads.js';
import { buildGauge } from './gauge.js';
import { buildBox, BOX, BOX_BOTTOM } from './box.js';
import { buildHall } from './hall.js';
import { smText } from './chart.js';
import { M as TEXT, EN } from './text.js';
import { clip } from './curve.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), interval = (a, b, v) => clip((v - a) / (b - a)), fast = (x) => 1 - (1 - x) ** 2.2, GROUND = .797,
  LOW = -4.9;   // the platform is at the bottom of the well: the lid is out of sight too while the box is replaced
  // from the underside of the sole to the center of the group
// a smooth place between the keys [v, x, y, z, turn y, tilt z]
const pose = (v, K, o) => { let i = 1; while (i < K.length - 1 && v >= K[i][0]) i++; const f = ease(K[i - 1][0], K[i][0], v);
  for (let k = 0; k < 5; k++) o[k] = lerp(K[i - 1][k + 1], K[i][k + 1], f); return o; };

export function buildEvent({ scene, U, Q, lite }) {
  const hall = buildHall({ scene, cream: U.cream, Q }), box = buildBox(U.cream), of = footGeo(lite ? .7 : 1), qg = moldGeo(lite ? .7 : 1),
    measure = buildGauge();
  scene.add(box, measure.G);
  const side = [1, -1].map((mirror, i) => {   // 0 left, 1 right (its mirror image)
    const G = new THREE.Group(), inside = new THREE.Group(), oG = new THREE.Group(); inside.scale.z = oG.scale.z = mirror; G.add(inside); scene.add(G, oG);
    const K = buildSneaker(U, { amount: lite ? 260 : 520 }), lowG = new THREE.Group(), lowI = new THREE.Group();
    lowI.scale.z = mirror;
    lowG.add(lowI);
    scene.add(lowG);
    inside.add(K.over);
    lowI.add(K.low);
    const foot = glassSolid([of.g, of.lab], { top: 99, outline: of.g }), mold = glassSolid([qg], { outline: qg }); foot.u.uTop.value = of.cut; oG.add(foot); inside.add(mold);
    // two kinds of bundles: for the sneaker in front (the longer foot) and for the one behind
    const threads = [false, true].map((back) => buildThreads(lite ? (back ? 36 : 80) : (back ? 60 : 140), 0, { piece: lite ? 56 : 88, back })); inside.add(...threads);
    const draw = measure.ruler(); scene.add(draw);
    return { G, inside, oG, oE: new THREE.Quaternion(), K, lowG, foot, mold, threads, draw, o: [] };
  });
  const soleSpots = threadPoints(), qIp = buildThreads(lite ? 36 : 64, 1, { piece: 40, box: [BOX.w * .5, .22], soleSpots }); scene.add(qIp);
  const gapRuler = measure.ruler(); scene.add(gapRuler);
  // a soft shadow under the glass foot
  const shadowM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 1 } },
    vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 u; uniform float uK; void main(){ gl_FragColor=vec4(.14,.09,.09,.42*uK*smoothstep(1.,.1,length(u))); }' }),
    shadowG = new THREE.PlaneGeometry(3.3, 1.5).rotateX(-Math.PI / 2);
  for (const t of side) { t.shadow = new THREE.Mesh(shadowG, shadowM.clone()); t.shadow.position.y = .006; scene.add(t.shadow); }
  const focus = V3(0, 1.7, 0), a = V3(), b = V3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'),
    QB = .30;
  let latest = {};
  const mark = { part: Array.from({ length: 5 }, () => ({ p: V3(), k: 0, dx: 0 })),
    measure: [0, 1].map(() => ({ p: V3(), k: 0, m: '', long: false })) };

  return {
    focus, measurement: () => latest,
    update(v, s, h, { narrow, twisting }) {
      const { wave } = s, { sc, kw } = h;
      // heights of the platform
      const inside = keys(v,
        [[0, .5], [3.5, .5], [5.6, 0], [11.0, 0], [11.75, -2.7], [11.85, -2.7], [12.7, 0], [21.5, 0], [22.2, -2], [22.3, -2], [23.1, 0], [27.0, 0],
          [27.9, LOW], [27.95, LOW], [29.0, 0], [34.2, 0], [35.3, LOW], [35.35, LOW], [36.9, .5], [38, .5]]);
      const outer = v < 21.5 ? 0 : v > 35.35 ? lerp(LOW, 0, ease(35.35, 36.3, v)) : inside;
      hall.inside.position.y = inside; hall.outer.position.y = outer;

      // --- box ---
      const qPresent = v > 27.92 && v < 35.33;
      box.visible = qPresent;
      box.position.y = inside;
      box.rotation.y = QB + twisting;
      box.scale.setScalar(sc);
      const opened = ease(28.75, 29.35, v);
      box.openUp(lerp(.77, 1, opened * (1 - ease(33.6, 34.05, v))));
      hall.pointN.position.set(0, .75, .1); hall.pointN.intensity = 7 * opened * (qPresent ? 1 : 0);

      const T0 = 21.25, platform = lerp(-1.75, 1.75, ease(T0, 22.35, v));
      side.forEach((t, i) => {
        const L = (i ? h.Lo : h.Lc), large = i ? 1 - kw : kw;   // large: 1 for the main (longer) foot
        // --- layout ---
        // while measuring, both forms are equally far from the camera, so the lengths show in their true ratio; on an upright screen the heels are in line
        const J = narrow ? [[(2.67 - L) / 2, 3.16, 0], [(2.67 - L) / 2, 1.22, 0]] : [[-1.45, 1.62, 0], [1.45, 1.62, 0]], taking = i ? J[1] : J[0],
          slanted = narrow ? .30 : i ? .18 : .42,   // on a wide screen: both feet at the same angle to the line of sight, so the longer one looks longer
         
          F = narrow ? [-.02, 1.22, .35, .26, .10] : [-.45, 1.40, .25, .26, .12], O = narrow ? [.12, 3.06, -1.5, .36, .10] : [1.45, 2.86, -2.4, .42, .12], mk = (k) => lerp(O[k], F[k], large);
        const PF = narrow ? [.36, 2.05, .60] : [.86, 2.12, .55], PO = narrow ? [-.36, 3.05, -.2] : [-.98, 2.42, 0],
          pj = (k) => lerp(PO[k], PF[k], large), zq = lerp(-.585, .585, large) * sc;
        const yq = [Math.sin(QB + twisting) * zq, (BOX_BOTTOM + GROUND) * sc, Math.cos(QB + twisting) * zq];
        const early = i === 0 && v < 11.85, eveningTime = i === 0 && v > 33.95, uy = early || eveningTime;   // the single sneaker of the opening view
        let P;
        if (early) P = pose(v,
          [[0, 0, 1.86, 0, .46, .19], [3.6, 0, 1.86, 0, .46, .19], [6.2, 0, 1.88, 0, .32, .10], [9.7, 0, 1.88, 0, .32, .10],
            [11.0, 0, GROUND, 0, .30, 0], [38, 0, GROUND, 0, .30, 0]],
          t.o);
        else P = pose(v,
          [[0, 0, 1.38, 0, .34, 0], [15.4, ...(i ? taking : [0, 1.38, 0]), .34, 0], [16.4, ...taking, slanted, 0], [T0 - .1, ...taking, slanted, 0],
            [22.5, mk(0), mk(1), mk(2), mk(3), mk(4)], [27.0, mk(0), mk(1), mk(2), mk(3), mk(4)], [28.4, pj(0), pj(1), pj(2), .46, .17],
            [31.0, pj(0), pj(1), pj(2), .46, .17], [32.1, yq[0], (1.12 + GROUND) * sc, yq[2], QB, .03], [33.0, ...yq, QB, 0], [33.95, ...yq, QB, 0],
            ...(i ? [] : [[35.2, 0, 1.86, 0, QB + .02, .08], [36.7, 0, 1.86, 0, .46, .19]]), i ? [38, ...yq, QB, 0] : [38, 0, 1.86, 0, .46, .19]],
          t.o);
        const land = i && v > 33 ? inside : 0,
          float = 1 - Math.max(ease(10, 10.9, v) * (1 - ease(12, 13, v)), ease(32, 32.6, v) * (i ? 1 : 1 - ease(34.6, 37, v)));
        let y = P[1] + land + float * wave(3, i * 1.3) * .035; if (early && v > 11) y = inside + GROUND;
        const yaw = P[3] + twisting + float * wave(2, .6) * (early ? .26 : i ? .07 : lerp(.07, .26, ease(34.6, 37, v)));
        t.G.position.set(P[0], y, P[2]); t.G.rotation.set(0, yaw, P[4] + float * wave(3, 2) * .015, 'YXZ');
        // the glass foot is in a group of its own: it starts to form while the sole goes down with the platform
        if (early) { const f = ease(11, 12.6, v); t.oG.position.set(0, 1.38 + f * wave(3, 0) * .035, 0); t.oG.rotation.set(0, .34 + twisting + f * wave(2, .6) * .07, f * wave(3, 2) * .015, 'YXZ'); }
        else { t.oG.position.copy(t.G.position); t.oG.rotation.copy(t.G.rotation); }
        const shS = v > 20 ? (eveningTime ? lerp(sc, 1, ease(34, 35.2, v)) : sc) : 1; t.inside.scale.set(shS, shS, i ? -shS : shS); t.lowG.children[0].scale.set(shS, shS, i ? -shS : shS);

        // --- sneaker ---
        const late = 1 - large, undone = v < 9.75 || v > 33 ? 2 : 1 - interval(9.75, 11.1, v),   // 2: the whole cloth
          knitted = v < 14 ? 0 : v > KNIT[1] + .3 ? 2 : interval(KNIT[0] + late * .2, KNIT[1] + late * .25, v),
          k = uy ? undone : knitted,
          e = uy && v < 14 ? interval(3.7, 6.4, v) * (1 - interval(9.8, 11.1, v)) : 0;
        const present = uy ? true : v > KNIT[0] - .1 && v < 35.3; t.K.over.visible = present;
        const uz = 1 - ease(22.8, 24.5, v);   // the lace flies in from the edge
        if (present) t.K.update({ k, e, fiber: uy && v < 14 ? ease(4.1, 6.4, v) * (1 - ease(9.7, 11.0, v)) : 0,
          spin: v * .55 * (uy ? 1 : 0) + (uy ? wave(1) * .2 : 0), narrow, loosened: early ? ease(3.6, 5.8, v) : 0, flattened: early ? ease(9.9, 11.0, v) : 0,
          threaded: uy ? 1 : interval(LACE[0], LACE[1], v), vt: v,
          dragLace: uy ? [-.05, .92 * e, 0] : [-2.6 * uz, .22 * (1 - ease(24.0, 24.6, v)) + 2.6 * uz, .4 * uz], seamK: k });
        // sole: arrives on the platform and joins the upper
        const pk = uy ? 1 : ease(...SOLE, v); t.lowG.visible = uy ? present : v > 22.25 && v < 35.3;
        if (t.lowG.visible) { a.set(Math.sin(QB) * zq, inside + GROUND * sc, Math.cos(QB) * zq); q1.setFromEuler(e1.set(0, QB, 0));
          q2.copy(t.G.quaternion); t.lowG.position.lerpVectors(a, t.G.position, pk); if (pk < 1) { const o = Math.sin(pk * Math.PI); t.lowG.position.y -= o * .22; t.lowG.position.z -= o * .55 * late; }
          t.lowG.quaternion.slerpQuaternions(q1, q2, ease(.05, .8, pk)); }

        // --- glass foot and form ---
        const drawn = i ? fast(interval(16.15, 18.1, v)) : fast(interval(10.95, 13.3, v)), oB = drawn > .001 && v < 22.4 && v > 10.9;
        t.foot.visible = oB;
        t.foot.scale.setScalar(L);
        t.foot.position.y = -.47;
        t.foot.u.uM.value = 1;
        t.foot.u.uK0.value = Math.max(lerp(.56, -.56, drawn), v > T0 ? platform / 2.9 : -9);
        t.foot.u.uK1.value = 9;
        const og = large * ease(18.2, 19.0, v);
        t.foot.u.uGold.value = og;
        const qB = v > T0 && v < 27.6; t.mold.visible = qB; t.mold.u.uK1.value = platform; t.mold.u.uK0.value = lerp(X0 - .55, X1 + .3, clip(k));
        t.shadow.visible = oB || qB;
        t.shadow.position.set((early ? 0 : P[0]) + .25, .006, (early ? 0 : P[2]) - .1);
        t.shadow.rotation.y = yaw;
        t.shadow.material.uniforms.uK.value = v < 23 ? drawn * (1 - ease(22, 23, v)) * ease(12.7, 13.2, v) : 0;
        // --- threads ---
        const sep = uy && v < 14;
        const old = sep || large > .5, thread = t.threads[old ? 0 : 1]; t.threads[old ? 1 : 0].visible = false;
        thread.visible = sep ? v > 9.5 : v > 21.3 && v < 27.4;
        const iu = thread.u;
        iu.uSpin.value = (v - 24.3) * (old ? .32 : .2);
        iu.uXf.value = lerp(X0 + .1, X1 - .12, clip(k));
        if (sep) { iu.uSol.value = 0; iu.uG0.value = 1 - ease(9.55, 10.5, v); iu.uG1.value = 1 - ease(10.6, 11.65, v); thread.position.y = .6 * ease(0, 1, e);
          } else { iu.uSol.value = ease(.35, 1, pk); iu.uG1.value = ease(21.4, 23.0, v); iu.uG0.value = ease(25.7, 27.2, v); thread.position.y = 0; }
        // --- length ruler ---
        const cB = drawn * (1 - ease(T0 - .1, T0 + .7, v)) * (i ? ease(16.6, 17.8, v) : ease(12.9, 14.2, v));
        t.draw.update(L, v > 11.7 ? cB : 0, og, Math.max(0, L - (i ? h.Lc : h.Lo)) * og);
        t.draw.position.copy(a.set(0, -.62, .42).applyQuaternion(t.oG.quaternion).add(t.oG.position));
        t.draw.quaternion.copy(t.oG.quaternion);
        const B = mark.measure[i];
        B.p.copy(t.draw.position); if (narrow) { B.p.y -= .22; B.p.lerp(a.set(-.86, .50, 0).applyQuaternion(t.oG.quaternion).add(t.oG.position), i ? 1 : ease(15.5, 16.5, v)); }
        B.k = ease(.6, 1, cB);
        B.m = `${smText(i ? h.rightMm : h.leftMm, EN)} ${TEXT.ease}`;
        B.long = og > .5;
      });

      // the ruler in the gap while the parts are separated
      const U0 = side[0], bk = ease(5.6, 6.6, v) * (1 - ease(9.75, 10.2, v));
      gapRuler.update(h.Lc, v < 14 ? bk : 0, .35);
      gapRuler.position.copy(a.set(-.03, .02, .1).applyQuaternion(U0.G.quaternion).add(U0.G.position));
      gapRuler.quaternion.copy(U0.G.quaternion);
      // the golden gauge
       measure.G.rotation.y = side[0].oG.rotation.y; measure.update(ease(12.0, 14.4, v) * (1 - ease(15.3, 16.3, v)) * (v < 17 ? 1 : 0));
      // threads coming out of the box
      qIp.visible = v > 28.6 && v < 32.2;
      if (qIp.visible) { const u = qIp.u; u.uG1.value = ease(29.0, 30.3, v) * (1 - ease(30.9, 32.0, v)); qIp.position.set(0, inside, 0); }
      side.forEach((t) => t.G.updateMatrixWorld()); qMatrix();
      focus.copy(v > 15.6 && v < 21.6 ? a.lerpVectors(side[0].G.position, side[1].G.position,
        .6) : v > 27.4 && v < 35.2 ? a.lerpVectors(side[0].G.position, side[1].G.position,
        lerp(.8, .2, kw)) : side[v > 21 && v < 35.2 ? (kw > .5 ? 0 : 1) : 0].G.position);
      latest = { Lc: h.Lc, Lo: h.Lo, sc, leftUz: side[0].foot.scale.x, rightUz: side[1].foot.scale.x };
    },
    marks(v, h, narrow) {
      const g = side[0].G, k = ease(6.0, 6.8, v) * (1 - ease(9.7, 10.0, v)),
        N = [[.45, 1.75, .25, 1], [-1.35, .05, .1, 0], [-.03, .0, .1, 0], [1.45, -.86, .3, 1], [-1.2, -1.45, .3, 0]],
        WIDE = [[46, 0], [-26, 1], [0, 0], [40, 0], [-30, 1]];
      mark.part.forEach((b, i) => { b.p.set(N[i][0], N[i][1], N[i][2]).applyQuaternion(g.quaternion).add(g.position); b.k = v < 14 ? k : 0;
        b.dx = WIDE[i][0]; b.leftSide = !!WIDE[i][1]; b.leftT = i === 0 || i === 3; });
      return mark;
    },
  };
  function qMatrix() { qIp.u.uM.value.copy(side[0].G.matrixWorld); qIp.u.uM2.value.copy(side[1].G.matrixWorld);
    qIp.u.wipeU.value = qIp.position.y; }
}
