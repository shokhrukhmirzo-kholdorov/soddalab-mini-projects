// Gifts inside gifts: a green box, a pink box, a red bow and floating ribbons
import * as THREE from 'three';
import { ease, lerp } from './utils.js';
import { glowSprite } from './nature.js';
import { paperMaterial, velvetMaterial, goldBandMaterial, satinMaterial, bowGeometry, buildBox, crossRibbon } from './box.js';
import { Ribbon } from './ribbon.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = 6.283185307, E = new THREE.Euler(), _a = V(0, 0, 0), _b = V(0, 0, 0), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
export const turnTo = (q, x, y, z) => q.setFromEuler(E.set(x, y, z, 'ZXY'));
export const GREEN = 0x8fae8e, PINK = 0xe0909c;
export const L1 = V(0, 1.2, 0), L2 = V(0, .02, 0);   // where the trays of the form stand
const CREAM = new THREE.Color(0xeedcc2), AMBER = new THREE.Color(0xc07a2c);
const spreadBands = (g, x0, b, k) => g.children.forEach((o, i) => { const x = i ? x0 : -x0; o.scale.x = k; o.position.x = x * b - x * k; o.position.z = i * .002; });
const along = (t, q, o) => { let i = 0; if (t <= q[0][0]) return o.copy(q[0][1]); for (i = 1; i < q.length; i++) if (t < q[i][0]) return o.copy(q[i - 1][1]).lerp(q[i][1], ease(q[i - 1][0], q[i][0], t)); return o.copy(q[q.length - 1][1]); };

