// Marble basket: upright slits in a conical wall, a thick lip, handles that open to both sides
import * as THREE from 'three';
import { mat, part, unite, mesh, crossSectionPath, crossSectionSoft } from './materials.js';

const H = 1.12, R0 = .86, R1 = 1.20, Q = .075, WHITE = 0xfdf7f2;
export function buildBasket(marble) {
  const G = new THREE.Group(), n = 18, piece = [], w = 1;
  // one piece: a rectangle with a slit, then bent into a cone
  const sh = new THREE.Shape(); for (let i = 0; i <= 4; i++) sh[i ? 'lineTo' : 'moveTo'](i / 4 * w, 0); for (let i = 4; i >= 0; i--) sh.lineTo(i / 4 * w, 1);
  const t = new THREE.Path(), a = .27, b = .73, y0 = .17, y1 = .80, r = (b - a) / 2, e = .075;
  for (let i = 0; i <= 10; i++) { const u = Math.PI + i / 10 * Math.PI; t[i ? 'lineTo' : 'moveTo']((a + b) / 2 + Math.cos(u) * r, y0 + e + Math.sin(u) * e); }
  for (let i = 0; i <= 10; i++) { const u = i / 10 * Math.PI; t.lineTo((a + b) / 2 + Math.cos(u) * r, y1 - e + Math.sin(u) * e); } t.closePath(); sh.holes.push(t);
  const g0 = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 6 });
  for (let k = 0; k < n; k++) {
    const g = g0.clone(), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const f = (k + P.getX(i)) / n * Math.PI * 2, y = P.getY(i), q = R0 + (R1 - R0) * y - (1 - P.getZ(i)) * Q; P.setXYZ(i, Math.sin(f) * q, y * H, Math.cos(f) * q); }
    g.computeVertexNormals(); piece.push(part(g, WHITE));
  }
  const l = (p, k = 96) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), k);
  piece.push(part(l([[0, .02], [.80, .02], [.84, .0], [.885, .012], [.905, .05], [.90, .10], [.87, .115], [.80, .10], [0, .09]]), WHITE));
  piece.push(part(l([[1.10, .90], [1.175, .885], [1.225, .905], [1.262, 1.09], [1.255, 1.15], [1.225, 1.175], [1.17, 1.175], [1.14, 1.15], [1.10, .90]]), 0xfff6ee));
  G.add(mesh(unite(piece), marble));
  // handles: they turn around the rim
  const D = [-1, 1].map((s) => {
    const o = new THREE.Group(); o.position.set(0, 1.05, 0);
    const g = crossSectionPath((u, v) => { const f = Math.PI * u, e2 = Math.sin(f); return v.set(s * (.10 + .10 * e2), e2 ** .75 * .86, Math.cos(f) * .62); }, 44, crossSectionSoft(.17, .095, .042), (u) => .92 + .1 * Math.sin(u * Math.PI));
    o.add(mesh(unite([part(g, 0xfff6ee)]), marble)); o.position.x = s * 1.07; G.add(o); return o;
  });
  const mix = []; for (const s of [-1, 1]) for (const z of [-1, 1]) { const f = Math.atan2(s * 1.17, z * .62), x = Math.sin(f) * 1.27, y = Math.cos(f) * 1.27;
    mix.push(part(new THREE.SphereGeometry(.062, 20, 12), 0xf0b95c, { s: [1, 1, .5], r: [0, f, 0], p: [x, 1.04, y] }), part(new THREE.TorusGeometry(.062, .014, 8, 24), 0xd99a3c, { r: [0, f, 0], p: [x, 1.04, y] })); }
  G.add(mesh(unite(mix), mat('plain', { r: .25, m: 1 })));
  return { G, open(k) { D[0].rotation.z = -.42 + 1.0 * k; D[1].rotation.z = .42 - 1.0 * k; } };   // leaning inwards when closed, outwards when open
}
