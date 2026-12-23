// Things in the atelier: marble bust, scissors, pincushion, chandelier
import * as THREE from 'three';
import { pattern, mulberry32, lerp } from '../shared/utils.js';

const soft = (a, n = 7) => new THREE.CatmullRomCurve3(a.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(a.length * n).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
const lathe = (a, m, n = 28) => {
  const o = new THREE.Mesh(new THREE.LatheGeometry(soft(a), n), m);
  o.castShadow = o.receiveShadow = true;
  return o;
};

// bust taken from a distance field: rays run from outside inward around its axis
export function buildSculpture(Q) {
  const wipe = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * .25;
  }, ay = (a, b, k) => -wipe(-a, -b, k);
  const el = (p, c, r) => {
    const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = Math.hypot(x, y, z),
      q = Math.hypot(x / r[0], y / r[1], z / r[2]);
    return k < 1e-6 ? -Math.min(...r) : k * (k - 1) / q;
  };
  const kp = (p, a, b, r1, r2) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e = [p[0] - a[0], p[1] - a[1], p[2] - a[2]],
      t = Math.min(1, Math.max(0, (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2])));
    return Math.hypot(e[0] - d[0] * t, e[1] - d[1] * t, e[2] - d[2] * t) - lerp(r1, r2, t);
  };
  const R = mulberry32(12), hair = [];
  for (let i = 0; i < 64; i++) {
    const a = R() * Math.PI * 2, h = R(), y = 1.40 + h * .36, k = Math.sqrt(Math.max(.05, 1 - Math.pow((y - 1.42) / .37, 2))), z = Math.cos(a),
      x = Math.sin(a);
    if (z > .45 && y < 1.60) continue;
    hair.push([x * .245 * k, y, z * .285 * k - .02, .055 + R() * .035]);
  }
  const D = (p) => {
    const x = Math.abs(p[0]), q = [x, p[1], p[2]];
    let d = el(q, [0, 1.46, -.01], [.235, .285, .275]);
    d = wipe(d, el(q, [0, 1.27, .075], [.165, .20, .185]), .09);
    d = wipe(d, kp(q, [0, 1.12, .175], [.03, 1.12, .17], .058, .05), .05);
    d = wipe(d, el(q, [.115, 1.29, .15], [.075, .07, .075]), .06);
    d = wipe(d, kp(q, [0, 1.42, .245], [0, 1.285, .318], .026, .037), .035);
    d = wipe(d, el(q, [.034, 1.272, .275], [.026, .022, .032]), .02);
    d = ay(d, -el(q, [.088, 1.388, .262], [.055, .032, .042]), .035);
    d = wipe(d, el(q, [.088, 1.385, .212], [.040, .026, .028]), .015);
    d = wipe(d, kp(q, [.02, 1.438, .262], [.14, 1.440, .20], .020, .018), .03);
    d = wipe(d, el(q, [0, 1.208, .252], [.058, .016, .026]), .015);
    d = wipe(d, el(q, [0, 1.178, .247], [.046, .017, .024]), .012);
    d = ay(d, -el(q, [0, 1.193, .280], [.06, .006, .02]), .008);
    d = wipe(d, el(q, [.235, 1.36, -.02], [.022, .065, .042]), .02);
    for (const s of hair) {
      const e = Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]);
      if (e < .22) d = wipe(d, e - s[3], .022);
    }
    d = wipe(d, kp(q, [0, 1.14, -.03], [0, .82, -.06], .135, .165), .08);
    d = wipe(d, el(q, [0, .66, -.03], [.44, .23, .22]), .14);
    d = wipe(d, el(q, [.17, .60, .09], [.19, .16, .12]), .08);
    d = wipe(d, kp(q, [.05, .86, .06], [.30, .82, .02], .035, .03), .06);
    d = Math.max(d, .47 - p[1] + .25 * q[0] * q[0]);
    return d;
  };
  const nu = Q.low ? 90 : 150, nv = Q.low ? 100 : 170, P = [], ix = [], y0 = .46, y1 = 1.80;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const y = lerp(y0, y1, j / nv), a = i / nu * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    let r = .75;
    for (let k = 0; k < 40; k++) {
      const d = D([s * r, y, c * r]);
      if (d < .0012) break;
      r -= d * .8;
      if (r < 0) {
        r = 0;
        break;
      }
    }
    P.push(s * r, y, c * r);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + nu + 1;
    ix.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  const m = pattern(new THREE.MeshPhysicalMaterial({ color: 0xe4d6bf, roughness: .5, clearcoat: .15, clearcoatRoughness: .4 }), 'marble20',
    'float v=fb3(vP*3.+fb3(vP*5.)*1.6); diffuseColor.rgb*=.80+.28*smoothstep(.3,.6,v); slH=n3(vP*60.)*.0015;'),
    o = new THREE.Group(), b = new THREE.Mesh(g, m);
  b.castShadow = b.receiveShadow = true;
  o.add(b, lathe([[0, 0], [.27, 0], [.28, .05], [.24, .08], [.15, .13], [.115, .26], [.13, .38], [.19, .44], [.20, .50], [0, .52]], m, 40));
  return o;
}

