// Folded swallow: one table of points. Every point has a bird place (x,y,z) and a place in the unfolded piece (a,b).
import * as THREE from 'three';

//        name   x     y     z      a     b    (z: forward, b: -1 tip of the beak, +1 tail)
const HALF = {
  bk: [0, -.01, 1.04, 0, -1.15], ht: [0, .13, .76, 0, -.82], hs: [.105, .02, .71, .17, -.84], nb: [0, -.10, .62, 0, -.70], sh: [0, .17, .38, 0, -.35], ss: [.17, .07, .43, .31, -.48],
  el: [.64, .17, .56, .74, -.58], wm: [.62, .11, .20, .64, -.02], tr: [.50, .05, -.06, .50, .44], wt: [1.46, .08, -.46, 1.08, .16], w2: [.98, .08, -.08, .87, .40], hp: [.14, .03, -.22, .23, .50],
  rp: [0, .11, -.30, 0, .44], tt: [.36, .0, -1.30, .56, 1.12], ti: [.10, .04, -.62, .20, .84], tn: [0, .06, -.58, 0, .78], be: [0, -.15, .20, 0, -.10], br: [0, -.03, -.45, 0, .60],
};
export const NAMES = Object.keys(HALF), N = NAMES.length;   // for every name a right point (0..N-1) and a left point (N..2N-1)
const TIP = `bk hs ht|bk nb hs|ht hs ss|ht ss sh|sh ss hp|sh hp rp|hs nb be|hs be ss|ss be hp|be br hp|ss el wm|ss wm tr|ss tr hp|el wt wm|wm wt w2|wm w2 tr|rp hp ti|rp ti tn|hp tt ti|br ti hp`.split('|').map((s) => s.split(' ').map((n) => NAMES.indexOf(n)));
export const TIPS = [...TIP.map((u) => u), ...TIP.map(([a, b, c]) => [a + N, c + N, b + N])].flat();   // 40 triangles
export const FLAT = new Float32Array(N * 4);
NAMES.forEach((n, i) => {
  const q = HALF[n];
  FLAT[i * 2] = q[3];
  FLAT[i * 2 + 1] = q[4];
  FLAT[(i + N) * 2] = -q[3];
  FLAT[(i + N) * 2 + 1] = q[4];
});
const QN = Object.fromEntries(NAMES.map((n, i) => [n, i])), // landed pose: full chest, raised head, wings folded to the sides
  FOLD = {
    bk: [0, .20, 1.0], ht: [0, .37, .66], hs: [.125, .22, .64], nb: [0, .10, .70], sh: [0, .25, .36], ss: [.20, .09, .42], be: [0, -.24, .34], hp: [.12, .06, -.20], rp: [0, .13, -.40], br: [0, .03, -.46], ti: [.03, .06, -.74], tn: [0, .09, -.66], tt: [.12, .02, -1.60],
    el: [.255, .12, .34], wm: [.25, -.03, .10], tr: [.17, .17, -.16], w2: [.17, .06, -.52], wt: [.09, .09, -1.12]
  }, WING = { el: 1, wm: 1, tr: .8, wt: 1, w2: 1 };

