// Shelf of the cliff: snow beside the track, the drop on the right, the mountain above the tunnel and snowy spruces.
import * as THREE from 'three';
import { pattern, ease, lerp, mulberry32 } from './utils.js';
import { hills, spruce } from './nature.js';
import { cx, PORTAL, EDGE } from './kit.js';
import { coldSnow } from './materials.js';

export function groundH(d, z) {   // d: distance from the axis of the track
  const n = hills(d * .16 + 40, z * .16 + 9, 4), m = hills(d * .55 + 7, z * .55 + 3, 4);
  const right = 4.6 + 1.2 * hills(z * .12, 3, 2), left = -4.9 - 1.6 * hills(z * .14 + 5, 8, 2);
  let h = -.26 + ((m - .47) * .85 + .1 * Math.sin(d * 1.9 + z * .8 + m * 9)) * ease(1.1, 2.8, Math.abs(d));
  if (d > right) { const u = d - right; h += ease(0, 3.2, u) * (4.2 + 5.5 * n) + u * .62 + (m - .47) * 2.4 * ease(0, 2, u); }
  if (d < left) { const u = left - d; h -= Math.pow(u, 1.35) * .85 + (m - .47) * 2.2 * ease(0, 3, u); }
  const edge = ease(EDGE + 1 + (n - .5) * 5, EDGE - 9, z); h = lerp(h, -40 + m * 6, edge);
  const mountain = ease(PORTAL + .1, PORTAL + 2.6, z + (n - .5) * 5 * ease(3.6, 6, Math.abs(d))); if (mountain > 0) h = Math.max(h, lerp(h, 6.6 + 5 * n + Math.max(0, z - PORTAL) * .62 + m * 3.6, mountain));
  return h;
}
export function ground(share = 1) {
  const nd = Math.round(116 * share), nz = Math.round(212 * share), g = new THREE.PlaneGeometry(2, 1, nd, nz), p = g.attributes.position, D = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), w = p.getY(i) + .5, d = Math.sign(u) * (Math.abs(u) * 7 + Math.pow(Math.abs(u), 2.4) * 33), z = lerp(-32, 78, w); D[i] = d; p.setXYZ(i, cx(z) + d, groundH(d, z), z); }
  const ix = [], a = g.index.array; for (let i = 0; i < a.length; i += 3) { const q = [a[i], a[i + 1], a[i + 2]], d = q.map((k) => Math.abs(D[k])), z = q.map((k) => p.getZ(k)); if (Math.max(...z) > PORTAL - .1 && Math.min(...z) < PORTAL + 4 && Math.min(...d) < 2.7) continue; ix.push(q[0], q[2], q[1]); }
  g.setIndex(ix); g.computeVertexNormals(); for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i), p.getZ(i));
  const m = coldSnow(pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 }), 'sp-ground', `
    float a=fb3(vP*.9), b=fb3(vP*4.), c=n3(vP*38.), q=fb3(vP*vec3(.5,2.6,.5)+a); float snow=smoothstep(.52,.74,vNo.y+(a-.5)*.45);
    float yo=abs(2.*fb3(vP*vec3(.9,.35,.9)+4.)-1.), qt=smoothstep(.0,.16,yo), strata=fb3(vP*vec3(.35,1.7,.35)+a*1.5); vec3 stone=mix(vec3(.04,.045,.075),vec3(.25,.24,.29),q)*(.4+1.1*b)*(.3+.7*qt); stone=mix(stone,vec3(.62,.72,.95),smoothstep(.56,.64,strata)*smoothstep(.35,.6,b)*.8); float wave=pow(max(.5+.5*sin(dot(vP.xz,vec2(1.3,3.1))*1.5+a*11.),1e-4),1.6)*smoothstep(.3,.6,b); vec3 axles=mix(vec3(.2,.3,.62),vec3(.78,.86,1.),.12+.62*wave*b+.55*a)+vec3(1.6)*step(.968,h13(floor(vP*46.)))*step(.5,b); diffuseColor.rgb=mix(stone,axles,snow); slH=mix(b*.13+q*.22+qt*.12,a*.16+b*.035+wave*.09+c*.004,snow); slR=mix(.75,1.,snow)-step(.93,c)*.4*snow;`));
  const h = new THREE.Mesh(g, m); h.receiveShadow = true; h.castShadow = true; h.frustumCulled = false;
  // rock above the tunnel: covers the cut in the ground
  const t = new THREE.PlaneGeometry(6.4, 1, 26, 26), o = t.attributes.position; for (let i = 0; i < o.count; i++) { const d = o.getX(i), z = PORTAL + .25 + (.5 - o.getY(i)) * 4.6; o.setXYZ(i, cx(z) + d, Math.max(7.4, groundH(d, z) + .04), z); }
  { const a = t.index.array; for (let i = 0; i < a.length; i += 3) { const k = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = k; } } t.computeVertexNormals(); if (t.attributes.normal.getY(300) < 0) { const a = t.index.array; for (let i = 0; i < a.length; i += 3) { const k = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = k; } t.computeVertexNormals(); }
  const T = new THREE.Mesh(t, m); T.receiveShadow = true; h.add(T); return h;
}

