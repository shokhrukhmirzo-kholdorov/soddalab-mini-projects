// Wheel: tire, rim, nine blades that open like an iris, a drilled brake disc, a golden caliper. The axis runs along z, the outer face is +z.
import * as THREE from 'three';
import { paint, merge, lathe, surface, shadeIn, place, T } from './geo.js';
import { smin, smax } from './shape.js';

export const BLADE = 9, WHITE_R = .284;   // the pivot of a blade is near the rim

// one blade: a curved plate from the pivot (0,0) towards the center
function blade(low) {
  const n = low ? 18 : 28, m = 8, P = [], N = [], I = [];
  const center = (u) => {   // arc: its tip points to the center of the wheel, its back touches the rim
    const eg = 1.18, a = -eg / 2 + eg * u, R = WHITE_R / (2 * Math.sin(eg / 2));
    return [-(Math.sin(a) + Math.sin(eg / 2)) * R, (Math.cos(a) - Math.cos(eg / 2)) * R, a];
  };
  const breadth = (u) => .0030 + .058 * Math.pow(1 - u, 1.05) + .010 * Math.sin(Math.PI * u);
  const thick = (u) => .0055 + .006 * (1 - u);
  for (let i = 0; i <= n; i++) {
    const u = -.10 + 1.10 * i / n, [x, y, a] = center(u), w = breadth(Math.max(u, 0)), d = thick(u), tx = Math.sin(a), ty = Math.cos(a), slant = .30 - .12 * u;
    for (let j = 0; j < m * 2; j++) {   // section: a flat ellipse with an edge on the outside
      const f = j / (m * 2) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), q = Math.sign(c) * Math.pow(Math.abs(c), .8), k = Math.sign(s) * Math.pow(Math.abs(s), .7);
      const e = q * w, z = k * d + e * slant + .012 * (1 - u) * (1 - q * q) * (s > 0 ? 1 : 0) - .020 * Math.sin(u * 2.2);
      P.push(x + tx * -e, y + ty * e, z); N.push(0, 0, 0);
    }
  }
  const k = m * 2;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * k + j, b = i * k + (j + 1) % k; I.push(a, a + k, b, b, a + k, b + k); }
  for (let j = 1; j < k - 1; j++) { I.push(0, j, j + 1); const e = n * k; I.push(e, e + j + 1, e + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return paint(g, 0xb4b8be, { r: .26, m: 1, kind: T.smooth });
}

// caliper: a golden casing with six pistons, bent along an arc
export function supportGeo(step = .009) {
  const f = (x, y, z) => {
    const r = Math.hypot(x, y), a = Math.atan2(y, x), s = a * .205, yo = Math.abs(s) - .098;
    let d = smax(smax(Math.abs(r - .205) - .037 + .9 * s * s, yo, .035), Math.abs(z) - .036, .012);
    for (const q of [-.062, 0, .062]) d = smin(d, Math.max(Math.hypot(s - q, r - .204) - .017, Math.abs(z - .020) - .021), .012);   // bumps of the pistons
    for (const q of [-.031, .031]) d = smax(d, -Math.max(Math.abs(s - q) - .006, .180 - r, .030 - z), .004);          // grooves that save weight
    d = smax(d, -smax(Math.abs(z) - .011, r - .222, .004), .006);                                               // slot for the disc
    return d * .85;
  };
  const g = surface(f, [.10, -.15, -.066], [.262, .15, .072], step);
  return shadeIn(paint(g, 0xe0911a, { r: .32, m: .85, kind: T.golden }), f);
}

export function buildWheel(low) {
  const n = low ? 56 : 88, L = (P, s = n) => lathe(P, s);
  const pr = [[.312, .10], [.318, .122], [.334, .135], [.354, .136], [.371, .125], [.379, .106]], sh = [...pr];
  for (const z of [.082, .078, .070, .066, .030, .026, .018, .014, -.014, -.018, -.026, -.030, -.066, -.070, -.078, -.082]) sh.push([[.078, .070, .026, .018].includes(Math.abs(z)) ? .375 : .385, z]);
  for (const [r, z] of [...pr].reverse()) sh.push([r, -z]);
  const tire = paint(L(sh), 0x0e0e0f, { r: .84, kind: T.rubber });
  const rimRing = paint(L([[.300, -.10], [.312, -.115], [.317, -.10], [.303, -.07], [.294, .02], [.298, .070], [.306, .098]]), 0x17181b, { r: .34, m: .8 });
  const lipOf = paint(L([[.286, .052], [.279, .070], [.281, .088], [.293, .100], [.304, .112], [.312, .1185], [.320, .1185], [.323, .111]]), 0xc4c8ce, { r: .20, m: 1, kind: T.smooth });
  const backWall = paint(L([[.300, -.09], [.24, -.088], [.13, -.075]]), 0x08080a, { r: .8 });
  const disc = paint(L([[.150, .010], [.152, .012], [.232, .012], [.236, .008], [.236, -.010], [.232, -.014], [.150, -.014]], 72), 0x8e9197, { r: .30, m: 1, kind: T.disc });
  const coat = paint(L([[.152, .006], [.146, .020], [.134, .024], [.124, .020], [.118, .006], [.118, -.05]], 48), 0x26282c, { r: .36, m: .85 });
  const bolt = [];
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; bolt.push(paint(new THREE.CylinderGeometry(.0052, .0052, .008, 6).rotateX(Math.PI / 2).applyMatrix4(place(Math.cos(a) * .140, Math.sin(a) * .140, .025)), 0xb0b3b8, { r: .3, m: 1 })); }
  return {
    rotating: merge([tire, rimRing, lipOf, disc, coat, ...bolt]), back: backWall,
    blade: blade(low), support: supportGeo(low ? .0085 : .0065),
  };
}
const _o = new THREE.Object3D(), TT = Math.PI * 2;
// blades: 0 is a closed rosette, 1 is fully open with a free circle in the middle
// size < 1: the small inner iris over the hub
export function placeBlade(inst, open, size = 1, z = .066) {
  const e = open * open * (3 - 2 * open);
  for (let i = 0; i < BLADE; i++) {
    const a = i / BLADE * TT;
    _o.position.set(Math.cos(a) * WHITE_R * size, Math.sin(a) * WHITE_R * size, z - .004 * e); _o.scale.setScalar(size); _o.rotation.set(0, 0, a - e * 1.02); _o.updateMatrix(); inst.setMatrixAt(i, _o.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
}
export function makeWheel(G, mat, shadow = true) {
  const g = new THREE.Group(), steeringWheel = new THREE.Group(), ay = new THREE.Group(), mesh = (geo, parent, s) => { const o = new THREE.Mesh(geo, mat); o.castShadow = s && shadow; o.receiveShadow = true; parent.add(o); return o; };
  g.add(steeringWheel); steeringWheel.add(ay);
  mesh(G.rotating, ay, true); mesh(G.back, ay, false);
  const caliper = mesh(G.support, steeringWheel, false), blade = new THREE.InstancedMesh(G.blade, mat, BLADE), hub = new THREE.InstancedMesh(G.blade, mat, BLADE);
  blade.castShadow = shadow; blade.receiveShadow = true; blade.frustumCulled = false; ay.add(blade); placeBlade(blade, 0);
  hub.frustumCulled = false; ay.add(hub); placeBlade(hub, 0, .425, .012);
  return { g, steeringWheel, ay, hub, sup: caliper, blade };
}