// wing: f1 base angle, f2 tip angle (radians); fold: 0 open, 1 folded; head: head turn; nod: head tilt
export function points(out, f1, f2, fold = 0, head = 0, nod = 0) {
  for (let i = 0; i < N; i++) {
    const n = NAMES[i], q = HALF[n];
    let x = q[0], y = q[1], z = q[2];
    if (WING[n]) {
      const k = WING[n];
      if (n === 'wt' || n === 'w2') {
        const w = n === 'wt' ? 1 : .55, c = Math.cos(f2 * w), s = Math.sin(f2 * w), dx = x - .62, dy = y - .13;
        x = .62 + dx * c - dy * s;
        y = .13 + dx * s + dy * c;
      }
      const c = Math.cos(f1 * k), s = Math.sin(f1 * k), dx = x - .15, dy = y - .06;
      x = .15 + dx * c - dy * s;
      y = .06 + dx * s + dy * c;
    }
    if (fold > 0 && FOLD[n]) {
      const f = FOLD[n];
      x += (f[0] - x) * fold;
      y += (f[1] - y) * fold + .10 * Math.sin(Math.PI * fold);
      z += (f[2] - z) * fold;
    }

    let xr = x, xl = -x, zr = z, zl = z;
    if ((head || nod) && (n === 'bk' || n === 'ht' || n === 'hs')) {
      const c = Math.cos(head), s = Math.sin(head), z0 = z - .55;
      xr = x * c + z0 * s;
      zr = .55 + z0 * c - x * s;
      xl = -x * c + z0 * s;
      zl = .55 + z0 * c + x * s;
      y += nod * z0;
    }
    out[i * 3] = xr;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = zr;
    const j = (i + N) * 3;
    out[j] = xl;
    out[j + 1] = y;
    out[j + 2] = zl;
  }
  return out;
}
export const QI = QN;
const f3 = (n) => new THREE.BufferAttribute(new Float32Array(n * 3), 3);   // n points

// Single bird: made of cloth, with creases even in a close shot (every triangle is split into 4 more)
export function singleBird(mat, { openMouth = false } = {}) {
  const g = new THREE.Group(), M = TIPS.length * 4, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', f3(M));
  const uv = new Float32Array(M * 2), aB = new Float32Array(M * 3), P = new Float32Array(N * 6);
  for (let i = 0; i < M; i++) aB[i * 3 + i % 3] = 1;
  geo.setAttribute('aB', new THREE.BufferAttribute(aB, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aO', new THREE.BufferAttribute(new Float32Array(M).map((_, i) => {
    const t = Math.floor(i / 12) * 3, n = [0, 1, 2].map((k) => NAMES[TIPS[t + k] % N]);
    return n.some((x) => x === 'nb' || x === 'be' || x === 'br') ? 3.4 : n.some((x) => WING[x]) ? 1.7 : 2.1;
  }), 1));
  const nr = f3(M);
  nr.array.forEach((_, i) => { nr.array[i] = [-.42, .58, .70][i % 3]; });
  geo.setAttribute('normal', nr);
  // flat coordinate: the weave of the cloth sticks to the creases
  let k = 0;
  const write = (f) => {
    k = 0;
    for (let t = 0; t < TIPS.length; t += 3) f(TIPS[t], TIPS[t + 1], TIPS[t + 2]);
  };
  const UV2 = (a) => [FLAT[a * 2] * .62 + 40, FLAT[a * 2 + 1] * .62];
  write((a, b, c) => {
    const A = UV2(a), B = UV2(b), C = UV2(c), o = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], D = o(A, B), E = o(B, C), F = o(C, A);
    for (const p of [A, D, F, D, B, E, F, E, C, D, E, F]) {
      uv[k++] = p[0];
      uv[k++] = p[1];
    }
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  g.add(mesh);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(.017, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0x08060a, roughness: .1, clearcoat: 1 })),
    eye2 = eye.clone();
  g.add(eye, eye2);
  const legs = [1, -1].map((s) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(.012, .016, .30, 6), new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: .6 }));
    o.castShadow = true;
    g.add(o);
    return o;
  });
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), Nn = new THREE.Vector3(), W = geo.attributes.position.array,
    mid = (a, b, h) => [(a[0] + b[0]) / 2 + Nn.x * h, (a[1] + b[1]) / 2 + Nn.y * h, (a[2] + b[2]) / 2 + Nn.z * h],
    G = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  g.pose = (f1, f2, fold = 0, head = 0, nod = 0) => {
    points(P, f1, f2, fold, head, nod);
    let t = 0;
    write((a, b, c) => {
      const p = G(a), q = G(b), r = G(c);
      A.set(...p);
      B.set(...q);
      C.set(...r);
      Nn.crossVectors(B.sub(A), C.sub(A));
      const ar = Math.sqrt(Nn.length());
      Nn.normalize();
      const h = .028 * ar, D = mid(p, q, h), E = mid(q, r, h * 1.2), F = mid(r, p, h);
      for (const x of [p, D, F, D, q, E, F, E, r, D, E, F]) {
        W[t++] = x[0];
        W[t++] = x[1];
        W[t++] = x[2];
      }
    });
    geo.attributes.position.needsUpdate = true;
    const hs = G(QN.hs), hl = G(QN.hs + N), ht = G(QN.ht), bk = G(QN.bk),
      e = (o, h, s) => o.position.set(h[0] * .62 + ht[0] * .20 + bk[0] * .10 + s * .004, h[1] * .52 + ht[1] * .44 + .004,
        h[2] * .62 + ht[2] * .20 + bk[2] * .18);
    e(eye, hs, 1);
    e(eye2, hl, -1);
    legs.forEach((o, i) => {
      o.visible = fold > .5;
      o.position.set(i ? -.06 : .06, -.20, .10);
      o.rotation.x = .25;
      o.scale.y = Math.min(1, (fold - .5) * 2);
    });
  };
  g.beak = (v) => {
    v.set(P[0], P[1], P[2]);
    return g.localToWorld(v);
  };
  g.pose(.3, .1);
  return g;
}

