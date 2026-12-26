// A floating island: rock, a thick cap of snow, icicles, small trees
import * as THREE from 'three';
import { mulberry32, pattern, lerp, ease } from './utils.js';
import { noise2, hills, snowMaterial, iceMaterial } from './nature.js';

let rockM; const rockMaterial = () => rockM ??= pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92 }), 'ud-rock', `
  float a=fb3(vP*2.6), b=fb3(vP*12.), y=crack(vP*vec3(3.4,1.3,3.4)+a*1.6), y2=crack(vP*vec3(8.,3.6,8.)+b*.8), layer=n3(vec3(vP.x*1.4,vP.y*16.+a*5.,vP.z*1.4));
  vec3 k=mix(vec3(.050,.042,.066),vec3(.255,.245,.305),a*.72+b*.42-.05); k*=.66+.5*layer; k*=mix(.38,1.,smoothstep(0.,.07,y))*mix(.62,1.,smoothstep(0.,.08,y2));
  float q=smoothstep(.24,.44,vNo.y+(b-.5)*.8); diffuseColor.rgb=mix(k,vec3(.76,.82,1.),q); slH=(b*.05+layer*.022-smoothstep(.07,0.,y)*.05-smoothstep(.07,0.,y2)*.02)*(1.-q)+q*b*.02; slR=1.;`);

// rx, rz: half sizes, deep: depth of the rock, surface(x,z): height of the ground
export function island({ rx, rz, deep, seed = 1, surface, nn = 220 }) {
  const G = new THREE.Group(), r = mulberry32(seed), sd = seed * 13.7;
  const edge = (a) => { const c = Math.cos(a), s = Math.sin(a); return 1 + .30 * (hills(c * 1.6 + sd, s * 1.6 + 5, 4) - .47) + .05 * (noise2(c * 9 + sd, s * 9) - .5); };
  const heightAt = (x, z) => surface(x, z) + .05 * (hills(x * 1.7 + sd, z * 1.7, 3) - .45);
  // rock: a cliff split into steep columns, snow on its ledges, narrower towards the bottom
  const n1 = Math.round(13 * (rx + rz) / 5) + 4, n2 = n1 * 3, list = (n) => Array.from({ length: n }, () => r()), H1 = list(n1), H2 = list(n1), H3 = list(n1), J1 = list(n2), J2 = list(n2), PI2 = Math.PI * 2;
  const column = (a) => { const v = ((a / PI2 + .010 * Math.sin(a * 7 + sd)) % 1 + 1) % 1, i = Math.floor(v * n1), j = Math.floor(v * n2), e = Math.abs(v * n1 - i - .5) * 2; return [i % n1, j % n2, 1 - .055 * e ** 4]; };
  const notch = (a, w = 1) => { const [i, j, e] = column(a); return (1 + w * ((H1[i] - .5) * .17 + (J1[j] - .5) * .055)) * (1 - w * (1 - e)); };
  const profile = (u) => u < .16 ? .96 + .10 * ease(0, .16, u) : 1.06 * Math.pow(Math.max(0, 1 - (u - .16) / .84), .74 + .42 * u * u) + .004;
  const L = 34, pos = [];
  for (let k = 0; k <= L; k++) for (let i = 0; i <= nn; i++) { const a = i % nn / nn * PI2, u = k / L, [c, d, e] = column(a), S = 5 + Math.floor(H3[c] * 3), us = u * S + H2[c] + J2[d] * .35, fl = Math.floor(us), fr = us - fl, stepped = Math.max(0, Math.min(1, (fl + Math.pow(fr, 5) - H2[c] - J2[d] * .35) / S)), w = Math.min(1, u * 9), rough = noise2(c * 5.3 + fl * 3.7, sd + d * 1.9) - .5;
    const R = edge(a) * profile(lerp(u, stepped, .8)) * lerp(.97, notch(a) * (1 + rough * .13), w) * (1 + .03 * (noise2(a * 21 + sd, u * 30) - .5));
    pos.push(Math.cos(a) * R * rx, -.04 - deep * u * lerp(.86 + .26 * H1[c] * (1 - u * .5), 1.04, ease(.62, .98, u)) + (J1[d] - .5) * .10 * w * (1 - ease(.6, .95, u)), Math.sin(a) * R * rz); }
  const ix = []; for (let k = 0; k < L; k++) for (let i = 0; i < nn; i++) { const a = k * (nn + 1) + i, b = a + nn + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(ix);
  g = g.toNonIndexed(); g.computeVertexNormals();
  const rock = new THREE.Mesh(g, rockMaterial()); rock.castShadow = rock.receiveShadow = true; G.add(rock);
  // cap of snow: its rounded edge hangs over the rock
  const m = 46, V = [], I = [];
  for (let j = 0; j <= m + 8; j++) for (let i = 0; i <= nn; i++) { const a = i % nn / nn * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = edge(a), u = Math.min(j / m, 1), thick = .05 + .15 * noise2(c * 8 + sd, s * 8) ** 1.5 + .10 * noise2(c * 24, s * 24 + sd); let R = u * o * lerp(1, (notch(a) + notch(a + .03) + notch(a - .03)) / 3, ease(.75, 1, u)), yy;
      const x0 = c * R * rx, z0 = s * R * rz; yy = heightAt(x0, z0) - .16 * ease(.86, 1, u) ** 2;
      if (j > m) { const w = (j - m) / 8 * Math.PI; R += Math.sin(w) * .045 / Math.max(rx, 1) * 2; yy -= (1 - Math.cos(w)) * .5 * thick * 1.5; if (j === m + 8) R -= .05; } V.push(c * R * rx, yy, s * R * rz); }
  for (let j = 0; j < m + 8; j++) for (let i = 0; i < nn; i++) { const a = j * (nn + 1) + i, b = a + nn + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const snowG = new THREE.BufferGeometry(); snowG.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); snowG.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(V.length / 3 * 2), 2));
  snowG.setIndex(I); snowG.computeVertexNormals();
  const N = snowG.attributes.normal; for (let j = 0; j <= m + 8; j++) { const a = j * (nn + 1), b = a + nn; N.setXYZ(b, N.getX(a), N.getY(a), N.getZ(a)); }
  const snow = new THREE.Mesh(snowG, snowMaterial({ tint: 0xdfe8ff, fine: 1 })); snow.castShadow = snow.receiveShadow = true; G.add(snow);
  // icicles on the edge and below
  const ns = 230, ice = new THREE.InstancedMesh(new THREE.ConeGeometry(.024, 1, 7, 3).translate(0, -.5, 0), iceMaterial({ tint: 0xb9d8ff, clear: .3, fine: 3 }), ns), M = new THREE.Matrix4(), q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
  for (let i = 0; i < ns; i++) { const t = i > ns * .62, a = r() * PI2; let x, y, z, l; if (t) { const k = Math.floor(lerp(4, L - 2, Math.pow(r(), .7))), j = (k * (nn + 1) + Math.floor(r() * nn)) * 3; x = pos[j] * .97; y = pos[j + 1] + .03; z = pos[j + 2] * .97; l = .12 + r() * r() * .5; } else { const o = edge(a) * notch(a); x = Math.cos(a) * o * rx; z = Math.sin(a) * o * rz; y = heightAt(x, z) - .22; l = .06 + r() * r() * .34; }
    ice.setMatrixAt(i, M.compose(P.set(x, y, z), q, S.set(.8 + r(), l, .8 + r()))); }
  ice.computeBoundingSphere(); G.add(ice);
  G.height = heightAt; G.edge = edge; return G;
}

