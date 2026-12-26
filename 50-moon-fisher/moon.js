// Felt moon: a crescent like a cushion, sewn by hand along its inner and outer edges
import * as THREE from 'three';
import { feltMaterial, fuzz, stitches, stitchPath, uneven } from './felt.js';
import { glow } from './utils.js';

const D = Math.PI / 180, A0 = 97 * D, A1 = 333 * D, R = 1.42, E = .43;
export const moonRadius = (u) => E * Math.pow(Math.max(Math.sin(Math.PI * Math.min(Math.max(u, 0), 1)), 0), .62);
export function moonPoint(u, f, out, outer = 1) {   // f: angle in the cross-section (0 outside, 90 front, 180 inside)
  const a = A0 + (A1 - A0) * u, r = moonRadius(u) * outer, q = R + Math.cos(f) * r; return out.set(Math.cos(a) * q, Math.sin(a) * q, Math.sin(f) * r * .82);
}

export function buildMoon({ Q }) {
  const G = new THREE.Group(), nu = 150, nv = 44, P = [], U = [], I = [], v = new THREE.Vector3();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = .5 - .5 * Math.cos(Math.PI * i / nu); moonPoint(u, j / nv * Math.PI * 2, v); P.push(v.x, v.y, v.z); U.push(u, j / nv); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= nu; i++) { const a = i * (nv + 1), b = a + nv; v.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  uneven(g, .011, 3.4, 2);
  const mat = feltMaterial(0xffa21c, { name: 'moon', lit: .3, sheenTint: 0xffc060, extra: 'totalEmissiveRadiance+=vec3(.42,.19,.035)*smoothstep(.2,.48,vQ.y)*(1.-smoothstep(.54,.8,vQ.y));', code: `float k=n3(vP*vec3(26.,9.,20.))*.5+n3(vP*vec3(11.,34.,24.)+4.)*.5, inner=smoothstep(.12,.46,vQ.y)*(1.-smoothstep(.56,.8,vQ.y)); diffuseColor.rgb*=(.86+.28*k)*mix(vec3(.98,.84,.62),vec3(1.16,1.14,1.05),inner);
    float seam=min(abs(vQ.y-.112),abs(vQ.y-.388)); float groove=smoothstep(.017,.0,seam); slH-=groove*.05; diffuseColor.rgb*=1.-.28*groove;` });
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; G.add(m);
  const c = new THREE.Color(), t1 = new THREE.Color(0xff9f1c), t2 = new THREE.Color(0xffc558);
  G.add(fuzz(g, Q.amount(52000), { len: .042, width: .0056, seed: 5, lit: .3, tint: (p, n, o) => { const q = Math.hypot(p.x, p.y) || 1, inner = .5 - .5 * (p.x * n.x + p.y * n.y) / q, x = Math.sin(p.x * 91.7 + p.y * 57.3) * 43758.5; o.copy(t1).lerp(t2, .15 + .5 * inner + .35 * (x - Math.floor(x))); } }));
  for (const f of [40, 140]) {   // outer and inner seams
    const n = [], q = [], o = new THREE.Vector3(), k = new THREE.Vector3();
    for (let i = 0; i <= 120; i++) { const u = .035 + .93 * i / 120; moonPoint(u, f * D, o, 1.0); moonPoint(u, f * D, k, 0); n.push(o.clone()); q.push(o.clone().sub(k).normalize()); }
    G.add(stitches(stitchPath(n, q, .165), { len: .112, r: .0175, lit: .3 }));
  }
  const halo = glow(0xff9226, 6.4, .3); halo.position.set(-.2, 0, -1.2); G.add(halo);
  return { group: G, mat, halo };
}
