// Events: where flasks, streams, lids, the mixer and the tiles are at every moment. Depends on v and H only.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { hexStage } from './color.js';
import { FLASK, VESSEL } from './glass.js';
import { TILE_PIECE } from './glass-tile.js';
import { MU } from './marble.js';
import { H, B } from './state.js';

const V3 = THREE.Vector3, BETWEEN = .90, Z = .25, IZ = .85, enter = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t; };
const levelSurfaceY = (cy, r, f) => cy + r * (-.985 + 1.39 * f), TEAL = [.012, .16, .14];

export function buildEvent({ glass, lid, liquid, stream, droplet, tilePiece, picture }) {
  const place = Array.from({ length: 5 }, () => new V3()), bent = new Float32Array(5), levelSurface = new Float32Array(5), color = Array.from({ length: 5 }, () => [1, 1, 1]), F = new V3();
  const a = new V3(), b = new V3(), c = new V3(), d = new V3(), layer = new V3(), front = new V3(), T = droplet.ribbon; let center = null;
  const o1 = new V3(), o2 = new V3();

  function flasks(v) {
    const pour = ease(20.9, 22.2, v) * (1 - ease(26.9, 27.8, v)), behind = ease(20.8, 21.9, v) * (1 - ease(27.0, 27.9, v)), receipt = ease(30.7, 31.7, v) * (1 - ease(34.05, 34.85, v)), detail = 5.2 * enter(31.1, 32.2, v) * (1 - ease(34.02, 34.72, v));   // the empty flasks rise out of the frame
    for (let i = 0; i < 5; i++) {
      const P = place[i], x = (i - 2) * BETWEEN, w = H.forward * H.front[i], L = pour * ease(0, 1, H.left[i]), R = pour * ease(0, 1, H.right[i]), k = Math.max(L, R), q = H.tone[i];
      P.set(x * (1 + .32 * behind + .12 * receipt - .27 * w), FLASK.m + detail, Z - H.forward * .45 * (1 - H.front[i]) + 1.85 * w - 2.2 * behind - 3.0 * receipt);
      if (k > 0) { const s = L > R ? -1 : 1; P.lerp(a.set(s * 1.13, 2.08, IZ), k); P.y += Math.sin(k * Math.PI) * .35; bent[i] = s * 1.74 * ease(.62, 1, k); } else bent[i] = 0;
      glass.flask(i, P.x, P.y, P.z, bent[i]);
      // level: filling, pouring, rising into a tile
      const al = 28.9 + i * .14, fullness = ease(5.05 + i * .10, 8.35 + i * .05, v) * (1 - ease(al, al + 1.0, v)), lock = H.fullness[i] * (v < 9 ? 1 : v > 30 ? ease(34.9, 35.7, v) : 0);
      const f = Math.max(fullness, lock) * (1 - .30 * k); levelSurface[i] = f;
      const Aq = hexStage(q.old), Bq = hexStage(q.fresh), kk = ease(0, 1, q.k); color[i] = Aq.map((e, j) => lerp(e, Bq[j], kk));
      const wave = ease(5.0 + i * .1, 5.5 + i * .1, v) * (1 - ease(8.2, 9.2, v)) * (1 - H.fullness[i] * (v < 9 ? 1 : 0)) + .30 * Math.sin(k * Math.PI) + .22 * Math.sin(kk * Math.PI) + .10 * k;
      liquid.put(i, P.x, P.y, P.z, f > .004 ? FLASK.inside : 0, levelSurfaceY(P.y, FLASK.inside, f), wave, 1 - kk + (1 - ease(0, .3, q.k)), 0, Aq, Bq, Bq);
      MU.uSf.value[i].set(P.x, P.y, P.z, FLASK.r); MU.uSr.value[i].set(...color[i]); MU.uSt.value[i] = Math.min(1, f * 1.5);
    }
    return { pour, behind, receipt };
  }

  function lids(v, K) {
    for (let i = 0; i < 5; i++) {
      const o = lid[i], q = H.lock[i], k = Math.max(K.pour * Math.max(H.left[i], H.right[i]), ease(28.35, 28.85, v) * (1 - ease(35.5, 35.95, v))), x = place[i];
      o.visible = q > .001; if (!o.visible) continue;
      a.set(0, FLASK.mouth - FLASK.m - .002, 0).applyAxisAngle(b.set(0, 0, 1), bent[i]).add(x);
      const xr = (i - 2) * BETWEEN * (1 + .32 * K.behind + .12 * K.receipt), zr = Z - 2.2 * K.behind - 3.0 * K.receipt + .56; c.set(xr + .10, .202, zr);
      if (k > 0) { a.set((i - 2) * BETWEEN * (1 + .32 * K.behind + .12 * K.receipt), FLASK.mouth, zr - .56).lerp(c, k); a.y += Math.sin(k * Math.PI) * .45 * (1 - k * .5); }
      o.position.copy(a); const e = 1 - ease(0, 1, q); o.position.y += e * 3.4 + Math.sin(Math.min(1, e * 6) * Math.PI) * .02; o.rotation.set(0, e * 5 + i, 0);
    }
  }

  function photo(v, wave) {
    const goAway = enter(8.7, 9.9, v) * (v < 20 ? 1 : 0), come = v >= 20 ? 1 - ease(34.7, 35.98, v) : 0, y = 2.62 + goAway * 4.6 + come * 4.6, er = ease(3.75, 5.1, v) * (1 - ease(8.0, 8.8, v)), al = H.swap;
    picture.o.visible = y < 7; const spin = al < 1 ? ease(0, 1, al) * Math.PI * 2 : 0;
    picture.put(0, y + wave(2) * .028, -.12, -.03 + wave(1, 2) * .012, spin + wave(1) * .03, -.085 + wave(1, 1) * .012, 3.55, 2.12);
    picture.uz.uE.value = er; picture.uz.uO.value = ease(5, 8.2, v) * (v < 20 ? 1 : 0); MU.uRk.value = picture.o.visible ? Math.cos(spin) > 0 ? 1 : 0 : 0;
    for (let i = 0; i < 5; i++) { picture.uz.uC.value[i].set(...color[i]); picture.uz.uQ5.value[i] = 1 - H.fullness[i]; }
  }

  function streams(v) {
    for (let i = 0; i < 8; i++) stream.close(i);
    if (v < 9.4) {                                                   // from the photo into the flasks
      const e = picture.breadth / 5;
      for (let i = 0; i < 5; i++) {
        const t = 4.15 + i * .11; if (H.fullness[i] > .5 || v < t) continue;
        const head = enter(t, t + 1.05, v), tail = enter(7.55 + i * .09, 8.45 + i * .09, v); if (tail >= .999) continue;
        picture.point((i + .5) / 5, .15, .012, a); a.z += .03; d.set(place[i].x, levelSurfaceY(place[i].y, FLASK.inside, levelSurface[i]) - .03, place[i].z);
        const h = a.y - d.y; b.set(Math.max(.2, (a.y - place[i].y - .80) / h), 0, 0); c.set(d.x, d.y + h * .52, d.z); stream.put(i, a, b, c, d, e * .505, .042, head, tail, color[i], 1);
      }
    }
    // from two flasks into the mixer
    const mS = vesselLevelSurface(v), white = ease(22.3, 22.9, v), tail = ease(26.75, 27.15, v), u = H.share;
    for (const [n, W, s] of [[5, H.left, -1], [6, H.right, 1]]) {
      const i = W.findIndex((q) => q > .96); if (i < 0 || v < 22.3 || v > 27.15) continue;
      const P = place[i], g = bent[i], q = s < 0 ? 1 - u : u; if (q < .012) continue;
      a.set(-Math.sin(g) * .27, Math.cos(g) * .27 - .045, 0).add(P); b.set(-Math.sin(g) * .98, Math.cos(g) * .98 + .06, 0).add(P); c.set(s * .10, VESSEL.mouth + .25, IZ); d.set(s * .085, mS - .03, IZ);
      stream.put(n, a, b, c, d, .05, .026 + .062 * Math.sqrt(q), white * white, tail * tail, color[i], 0);
    }
    // the violet tone into the fifth flask: in an arc from the mouth of the glass
    if (H.logic.placed && v > 27.5 && v < 28.9) { const P = place[4]; a.set(.05, mS - .05, IZ); b.set(.05, 2.75, IZ); c.set(P.x, 2.45, P.z); d.set(P.x, levelSurfaceY(P.y, FLASK.inside, levelSurface[4]) - .02, P.z); stream.put(7, a, b, c, d, .05, .048, ease(27.5, 28.15, v), ease(28.15, 28.8, v), hexStage(H.result), 0); }
    // rising into tiles; the locked one returns to its flask at the end
    for (let i = 0; i < 5; i++) {
      const t = 28.9 + i * .14, q = v > 34 && H.fullness[i] > .5; if (!q && (v < t || v > t + 1.5)) continue;
      const h = q ? 1 - ease(35.15, 35.75, v) : ease(t, t + .75, v), dm = q ? 1 - ease(34.75, 35.3, v) : ease(t + .65, t + 1.35, v); if (h - dm < .004) continue;
      const P = place[i]; a.set(P.x, levelSurfaceY(P.y, FLASK.inside, levelSurface[i]) - .03, P.z); b.set(P.x, P.y + .8, P.z); plPlace(i, d); c.copy(d); c.y -= .55; stream.put(i, a, b, c, d, .05, .062, h, dm, color[i], 0);
    }
  }
  const plPlace = (i, out) => out.set((i - 2) * TILE_PIECE.x, TILE_PIECE.y, TILE_PIECE.z);
  const vesselLevelSurface = (v) => levelSurfaceY(VESSEL.m + descent(v), VESSEL.inside, .06 + .68 * ease(22.8, 24.5, v) - .10 * ease(27.5, 28.2, v));
  const descent = (v) => 4.6 * (1 - ease(20.6, 21.9, v)) + 4.6 * ease(28.5, 29.7, v);

  function vessel(v) {
    const y = descent(v), on = v > 20.6 && v < 29.8; glass.vessel(0, y + VESSEL.m + (on ? 0 : 6), IZ, 0);
    const present = ease(22.7, 22.95, v) * (on ? 1 : 0), n = H.logic, white = ease(22.8, 23.2, v) * (1 - ease(26.9, 27.6, v)), A = hexStage(H.tone[n.a].k < .5 ? H.tone[n.a].old : H.tone[n.a].fresh), Bq = hexStage(H.tone[n.b].k < .5 ? H.tone[n.b].old : H.tone[n.b].fresh), R = hexStage(H.result);
    liquid.put(5, 0, y + VESSEL.m, IZ, present > 0 ? VESSEL.inside : 0, vesselLevelSurface(v), white * .75, .74 * white, 1, A, Bq, R); MU.uSf.value[5].set(0, on ? y + VESSEL.m : -50, IZ, VESSEL.r); MU.uSr.value[5].set(...R); MU.uSt.value[5] = present * ease(22.8, 24.4, v);
    liquid.put(6, -3.55, 1.22, -2.0, .435, 1.10, .1, 0, 0, TEAL, TEAL, TEAL); MU.uSf.value[6].set(-3.55, 1.22, -2, .46); MU.uSr.value[6].set(...TEAL); MU.uSt.value[6] = .5;
  }

  function tiles(v, wave) {
    for (let i = 0; i < 5; i++) {
      const t = 28.9 + i * .14, o = tilePiece[i], q = H.fullness[i] > .5, u = 34.15 + i * .09;
      let k = ease(t + .5, t + 1.3, v), m = ease(t + 1.2, t + 2.0, v), y = 0; if (v > 34) { if (q) { m *= 1 - ease(34.1, 34.65, v); k *= 1 - ease(34.6, 35.3, v); } else y = 5.2 * enter(u, u + 1.25, v); }
      o.visible = k > .002 && y < 5; plPlace(i, o.position); o.position.y += y + wave(2, i * 1.1) * .022 * m; o.rotation.set(wave(1, i) * .02, (wave(1, i * .8) * .07 + (1 - m) * .5) * m, 0); o.scale.setScalar(Math.max(.001, k)); const z = o.material.uniforms; z.uM.value = m; z.uCh.value = 1 + .35 * Math.sin(k * Math.PI); z.uD.value.set(...color[i]);
      MU.uPl.value[i].set(o.position.x, o.position.y, o.position.z, TILE_PIECE.e); MU.uPr.value[i].set(...color[i]); MU.uPq.value[i] = o.visible ? k * (.4 + .6 * m) : 0;
    }
  }

  function drops(v) {
    const S = H.clock && B.v === v ? H.clock : v; let n = 0;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++, n++) {
      const r = T[n], P = place[i], t0 = 5.15 + i * .11;
      if (v > t0 && v < 8.1 + i * .08 && H.fullness[i] < .5) {             // splashes inside a flask
        const f = (S * 1.9 + r[0]) % 1, ga = r[1] * 6.283, R = f * (.10 + .14 * r[2]), y = levelSurfaceY(P.y, FLASK.inside, levelSurface[i]) + (1.0 + r[3] * .7) * f * .62 - 1.05 * f * f; const x = Math.cos(ga) * R, z = Math.sin(ga) * R;
        if (Math.hypot(x, y - P.y, z) < FLASK.inside - .03) { droplet.put(n, P.x + x, y, P.z + z, .012 + .014 * r[3], color[i]); continue; }
      } else if (v > 30.2 && v < 34.6) {                              // drops hanging above and below a tile
        const k = ease(30.2 + j * .07, 31.1 + j * .07, v) * (1 - ease(34.0, 34.5, v)), over = j < 4 ? 1 : -1, single = j === 0 || j === 4, x = (i - 2) * TILE_PIECE.x + (single ? (r[0] - .5) * .1 : (r[0] - .5) * .56), y = TILE_PIECE.y + over * lerp(.3, single ? .64 : .56 + r[1] * .26, k) + Math.sin(S * 1.1 + r[2] * 6.28) * .014;
        droplet.put(n, x, y, TILE_PIECE.z + (r[3] - .5) * .1, (single ? .042 : .012 + .016 * r[2]) * k, color[i]); continue;
      }
      droplet.close(n);
    }
    const mS = vesselLevelSurface(v), A = H.logic;
    for (let j = 0; j < 19; j++, n++) {
      const r = T[n], f = (S * 1.7 + r[0]) % 1, ga = r[1] * 6.283, R = .05 + f * (.10 + .20 * r[2]), y = mS + (1.1 + r[3] * .7) * f * .8 - 1.25 * f * f;
      if (v > 22.9 && v < 26.9 && y < VESSEL.m + VESSEL.r * .72) droplet.put(n, Math.cos(ga) * R, y, IZ + Math.sin(ga) * R, .014 + .016 * r[3], hexStage(j % 3 === 0 ? H.result : H.colors[j % 3 === 1 ? A.a : A.b].hex)); else droplet.close(n);
    }
  }

  return {
    place,
    update(v, wave) { const K = flasks(v); vessel(v); photo(v, wave); lids(v, K); streams(v); tiles(v, wave); drops(v); liquid.finish(); stream.finish(); droplet.finish(); },
    focus(v) {
      F.set(0, 1.2, .1); o1.set(0, FLASK.m, .55);
      F.lerp(o1, ease(8.6, 10, v)); const i = H.front.indexOf(Math.max(...H.front)); F.lerp(o2.copy(place[i]), H.forward * .8); F.lerp(o2.set(0, 1.2, IZ + .4), ease(21, 22.2, v)); F.lerp(o2.set(0, 1.2, .45), ease(27, 28.5, v)); return F;
    },
  };
}
