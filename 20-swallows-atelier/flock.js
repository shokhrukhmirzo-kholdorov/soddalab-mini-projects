// The flock: every bird is one piece of the suit. It leaves the cloth, flies, lands, unfolds and blends into the garment without a seam.
import * as THREE from 'three';
import { mulberry32, ease, lerp } from '../shared/utils.js';

import { sleeve, facingP, body, angle, edge, deform, landingOrder, LAPEL } from './shape.js';
import { points, TIPS, FLAT, N } from './bird.js';
import { clothMat, U } from './cloth-material.js';
import { TABLE } from './atelier.js';

export const LAND0 = 10.95, LAND = 3.0, BLEND_IN = 1.15, EXIT = 35.05, RISE = 1.15;   // times of landing and scattering
const V3 = THREE.Vector3, NN = N * 2, cl = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------- cloth that comes off the spool ----------
export const SPOOL = new V3(-3.0, TABLE, 1.0);
const tipOf = (v) => ease(5.25, 6.35, v) * (1 - ease(8.55, 9.45, v));
function clothP(u, w, v, out) {
  const q = 1 - u, W = .16 + .62 * ease(0, .62, u), f = v * 2.6, x = SPOOL.x + .40 + 2.35 * u,
    y = TABLE + .92 + 1.05 * Math.pow(u, 1.25) + .10 * Math.sin(u * 5 - f), z = SPOOL.z + .10 + .45 * Math.sin(u * 2.6);
  const turn = (Math.sin(w * 7.5 + u * 4.2 - f * .5) * .125 + Math.sin(w * 15 - u * 3 + f * .4) * .040) * ease(0, .3, u)
    + Math.sin(w * 3.1 - u * 7 + f) * .10 * u,
    e = .42 + .35 * u;
  out.set(x - w * W * e + .10 * Math.sin(w * 4 + f * .6) * u, y + w * W * .92 + .05 * Math.sin(u * 9 - f * 1.2 + w * 2) * u, z + turn + w * .10 * q);
  return out;
}
export function buildStream() {
  const nu = 110, nw = 44, g = new THREE.PlaneGeometry(1, 1, nu, nw), P = g.attributes.position, T = g.attributes.uv,
    m = new THREE.Mesh(g, clothMat({ oz: { side: THREE.DoubleSide } })), a = new V3();
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  m.update = (v) => {
    const f = tipOf(v);
    m.visible = f > .012 && v < 9.6;
    if (!m.visible) return;
    let k = 0;
    for (let j = 0; j <= nw; j++) for (let i = 0; i <= nu; i++, k++) {
      const w = 1 - j / nw * 2, tooth = Math.abs(((w * 2.6 + 9) % 1) * 2 - 1), u = i / nu * f * (1 - .13 * tooth);
      clothP(u, w, v, a);
      P.setXYZ(k, a.x, a.y, a.z);
      T.setXY(k, u * 2.5 - (v - 5) * .7, w * .8);
    }
    P.needsUpdate = T.needsUpdate = true;
    g.computeVertexNormals();
  };
  return m;
}

