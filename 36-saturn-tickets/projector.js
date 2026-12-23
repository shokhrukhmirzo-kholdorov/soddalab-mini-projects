// Film projector: old metal casing, two reels, stepped lens, base. The lens looks to +x.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { base, radiant } from './materials.js';
import { merged } from './armchair.js';

export const LENS = 1.52;                                   // tip of the lens, x inside the group
const T = Math.PI * 2;
const box = (w, h, d, r, x, y, z) => new RoundedBoxGeometry(w, h, d, 2, r).translate(x, y, z);
const wipe = (r1, r2, h, n, x, y, z, white = 'y') => { const g = new THREE.CylinderGeometry(r1, r2, h, n); if (white === 'z') g.rotateX(Math.PI / 2); if (white === 'x') g.rotateZ(-Math.PI / 2); return g.translate(x, y, z); };
const spiral = (p, n, white) => { const g = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n); if (white === 'x') g.rotateZ(-Math.PI / 2); if (white === 'z') g.rotateX(Math.PI / 2); return g; };

function spoolGeo(R, n) {                                   // side disc: rounded triangular holes, rim, hub
  const s = new THREE.Shape(); s.absarc(0, 0, R, 0, T, false); const inside = R * .33, drop = R * .86, k = 6;
  for (let i = 0; i < k; i++) { const a = i / k * T, y = .5 * T / k, b = .30 * T / k * 1.2, c = .15 * T / k; const h = new THREE.Path(); const P = (r, u) => [Math.cos(a + u) * r, Math.sin(a + u) * r];
    h.moveTo(...P(drop, -b)); for (let j = 1; j <= 8; j++) h.lineTo(...P(drop, -b + 2 * b * j / 8)); h.quadraticCurveTo(...P(drop * .97, b * 1.35), ...P(drop * .82, b * 1.22)); h.lineTo(...P(inside * 1.12, c)); h.quadraticCurveTo(...P(inside * .9, 0), ...P(inside * 1.12, -c)); h.lineTo(...P(drop * .82, -b * 1.22)); h.quadraticCurveTo(...P(drop * .97, -b * 1.35), ...P(drop, -b)); s.holes.push(h); void y; }
  const g = []; for (const z of [-.115, .095]) g.push(new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .007, bevelThickness: .007, bevelSegments: 1, curveSegments: n }).translate(0, 0, z));
  for (const z of [-.105, .105]) g.push(new THREE.TorusGeometry(R, .02, 8, n * 3).translate(0, 0, z), new THREE.TorusGeometry(R * .90, .008, 6, n * 3).translate(0, 0, z + Math.sign(z) * .012));
  g.push(wipe(R * .15, R * .15, .30, 24, 0, 0, 0, 'z'), wipe(R * .085, R * .085, .36, 6, 0, 0, 0, 'z'), new THREE.TorusGeometry(R * .2, .012, 6, 28).translate(0, 0, .122));
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * T; g.push(wipe(.016, .016, .02, 8, Math.cos(a) * R * .24, Math.sin(a) * R * .24, .125, 'z')); }
  return merged(g);
}
export function buildProjector(scene, Q) {
  const G = new THREE.Group(), n = Q.low ? 14 : 24, metal = base('metal', 0xc9c0b2, { r: .30, metal: 1 }), black = base('lacquer', 0x17130f, { r: .5, metal: .5 }), brass = base('gold', 0xc98f45, { r: .3, metal: 1 }), lamp = radiant(4, 2.4, 1), glass = radiant(1, 1, 1);
  const m = [], j = [], q = [], c = [];
  // casing and front cover
  m.push(box(1.25, 1.12, .66, .06, 0, 0, 0), box(1.08, .95, .07, .03, -.02, 0, .345), box(.52, .44, .05, .025, -.22, .16, .385), box(.20, .74, .5, .05, .68, -.04, 0), box(1.12, .07, .58, .03, 0, .585, 0));
  q.push(box(.44, .36, .02, .02, -.22, .16, .405)); for (let i = 0; i < 7; i++) { const g = new THREE.BoxGeometry(.40, .018, .055); g.rotateX(.6); m.push(g.translate(-.22, .01 + i * .05, .418)); }
  for (const [x, y] of [[-.53, .42], [.47, .42], [-.53, -.42], [.47, -.42], [-.53, 0], [.47, 0]]) j.push(wipe(.026, .03, .025, 10, x, y, .385, 'z'));
  // knobs, elbows, lamp window
  for (const [x, y, r] of [[-.38, -.24, .085], [-.12, -.27, .06], [.12, -.20, .10]]) { m.push(wipe(r, r * 1.1, .07, 20, x, y, .41, 'z')); j.push(wipe(r * .55, r * .6, .05, 14, x, y, .46, 'z'), new THREE.TorusGeometry(r * 1.08, .010, 6, 24).translate(x, y, .385)); }
  m.push(box(.24, .035, .03, .012, -.30, -.22, .50), wipe(.022, .022, .62, 10, .30, -.42, .43, 'x')); j.push(new THREE.SphereGeometry(.04, 14, 10).translate(-.18, -.215, .50), new THREE.SphereGeometry(.045, 14, 10).translate(.63, -.42, .43));
  m.push(spiral([[.10, 0], [.17, 0], [.18, .03], [.165, .06], [.13, .06], [.12, .03]], 26, 'z').translate(.36, .12, .37)); c.push(wipe(.115, .115, .03, 24, .36, .12, .395, 'z'));
  for (const y of [-.32, -.12]) { m.push(wipe(.05, .06, .16, 14, .82, y, .12, 'x')); j.push(new THREE.SphereGeometry(.06, 14, 10).translate(.93, y, .12)); }
  // lens: rings, toothed edge
  const L = [[.0, 0], [.30, 0], [.30, .10], [.25, .12], [.25, .22], [.285, .235], [.285, .33], [.25, .345], [.235, .47], [.27, .485], [.275, .60], [.255, .615], [.255, .66], [.30, .675], [.315, .74], [.315, .80], [.27, .80], [.255, .76]];
  m.push(spiral(L, n * 2, 'x').translate(.72, .10, 0)); for (const x of [.86, .99, 1.24]) j.push(new THREE.TorusGeometry(.272, .014, 8, n * 2).rotateY(Math.PI / 2).translate(x, .10, 0));
  for (let i = 0; i < 40; i++) { const a = i / 40 * T; m.push(new THREE.BoxGeometry(.075, .014, .018).rotateX(-a).translate(1.0, .10 + Math.cos(a) * .286, Math.sin(a) * .286)); }
  m.push(wipe(.02, .02, .62, 10, .92, .50, .05, 'x')); j.push(new THREE.SphereGeometry(.035, 12, 8).translate(1.24, .50, .05), wipe(.03, .03, .10, 10, .72, .45, .05));
  // base: stepped, on four ball feet
  m.push(box(.62, .24, .48, .05, 0, -.66, 0), box(1.04, .07, .62, .03, .02, -.79, 0), box(1.48, .13, .84, .055, .04, -.89, 0)); j.push(box(1.54, .035, .90, .015, .04, -.955, 0), box(1.10, .02, .66, .008, .02, -.752, 0));
  for (const x of [-.58, .66]) for (const z of [-.32, .32]) { j.push(new THREE.SphereGeometry(.068, 18, 12).translate(x, -1.05, z)); m.push(wipe(.035, .05, .05, 12, x, -.985, z)); }
  // posts of the reels
  const K1 = [.30, 1.42, 0, .66], K2 = [-.78, .86, 0, .47];
  m.push(box(.12, .62, .16, .03, .30, .86, -.18), box(.10, .10, .22, .02, .30, 1.30, -.17)); const qo = box(.62, .10, .12, .03, 0, 0, 0); qo.rotateZ(-.62).translate(-.58, .68, -.2); m.push(qo, wipe(.05, .05, .30, 14, K2[0], K2[1], -.1, 'z'), wipe(.055, .055, .34, 14, K1[0], K1[1], -.1, 'z'));
  // the moving film strip
  const confirmBtn = (p) => { const e = new THREE.CatmullRomCurve3(p.map((a) => new THREE.Vector3(...a))), N = 26, P = [], I = [], U = []; for (let i = 0; i <= N; i++) { const a = e.getPoint(i / N); for (const z of [-.075, .075]) { P.push(a.x, a.y, a.z + z); U.push(i / N, z); } if (i < N) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  q.push(confirmBtn([[.30 + .42, 1.40, 0], [.66, 1.0, 0], [.52, .75, 0], [.44, .56, 0]]), confirmBtn([[-.78 + .30, .84, 0], [-.44, .70, 0], [-.36, .62, 0], [-.30, .54, 0]]));
  const add = (g, mt) => { const o = new THREE.Mesh(merged(g), mt); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  add(m, metal); add(j, brass); add(q, black); const cm = add(c, lamp); cm.castShadow = false;
  const lz = new THREE.Mesh(new THREE.SphereGeometry(.262, 28, 14, 0, T, 0, .9).scale(1, .35, 1).rotateZ(-Math.PI / 2).translate(LENS - .10, .10, 0), glass); G.add(lz);
  const turnOf = [K1, K2].map(([x, y, z, R]) => { const g = new THREE.Group(), a = new THREE.Mesh(spoolGeo(R, n), metal), b = new THREE.Mesh(merged([wipe(R * .70, R * .70, .15, 48, 0, 0, 0, 'z'), ...[.3, .45, .6].map((k) => new THREE.TorusGeometry(R * k, .006, 5, 48).translate(0, 0, .077))]), black); a.castShadow = b.castShadow = a.receiveShadow = b.receiveShadow = true; g.add(a, b); g.position.set(x, y, z); G.add(g); return g; });
  scene.add(G);
  return { G, update(corner, fast, bright) { turnOf[0].rotation.z = -corner * 7 - fast; turnOf[1].rotation.z = -corner * 10 - fast; lamp.color.setRGB(.5 + 4 * bright, .25 + 2.1 * bright, .06 + .75 * bright); glass.color.setRGB(.12 + 7 * bright, .10 + 5 * bright, .09 + 3 * bright); } };
}
