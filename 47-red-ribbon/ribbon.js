// Satin ribbon: a band that slides along one closed path, its golden edges, and the bow
import * as THREE from 'three';
import { pattern, ease, lerp } from './utils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

// satin: a highlight stretched along the threads, deep shadow and a bright scarlet shine. vQ.x: across 0..1, vQ.y: along the length
export function satinMaterial(tint = 0x8e0212) {
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: .4, anisotropy: .75, anisotropyRotation: Math.PI / 2, specularIntensity: 1, specularColor: new THREE.Color(1, .2, .17), ior: 2.1, sheen: .22, sheenRoughness: .32, sheenColor: new THREE.Color(0xd01828), side: THREE.DoubleSide, envMapIntensity: 1.15 });
  return pattern(m, 'ribbon-satin', `
    float weft=sin(vQ.y*700.)*.5+.5, twill=sin(vQ.x*430.+vQ.y*350.)*.5+.5, near=1.-smoothstep(.25,1.1,length(fwidth(vQ*vec2(430.,700.))));
    float fibre=n3(vec3(vQ.x*260.,vQ.y*7.,2.)), folds=n3(vec3(vQ.x*3.2,vQ.y*1.5,1.))*.6+n3(vec3(vQ.x*7.+vQ.y*2.,vQ.y*3.1,7.))*.4;
    float ph=vQ.y*8.+n3(vec3(vQ.x*3.,vQ.y*2.2,4.))*5., crease=pow(.5+.5*sin(ph),3.)*smoothstep(.45,.75,n3(vec3(vQ.x*2.,vQ.y*1.1,9.)));
    float edge=smoothstep(1.,.8,abs(vQ.x-.5)*2.);
    diffuseColor.rgb*=(.26+1.0*smoothstep(.25,.78,folds))*(.72+.28*edge)*(1.-.3*crease)*(.93+.14*fibre); diffuseColor.rgb*=1.-.13*weft*near;
    slR=.82+.3*folds+.12*fibre; slH=folds*.03-crease*.006+fibre*.0005+(weft*.6+twill*.4)*.0006*near;`);
}
export function trimMaterial() { return new THREE.MeshStandardMaterial({ color: 0xf0b255, metalness: 1, roughness: .17, envMapIntensity: 1.35 }); }