export function buildScissors(brass) {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0xcfc6b8, metalness: 1, roughness: .24 });
  for (const s of [1, -1]) {
    const y = s > 0 ? .012 : -.004, q = new THREE.Group(), t = new THREE.Shape();
    t.moveTo(-.045, -.06);
    t.quadraticCurveTo(-.05, .5, .012, .98);
    t.lineTo(.02, .97);
    t.quadraticCurveTo(.055, .5, .045, -.06);
    const b = new THREE.Mesh(new THREE.ExtrudeGeometry(t, { depth: .012, bevelThickness: .005, bevelSize: .006, bevelSegments: 2 }), steel);
    b.rotation.x = -Math.PI / 2;
    q.add(b);
    const c = new THREE.CatmullRomCurve3([
      [0, 0, .05], [s * .03, 0, .22], [s * .10, 0, .36], [s * .05, 0, .52], [s * .10, 0, .70], [s * .20, 0, .72], [s * .26, 0, .56],
      [s * .22, 0, .40], [s * .11, 0, .355]
    ].map((p) => new THREE.Vector3(...p))),
      h = new THREE.Mesh(new THREE.TubeGeometry(c, 60, .030, 10), brass);
    q.add(h);
    q.position.y = y;
    q.rotation.y = s * .16;
    g.add(q);
  }
  const v = new THREE.Mesh(new THREE.CylinderGeometry(.03, .034, .05, 16), brass);
  v.position.y = .02;
  g.add(v);
  g.traverse((o) => { o.castShadow = true; });
  return g;
}
export function buildCushion(brass) {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [.38, 0], [.41, .03], [.37, .07], [.36, .11], [.40, .14], [.39, .17], [0, .17]], brass, 48));
  const b = new THREE.Mesh(new THREE.SphereGeometry(.36, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    pattern(new THREE.MeshPhysicalMaterial({ color: 0x171b2c, roughness: .85, sheen: 1, sheenRoughness: .4, sheenColor: 0x6d7cc0 }), 'velvet20',
      'float a=n3(vP*90.); diffuseColor.rgb*=.7+.5*a; slH=a*.004;'));
  b.scale.y = .62;
  b.position.y = .14;
  const P = b.geometry.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const a = Math.atan2(P.getZ(i), P.getX(i)), r = Math.hypot(P.getX(i), P.getZ(i)),
      k = 1 - .05 * Math.pow(Math.abs(Math.cos(a * 4)), 14) * (r / .36);
    P.setXYZ(i, P.getX(i) * k, P.getY(i) * (1 - .10 * Math.pow(Math.abs(Math.cos(a * 4)), 14)), P.getZ(i) * k);
  }
  b.geometry.computeVertexNormals();
  b.castShadow = b.receiveShadow = true;
  g.add(b);
  const r = mulberry32(21);
  for (let i = 0; i < 13; i++) {
    const a = r() * 6.28, q = r() * .24, h = .16 + r() * .16, y = .14 + .36 * .62 * Math.sqrt(1 - q * q / .1296), n = new THREE.Group(),
      s = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, h, 6), brass),
      t = new THREE.Mesh(new THREE.SphereGeometry(.024 + r() * .012, 14, 10), brass);
    s.position.y = h / 2;
    t.position.y = h;
    n.add(s, t);
    n.position.set(Math.cos(a) * q, y - .03, Math.sin(a) * q);
    n.rotation.set(Math.sin(a) * q * 2, 0, -Math.cos(a) * q * 2);
    n.traverse((o) => { o.castShadow = true; });
    g.add(n);
  }
  return g;
}
export function buildChandelier(brass) {
  const g = new THREE.Group(), al = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffa640, emissiveIntensity: 5 }),
    candle = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: .6 });
  g.add(lathe([[0, -.5], [.05, -.46], [.09, -.38], [.05, -.30], [.16, -.15], [.18, 0], [.10, .12], [.05, .2], [.08, .45], [.04, .6], [.03, 5]],
    brass, 24));
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2,
      c = new THREE.CatmullRomCurve3([
        [.12, -.1], [.4, -.42], [.8, -.38], [1.0, -.08], [1.0, .08]
      ].map(([x, y]) => new THREE.Vector3(Math.cos(a) * x, y, Math.sin(a) * x))),
      o = new THREE.Mesh(new THREE.TubeGeometry(c, 20, .026, 7), brass);
    g.add(o);
    const s = lathe([[0, 0], [.12, .02], [.13, .05], [.04, .06], [.04, .08], [0, .08]], brass, 16);
    s.position.set(Math.cos(a), .06, Math.sin(a));
    g.add(s);
    const q = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .26, 10), candle);
    q.position.set(Math.cos(a), .27, Math.sin(a));
    g.add(q);
    const f = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 10), al);
    f.scale.y = 1.9;
    f.position.set(Math.cos(a), .47, Math.sin(a));
    g.add(f);
  }
  g.traverse((o) => { o.castShadow = false; });
  return g;
}
