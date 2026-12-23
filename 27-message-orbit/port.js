// Docking port: armored ring, sliding blades (diaphragm), clamps. Local axis: +Z points outward
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { Assembly, lathe, shell, box, cylinder, tube, place } from './parts.js';
import { KIND } from './materials.js';
import { PORT_AZ } from './station.js';

// number of blades, open aperture, pivot, width of a blade
const D = Math.PI * 2, N = 10, RO = .66, PV = .80, BREADTH = .385;
export const PORT_PLACE = new THREE.Vector3(Math.cos(PORT_AZ) * 2.5, .38, Math.sin(PORT_AZ) * 2.5),
  SLANTED = 20 * Math.PI / 180;

function blade() {   // one blade: part of a ring, the pivot is at (PV, 0)
  const s = new THREE.Shape(), n = 26, a0 = -.10, a1 = 2.75, n2 = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
  for (let i = 0; i <= n; i++) { const p = n2(RO, a0 + (a1 - a0) * i / n); i ? s.lineTo(...p) : s.moveTo(...p); }
  for (let i = n; i >= 0; i--) {
    const u = i / n, p = n2(RO + BREADTH * (1 - .55 * u * u * u), a0 + (a1 - a0) * u); s.lineTo(...p);
  }
  return new THREE.ExtrudeGeometry(
    s, { depth: .010, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 1, curveSegments: 1 }
  );
}

export function buildPort({ mat }) {
  // from the Y axis to Z
  const r = mulberry32(17), Y = new Assembly(), G = new THREE.Group(), B = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  const h = (title, P, a0, a1, n, c) => Y.add(title, lathe(P, a0, a1, n), B, c);
  // core
  h('black', [[.70, -.55], [1.02, -.55], [1.02, .36], [.70, .36]], 0, D, 96, [.42, .44, .5]);
  // bottom
  h('black', [[.70, -1.04], [.80, -1.04], [.80, -.5], [.70, -.5]], 0, D, 64, [.4, .4, .48]);
  h('black', [[.0, -1.06], [.72, -1.06], [.72, -1.0], [0, -1.0]], 0, D, 48, [.10, .10, .13]);
  for (let i = 0; i < 12; i++) {
    const a = i * D / 12, k = .84 + r() * .18;
    h(
      'white', shell([[1.12, -.50], [1.14, -.10], [1.14, .22], [1.08, .36], [.96, .43]], .06), a + .012,
        a + D / 12 - .012, 5, [k, k, k]
    );
  }
  // inner bevel
  for (let i = 0; i < 8; i++) {
    const a = i * D / 8 + .1;
    h(
      'metal', [[.94, .34], [.95, .47], [.90, .50], [.80, .44], [.78, .30]], a + .02, a + D / 8 - .02, 9,
        [.62, .64, .72]
    );
  }
  h('metal', [[.79, .10], [.79, .36], [.74, .30], [.72, .12]], 0, D, 96, [.55, .56, .64]);
  h('black', [[.715, -.5], [.75, -.5], [.75, -.06], [.715, -.06]], 0, D, 72, [.6, .6, .7]);
  for (let i = 0; i < 24; i++) {
    const a = i * D / 24;
    Y.add(
      'black', box(.05, .03, .30, .008), place(Math.cos(a) * .725, Math.sin(a) * .725, -.30, 0, 0, a), [1.1, 1.1, 1.2]
    );
  }
  // lit lines: eight on the bevel, thin ring parts inside
  for (let i = 0; i < 8; i++) {
    const a = i * D / 8 + .1 + D / 16;
    Y.add('black', box(.055, .30, .02, .01), place(Math.cos(a) * .873, Math.sin(a) * .873, .478, 0, 0, a), [.5, .5, .5]);
    Y.add(
      'ray', box(.022, .23, .02), place(Math.cos(a) * .873, Math.sin(a) * .873, .484, 0, 0, a), [KIND.port, 1.25, r()]
    );
  }
  for (let i = 0; i < 6; i++) {
    const a = i * D / 6 + .3;
    h('ray', [[1.150, -.02], [1.150, .02], [1.13, .02], [1.13, -.02]], a, a + .34, 8, [KIND.blue, 1, r()]);
  }
  // clamp blocks and pistons
  for (let i = 0; i < 4; i++) {
    const a = i * D / 4 + Math.PI / 4, M = (x, y, z) => new THREE.Matrix4().makeRotationZ(a).multiply(place(x, y, z));
    Y.add('white', box(.24, .46, .34, .04), M(1.14, 0, .20), [.92, .93, .97]);
    Y.add('white', box(.20, .36, .22, .04), M(1.14, 0, -.40), [.84, .85, .9]);
    Y.add('black', box(.10, .22, .10, .02), M(1.06, 0, .39), [.8, .8, .9]);
    Y.add('ray', box(.014, .13, .014), M(1.265, 0, .24), [KIND.port, 1, r()]);
    for (const s of [-1, 1]) {
      Y.add(
        'metal', tube([1.18, s * .11, -.32], [1.18, s * .11, .08], .034, 12), new THREE.Matrix4().makeRotationZ(a)
      );
      Y.add(
        'black', tube([1.18, s * .11, -.30], [1.18, s * .11, -.12], .05, 12), new THREE.Matrix4().makeRotationZ(a)
      );
    }
  }
  // neck: joins the hub
  h('white', shell([[.84, -1.42], [.90, -.98], [1.02, -.56]], .08), 0, D, 48, [.86, .87, .92]);
  h('black', [[.93, -1.02], [.97, -.98], [.97, -.90], [.84, -.90], [.84, -1.02]], 0, D, 48, [.9, .9, 1]);
  for (let i = 0; i < 6; i++) {
    const a = i * D / 6 + .5;
    Y.add('metal', tube([.98, 0, -.52], [.94, 0, -1.25], .03, 8), new THREE.Matrix4().makeRotationZ(a));
  }
  G.add(Y.meshes(mat, { ray: false }));

  const g = blade(), pm = mat.blade;
  const P = [];
  for (let i = 0; i < N; i++) {
    const o = new THREE.Group(), t = new THREE.Group(), m = new THREE.Mesh(g, pm);
    m.position.x = -PV;
    m.castShadow = m.receiveShadow = true;
    t.position.x = PV;
    t.add(m);
    o.rotation.z = i * D / N;
    o.add(t);
    G.add(o);
    P.push(t);
  }
  G.position.copy(PORT_PLACE); G.rotation.set(0, Math.PI / 2 - PORT_AZ, 0); G.rotateX(-SLANTED);
  return {
    G,
    // radius of the aperture: 0 closed, RO fully open
    opened(a) {
      const c = Math.max(0, RO - a), th = 2 * Math.asin(Math.min(1, c / (2 * PV)));
      for (const t of P) { t.rotation.set(0, 0, 0); t.rotateZ(th); t.rotateY(.045); t.rotateX(-.05); }
    },
  };
}
