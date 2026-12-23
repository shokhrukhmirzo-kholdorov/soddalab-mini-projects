// Headphones: carved black casing, copper trim, leather cushions, pink light from inside. Size about 3.8, lowest point at y=0
import * as THREE from 'three';
import { mat, part, unite, lathe, sweep, isCutSoft } from './materials.js';

const BLACK = 0x2a2133, LEATHER = 0x1a141c, RAY = 0xff5a78;
const stream = (x, y) => 2.7 * (y * .8 + .50 * Math.sin(1.9 * x + .9 * y + .5) + .20 * Math.sin(3.3 * y - 2.4 * x)) + 20;     // plates lying like leaves

function cup(t) {
  const lie = (g) => g.rotateZ(-t * Math.PI / 2);                      // its axis runs along x: the outer side points to t
  const profile = [[.955, -.10], [1.0, -.085], [1.03, -.03], [1.035, .06], [1.01, .17], [.95, .28], [.86, .37], [.74, .44], [.58, .50], [.38, .54], [.18, .56], [.001, .565]];
  const curve = new THREE.CatmullRomCurve3(profile.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(48).map((p) => [Math.max(.001, p.x), p.y]);
  const casing = lie(lathe(curve, 96)); { const P = casing.attributes.position, U = casing.attributes.uv; for (let i = 0; i < P.count; i++) { const y = P.getY(i), z = P.getZ(i), r = Math.hypot(y, z); U.setXY(i, stream(z * t, y), Math.min(1, Math.max(0, (1.034 - r) * 14)) || 0); } }
  const ring = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = .78; ring.push([.70 + .265 * Math.sign(c) * Math.abs(c) ** e, -.40 + .235 * Math.sign(s) * Math.abs(s) ** e]); }
  return {
    carving: [casing], leather: [lie(lathe(ring.reverse(), 80)), lie(lathe([[.52, -.34], [.3, -.30], [.001, -.29]], 40))],
    ray: [lie(lathe([[.93, -.19], [.965, -.165], [.965, -.115], [.93, -.09]], 90))], black: [lie(lathe([[.90, -.2], [.90, -.05]], 60)), lie(lathe([[.955, -.10], [.975, -.115], [1.0, -.105], [1.0, -.085]], 90))],
  };
}

export function buildHeadphones() {
  const G = new THREE.Group(), carving = [], leather = [], ray = [], metal = [];
  const RX = 1.30, RY = 1.60, Y0 = 2.02, arc = (a0, a1, k = 0) => (u, o) => { const a = a0 + (a1 - a0) * u; return o.set(-Math.cos(a) * (RX + k), Y0 + Math.sin(a) * (RY + k), 0); };
  // headband: a carved shell on top, leather inside
  const edge = (u) => Math.sin(Math.PI * u) ** .5;
  carving.push(sweep(arc(.03, Math.PI - .03), 110, isCutSoft(.13, 1, .06), (u) => [1, .60 + .22 * edge(u)], (u, x, y) => [stream((u - .5) * 3.2, y * 2.0) * .82, x > 0 ? 1 : .35]));
  leather.push(sweep(arc(.30, Math.PI - .30, -.145), 90, isCutSoft(.21, 1, .10), (u) => { const k = Math.min(1, 3.2 * Math.sin(Math.PI * u) + .001) ** .5; return [k, k * (.52 + .20 * edge(u))]; }));
  for (const z of [-1, 1]) metal.push(sweep((u, o) => { arc(.05, Math.PI - .05, .062)(u, o); o.z = z * (.27 + .115 * edge(u)); return o; }, 90, isCutSoft(.022, .022, .009, 2)));
  for (const t of [-1, 1]) {
    const M = new THREE.Matrix4().compose(new THREE.Vector3(t * 1.02, 1.12, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -t * .20, t * .10)), new THREE.Vector3(1, 1.085, 1)), k = cup(t);
    for (const [q, w] of [[k.carving, carving], [k.leather, leather], [k.ray, ray], [k.black, metal]]) for (const g of q) w.push(g.applyMatrix4(M));
    // holder: widens from the headband down over the cup
    const u0 = new THREE.Vector3(t * 1.31, 2.16, 0), u1 = new THREE.Vector3(t * 1.47, 1.86, 0), u2 = new THREE.Vector3(t * 1.575, 1.48, 0), u3 = new THREE.Vector3(t * 1.60, 1.08, 0), c = new THREE.CatmullRomCurve3([u0, u1, u2, u3]);
    carving.push(sweep((u, o) => c.getPoint(u, o), 40, isCutSoft(.13, 1, .055), (u) => [1 - .55 * u, .56 - .20 * Math.sin(Math.PI * Math.min(1, u * 1.15)) - .30 * u ** 3], (u, x, y) => [stream(y * 1.6, 1.2 - u * 1.1), 1]));
    // ring of the joint: a copper band between the shell and the holder
    metal.push(sweep((u, o) => o.set(t * (1.285 + .045 * u), 2.24 - .11 * u, 0), 3, isCutSoft(.175, .66, .06, 4)));
  }
  const q = (l, r) => unite(l.map((g) => part(g, r)));
  const add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  add(q(carving, BLACK), mat('carving', { r: .40, m: .45, env: 2.4 })); add(q(leather, LEATHER), mat('leather', { r: .58, env: 1.9 })); add(q(metal, 0xb0583a), mat('plain', { r: .32, m: 1, env: 1.2 })); add(q(ray, RAY), mat('ray', { r: .5 })).castShadow = false;
  return { G };
}