// ---------- pieces ----------
function pieces() {
  const r = mulberry32(6612), B = [], add = (kind, at, c, da = .27, db = .36) => {
    const mk = at(0, 0),
      n = new V3().crossVectors(new V3(...at(.05, 0)).sub(new V3(...at(-.05, 0))), new V3(...at(0, .05)).sub(new V3(...at(0, -.05)))).normalize();
    B.push({ kind, at, c: mk, n, da, db, o: landingOrder(mk, kind === 'sleeve' ? 'sleeve' : kind === 'lapel' ? 'lapel' : 'body'), turn: (r() - .5) * 1.1 });
  };
  for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) {
    const y0 = .16 + j * .355, u0 = (i + .5 + (j % 2 ? .25 : -.25)) / 12;
    add('body', (a, b) => {
      const y = cl(y0 + b, .015, 2.99), A = angle(edge(1, y), y), Z = angle(edge(-1, y), y) - Math.PI * 2,
        th = lerp(A, Z, cl(u0, .04, .96)) - a / .66, p = body(cl(th, Z, A), y, .014);
      if (Math.abs(p[0]) < .4 && p[2] > 0 && u0 < .5) p[2] += .034 * ease(.40, .05, Math.abs(p[0]));
      return p;
    }, 0);
  }
  for (const s of [-1, 1]) for (const [x, y, z] of [[.42, 2.90, .20], [.62, 2.84, .14], [.45, 2.92, -.18], [.66, 2.86, -.12]]) add('body', (a, b) => {
    const X = s * (x + a), Z = z + b, Y = Math.min(2.99, 3.06 - .50 * Math.max(0, x + a - .30)) - .55 * Z * Z;
    return [X, Y + .02, Z];
  }, 0, .17, .20);
  for (const s of [-1, 1]) for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) {
    const v0 = .05 + j * .128, u0 = (i + (j % 2) * .5) / 4;
    add('sleeve', (a, b) => sleeve(s, u0 + s * a / 1.5, cl(v0 - b / 2.75, .002, .996)), 0, .25, .32);
  }
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
    if (j === 0 && i) continue;
    const r0 = [.18, .44, .68, .90][j], s0 = j ? (i ? .76 : .26) : .5;
    add('lapel', (a, b, t = 'notch') => {
      const p = facingP(t, cl(s0 + s * a / .42, 0, 1), cl(r0 + b / 1.42, 0, 1));
      return [p[0] * s, p[1], p[2] + (s > 0 ? .03 * ease(.4, .05, Math.abs(p[0])) : 0)];
    }, 0, .17, .26);
  }
  const n = B.length, order = B.map((_, i) => i).sort((a, b) => B[a].o - B[b].o), ar = order.map((_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [ar[i], ar[j]] = [ar[j], ar[i]];
  }
  order.forEach((k, i) => {
    const b = B[k], q = ar[i] / n;
    b.e = 5.95 + 3.25 * q;
    b.w = (r() - .5) * 1.7;
    b.sc = lerp(.19, .29, r());
    b.L = LAND0 + b.o * LAND;
    b.phase = r() * 6.28;
    b.fast = lerp(7.5, 11, r());
    b.R = lerp(1.75, 2.9, r());
    b.Y = lerp(.7, 3.9, r());
    b.loops = r() < .5 ? 1 : 0;
    b.flank = r() < .75 ? 1 : -1;
    b.rnd = r();
    b.uq = [r() * 40, r() * 40];
  });
  return B;
}