// Light spruce: drooping branches with toothed tips on every tier, snow on top.
function spruceGeo(seed, tiers = 11, side = 13) {
  const r = mulberry32(seed), P = [], C = [], N = [], ix = [], green = [.02, .1, .085], dark = [.006, .03, .035], axles = [.7, .79, .95];
  const dots = (x, y, z, c, nx, ny, nz) => { P.push(x, y, z); C.push(...c); N.push(nx, ny, nz); return P.length / 3 - 1; };
  for (let k = 0; k < tiers; k++) {
    const u = k / tiers, y = .1 + u * .86, R = (1 - u) ** .85 * .3 + .015, n = Math.max(6, Math.round(side * (1 - u * .5)));
    for (let i = 0; i < n; i++) {
      const a = (i + r() * .7 + k * .5) / n * 6.283, l = R * (.75 + .45 * r()), ca = Math.cos(a), sa = Math.sin(a), w = l * .3 + .008, os = l * (.38 + .22 * r()), qk = r() < .85 ? 1 : .25, q = axles.map((c, j) => c * qk + green[j] * (1 - qk));
      const o = dots(0, y + .035, 0, green, ca * .4, .9, sa * .4), m = dots(ca * l * .55, y - os * .28, sa * l * .55, q, ca * .35, .93, sa * .35), t = dots(ca * l, y - os, sa * l, q, ca * .7, .7, sa * .7);
      const e = dots(ca * l * .5 - sa * w, y - os * .55, sa * l * .5 + ca * w, green, ca * .5 - sa * .7, .4, sa * .5 + ca * .7), f = dots(ca * l * .5 + sa * w, y - os * .55, sa * l * .5 - ca * w, green, ca * .5 + sa * .7, .4, sa * .5 - ca * .7), g = dots(ca * l * .1, y - os * .75, sa * l * .1, dark, ca, -.2, sa);
      ix.push(o, m, e, o, f, m, m, t, e, m, f, t, e, t, g, f, g, t);
    }
  }
  const b = P.length / 3; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; dots(Math.cos(a) * .022, -.05, Math.sin(a) * .022, dark, Math.cos(a), 0, Math.sin(a)); } dots(0, 1.03, 0, axles, 0, 1, 0); for (let i = 0; i < 6; i++) ix.push(b + i, b + 6, b + (i + 1) % 6);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix); return g;
}
export function woods({ Q }) {
  const G = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }), r = mulberry32(31), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), J = [[], [], [], [], [], []];
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=clamp(vColor,0.,1.);'); };   // keeps the color from going below zero at the edge, which would leave black dots
  const add = (d, z, h, k) => J[k % 3 + (Math.abs(d) > 11 ? 3 : 0)].push(M.compose(new THREE.Vector3(cx(z) + d, groundH(d, z) - .15, z), q.setFromEuler(e.set((r() - .5) * .08, r() * 6.28, (r() - .5) * .08)), new THREE.Vector3(h * (.85 + .35 * r()), h, h * (.85 + .35 * r()))).clone());
  const n = Q.amount(176); for (let i = 0; i < n; i++) { const o = r() < .72, z = lerp(-10, 72, r()), d = o ? 6.6 + r() ** 1.5 * 22 : -6.2 - r() ** 1.4 * 9; if (z > PORTAL - 3 && Math.abs(d) < 5) continue; add(d, z, (o ? 2.6 : 2.2) + r() * 2.8, i); }
  const kn = Q.amount(44); for (let i = 0; i < kn; i++) { const z = lerp(12, 46, r()), o = r() < .45; add(o ? 5 + r() * 1.6 : -4.9 - r() * 1.7, z, .5 + r() ** 2 * 1.5, i); }   // tiny spruces along the track
  for (const [d, z, h] of [[-5.6, 47.6, 4.6], [-6.9, 45, 3.6], [-5.2, 43.6, 2.3], [-6.6, 41, 2.9], [-4.6, 40, 1.3], [5.7, 47.4, 4.4], [5.3, 44.6, 3.1], [6.6, 42.4, 4], [4.7, 41.2, 1.6], [-5, 35, 1.7], [-6.4, 33, 2.6], [-4.7, 30.5, 1]]) add(d, z, h, Math.round(z));   // spruces beside the portal
  const AG = [5, 14, 23].map((s) => spruceGeo(s));
  J.forEach((l, k) => { const h = new THREE.InstancedMesh(AG[k % 3], mat, l.length); l.forEach((m, i) => h.setMatrixAt(i, m)); h.castShadow = k < 3; h.frustumCulled = false; G.add(h); });   // the shadows of the distant ones never reach the frame
  // full spruces nearby
  for (const [d, z, h, s] of [[-6.1, -6.4, 4.6, 3], [6.3, -4.6, 5.4, 8]]) { const a = spruce({ Q, height: h, snow: .95, seed: s, tiers: 14, density: .299 }); a.position.set(cx(z) + d, groundH(d, z) - .15, z); G.add(a); }
  return G;
}