// Bird of golden thread: edges and feathers of thin twisted wire
export function goldBird() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffcf6a, metalness: 1, roughness: .24, emissive: 0x8a5208, emissiveIntensity: .5 }), wire = [];
  const I = (n) => QN[n];
  for (const [a, b] of [
    'bk ht', 'bk nb', 'ht sh', 'sh rp', 'rp tn', 'nb be', 'be br'
  ].map((s) => s.split(' '))) wire.push([I(a), I(a), I(b), I(b), 0, 0, 1]);
  for (const s of [0, N]) {
    const e = (a, b, k = 1) => wire.push([I(a) + s, I(a) + s, I(b) + s, I(b) + s, 0, 0, k]);
    for (const x of ['bk hs', 'ht hs', 'hs ss', 'ss el', 'el wt', 'wt w2', 'w2 tr', 'tr hp', 'ss hp', 'hp tt', 'tt ti', 'ti tn']) e(...x.split(' '));
    for (let i = 1; i < 11; i++) {
      const q = i / 11;
      wire.push([I('el') + s, I('wt') + s, I('tr') + s, I('w2') + s, q, Math.min(1, q * 1.15), .6]);
    }
    for (let i = 1; i < 7; i++) wire.push([I('ss') + s, I('el') + s, I('hp') + s, I('tr') + s, i / 7, i / 7, .6]);
    for (let i = 1; i < 6; i++) wire.push([I('ss') + s, I('hp') + s, I('sh') + s, I('rp') + s, i / 6, i / 6, .6]);
    for (let i = 1; i < 5; i++) wire.push([I('hp') + s, I('tt') + s, I('ti') + s, I('tt') + s, i / 5, i / 5, .5]);
    for (let i = 1; i < 5; i++) wire.push([I('hs') + s, I('ss') + s, I('nb') + s, I('be') + s, i / 5, i / 5, .55]);
  }
  const g = new THREE.CylinderGeometry(.0125, .0125, 1, 6, 1);
  g.rotateX(Math.PI / 2);
  const m = new THREE.InstancedMesh(g, mat, wire.length);
  m.frustumCulled = false;
  m.castShadow = true;
  const P = new Float32Array(N * 6), a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Object3D();
  m.pose = (f1, f2, fold = 0) => {
    points(P, f1, f2, fold);
    const p = (v, i, j, q) => v.set(P[i * 3] + (P[j * 3] - P[i * 3]) * q, P[i * 3 + 1] + (P[j * 3 + 1] - P[i * 3 + 1]) * q,
      P[i * 3 + 2] + (P[j * 3 + 2] - P[i * 3 + 2]) * q);
    wire.forEach(([x, y, z, w, q1, q2, k], i) => {
      p(a, x, y, q1);
      p(b, z, w, q2);
      o.position.addVectors(a, b).multiplyScalar(.5);
      o.up.set(0, 1, .01);
      o.lookAt(b);
      o.scale.set(k * 1.25, k * 1.25, a.distanceTo(b) + .008);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  m.pose(.4, .1);
  return m;
}
