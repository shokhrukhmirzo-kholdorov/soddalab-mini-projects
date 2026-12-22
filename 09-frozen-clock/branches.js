// Bare branches covered with hoarfrost: curved twigs, frost needles, small icicles at the tips
import * as THREE from 'three';
import { mulberry32, pattern } from './utils.js';

export function buildBranches(seed, density = 1) {
  const r = mulberry32(seed), P = [], N = [], I = [], u = new THREE.Vector3(), v = new THREE.Vector3(), d = new THREE.Vector3(), w = new THREE.Vector3(), Y = new THREE.Vector3(.13, .97, .2).normalize();
  const tube = (a, b, r0, r1, n) => { d.subVectors(b, a).normalize(); u.crossVectors(d, Y).normalize(); v.crossVectors(d, u); const s = P.length / 3; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const t = i / n * 6.2832, q = k ? r1 : r0, m = k ? b : a; w.copy(u).multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t)); P.push(m.x + w.x * q, m.y + w.y * q, m.z + w.z * q); N.push(w.x, w.y, w.z); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(s + i, s + j, s + n + i, s + j, s + n + j, s + n + i); } };
  function twig(p, a, l, q, n) { // a: direction
    const S = n > 1 ? 9 : 5; let c = p.clone(), y = a.clone();
    for (let i = 0; i < S; i++) {
      y.x += (r() - .5) * .34; y.y += (r() - .5) * .34 - .035; y.z += (r() - .5) * .26; y.normalize(); const e = c.clone().addScaledVector(y, l / S), k = i / S; tube(c, e, q * (1 - k * .7), q * (1 - (k + 1 / S) * .7), n > 1 ? 7 : 5);
      // frost needles
      for (let j = 0; j < 9 * density; j++) { const o = c.clone().lerp(e, r()), t = new THREE.Vector3(r() - .5, r() - .2, r() - .5).normalize().addScaledVector(y, .5).normalize(); tube(o, o.clone().addScaledVector(t, .018 + r() * .03 + q * .6), .0045, .0004, 3); }
      if (r() < .4) { const h = .05 + r() * r() * .20, o = c.clone().lerp(e, .5); o.y -= q * .6; tube(o, new THREE.Vector3(o.x, o.y - h, o.z), .011, .0008, 5); }
      if (n > 0 && i > 0) for (const z of [-1, 1]) if (r() < .72) { const t = y.clone().add(new THREE.Vector3(-y.y * z, y.x * z, (r() - .5) * .8).multiplyScalar(.75 + r() * .4)).normalize(); twig(e, t, l * (.34 + r() * .2) * (1 - k * .45), q * .55, n - 1); }
      c = e;
    }
  }
  twig(new THREE.Vector3(), new THREE.Vector3(1, 0, 0), 1.5, .034, 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
export const branchMaterial = () => pattern(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .5, sheen: .5, sheenColor: 0x9cc4ff, emissive: 0x2a56a8, emissiveIntensity: .12 }), 'mv-hoar', `float a=fb3(vP*26.), q=smoothstep(.18,.55,a+vNo.y*.25); diffuseColor.rgb=mix(vec3(.035,.045,.075),vec3(.55,.74,1.),q); slH=a*.01;`);
