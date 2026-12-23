// Path of the chosen armchairs: rise from the row, in front of the screen, through the open screen, landing on the planet
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { D, CLEAN } from './state.js';
import { SEATS } from './seats.js';
import { homeMatrix } from './hall.js';
import { STEP } from './armchair.js';
import { LAND } from './planet.js';
import { IZ_N } from './light.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), house = V(), ahead = V(), eye = V(), P = V(), Pf = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), W = V();
// [time, x, y, z, stop]; the first two are computed from the home place
const PATH = [[D.takeSeats + .1, 0, 0, 0, 1], [16, 0, 0, 0], [17.4, .5, 3.5, -.6], [19, .2, 3.35, -4.1], [D.confirm, 0, 3.3, -5, 1], [21.6, 0, 3.32, -5.5], [23.1, 0, 3.45, -10], [24.7, 0, 3.4, -21], [26.6, 0, -.6, -44], [28.2, 0, LAND.y + .55, -59.6], [29.2, LAND.x, LAND.y + .03, LAND.z, 1]];
function curve(t, K, out) {
  if (t <= K[0][0]) return out.set(K[0][1], K[0][2], K[0][3]); const n = K.length - 1; if (t >= K[n][0]) return out.set(K[n][1], K[n][2], K[n][3]);
  let i = 0; while (t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, m = (j, c) => { const k = K[j]; if (k[4] || j === 0 || j === n) return 0; const o = K[j - 1], s = K[j + 1]; return (s[c] - o[c]) / (s[0] - o[0]); };
  const f = (c) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * m(i, c) + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * m(i + 1, c); };
  return out.set(f(1), f(2), f(3));
}
export function buildFlight() {
  const flyers = new Map(), S = { flyers, house: V(1.3, .64, 2.9), center: V(), eye, quantity: 2, arc: .155, width: 1, order: [], _i: null };
  let smooth = null;
  S.update = (v, H, live, dt, wave) => {
    // target of the close view: the middle of the chosen seats (the last one stays when there are none)
    const L = H.chosen; if (L.length) {
      house.set(0, 0, 0); let a = 0, x0 = 9, x1 = -9, q9 = 9, q1 = -9; for (const i of L) { const j = SEATS[i]; house.add(W.set(j.x, j.y, j.z)); a += j.a; x0 = Math.min(x0, j.j); x1 = Math.max(x1, j.j); q9 = Math.min(q9, j.q); q1 = Math.max(q1, j.q); } house.divideScalar(L.length); a /= L.length;
      const ken = Math.max(1, ((x1 - x0 + 1) + (q1 - q9) * 1.2) / L.length), k = !live || !smooth || v < D.pair ? 1 : 1 - Math.exp(-dt * 4); smooth = true;
      S.house.lerp(house, k); S.arc = lerp(S.arc, a, k); S.width = lerp(S.width, Math.min(2.6, ken), k); S.quantity = lerp(S.quantity, L.length, k);
    }
    // order in line: by x, with a small gap between seats that are not neighbors
    const T = [...L].sort((a, b) => SEATS[a].j - SEATS[b].j || a - b); let x = 0; const X = T.map((i, k) => { if (k) x += STEP + (T[k - 1] + 1 === i ? 0 : .16); return x; }); const o = x / 2; S.order = T; flyers.clear();
    const K = PATH; let homeX = 0, homeY = 0, homeZ = 0; for (const i of T) { homeX += SEATS[i].x; homeY += SEATS[i].y; homeZ += SEATS[i].z; } const n = Math.max(1, T.length); K[0][1] = homeX / n; K[0][2] = homeY / n; K[0][3] = homeZ / n; K[1][1] = homeX / n; K[1][2] = homeY / n + 1.35; K[1][3] = homeZ / n - .1;
    curve(v, K, S.center); S.X = X.map((a) => a - o); if (v <= D.takeSeats + .1 || v >= CLEAN) return S.center;
    const b = ease(15.7, 17.1, v), flying = ease(15.9, 17.2, v) * (1 - ease(27.4, 29, v)), hanging = ease(16.5, 18, v) * (1 - ease(27.2, 28.6, v)); curve(v + .15, K, ahead); const side = (ahead.x - S.center.x) * 1.6, upright = (ahead.y - S.center.y);
    const yo = ease(20.95, 22.1, v) * (1 - ease(27.7, 29.1, v)), og = ease(16, 18, v) * (1 - ease(21, 22.4, v)), mk = Math.min(T.length - 1, Math.floor((T.length - 1) / 2));
    T.forEach((i, k) => {
      homeMatrix(i, P, q0); P.y += 1.35 * ease(D.takeSeats + .1, 16.1, v) * (1 - b) + (S.center.y - K[0][2] - 1.35) * 0; const g = ease(D.takeSeats + .1, 16.1, v);
      e.set(upright * .35 * flying - .16 * og, .20 * og, -.10 * og - side * flying + wave(3, k) * .012 * hanging); q1.setFromEuler(e); Pf.set(S.X[k], 0, 0).applyQuaternion(q1).add(S.center); Pf.y += wave(4, k * 1.3) * .035 * hanging;
      P.lerp(Pf, b); q0.slerp(q1, b); void g; flyers.set(i, { p: P.clone(), q: q0.clone(), lie: k === mk ? yo * 1.32 : 0, ray: lerp(1, .05, ease(21, 23, v)) });
      if (k === mk) eye.set(0, .90, .52).applyQuaternion(q0).add(P);
    });
    return S.center;
  };
  // trail: the part of the path behind; evenly spaced along its length
  S.trail = (v, k, u) => { const T = S.order; if (k >= T.length) return; const to2 = ease(16.8, 18.6, v); for (let i = 0; i < IZ_N; i++) { const t = v - i * Math.min(.165, Math.max(.01, (v - 15.75) / IZ_N)); curve(Math.max(15.6, t), PATH, P); const b = ease(15.7, 17.1, t); homeMatrix(T[k], Pf, q0); Pf.y += 1.35; P.x += S.X[k]; Pf.lerp(P, b); const a = flyers.get(T[k]); if (a) Pf.lerp(P.copy(a.p).add(W.set(-.30 * i, -.14 * i, .36 * i)), to2 * .92); u[i].copy(Pf); u[i].y += .16; u[i].z += .12 + i * .05; } };
  return S;
}