// A small snowy tree: tiers of drooping branches with snow on top
export function smallTree(seed = 3) {
  const r = mulberry32(seed), p = [], c = [], n = [], a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3(), tri = (x, y, z, k) => { a.subVectors(y, x); b.subVectors(z, x); a.cross(b).normalize(); for (const v of [x, y, z]) { p.push(v.x, v.y, v.z); n.push(a.x, a.y, a.z); c.push(...k); } };
  const T = 9; for (let t = 0; t < T; t++) { const h = t / T, y = .10 + h * .84, R = .30 * Math.pow(1 - h, .85) + .02, m = Math.round(lerp(17, 7, h)), dr = .10 * (1 - h * .5);
    for (let i = 0; i < m; i++) { const an = (i + r() * .5) / m * 6.2832 + t * .7, L = R * (.78 + r() * .4), w = 3.4 / m * L, ca = Math.cos(an), sa = Math.sin(an), spot = (l, yy, s) => new THREE.Vector3(ca * l - sa * s, yy, sa * l + ca * s), k = [.020 + r() * .02, .062 + r() * .04, .050 + r() * .02], K = [.70, .78, 1.0];
      const o = spot(0, y + .13 * (1 - h * .4), 0), q1 = spot(L * .62, y + .012, w * .5), q2 = spot(L * .62, y + .012, -w * .5), u = spot(L, y - dr * .45 - r() * .02, 0), ms = spot(L * .62, y + .042, 0), ta = spot(L * .6, y - dr, 0);
      tri(o, q1, ms, k); tri(o, ms, q2, k); tri(q1, u, ms, k); tri(ms, u, q2, k); tri(q1, ta, u, k); tri(u, ta, q2, k);
      if (r() < .8) { const g = .012 + r() * .012, s1 = spot(L * .25, y + .115 * (1 - h * .4), 0), s2 = spot(L * .60, y + .022 + g, w * .34), s3 = spot(L * .60, y + .022 + g, -w * .34), s4 = spot(L * .90, y - dr * .30 + g, 0), s0 = spot(L * .55, y + .055 + g * 1.4, 0); tri(s1, s2, s0, K); tri(s1, s0, s3, K); tri(s2, s4, s0, K); tri(s0, s4, s3, K); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return g;
}
let treeM;
const treeMaterial = () => treeM ??= pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .85, side: THREE.DoubleSide }), 'ud-tree', `float a=n3(vP*vec3(70.,34.,70.)), b=n3(vP*22.), q=smoothstep(.3,.5,vColor.b); diffuseColor.rgb*=mix(.35+1.2*a,.85+.2*b,q); slH=(a*.01)*(1.-q);`);
export function smallTrees(spots) {
  const G = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < 2; k++) { const J = spots.filter((_, i) => i % 2 === k), o = new THREE.InstancedMesh(smallTree(3 + k * 8), treeMaterial(), J.length); J.forEach(([x, y, z, h, a = 0], i) => o.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, a), new THREE.Vector3(h, h, h)))); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); G.add(o); }
  return G;
}
