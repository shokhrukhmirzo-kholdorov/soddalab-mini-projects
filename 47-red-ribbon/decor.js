// Studio wall and floor, hanging stars and golden sparkles
import * as THREE from 'three';
import { pattern, mulberry32, ease, lerp } from './utils.js';
const TAU = Math.PI * 2;

export function starGeometry(R = 1, z = .28, n = 5, inner = .42) {
  const p = [], uv = [], corner = (i) => { const a = i / (n * 2) * TAU + Math.PI / 2, r = i % 2 ? R * inner : R; return [Math.cos(a) * r, Math.sin(a) * r, 0]; };
  for (let i = 0; i < n * 2; i++) { const a = corner(i), b = corner(i + 1); p.push(0, 0, z, ...a, ...b, 0, 0, -z, ...b, ...a); for (let k = 0; k < 6; k++) uv.push(.5, .5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}

// smooth golden rim: a tube around a w x h rounded rectangle
export function rimGeometry(w, h, r, q = .05) {
  const p = [], a = w / 2 - r, b = h / 2 - r, K = 28;
  for (const [x, y, f] of [[a, b, 0], [-a, b, 1], [-a, -b, 2], [a, -b, 3]]) for (let i = 0; i <= K; i++) { const u = (f + i / K) * Math.PI / 2; p.push([x + Math.cos(u) * r, y + Math.sin(u) * r, Math.cos(u), Math.sin(u)]); }
  const n = p.length, C = 14, P = [], N = [], I = [];
  for (let i = 0; i <= n; i++) { const [x, y, c, d] = p[i % n]; for (let j = 0; j <= C; j++) { const u = j / C * TAU, k = Math.cos(u), z = Math.sin(u); P.push(x + c * k * q, y + d * k * q, z * q * 1.25); N.push(c * k, d * k, z * .8); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < C; j++) { const k = i * (C + 1) + j, m = k + C + 1; I.push(k, m, k + 1, m, m + 1, k + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.normalizeNormals(); return g;
}

export function buildBackdrop({ Q, gold }) {
  const G = new THREE.Group();
  // floor: soft pools of light, it meets the wall without a seam
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40, 1, 1).rotateX(-Math.PI / 2), pattern(new THREE.MeshPhysicalMaterial({ color: 0xfffaf5, roughness: .42, clearcoat: .45, clearcoatRoughness: .22, envMapIntensity: .66, emissive: 0xfff3ea, emissiveIntensity: .02 }), 'ribbon-floor', `
    vec2 w=vP.xz; float d=smoothstep(3.6,.2,length((w-vec2(-1.4,.6))*vec2(.8,1.)))+.7*smoothstep(2.4,.1,length((w-vec2(2.6,2.4))*vec2(.7,1.)))+.6*smoothstep(3.,.2,length((w-vec2(-5.,-1.5))*vec2(.6,1.)));
    diffuseColor.rgb*=mix(vec3(.84,.81,.78),vec3(1.04,1.,.94),min(1.,d)); slR=.95+.1*n3(vec3(w*2.,5.)); slH=0.;`, { relief: 0 }));
  floor.receiveShadow = true; G.add(floor);
  // white studio wall: its folds are barely visible, at the bottom it curves into the floor
  const nx = Q.lite ? 60 : 100, ny = 40, g = new THREE.PlaneGeometry(44, 19, nx, ny), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + 9.5, f = x * 1.1 + Math.sin(x * .5) * 1.5; p.setXYZ(i, x, y - .02, -6.6 + x * x * .012 + .05 * Math.sin(f) * ease(1, 6, y) + 3 * Math.pow(1 - Math.min(1, y / 3), 2.4)); }
  g.computeVertexNormals();
  const wall = new THREE.Mesh(g, pattern(new THREE.MeshStandardMaterial({ color: 0xfffaf5, roughness: .85, envMapIntensity: .72, emissive: 0xfff3ea, emissiveIntensity: .06, side: THREE.DoubleSide }), 'ribbon-wall', `float d=smoothstep(7.5,.5,length((vP.xy-vec2(-1.2,5.2))*vec2(.8,1.))); diffuseColor.rgb*=mix(vec3(.84,.81,.78),vec3(1.04,1.02,.98),d); slH=0.;`, { relief: 0 }));
  wall.receiveShadow = true; wall.castShadow = false; G.add(wall);

  // golden stars in the air, turning slowly: [x, y, z, size]
  const r = mulberry32(31), spots = [[-2.35, 6.1, -2.4, .3], [-3.6, 4.6, -3.2, .42], [2.5, 3.9, -3, .3], [3.7, 6.3, -2.6, .44], [-1.75, 2.6, -3.4, .2], [2.0, 7.4, -3.4, .26], [-3.1, 7.6, -3, .28], [.9, 5.1, -4.2, .2], [-.9, 7.3, -4, .22], [5.1, 4.3, -3, .4], [-5.4, 6.2, -2.8, .42], [-5.9, 3.5, -3.3, .34], [6.4, 6.4, -3.2, .4], [3.1, 2.3, -3.8, .22], [-2.9, 3.4, -1.6, .15], [2.75, 5.5, -1.2, .14]];
  const stars = new THREE.InstancedMesh(starGeometry(1, .26), gold, spots.length); stars.castShadow = true; stars.frustumCulled = false; G.add(stars);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), phase = spots.map(() => r() * TAU);
  // clear: 0..1, hides the two stars that would stand behind the greeting on a wide screen
  const update = (s, clear = 0) => {
    spots.forEach(([x, y, z, k], i) => { const b = s.wave(1, phase[i]) * .035; E.set(0, Math.sin(s.clock * .392699 + phase[i]) * .9, b); P.set(x + b * (10 - y), y, z); stars.setMatrixAt(i, M.compose(P, q.setFromEuler(E), S.setScalar(k * .64 * (i === 0 || i === 10 ? 1 - .999 * clear : 1)))); });
    stars.instanceMatrix.needsUpdate = true;
  };
  return { group: G, update };
}

// Golden sparkles: a swirl behind the head of the ribbon, fine dust in the air, a burst when the box opens
export function buildSparkles({ Q, gold }) {
  const G = new THREE.Group(), r = mulberry32(77), u = Q.lite ? .55 : 1, nTrail = Math.round(420 * u), nDust = Math.round(230 * u), nBurst = Math.round(520 * u), N = nTrail + nDust + nBurst;
  const g = starGeometry(1, .3, 4, .5), m = gold.clone(); m.flatShading = true; m.emissive = new THREE.Color(0xff9a30); m.emissiveIntensity = .35; m.color.set(0xf4b04a);
  const I = new THREE.InstancedMesh(g, m, N); I.frustumCulled = false; I.castShadow = false; G.add(I);
  const R = Array.from({ length: N }, () => [r(), r(), r(), r(), r(), r()]), M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const put = (i, x, y, z, k, a) => { if (k < .0008) return I.setMatrixAt(i, hidden); const e = R[i]; I.setMatrixAt(i, M.compose(P.set(x, y, z), q.setFromEuler(E.set(e[0] * 6 + a * (1 + e[1] * 2), e[2] * 6 + a * 2.3, e[3] * 6)), S.setScalar(k))); };
  // trail(age): where the head of the ribbon was `age` seconds ago, or null
  const update = (s, { trail, pop, swirl }) => {
    let i = 0; const spin = -pop * .9;
    for (let j = 0; j < nTrail; j++, i++) {   // every particle sits on the trail at its own age
      const e = R[i], o = ((s.clock * .5625 + e[0] * 7.3) % 1) * 1.5, p = trail(o, V); if (!p) { I.setMatrixAt(i, hidden); continue; }
      const a = e[1] * TAU + o * 3, d = (.1 + e[2] * .42) * (.35 + o * .8);
      put(i, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d - o * o * .28, p.z + Math.sin(a * 1.7 + e[3] * 6) * d + .1, (.016 + .062 * e[4] ** 3) * ease(0, .08, o) * (1 - ease(.8, 1.5, o)), s.clock * Math.PI * .625 + o * 5);
    }
    for (let j = 0; j < nDust; j++, i++) {
      const e = R[i], y = (e[1] + s.f * (1 + Math.floor(e[4] * 2))) % 1, a = e[0] * TAU + s.wave(1, e[2] * 6) * .4;
      put(i, (e[0] - .5) * 10 + .3 * s.wave(2, e[3] * 6), 8 - y * 8.4, -3.5 + e[2] * 7 + .3 * Math.sin(a), (.01 + .02 * e[3]) * ease(0, .05, y) * (1 - ease(.93, 1, y)), s.wave(2, e[1] * 6) * 3 + e[0] * 9);
    }
    for (let j = 0; j < nBurst; j++, i++) {
      const e = R[i], t = pop - e[5] * 1.1;
      if (t > 0 && t < 4.4) {   // out of the box, then in a spiral around the tree
        const a = e[0] * TAU + t * .9, v = 1 - Math.exp(-t * 1.9), d = (.2 + 2.6 * e[1]) * v, y = 1.7 + (1.4 + 4.4 * e[2]) * v - t * t * .16;
        const h = (e[1] + t * .05) % 1, a2 = h * TAU * 2.5 + spin + (e[2] - .5) * .5, d2 = lerp(1.75, .3, h) + (e[3] - .5) * .16, k = ease(.5, 1.7, t) * (e[5] < .8 ? 1 : 0);
        put(i, lerp(Math.cos(a) * d, Math.cos(a2) * d2 - .12, k), lerp(y, 1.7 + 3 * h + (e[0] - .5) * .16, k), lerp(-.5 + Math.sin(a) * d * .8, -.55 + Math.sin(a2) * d2, k), (.012 + .038 * e[4] ** 3) * ease(0, .1, t) * (1 - ease(2.9, 3.9, t)) * (k ? ease(0, .05, h) * ease(1, .95, h) + 1 - k : 1), t * 4);
      } else if (swirl > 0 && swirl < 1) {
        const k = Math.max(0, Math.min(1, (swirl - e[5] * .3) / .7)), a = e[0] * TAU + k * 5, d = (.3 + 1.7 * e[1]) * Math.sin(k * Math.PI);
        put(i, Math.cos(a) * d, .3 + 2.6 * e[2] * k + .2 * d, -.5 + Math.sin(a) * d, (.016 + .034 * e[4] ** 2) * Math.sin(k * Math.PI), k * 9);
      } else I.setMatrixAt(i, hidden);
    }
    I.instanceMatrix.needsUpdate = true;
  };
  return { group: G, update };
}
