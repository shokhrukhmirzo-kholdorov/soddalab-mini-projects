// Sound sculpture: the recording is split into 120 equal pieces, each one is a crystal. Its height is the RMS level of that piece
import * as THREE from 'three';
import { glassMat, Faces } from './glass.js';
import { pieces } from './signal.js';
import { mulberry32, ease, lerp } from '../shared/utils.js';
import { H, D } from './state.js';

export const CRYSTALS = 120, SPAN = 8.4;                      // number of crystals and width of the sculpture
export const timeToX = (t, d) => (t / d - .5) * SPAN, xToTime = (x, d) => (x / SPAN + .5) * d;

// a prism with beveled sides; the ends are cut at an angle. The y value is counted from the end (aS = ±1)
function crystalGeo() {
  const Y = new Faces(), f = .15, k = [[-.5 + f, .5], [.5 - f, .5], [.5, .5 - f], [.5, -.5 + f], [.5 - f, -.5], [-.5 + f, -.5], [-.5, -.5 + f], [-.5, .5 - f]], slanted = (x, s) => s * (x * .26);
  for (let i = 0; i < 8; i++) {
    const a = k[i], b = k[(i + 1) % 8], e = i % 2 ? 1 : 0, q = (p, s, m, d) => [p[0] * m, s * (-d) + slanted(p[0], s) * (d ? .55 : 1), p[1] * m];
    Y.quad(q(a, -1, 1, .30), q(b, -1, 1, .30), q(b, 1, 1, .30), q(a, 1, 1, .30), e, [-1, -1, 1, 1]);                     // side
    Y.quad(q(a, 1, 1, .30), q(b, 1, 1, .30), q(b, 1, .66, 0), q(a, 1, .66, 0), 1, [1, 1, 1, 1]);                         // upper bevel
    Y.quad(q(b, -1, 1, .30), q(a, -1, 1, .30), q(a, -1, .66, 0), q(b, -1, .66, 0), 1, [-1, -1, -1, -1]);
    Y.triangle([0, 0, 0], q(a, 1, .66, 0), q(b, 1, .66, 0), .55, [1, 1, 1]); Y.triangle([0, 0, 0], q(b, -1, .66, 0), q(a, -1, .66, 0), .55, [-1, -1, -1]);
  }
  return Y.geo();
}

export function buildSculpture() {
  const g = crystalGeo(), G = new THREE.Group(), iO = new THREE.InstancedBufferAttribute(new Float32Array(CRYSTALS * 3), 3), iC = new THREE.InstancedBufferAttribute(new Float32Array(CRYSTALS * 4), 4);
  g.setAttribute('iO', iO); g.setAttribute('iC', iC);
  const mats = [glassMat({ crystal: true, back: true }), glassMat({ crystal: true })], mesh = mats.map((m, i) => { const o = new THREE.InstancedMesh(g, m, CRYSTALS); o.frustumCulled = false; o.renderOrder = 4 + i; G.add(o); return o; });
  const r = mulberry32(86), T = Array.from({ length: CRYSTALS }, (_, i) => {   // direction of the flight and turn after the cut
    const b = r() * 6.28; return { s: r(), y: (r() - .5) * 3.1, z: (r() - .45) * 1.3, fast: .5 + r() * 1.05, o: new THREE.Vector3(Math.cos(b) * .5, Math.sin(b) * .5, r() < .5 ? 1 : -1).normalize(), b: 1.1 + r() * 2.2, k: r() ** 2 };
  });
  let loudness = new Float32Array(CRYSTALS), d = 60; const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), single = new THREE.Vector3(1, 1, 1);
  const A = { G, loudness, most: 1 };
  A.recording = (z) => { loudness = A.loudness = pieces(z, CRYSTALS); d = z.D; };
  // st: { ay, height (tallest crystal), cx, sx, sy, y }: place and size of the group
  A.update = (v, st) => {
    let most = .02; for (let i = 0; i < CRYSTALS; i++) { const t = (i + .5) / CRYSTALS * d; if (t >= H.A && t <= H.B) most = Math.max(most, loudness[i]); } A.most = most;
    const isCut = v > D.cut; for (const m of mats) m.uniforms.uPower.value = 1 - .28 * st.table;      // keeps the close view from washing out
    for (let i = 0; i < CRYSTALS; i++) {
      const t = (i + .5) / CRYSTALS * d, u = (i + .5) / CRYSTALS, back = i % 2, x0 = timeToX(t, d), n = d / CRYSTALS * .5, inside = isCut ? +(t >= H.A - 1e-6 && t <= H.B + 1e-6) : ease(-n, n, t - H.A) * ease(-n, n, H.B - t);
      const front = lerp(4.75, 8.0, u), os = ease(front, front + .55, v), grown = os + Math.sin(os * Math.PI) * .10; const R = T[i], choice = v < D.plane ? 1 : lerp(1, inside, ease(D.plane, D.plane + .8, v));
      let h = Math.max(.042, loudness[i] ** .92 * st.tall) * grown, w = (back ? .058 : .102) * Math.min(1, os * 2.5), thick = w * .9, kx = 1;
      p.set(x0, 0, back ? -.17 : 0); q.identity();
      if (inside < .5) p.z -= (1 - choice) * .22;
      if (isCut && !inside) {                                                        // the outer parts break off and fly away
        const uz = (t < H.A ? H.A - t : t - H.B) / d, c = Math.max(0, v - D.cut - uz * 1.1), yo = t < H.A ? -1 : 1, s = R.fast * (1.7 * ease(0, 1.5, c) + 1.5 * Math.max(0, c - 1.2) ** 1.9);
        p.x += yo * s * 1.15; p.y += R.y * s * 1.25 + (yo < 0 ? s * .45 : 0); p.z += R.z * s * .9 + .25 * ease(0, .5, c); q.setFromAxisAngle(R.o, R.b * (1 - Math.exp(-c * .9)) + c * .12); const layer = 1 + ease(0, 1.4, c) * (R.k * 1.5 - .35); w *= layer * 1.15; thick *= layer * 1.15; h = Math.max(h * (1 - .45 * ease(0, 1.6, c)), w * 1.9 * ease(0, 1, c));
        const count = 1 - ease(D.cassette, D.cassette + 1.2, v); h *= count; w *= count; thick *= count;
        M.compose(p, q, single); M.elements[13] += st.y; M.elements[12] -= st.cx * ease(D.cut, D.cut + 1.6, v) * .4;
      } else {
        kx = st.sx; p.x = (p.x - st.cx) * kx; p.z *= Math.min(1, kx); w *= kx; thick *= Math.min(kx, 1.3); h *= st.sy; p.y = lerp(st.y, h / 2 + w * .07, st.table); M.compose(p, q, single);
      }
      const ray = H.pos === null ? 0 : Math.exp(-(((t - H.pos) / (d * .010)) ** 2)) * inside;
      mesh[0].setMatrixAt(i, M); mesh[1].setMatrixAt(i, M); iO.setXYZ(i, h, w, thick); iC.setXYZW(i, isCut && !inside ? lerp(choice, .5, ease(D.cut, D.cut + .4, v)) : choice, ray, R.s, loudness[i]);
    }
    mesh[0].instanceMatrix.needsUpdate = mesh[1].instanceMatrix.needsUpdate = iO.needsUpdate = iC.needsUpdate = true; G.visible = v > 4.5;
  };
  return A;
}