// Ribbon: rows (centre P, width direction B, width W, length so far S) make the surface and the two golden edges
const K = 14, C = 7;   // parts across the band, sides of the edge tube
export class Ribbon extends THREE.Group {
  constructor(max, mat, trim, { thick = .025, shadow = true } = {}) {
    super(); this.max = max; this.thick = thick;
    const make = (count, index, m) => {
      const g = new THREE.BufferGeometry(), attr = (n) => new THREE.BufferAttribute(new Float32Array(count * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', attr(3)); g.setAttribute('normal', attr(3)); g.setAttribute('uv', attr(2));
      g.setIndex(index); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.castShadow = o.receiveShadow = shadow; this.add(o); return o;
    };
    const a = [], b = [];
    for (let i = 0; i < max - 1; i++) for (let j = 0; j < K; j++) { const p = i * (K + 1) + j, q = p + K + 1; a.push(p, q, p + 1, q, q + 1, p + 1); }
    for (let i = 0; i < max - 1; i++) for (let k = 0; k < 2; k++) for (let j = 0; j < C; j++) { const p = (i * 2 + k) * (C + 1) + j, q = p + 2 * (C + 1); b.push(p, p + 1, q, q, p + 1, q + 1); }
    this.surface = make(max * (K + 1), a, mat); this.edges = make(max * 2 * (C + 1), b, trim);
    this.P = new Float32Array(max * 3); this.B = new Float32Array(max * 3); this.W = new Float32Array(max); this.S = new Float32Array(max); this.F = new Float32Array(max); this.n = 0; this.period = Infinity;   // period: the pattern repeats after this length
  }
  // F: strength of the cross folds in each row; notch: depth of the swallowtail at the start and the end
  draw({ bulge = .1, notch = [0, 0], twist = 0 } = {}) {
    const { P, B, W, S, F, n, thick } = this, sp = this.surface.geometry.attributes, ep = this.edges.geometry.attributes, A = sp.position.array, N = sp.normal.array, U = sp.uv.array;
    this.visible = n > 2; if (!this.visible) return;
    const q = K + 1;
    for (let i = 0; i < n; i++) {
      const along = S[i] - (S[i] > this.period - 1 ? this.period : 0), a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let tx = P[b * 3] - P[a * 3], ty = P[b * 3 + 1] - P[a * 3 + 1], tz = P[b * 3 + 2] - P[a * 3 + 2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      const bx = B[i * 3], by = B[i * 3 + 1], bz = B[i * 3 + 2], nx = ty * bz - tz * by, ny = tz * bx - tx * bz, nz = tx * by - ty * bx;
      for (let j = 0; j < q; j++) {
        const u = j / K * 2 - 1, k = (i * q + j) * 3, w = u * W[i] * .5, h = W[i] * bulge * (1 - u * u) + F[i] * (Math.sin(u * 6.5 + along * 1.5 + twist) + .4 * Math.sin(u * 3 - along * 3.1)) * W[i];
        let ox = 0; const e0 = notch[0] * (1 - Math.abs(u)), e1 = notch[1] * (1 - Math.abs(u)), d0 = S[i] - S[0], d1 = S[n - 1] - S[i];
        if (d0 < e0) ox = e0 - d0; else if (d1 < e1) ox = d1 - e1;
        A[k] = P[i * 3] + bx * w + nx * h + tx * ox; A[k + 1] = P[i * 3 + 1] + by * w + ny * h + ty * ox; A[k + 2] = P[i * 3 + 2] + bz * w + nz * h + tz * ox;
        U[(i * q + j) * 2] = j / K; U[(i * q + j) * 2 + 1] = along + ox;
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) {   // normals from the difference of neighbouring points
      const a = (Math.min(n - 1, i + 1) * q + j) * 3, b = (Math.max(0, i - 1) * q + j) * 3, c = (i * q + Math.min(K, j + 1)) * 3, d = (i * q + Math.max(0, j - 1)) * 3, k = (i * q + j) * 3;
      const ax = A[a] - A[b], ay = A[a + 1] - A[b + 1], az = A[a + 2] - A[b + 2], cx = A[c] - A[d], cy = A[c + 1] - A[d + 1], cz = A[c + 2] - A[d + 2];
      const x = ay * cz - az * cy, y = az * cx - ax * cz, z = ax * cy - ay * cx, l = Math.hypot(x, y, z);
      if (l > 1e-9) { N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l; } else if (i) { N[k] = N[k - q * 3]; N[k + 1] = N[k - q * 3 + 1]; N[k + 2] = N[k - q * 3 + 2]; }
    }
    const eA = ep.position.array, eN = ep.normal.array, eU = ep.uv.array;
    for (let i = 0; i < n; i++) for (let t = 0; t < 2; t++) {
      const k = (i * q + (t ? K : 0)) * 3, s = t ? 1 : -1, r = thick * Math.min(1, W[i] * 5), bx = B[i * 3] * s, by = B[i * 3 + 1] * s, bz = B[i * 3 + 2] * s, nx = N[k], ny = N[k + 1], nz = N[k + 2];
      for (let j = 0; j <= C; j++) {
        const a = j / C * TAU, c = Math.cos(a), d = Math.sin(a), m = (i * 2 + t) * (C + 1) + j, x = bx * c + nx * d, y = by * c + ny * d, z = bz * c + nz * d;
        eA[m * 3] = A[k] + x * r; eA[m * 3 + 1] = A[k + 1] + y * r; eA[m * 3 + 2] = A[k + 2] + z * r; eN[m * 3] = x; eN[m * 3 + 1] = y; eN[m * 3 + 2] = z; eU[m * 2] = j / C; eU[m * 2 + 1] = U[i * q * 2 + 1];
      }
    }
    for (const g of [sp, ep]) for (const a of ['position', 'normal', 'uv']) g[a].needsUpdate = true;
    this.surface.geometry.setDrawRange(0, (n - 1) * K * 6); this.edges.geometry.setDrawRange(0, (n - 1) * 2 * C * 6);
  }
}

// ---------- the closed path ----------
const R1 = .74;   // corner radius of the ribbon around a field
export function buildPath({ userY = 4.75, passY = 3.3, z = 1.5, step = .05, half = 1.4 } = {}) {
  // a knot: position, width direction, width, how much it waves
  const T = [], marks = {}, q = (x, y, zz, b, w = .5, amp = .05) => T.push({ p: V(x, y, zz), b: b.clone().normalize(), w, amp }), mark = (n) => { marks[n] = T.length; };
  const up = V(0, 1, 0), flat = V(0, .55, -.85);
  // in from the right and around the foot of the tree
  q(7, 1.9, 3.4, up, .85, .08); q(3.6, 1.1, 4.1, V(.3, 1, -.5), .88, .1); q(1.9, 1.75, 3.7, V(-.7, .8, -.2), .8, .1); q(.4, 1.75, 3.3, V(.6, .9, -.5), .78, .09); q(-.7, .95, 3.4, V(.3, .8, -.9), .85, .08); q(-1.5, .7, 3, V(.5, 1, -.6), .95, .06); q(-2.1, .66, 2, V(.7, 1, .1), .92, .05); q(-1.5, .66, 1.35, V(.2, 1, -.2), .88, .04);
  mark('tree0');
  const turns = 5.1 * 12;
  for (let i = 0; i <= turns; i++) { const u = i / turns, a = Math.PI / 2 + .35 - u * 5.1 * TAU, r = lerp(1.76, .1, Math.pow(u, .9)), y = lerp(.72, 5.25, Math.pow(u, .95)); q(Math.cos(a) * r, y, -.5 + Math.sin(a) * r, V(-Math.cos(a) * .38, 1, -Math.sin(a) * .38), lerp(.8, .3, u) * (1 + .09 * Math.sin(a * 1.5 + 1)), .03); }
  mark('tree1');
  q(.15, 6.2, -.5, V(1, .1, 0), .3, .03); q(.5, 7.8, -.3, V(1, 0, .3), .45, .06); q(1.6, 9, .2, V(.4, -.3, 1), .6, .08);
  mark('above');
  q(2.9, 8.1, .6, V(.3, .2, 1), .62, .08); q(2.6, 6.9, .8, V(.6, .4, .8), .62, .08); q(1.3, 6.15, .9, V(0, 1, .5), .62, .07); q(-.3, 6.35, .7, V(-.2, 1, .3), .6, .07); q(-.95, 6.75, .3, V(-.6, .4, .7), .58, .05); q(-.2, 7, .1, V(0, 1, .3), .56, .05); q(1.2, 6.5, .4, V(.4, .9, .2), .54, .06); q(2.2, 6.1, .7, V(.8, .3, -.6), .48, .04); q(2.1, 5.68, 1.05, V(.4, .5, -.85), .4, .02); q(1.6, 5.5, 1.3, V(.1, .7, -.8), .36, .01);
  const around = (cy, s, zz, w) => {   // s: 0..14 is a full turn around a field, anticlockwise from its right edge
    const c = half - .46, P = [[c + R1, 0], [c + R1 * .707, R1 * .707], [c, R1], [c * .33, R1], [-c * .33, R1], [-c, R1], [-c - R1 * .707, R1 * .707], [-c - R1, 0], [-c - R1 * .707, -R1 * .707], [-c, -R1], [-c * .33, -R1], [c * .33, -R1], [c, -R1], [c + R1 * .707, -R1 * .707]], N = [[1, 0], [.7, .7], [0, 1], [0, 1], [0, 1], [0, 1], [-.7, .7], [-1, 0], [-.7, -.7], [0, -1], [0, -1], [0, -1], [0, -1], [.7, -.7]];
    const i = ((s % 14) + 14) % 14; q(P[i][0], cy + P[i][1], zz, V(N[i][0] * .8, N[i][1] * .8, -.62 + .3 * Math.sin(i * 1.4)), w * (1 + .18 * Math.sin(i * .9 + cy)), .01);
  };
  for (let i = 2; i <= 12; i++) around(userY, i, z + lerp(-.06, .14, i / 12), .4);
  q(half + .12, userY - .78, z + .2, V(.1, -.5, -.9), .4, .008); q(half + .42, userY - 1, z + .16, V(.5, -.1, -.9), .4, .008);
  for (let i = 0; i <= 13; i++) around(passY, 14 - i, z + lerp(-.1, .16, i / 13), .4);
  // past the button and out to the right
  q(half + .58, passY + .4, z - .1, V(.7, .4, -.7), .38, .02); q(half + .8, passY - .4, z - .4, V(1, .1, -.3), .54, .04); q(half + .55, 1.85, .7, V(.9, .5, .3), .7, .05); q(.7, 1.1, .3, V(.2, 1, .2), .8, .07); q(-.8, 1.1, .4, V(-.1, 1, .1), .84, .07); q(-2, 1.4, .6, V(-.5, 1, 0), .8, .07); q(-2.9, 1.05, .7, V(-1, .3, -.2), .74, .06); q(-2.4, .5, .95, V(-.4, .8, -.6), .66, .05); q(-.8, .3, 1.05, flat, .64, .05); q(.8, .34, 1.05, flat, .66, .06); q(2.4, .7, 1.1, V(0, 1, -.5), .76, .08); q(4.4, 1.2, 1.2, up, .9, .1); q(8.5, 1.3, 1, up, 1, .1);
  mark('offstage');
  // back in behind the box, around it, up behind the tree and out again
  q(6, 1.6, -2.4, up, .74, .1); q(3.2, 1.75, -2.6, up, .7, .08); q(.6, 1.95, -2.6, up, .66, .06); q(-1.6, 1.7, -2.15, up, .62, .04); q(-2.3, 1.15, -.3, V(-.3, 1, 0), .6, .03); q(-1.95, .75, 1.2, V(-.2, 1, -.3), .6, .03); q(-.7, .5, 2.15, V(0, 1, -.6), .62, .04); q(.9, .55, 2.1, V(0, 1, -.6), .62, .04); q(2.05, .95, 1.1, V(.2, 1, -.3), .6, .03); q(2.3, 1.5, -.4, V(.3, 1, 0), .6, .03); q(1.4, 1.95, -1.8, up, .62, .05); q(-.6, 2.3, -2.5, V(0, 1, .2), .64, .06); q(-2.3, 3, -2.6, V(-.4, 1, .3), .66, .07); q(-2.7, 3.9, -2.8, V(-1, .3, .3), .64, .06); q(-1.5, 4.55, -2.8, V(-.3, 1, .1), .62, .07); q(.4, 4.35, -2.7, V(.1, 1, .1), .62, .08); q(2.2, 4.75, -2.7, V(-.2, 1, 0), .66, .08); q(4.2, 5.9, -2.8, V(-.4, 1, 0), .72, .1); q(7, 6.3, -2.8, up, .8, .12); q(11, 6, -2.6, up, .8, .1);
  mark('end');
  q(15.5, 4.2, -1.4, up, .9, .1); q(15, 1.8, 3, up, 1, .1); q(11, .6, 5, up, 1.05, .08);

  // samples at equal steps: distance s along the path -> point
  const n = T.length, curve = new THREE.CatmullRomCurve3(T.map((t) => t.p), true, 'centripetal'), D = 24, raw = []; let L = 0; const at = {}; let old = curve.getPoint(0);
  for (let i = 0; i <= n * D; i++) {
    const u = i / (n * D), p = curve.getPoint(u % 1), k = Math.floor(i / D) % n, f = (i % D) / D, a = T[k], b = T[(k + 1) % n]; L += p.distanceTo(old); old = p;
    if (i % D === 0) for (const m in marks) if (marks[m] === k && i < n * D) at[m] = L;
    const v = a.b.clone(); if (v.dot(b.b) < 0) b.b.negate(); v.lerp(b.b, f * f * (3 - 2 * f)); raw.push({ s: L, p, b: v, w: lerp(a.w, b.w, f), amp: lerp(a.amp, b.amp, f) });
  }
  const M = Math.round(L / step), ds = L / M, P = new Float32Array(M * 3), B = new Float32Array(M * 3), W = new Float32Array(M), A = new Float32Array(M); let j = 0; const v = V(), tg = V(), w2 = V();
  for (let i = 0; i < M; i++) { const s = i * ds; while (raw[j + 1].s < s) j++; const a = raw[j], b = raw[j + 1], f = (s - a.s) / Math.max(1e-6, b.s - a.s); v.copy(a.p).lerp(b.p, f).toArray(P, i * 3); v.copy(a.b).lerp(b.b, f).toArray(B, i * 3); W[i] = lerp(a.w, b.w, f); A[i] = lerp(a.amp, b.amp, f); }
  for (let t = 0; t < 5; t++) { const o = B.slice(); for (let i = 0; i < M; i++) for (let c = 0; c < 3; c++) { let x = 0, k = 0; for (let e = -4; e <= 4; e++) { const m = i + e; if (m < 0 || m >= M) continue; x += o[m * 3 + c]; k++; } B[i * 3 + c] = x / k; } }
  const nx = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) { const a = (i + 1) % M * 3, b = (i + M - 1) % M * 3; tg.set(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]).normalize(); v.fromArray(B, i * 3); v.addScaledVector(tg, -v.dot(tg)).normalize(); v.toArray(B, i * 3); w2.crossVectors(tg, v).toArray(nx, i * 3); }
  // the seam is out of sight: if the two sides do not match there, the band turns over slowly before it
  if (B[0] * B[M * 3 - 3] + B[1] * B[M * 3 - 2] + B[2] * B[M * 3 - 1] < 0) for (let i = 0; i < 50; i++) { const k = (M - 50 + i) * 3, a = (i + 1) / 50 * Math.PI, c = Math.cos(a), d = Math.sin(a); for (let e = 0; e < 3; e++) { const b = B[k + e], m = nx[k + e]; B[k + e] = b * c + m * d; nx[k + e] = m * c - b * d; } }

  const point = (s, out) => { const i = ((Math.floor(s / ds) % M) + M) % M; return out.fromArray(P, i * 3); };
  // writes the stretch from tail to head into a ribbon; f: phase of the whole loop, 0..1
  const fill = (rb, tail, head, f) => {
    const i0 = Math.ceil(tail / ds), i1 = Math.floor(head / ds), c1 = Math.round(L / 2.3), c2 = Math.round(L / .95); let n = 0;
    for (let i = i0; i <= i1 && n < rb.max; i++, n++) {
      const k = ((i % M) + M) % M, s = k * ds, h = A[k] * (Math.sin(TAU * (s / L * c1 - f * 9)) + .45 * Math.sin(TAU * (s / L * c2 - f * 16)));
      for (let e = 0; e < 3; e++) { rb.P[n * 3 + e] = P[k * 3 + e] + nx[k * 3 + e] * h; rb.B[n * 3 + e] = B[k * 3 + e]; }
      const taper = Math.min(1, .55 + .45 * Math.min(i - i0, i1 - i) * ds / .5); rb.W[n] = W[k] * taper; rb.S[n] = i * ds; rb.F[n] = .012 + A[k] * .22;
    }
    rb.n = n; rb.period = L;
  };
  return { marks: at, L, ds, point, fill };
}

// ---------- bow: two big loops, two small ones and two tails ----------
export class Bow extends THREE.Group {
  constructor(mat, trim, metal) {
    super(); this.parts = [];
    const N = 46; for (const [side, kind] of [[-1, 0], [1, 0], [-1, 1], [1, 1], [-1, 2], [1, 2]]) { const t = new Ribbon(N, mat, trim, { thick: .02 }); t.n = N; this.parts.push({ t, side, kind }); this.add(t); }
    const g = new THREE.SphereGeometry(1, 28, 20); g.scale(.17, .23, .16); this.knot = new THREE.Mesh(g, mat); this.knot.castShadow = true; this.add(this.knot);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(.17, .018, 8, 32), metal); this.ring.rotation.y = Math.PI / 2; this.ring.scale.set(1, 1.25, 1); this.add(this.ring);
  }
  // open: 0..1, sway: -1..1, tails: their length, squeeze: 0..1 while the button is pressed
  update(open, sway = 0, tails = 1, squeeze = 0) {
    this.visible = open > .01; if (!this.visible) return;
    const N = 46, a = V(), b = V();
    for (const { t, side, kind } of this.parts) {
      let S = 0; const o = kind === 2 ? ease(.35, 1, open) * tails : ease(kind * .15, .85 + kind * .15, open), prev = V();
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        if (kind < 2) {   // loop: leaves the knot and comes back behind it. front: + on the front half, - on the back half
          const L = (kind ? 1.12 : 1.72) * o * (1 - .12 * squeeze), th = u * Math.PI, e = Math.pow(Math.sin(th), .72), front = Math.cos(th);
          const slope = kind ? -.55 : .24, x = e * L, dz = front * (.3 + .32 * e) * (kind ? .8 : 1) * Math.min(1, e * 3);
          a.set(side * x, x * slope * (.7 + .3 * e) + sway * .04 * e * (kind ? -1 : 1) - dz * .35, dz + (kind ? -.12 : .05) + e * .1);
          b.set(-side * slope * .55, 1, .32 + .1 * front); t.W[i] = lerp(.16, kind ? .6 : .92, Math.pow(e, .8)) * lerp(.4, 1, o); t.F[i] = .075 * (1 - e) + .012;
        } else {
          const l = u * 1.75 * o; a.set(side * (.12 + l * .52 + .16 * Math.sin(u * 5 + 1) * u), -l * .72 + .1 * Math.sin(u * 6 + sway) * u, .02 + .16 * Math.sin(u * 6.5 + side + sway * .8) * u);
          b.set(side * .8, .58, .25 * Math.cos(u * 6)); t.W[i] = lerp(.18, .5, ease(0, .5, u)) * lerp(.5, 1, o); t.F[i] = .06 * (1 - u) + .01;
        }
        if (i) S += a.distanceTo(prev); prev.copy(a); a.toArray(t.P, i * 3); b.normalize().toArray(t.B, i * 3); t.S[i] = S;
      }
      t.draw({ bulge: kind === 2 ? .06 : .1, notch: [0, kind === 2 ? .2 * o : 0], twist: side });
    }
    const s = ease(0, .4, open); this.knot.scale.setScalar(Math.max(.01, s)); this.ring.scale.set(s + .001, 1.25 * s + .001, s + .001);
  }
}

// one still loop, for the rosette under the bow
export function loopGeometry(long = .8, width = .3) {
  const p = [], uv = [], index = [], N = 40;
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, x = long * (1 - Math.cos(a)) / 2, y = Math.sin(a) * long * .3 * (.35 + .65 * x / long) + .1 * x, w = width * (.32 + .68 * Math.sqrt(x / long)); for (const s of [-1, 1]) { p.push(x, y, s * w / 2); uv.push(i / N * 3, (s + 1) / 2); } if (i < N) { const k = i * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
