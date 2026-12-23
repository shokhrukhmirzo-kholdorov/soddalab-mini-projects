// Plan of the city: the river, the height of the bridge and the delivery route (everything reads it from here)
import * as THREE from 'three';

export const RIVER = (z) => .87 - .14 * (z - .15);          // the axis of the river
export const RIVER_BREADTH = .37;
export const BRIDGE = { x0: .34, x1: 1.4, z: .17, breadth: .4, h: .17 };
export const bridgeY = (x) => {
  const u = (x - BRIDGE.x0) / (BRIDGE.x1 - BRIDGE.x0);
  return u <= 0 || u >= 1 ? 0 : BRIDGE.h * Math.sin(u * Math.PI) ** 1.35;
};
export const pathY = (x, z) => Math.abs(z - BRIDGE.z) < .35 ? bridgeY(x) : 0;

const P = (q) => q.map(([x, z]) => new THREE.Vector3(x, 0, z));
export const ACCEPTED_PATH = P([[-2.24, 1.3], [-2.2, .95], [-2.32, .5], [-2.5, .05], [-2.62, -.4], [-2.62, -1.05]]);
export const PRIMARY_PATH = P([[-1.8, -1.02], [-1.8, -.5], [-1.68, -.12], [-1.3, .05], [-.95, -.02], [-.62, .12], [-.42, .4], [-.08, .46], [.18, .26], [.4, .17], [.87, .17], [1.34, .17], [1.56, .3], [1.62, .62], [1.68, .94], [1.93, 1.12]]);
const E1 = new THREE.CatmullRomCurve3(ACCEPTED_PATH), E2 = new THREE.CatmullRomCurve3(PRIMARY_PATH);
E1.arcLengthDivisions = E2.arcLengthDivisions = 500;

// at which share of the second curve the middle of the bridge lies
const OR = (() => { let most = 9, u = 0; for (let i = 0; i <= 600; i++) { const p = E2.getPointAt(i / 600), d = Math.hypot(p.x - .87, p.z - .17); if (d < most) { most = d; u = i / 600; } } return u; })();
const T = new THREE.Vector3();

// u: 0 accepted, 1 sorting, 2 bridge, 3 in front of the door
export function onTheWay(u, out = {}) {
  const first = u < 1, e = first ? E1 : E2, k = first ? Math.max(0, u) : u < 2 ? (u - 1) * OR : OR + (Math.min(3, u) - 2) * (1 - OR);
  e.getPointAt(Math.min(1, k), T); out.x = T.x; out.z = T.z; out.y = pathY(T.x, T.z);
  e.getTangentAt(Math.min(1, k), T); out.corner = Math.atan2(-T.z, T.x);
  const d = .05; out.slanted = Math.atan2(pathY(out.x + T.x * d, out.z + T.z * d) - pathY(out.x - T.x * d, out.z - T.z * d), 2 * d);
  return out;
}
export const sample = (n1, n2) => [E1.getSpacedPoints(n1), E2.getSpacedPoints(n2)];
export const distanceToRoad = (x, z) => { let m = 9; for (const q of NEAR) m = Math.min(m, Math.hypot(q.x - x, q.z - z)); return m; };
const NEAR = [...E1.getSpacedPoints(80), ...E2.getSpacedPoints(160), ...Array.from({ length: 14 }, (_, i) => new THREE.Vector3(1.93 + i * .08, 0, 1.12))];

// the thread of the way covered: a tube whose drawn part is set by drawRange
export function izGeo(N = 420, q = 7) {
  const p = [], n = [], u = [], c = [], t = [], ix = [], o = {};
  for (let i = 0; i <= N; i++) {
    onTheWay(i / N * 3, o); const nx = Math.sin(o.corner), nz = Math.cos(o.corner);
    for (let j = 0; j <= q; j++) {
      const a = j / q * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      p.push(o.x + nx * ca * .017, o.y + .017 + sa * .011, o.z + nz * ca * .017); n.push(nx * ca, sa, nz * ca); u.push(j / q, i / N); c.push(1, 1, 1); t.push(22, o.z, 0);
      if (i && j < q) { const b = i * (q + 1) + j, d = b - q - 1; ix.push(d, b, d + 1, d + 1, b, b + 1); }
    }
  }
  const g = new THREE.BufferGeometry(), f = (m, d, k) => g.setAttribute(m, new THREE.Float32BufferAttribute(d, k));
  f('position', p, 3); f('normal', n, 3); f('uv', u, 2); f('color', c, 3); f('aT', t, 3);
  // the segment that passes through the inner wall of the warehouse is not drawn
  const uz = Math.round(N / 3), fresh = []; for (let i = 0; i < ix.length; i += 6 * q) { const h = i / (6 * q) + 1; for (let k = 0; k < 6 * q; k++) fresh.push(h === uz ? ix[i] : ix[i + k]); }
  g.setIndex(fresh); return { geo: g, step: 6 * q, N };
}