export function buildFlock() {
  const B = pieces(), M = TIPS.length, geo = new THREE.BufferGeometry(), W = new Float32Array(B.length * M * 3),
    uv = new Float32Array(B.length * M * 2), aB = new Float32Array(B.length * M * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(W, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aB', new THREE.BufferAttribute(aB, 3));
  geo.setAttribute('aO', new THREE.BufferAttribute(new Float32Array(B.length * M).map((_, i) => .72 + .62 * B[Math.floor(i / M)].rnd), 1));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(W.length).map((_, i) => [-.42, .58, .70][i % 3]), 3));
  B.forEach((b, k) => {
    for (let i = 0; i < M; i++) {
      const v = TIPS[i], j = k * M + i;
      uv[j * 2] = FLAT[v * 2] * b.da * .9 + b.uq[0];
      uv[j * 2 + 1] = FLAT[v * 2 + 1] * b.db * .9 + b.uq[1];
      aB[j * 3 + i % 3] = 1;
    }
  });
  // targets: the place of every point on the garment (three kinds for the lapel)
  const target = (b, t) => {
    const o = new Float32Array(NN * 3), c = Math.cos(b.turn), s = Math.sin(b.turn);
    for (let i = 0; i < NN; i++) {
      const x = FLAT[i * 2] * b.da, y = FLAT[i * 2 + 1] * b.db, p = b.at(x * c - y * s, x * s + y * c, t),
        inside = [16, 17, 3].includes(i % N) ? .012 : 0,
        h = .030 + .035 * (b.kind === 'lapel' ? .5 : 1) * (.5 - FLAT[i * 2 + 1] * .45) + .018 * b.rnd - inside
          + .034 * Math.max(0, 1 - Math.abs(FLAT[i * 2]) * 1.5);
      o[i * 3] = p[0] + b.n.x * h;
      o[i * 3 + 1] = p[1] + b.n.y * h;
      o[i * 3 + 2] = p[2] + b.n.z * h;
    }
    return o;
  };
  for (const b of B) {
    b.T = b.kind === 'lapel' ? Object.fromEntries(Object.keys(LAPEL).map((t) => [t, target(b, t)])) : target(b);
    b.pas = new V3(-Math.sin(b.turn) * -1, -Math.cos(b.turn), 0);
    b.pas.addScaledVector(b.n, -b.pas.dot(b.n)).normalize();
  }
  const mesh = new THREE.Mesh(geo, clothMat({ flattened: true, creased: true }));
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;
  const P = new Float32Array(NN * 3), X = new Float32Array(NN * 3), A = new V3(), C = new V3(), front = new V3(), up = new V3(), side = new V3(),
    a = new V3(), D = {}, t0 = new V3();
  const flightPath = (b, v, out) => {   // flight path before landing: around the axis of the body, never through it
    clothP(Math.max(.03, tipOf(b.e) * .93), b.w * .5, b.e + .4, A);
    const t = cl((v - b.e - .25) / (b.L - .62 - b.e - .25), 0, 1), w1 = ease(b.L - 1.42, b.L - .62, v),
      w0 = (1 - ease(0, 1.3, v - b.e - .25)) * (1 - w1), wm = 1 - w0 - w1;
    C.copy(b.c0).addScaledVector(b.n0, .42);
    const a0 = Math.atan2(A.x, A.z), r0 = Math.hypot(A.x, A.z), a1 = Math.atan2(C.x, C.z), r1 = Math.hypot(C.x, C.z);
    let da = a1 - a0;
    da = b.flank > 0 ? ((da % 6.2832) + 6.2832) % 6.2832 : -(((-da % 6.2832) + 6.2832) % 6.2832);
    if (Math.abs(da) < 2.2) da += Math.sign(da || 1) * 6.2832 * b.loops;
    const an = a0 + da * (t * .55 + .45 * ease(0, 1, t)) + (b.bu ?? 0) * wm,
      R = r0 * w0 + b.R * wm + r1 * w1 + .12 * Math.sin(v * 1.7 + b.phase) * wm,
      Y = (A.y + .5 * ease(0, .3, t)) * w0 + (b.Y + .22 * Math.sin(v * 1.3 + b.phase)) * wm + C.y * w1;
    return out.set(Math.sin(an) * R, Y, Math.cos(an) * R * (Math.cos(an) < 0 ? lerp(1, .82, wm) : 1));
  };
  const goAway = (b, q, out) => {
    const an = Math.atan2(b.c0.x, b.c0.z) + b.flank * q * 2.4, R = Math.hypot(b.c0.x, b.c0.z) + .5 * ease(0, .3, q) + 1.8 * q;
    return out.set(Math.sin(an) * R, b.c0.y + .25 * q + 6.6 * Math.pow(q, 1.7), Math.cos(an) * R);
  };
  const lapelPath = (b, q, clock, out) => {
    const e = Math.sin(Math.PI * cl(q, 0, 1)), an = b.phase + q * 5.5 * b.flank;
    return out.copy(b.c0).addScaledVector(b.n0, .20 + .42 * e).add(t0.set((Math.sign(b.c0.x) * .55 + .35 * Math.cos(an)) * e,
      (.32 * Math.sin(an) + .25 * b.rnd) * e, .25 * Math.sin(an * .7) * e));
  };
  mesh.piece = B;
  mesh.inAir = 0;
  // v: event time; Yq: { a, b, p } refolding of the lapel
  mesh.update = (v, d, Yq, clock) => {
    Object.assign(D, d);
    let k = 0, visibleCount = 0;
    const yp = Yq.p, bu = Yq.bu || 0;
    for (const b of B) {
      const isSleeve = b.kind === 'sleeve', refolding = b.kind === 'lapel' && yp > 0 && yp < 1 && v > 14.9 && v < 35;
      let m, z = 0, path, blendIn = 0, T = b.kind === 'lapel' ? b.T[v < 15 ? 'notch' : yp < .45 ? Yq.a : Yq.b] : b.T, shown = false;
      if (refolding) {
        const s = b.rnd * .06, rise = ease(.13 + s, .33 + s, yp), settle = ease(.62 + s, .80 + s, yp);
        blendIn = 1 - ease(0, .10, yp) + ease(.90, 1, yp);
        m = Math.min(rise, 1 - settle);
        path = (x, o) => lapelPath(b, (yp + (x - v) * .36 - .16) / .56, clock, o);
        shown = true;
      }
      else if (v > b.e && v < b.L + BLEND_IN + .52) {
        z = 1 - ease(b.e, b.e + .7, v);
        m = 1 - ease(b.L - .62, b.L, v);
        blendIn = ease(b.L + BLEND_IN, b.L + BLEND_IN + .5, v);
        path = (x, o) => {
          b.bu = b.flank * (bu + (bu > 0 ? (x - v) * 1.15 : 0));
          return flightPath(b, x, o);
        };
        shown = true;
      }
      else if (v > EXIT) {
        const E = EXIT + (1 - b.o) * RISE;
        if (v > E && v < E + 1.75) {
          blendIn = 1 - ease(E, E + .22, v);
          m = ease(E + .2, E + .62, v);
          path = (x, o) => goAway(b, cl((x - E - .15) / 1.6, 0, 1), o);
          shown = true;
        }
      }
      if (!shown) {
        if (b.shown) W.fill(0, k * M * 3, (k + 1) * M * 3);
        b.shown = false;
        k++;
        continue;
      }
      b.shown = true;
      visibleCount++;
      const dc = deform([b.c.x ?? b.c[0], b.c[1], b.c[2]], isSleeve, D);
      (b.c0 ??= new V3()).set(...dc);
      (b.n0 ??= new V3()).copy(b.n);
      if (m > 0) {   // bird state
        path(v, a);
        path(v + .03, C);
        C.sub(a);
        const tz = C.length() / .03;
        if (tz > 1e-4) front.copy(C).divideScalar(C.length()); else front.copy(b.pas);
        front.y *= .75;
        front.normalize();
        const near = 1 - ease(.55, 1, m);
        front.lerp(b.pas, near).normalize();
        up.set(0, 1, 0).lerp(b.n0, near * .95);
        side.crossVectors(up, front).normalize();
        up.crossVectors(front, side);
        const wing = Math.sin(clock * b.fast + b.phase), flapSwing = .55 + .45 * Math.sin(v * .9 + b.phase * 2);
        points(P, .16 + .62 * wing * flapSwing * m, .12 + .45 * Math.sin(clock * b.fast + b.phase - .9) * flapSwing * m);
        const S = b.sc * (1 + .25 * (1 - m));
        for (let i = 0; i < NN; i++) {
          const x = P[i * 3] * S, y = P[i * 3 + 1] * S, q = P[i * 3 + 2] * S;
          X[i * 3] = a.x + side.x * x + up.x * y + front.x * q;
          X[i * 3 + 1] = a.y + side.y * x + up.y * y + front.y * q;
          X[i * 3 + 2] = a.z + side.z * x + up.z * y + front.z * q;
        }
      }
      if (z > 0) for (let i = 0; i < NN; i++) {
        clothP(cl(tipOf(v > b.e + .01 ? lerp(b.e, v, .3) : b.e) * .93 - FLAT[i * 2 + 1] * .075, .01, 1), b.w * .5 + FLAT[i * 2] * .20, v, A);
        X[i * 3] = lerp(X[i * 3], A.x, z);
        X[i * 3 + 1] = lerp(X[i * 3 + 1], A.y, z);
        X[i * 3 + 2] = lerp(X[i * 3 + 2], A.z + .012, z);
      }
      if (m < 1) {
        const h = -.105 * blendIn, e = m * m * (3 - 2 * m);
        for (let i = 0; i < NN; i++) {
          const p = deform([T[i * 3] + b.n.x * h, T[i * 3 + 1] + b.n.y * h, T[i * 3 + 2] + b.n.z * h], isSleeve, D);
          X[i * 3] = lerp(p[0], X[i * 3], e);
          X[i * 3 + 1] = lerp(p[1], X[i * 3 + 1], e);
          X[i * 3 + 2] = lerp(p[2], X[i * 3 + 2], e);
        }
      }
      let o = k * M * 3;
      for (let i = 0; i < M; i++) {
        const j = TIPS[i] * 3;
        W[o++] = X[j];
        W[o++] = X[j + 1];
        W[o++] = X[j + 2];
      }
      k++;
    }
    mesh.visible = visibleCount > 0;
    mesh.inAir = visibleCount;
    if (visibleCount || mesh.oldPresent) geo.attributes.position.needsUpdate = true;
    mesh.oldPresent = visibleCount > 0;
    // the part of the garment that is already visible
    U.uOpen.value = v < EXIT
      ? (v < LAND0 - .2 ? -1 : v > LAND0 + LAND + BLEND_IN ? 2 : (v - BLEND_IN + .15 - LAND0) / LAND)
      : v > EXIT + RISE + .6 ? -1 : 1.03 - (v - EXIT - .24) / RISE;
    U.uLapel.value = yp <= 0 || yp >= 1 || v < 14.9 ? 2 : yp < .5 ? lerp(.56, .08, ease(.10, .22, yp)) : lerp(.08, .56, ease(.80, .92, yp));
  };
  return mesh;
}
