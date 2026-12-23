// Geometry helpers: merging, beveled extrusion, lathe parts, bolt, cover
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function assemble(parts) {
  const g = mergeGeometries(parts.map((x) => {
    const y = x.index ? x.toNonIndexed() : x;
    for (const n of Object.keys(y.attributes)) if (!['position', 'normal', 'uv'].includes(n)) y.deleteAttribute(n);
    return y;
  }));
  g.clearGroups();
  return g;
}
// a shape wrapped around two circles with centers at 0 and L
export function hull(L, r1, r2, x0 = 0) {
  const s = new THREE.Shape(), b = Math.acos((r1 - r2) / L);
  s.absarc(x0, 0, r1, b, Math.PI * 2 - b, false);
  s.absarc(x0 + L, 0, r2, -b, b, false);
  s.closePath();
  return s;
}
export function polygon(pt) {
  const s = new THREE.Shape();
  pt.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}
// beveled casting between z0 and z1
export function seam(s, z0, z1, f = .035, n = 3, curve = 24) {
  const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * f, bevelEnabled: true, bevelSize: f, bevelThickness: f, bevelOffset: -f, bevelSegments: n, curveSegments: curve });
  g.translate(0, 0, z0 + f);
  return g;
}
export const lathe = (p, n = 48) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
export const toX = (g) => g.rotateZ(-Math.PI / 2);                    // y axis -> x axis
export function toZ(g, z, side = 1, x = 0, y = 0) { g.rotateX(side * Math.PI / 2); g.translate(x, y, z); return g; }
export function cylinder(r, z0, z1, f = .03) {
  const h = z1 - z0;
  return toZ(lathe([[0, 0], [r - f, 0], [r - f * .3, f * .3], [r, f], [r, h - f], [r - f * .3, h - f * .3], [r - f, h], [0, h]]), z0);
}
export const bolt = (r, h) => lathe([[r, 0], [r, h * .75], [r * .82, h], [r * .5, h], [r * .46, h * .4], [0, h * .4]], 12);
// motor cover: stepped, with a dimple in the center
export function lid(r, z, side, x = 0, y = 0) {
  return toZ(lathe([[r, 0], [r, .05], [r * .95, .075], [r * .82, .08], [r * .79, .055], [r * .72, .055], [r * .69, .1], [r * .62, .125], [r * .3, .13], [r * .26, .11], [0, .11]], 40), z, side, x, y);
}
export function bolts(count, R, r, h, z, side, x = 0, y = 0, shift = .5) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i + shift) / count * Math.PI * 2;
    return toZ(bolt(r, h), z, side, x + Math.cos(a) * R, y + Math.sin(a) * R);
  });
}