export function buildGifts({ scene, Q }) {
  const G = new THREE.Group(); scene.add(G);
  const red = satinMaterial(0x9e0915), goldM = goldBandMaterial(0xf6e29a), liningG = velvetMaterial(0xeedcc0), liningP = velvetMaterial(0xf0dcc6), liningL = velvetMaterial(0xeedcc4); for (const m of [liningG, liningP]) m.emissive = new THREE.Color(0xff9a35); liningL.emissive = new THREE.Color(0xffc48a); liningL.emissiveIntensity = .08;
  const Y = buildBox({ w: 1.75, d: 1.75, h: 1.4, c: .09, outside: paperMaterial(GREEN), lining: liningG, lidLining: liningL, band: goldM, bandX: [-.46, .46], lidH: .44, overhang: .05 });
  for (const o of Y.lidInner.children.slice(2)) Y.lidInner.remove(o);
  const wrap = crossRibbon(Y, .46, red); G.add(Y.group);
  const bow = new THREE.Mesh(bowGeometry({ L: 1.22, H: .92, W: .84, fineness: Q.lite ? .8 : 1.4 }), red); bow.castShadow = bow.receiveShadow = true; bow.position.set(0, Y.lidH + .13, 0); bow.rotation.set(0, -.78, 0); Y.lidInner.add(bow);
  const P = buildBox({ w: 1.16, d: .98, h: .84, c: .12, outside: paperMaterial(PINK), lining: liningP, lidLining: liningL, band: goldM, bandX: [-.33, .33], bandWidth: .13, lidH: .26, overhang: .035, t: .07 }); G.add(P.group);
  const glowG = glowSprite(0xffa94a, 1.5, .7), glowP = glowSprite(0xffb050, 1.0, .8); G.add(glowG, glowP);
  const lamp1 = new THREE.PointLight(0xffa244, 0, 4, 1.6), lamp2 = new THREE.PointLight(0xffa244, 0, 3, 1.6); scene.add(lamp1, lamp2);
  // two tails hang from the bow, two free ribbons float in the air
  const T = [0, 1, 2, 3].map((i) => { const t = new Ribbon(red, i < 2 ? .46 : .40, Q.lite ? 60 : 90, 6); G.add(t); return t; });

  // how the lid ends its flight: with its inside to the camera
  const n = V(-.52, .60, -.62).normalize(), axisX = V(.60, .78, .15); axisX.addScaledVector(n, -axisX.dot(n)).normalize(); const axisZ = V(0, 0, 0).crossVectors(axisX, n); const FLOWN = new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(axisX, n, axisZ));
  const PATH_G = [[-3, V(-.05, .2, .1)], [-1.1, V(0, -.42, 0)], [1.45, V(0, -.42, 0)], [2.7, V(-.62, -1.75, 0)], [3.6, V(-.6, -1.85, 0)], [4.35, V(-.7, .15, .1)], [5.1, V(L1.x, L1.y, -.24)]];
  const PATH_P = [[2.0, V(0, .55, 0)], [3.05, V(.42, -.12, .75)], [3.75, V(.46, -.06, .7)], [4.6, V(.5, -1.5, .4)], [5.5, V(L2.x, L2.y, -.24)]];
  const pos = V(0, 0, 0), quat = new THREE.Quaternion(), knot = V(0, 0, 0), knotQ = new THREE.Quaternion();

  const api = { G, lamp1, lamp2, Y, P, red, k: 1,
    resize(k) { api.k = k; PATH_G[PATH_G.length - 1][1].set(L1.x * k, L1.y * k, -.24); PATH_P[PATH_P.length - 1][1].set(L2.x * k, L2.y * k, -.24); },
    update(s, tt) {
      // ---- green box ----
      const k1 = ease(1.35, 2.6, tt), k2 = ease(4.2, 5.1, tt), o = ease(-2.5, -.7, tt), bob = Math.sin(tt * TAU / 4) * .06;
      along(tt, PATH_G, pos); if (tt < -1) pos.y += Math.sin(Math.PI * ease(-3, -1.1, tt)) * .9; pos.y += bob * (1 - k2);
      turnTo(quat, .40 + .05 * Math.sin(tt * TAU / 5), .62 + .30 * tt, -.21 + .05 * Math.sin(tt * TAU / 4 + 1)); turnTo(_q, .80, .58 + .06 * tt, .10); quat.slerp(_q, k1); turnTo(_q, Math.PI / 2, 0, 0); quat.slerp(_q, k2);
      const kk = lerp(.03, 1, o), squash = 1 - .16 * Math.sin(Math.PI * ease(1.35, 1.9, tt));
      Y.group.visible = tt < 5.66; Y.group.position.copy(pos); Y.group.quaternion.copy(quat); Y.group.scale.set(kk * lerp(1, 2.03 * api.k, k2), kk * squash * lerp(1, .36 * api.k, k2), kk * lerp(1, .56 * api.k, k2));
      Y.group.translateY(-.7 * Y.group.scale.y); Y.group.updateMatrixWorld();
      // the red cross slides down, and golden bands spread to both sides from under it
      wrap.pull(ease(1.4, 1.95, tt));
      const b = ease(1.75, 2.45, tt) * (1 - .98 * ease(4.15, 4.9, tt)); spreadBands(Y.bands, .46, b, 1 / lerp(1, 2.03, k2)); Y.bands.visible = tt > 1.38;
      // ---- lid ----
      const kq = ease(1.38, 2.65, tt), lid = Y.lid; if (lid.parent !== G) G.attach(lid);
      _a.set(0, Y.hingeY, -.875 - .025).applyMatrix4(Y.group.matrixWorld); G.worldToLocal(_a);
      const leave = ease(4.0, 5.3, tt), out = 3.4 * Math.max(0, tt - 4.7) ** 2; _b.set(-1.02 - 3.6 * leave - out, 2.05 + 2.2 * leave + out + bob, -.7 - leave);   // out: the lid and its tails leave the picture before they are hidden
      const ko = kq * kq * (3 - 2 * kq); lid.quaternion.copy(quat).slerp(FLOWN, ko); lid.scale.setScalar(kk);
      if (ko > 0) { knot.set(0, .2, .9).applyQuaternion(lid.quaternion).multiplyScalar(-1); _b.add(knot); } _a.y += Math.sin(Math.PI * kq) * .5; lid.position.copy(_a).lerp(_b, ko); lid.updateMatrixWorld();
      // ---- pink box ----
      const c1 = ease(2.05, 3.05, tt), c2 = ease(4.5, 5.5, tt); P.group.visible = tt > 2.05; along(tt, PATH_P, _b); _a.set(-.6, -1.75, 0); pos.copy(tt < 3.05 ? _a.lerp(_b, ease(2.05, 3.05, tt)) : _b); pos.y += (tt < 3.05 ? Math.sin(Math.PI * c1) * .35 : 0) - bob * c1 * (1 - c2);
      turnTo(quat, .62, -.40 + 2.2 * (1 - c1), -.14 * c1); turnTo(_q, Math.PI / 2, 0, 0); quat.slerp(_q, c2);
      P.group.position.copy(pos); P.group.quaternion.copy(quat); const pk = lerp(.45, 1.12, c1); P.group.scale.set(pk * lerp(1, 2.8 * api.k, c2), pk * lerp(1, .55 * api.k, c2), pk * lerp(1, .94 * api.k, c2)); P.group.translateY(-.42 * P.group.scale.y);
      P.lid.rotation.x = -(1.92 * ease(2.95, 3.45, tt) + .10 * Math.sin(Math.PI * ease(3.35, 3.8, tt)) + 1.2 * ease(4.5, 5.0, tt)); P.lid.scale.setScalar(Math.max(.001, 1 - ease(4.9, 5.4, tt))); spreadBands(P.bands, .33, 1 - .98 * ease(4.8, 5.5, tt), 1 / lerp(1, 2.8, c2));
      // ---- light inside ----
      const lightG = ease(1.6, 2.3, tt) * (1 - ease(5.1, 5.8, tt)) * (.85 + .15 * Math.sin(s.f * TAU * 34)), lightP = ease(2.95, 3.4, tt) * (1 - ease(5.2, 5.8, tt)) * (.85 + .15 * Math.sin(s.f * TAU * 41 + 1));
      liningG.color.copy(CREAM).lerp(AMBER, .28 * lightG); liningP.color.copy(CREAM).lerp(AMBER, .28 * lightP); liningG.emissiveIntensity = .34 * lightG; liningP.emissiveIntensity = .34 * lightP;
      glowG.visible = lightG > .01; glowP.visible = lightP > .01; glowG.position.set(0, .22, 0).applyMatrix4(Y.group.matrixWorld); P.group.updateMatrixWorld(); glowP.position.set(0, .18, 0).applyMatrix4(P.group.matrixWorld); glowG.material.opacity = lightG; glowP.material.opacity = lightP;
      lamp1.position.set(0, .30, 0).applyMatrix4(Y.group.matrixWorld); lamp1.distance = 4; lamp1.decay = 1.6; lamp1.intensity = 2.3 * lightG; lamp2.position.set(0, .26, .05).applyMatrix4(P.group.matrixWorld); lamp2.intensity = 1.5 * lightP;
      // each box shrinks behind its finished field while the field fades in over it
      for (const [g, t0] of [[Y.group, 5.34], [P.group, 5.5]]) { const q = ease(t0, t0 + .28, tt); g.position.z -= .35 * q; g.scale.x *= 1 - .1 * q; g.scale.y *= 1 - .6 * q; g.scale.z *= 1 - .1 * q; g.updateMatrixWorld(); }
      // ---- ribbons ----
      bow.getWorldPosition(knot); lid.getWorldQuaternion(knotQ); const fz = s.f * TAU, len = o;
      for (let i = 0; i < 2; i++) { const L = T[i], g = i ? 1 : -1;
        L.update((u, p, e) => { const w = Math.sin(TAU * (u * 1.6) - fz * 7 + i * 1.7), w2 = Math.sin(TAU * (u * .9) - fz * 9 + i);
          _a.set(g * (.10 + 2.05 * Math.pow(u, .85)), .06 + .34 * Math.sin(Math.PI * Math.min(1, u * 1.5)) - 1.45 * u * u + .26 * w * u, .30 + .34 * Math.sin(u * 3.4) + .30 * w2 * u);
          _b.copy(_a).applyQuaternion(knotQ); _a.x += g * .02; _a.lerp(_b, lerp(.35, .8, kq)); p.copy(knot).addScaledVector(_a, len);
          const a = .35 - .85 * Math.sin(u * 4.2 + i * .6) + .45 * w * u; e.set(.25 * g * Math.sin(a), Math.cos(a), Math.sin(a)); return len * (.55 + .45 * ease(0, .12, u)); }); }
      // they rise from below the picture, and sink behind the snowdrift at the end
      for (let i = 2; i < 4; i++) { const L = T[i], g = i === 3 ? 1 : -1, k = ease(1.7, 2.9, tt), away = ease(4.3, 5.8, tt), low = 3.4 * (1 - k) ** 3 + 2.4 * Math.max(0, tt - 4.9) ** 2; L.visible = k > 0 && away < 1; if (!L.visible) continue;
        L.update((u, p, e) => { const w = Math.sin(TAU * (u * 1.2 - tt * .22) + i * 2), w2 = Math.cos(TAU * (u * .9 - tt * .16) + i);
          p.set(-.55 + g * (.25 + 2.3 * u) * lerp(.35, 1, k) + g * away * 3, -2.0 - .55 * u + .34 * w * (.25 + u) - 1.2 * (1 - k) - 1.5 * away - low + (i === 2 ? .55 * u : 0), -1.75 + .4 * w2 * u);
          const a = 1.1 + 1.7 * Math.sin(u * 5 + tt * .8 + i); e.set(.2, Math.cos(a), Math.sin(a)); return ease(0, .05, u); }); }
    } };
  return api;
}
