// Another planet: a plain with pools, stone towers, boulders, fog. All of it is seen through the portal in the screen.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { NOISE } from './noise.js';
import { noise2 } from '../shared/props.js';
import { U, PORTAL, base, seed } from './materials.js';
import { SKY } from './sky.js';
import { SEATS } from './seats.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const LAND = { x: 0, z: -62, y: -6 }, WATER = -6.34;    // the place where the armchairs land, the water level
const f01 = (x, y, n) => { let a = .5, s = 0, w = 0; for (let i = 0; i < n; i++) { s += a * noise2(x, y); w += a; x = x * 2.03 + 11.7; y = y * 2.03 + 5.3; a *= .5; } return s / w; };
export function groundY(x, z) {
  const dz = z - LAND.z, far = Math.hypot(x, dz * .8), center = 1 - ease(2.2, 7, far), lake = ease(-6, -13, dz) * (1 - ease(-62, -90, dz)) * (1 - ease(17, 30, Math.abs(x))) + ease(9, 13, dz) * (1 - ease(24, 32, dz)) * (1 - ease(11, 20, Math.abs(x)));
  let h = (f01(x * .16 + 3, z * .16, 4) - .5) * 1.1 + (f01(x * .7, z * .7 + 9, 3) - .5) * .22; h = lerp(h, (f01(x * .9, z * .9, 3) - .5) * .10, center);
  h -= lake * (.55 + .5 * (f01(x * .09 + 20, z * .13, 2) - .4)); h += Math.max(0, Math.abs(x) - 15) * .055 * f01(x * .05, z * .05, 3);
  const farAway = ease(-85, -190, dz); h += farAway * (Math.pow(1 - Math.abs(2 * f01(x * .021 + 5, z * .021, 5) - 1), 3) * 22 - 5); return LAND.y + h;
}
function groundGeo(Q) {
  const nx = Q.low ? 110 : 190, nz = Q.low ? 130 : 230, P = [], I = [], T = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx * 2 - 1, w = j / nz, z = w < .16 ? lerp(-24, -50, w / .16) : w < .62 ? lerp(-50, -84, (w - .16) / .46) : -84 - 240 * ((w - .62) / .38) ** 1.7, en = 46 + Math.max(0, -z - 24) * 1.05, x = Math.sign(u) * Math.abs(u) ** 2.1 * en; P.push(x, groundY(x, z), z); T.push(x, z);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1; I.push(a, b, c, b, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function towerGeo(accent, Q) {                                 // a cluster of peaks: faceted, stepped
  const r = seed(accent), gs = [], na = Q.low ? 22 : 40, nh = Q.low ? 18 : 34, count = 7;
  for (let k = 0; k < count; k++) {
    const H = k === 0 ? 1 : .28 + .5 * r(), w = r() * 6.283, R0 = k === 0 ? 0 : .16 + .30 * r(), cx = Math.cos(w) * R0, cz = Math.sin(w) * R0 * .7, br = (.15 + .10 * r()) * (.6 + .5 * H), sx = r() * 50, P = [], I = [], T = [], og = (r() - .5) * .12;
    for (let j = 0; j <= nh; j++) for (let i = 0; i <= na; i++) {
      const h = j / nh, a = i / na * 6.2831853, cs = Math.cos(a), sn = Math.sin(a), q = (x, y, n) => f01(x + sx, y, n) - .5; const grade = Math.floor(h * 7 + q(cs + 2, sn + 2, 2) * 2.4) / 7;
      let rr = br * ((1 - grade) ** .85 * .75 + (1 - h) * .35) * (1 + 1.1 * q(cs * 1.6 + 5, sn * 1.6 + h * 1.4, 3)) + .010; const tags = Math.abs(q(cs * 3.6 + 9, sn * 3.6 + h * 1.1 + 3, 3)); rr *= .80 + 1.5 * tags; rr += .012 * q(cs * 9, sn * 9 + h * 14, 3); if (j === nh) rr *= .15;
      P.push(cx + cs * rr + og * h * h, h * H * (1 + .10 * q(cs * 2 + 30, sn * 2, 2)) - .05, cz + sn * rr); T.push(i / na, h);
    }
    for (let j = 0; j < nh; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + 1, c = a + na + 1; I.push(a, c, b, b, c, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); gs.push(g);
  }
  return mergeGeometries(gs);
}
function boulderGeo(accent, split) {
  const g = new THREE.IcosahedronGeometry(1, split), p = g.attributes.position, r = seed(accent), o = r() * 40, cut = Array.from({ length: 9 }, () => { const v = new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize(); return [v, .58 + .3 * r()]; }), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const [n, d] of cut) { const k = v.dot(n); if (k > d) v.addScaledVector(n, (d - k) * .92); } const a = f01(v.x * 1.7 + o, v.y * 1.7 + v.z * 1.3, 3) - .5, b = f01(v.x * 5 + v.z * 3 + o, v.y * 5 - v.z * 2, 3) - .5; v.multiplyScalar(1 + a * .55 + b * .16); p.setXYZ(i, v.x, v.y, v.z); }
  const gi = g; gi.computeVertexNormals(); // smooth normals: the average of the vertices at one place
  const M = new Map(), n = gi.attributes.normal, key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; for (let i = 0; i < p.count; i++) { const k = key(i), q = M.get(k) || [0, 0, 0]; q[0] += n.getX(i); q[1] += n.getY(i); q[2] += n.getZ(i); M.set(k, q); } for (let i = 0; i < p.count; i++) { const q = M.get(key(i)); v.set(...q).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return gi;
}
const M = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
const put = (o, i, x, y, z, s, ry = 0, rx = 0, rz = 0) => o.setMatrixAt(i, M.compose(P.set(x, y, z), q4.setFromEuler(e.set(rx, ry, rz)), Array.isArray(s) ? S.set(...s) : S.setScalar(s)));

export function buildPlanet(scene, Q) {
  const G = new THREE.Group(), mat = base('stone', 0x5c4434, { r: .93, portal: 1, scaling: .55 }), mMap = base('stone', 0x5c4231, { r: .9, portal: 1, scaling: 1.7 }), r = seed(14); scene.add(G);
  const ground = new THREE.Mesh(groundGeo(Q), base('stone', 0x5f4636, { r: .95, portal: 1, scaling: 1.15 })); ground.receiveShadow = true; ground.frustumCulled = false; G.add(ground);
  const seat = [[-14.5, -96, 14, 13], [15.5, -101, 17, 14], [-24, -90, 19, 15], [26, -92, 25, 19], [-36, -104, 24, 20], [38, -112, 30, 24], [-9.5, -138, 11, 11], [12, -146, 13, 13], [-30, -150, 19, 18], [33, -158, 22, 20], [-58, -130, 28, 26], [62, -140, 34, 30], [2, -178, 11, 15], [-20, -186, 15, 18], [23, -192, 17, 20], [-13.5, -71, 3.2, 4.4], [14.5, -73, 3.8, 5], [-12.5, -45, 7, 7], [13.5, -41, 8.5, 8], [-17, -34, 9, 9], [9.5, -52.5, 2.4, 3.4], [-8.5, -36, 2.2, 3.2]];
  const mg = [towerGeo(3, Q), towerGeo(8, Q)]; mg.forEach((g, k) => { const L = seat.filter((_, i) => i % 2 === k), o = new THREE.InstancedMesh(g, mat, L.length); L.forEach(([x, z, h, w], i) => put(o, i, x, groundY(x, z) - .5, z, [w, h, w], r() * 6.28)); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; G.add(o); });
  // large boulders in full detail, small stones with light geometry
  const xg = [boulderGeo(4, Q.low ? 5 : 8), boulderGeo(12, Q.low ? 5 : 8)], xm = [boulderGeo(4, 3), boulderGeo(12, 3)], COARSE = 6, stone = (g, n) => { const o = new THREE.InstancedMesh(g, mMap, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; G.add(o); return o; };
  const map = xg.map((g, k) => { const n = Q.low ? 40 : 80, y = stone(g, COARSE), m = stone(xm[k], n - COARSE); return [{ setMatrixAt: (i, M) => i < COARSE ? y.setMatrixAt(i, M) : m.setMatrixAt(i - COARSE, M) }, n]; });
  const large = [[[-2.9, -58.9, 1.0], [3.4, -59.7, .72], [-5.4, -66, 1.2], [6.4, -68, 1.4], [-8.5, -73, 1.7], [9.5, -76, 1.5]], [[2.55, -57.7, .55], [-1.9, -58.1, .35], [-3.6, -63.2, .5], [4.1, -64.4, .62], [-11, -80, 2], [7.8, -64, .9]]];
  map.forEach(([o, n], k) => { for (let i = 0; i < n; i++) { let x, z, s; if (i < large[k].length) [x, z, s] = large[k][i]; else { do { x = (r() - .5) * 26; z = -28 - r() * 52; } while (Math.abs(x) < 1.9 && z > -66); s = .03 + .24 * r() ** 4 + (z < -70 || z > -52 ? .75 * r() ** 2 : 0); } put(o, i, x, groundY(x, z) + s * .18, z, [s * 1.25, s * .8, s], r() * 6.28, r() * .5, r() * .5); } });
  // water
  const waterU = { ...U }, water = new THREE.Mesh(new THREE.PlaneGeometry(420, 142).rotateX(-Math.PI / 2).translate(0, WATER, -97), new THREE.ShaderMaterial({ uniforms: waterU, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vW; uniform float uClock;\n${NOISE}\n${PORTAL}\n${SKY}\n void main(){ if(!inPortal(vW)) discard; vec3 V=vW-cameraPosition; float l=length(V); V/=l; vec3 p=vec3(vW.xz*vec2(1.1,3.2),uClock*.35); float k=.028/(1.+l*.02); vec3 n=normalize(vec3((n3(p)-.5)*k*2.+(n3(p*3.1)-.5)*k,1.,(n3(p+40.)-.5)*k*3.)); vec3 R=reflect(V,n); R.y=abs(R.y); vec3 c=skyTint(R,.85); float f=.10+.90*pow(1.-max(0.,-dot(V,n)),4.); c=mix(vec3(.012,.020,.016),c*.92,f); float h=1.-exp(-l*.0115); gl_FragColor=vec4(mix(c,mistColor(V)*.9,clamp(h,0.,.95)),1.); }` })); water.frustumCulled = false; G.add(water);
  // veils of fog
  const TN = Q.low ? 14 : 22, tg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), ta = new Float32Array(TN * 4), tb = new Float32Array(TN * 2); for (let i = 0; i < TN; i++) { const z = -84 - i / TN * 92 - r() * 5, en = 20 + r() * 26; ta.set([(r() - .5) * (20 + (-z - 70) * .9), LAND.y + 1.1 + r() * 1.6, z, r() * 30], i * 4); tb.set([en, 3.6 + r() * 4.2], i * 2); }
  // from far to near: the order for transparency
  const order = [...Array(TN).keys()].sort((a, b) => ta[a * 4 + 2] - ta[b * 4 + 2]); tg.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(order.flatMap((i) => [...ta.subarray(i * 4, i * 4 + 4)])), 4)); tg.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(order.flatMap((i) => [...tb.subarray(i * 2, i * 2 + 2)])), 2)); tg.instanceCount = TN;
  const fog = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 aA; attribute vec2 aB; varying vec3 vW; varying vec2 vQ; varying float vS; void main(){ vQ=uv*2.-1.; vS=aA.w; vec4 w=modelMatrix*vec4(aA.xyz+vec3(position.xy*aB,0.),1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vW; varying vec2 vQ; varying float vS; uniform float uClock;\n${NOISE}\n${PORTAL}\n void main(){ if(!inPortal(vW)) discard; vec3 p=vec3(vW.x*.16+uClock*.03,vW.y*.42,vS); float n=fb3(p+fb3(p*2.)*.8); float a=smoothstep(.30,.75,n)*(1.-smoothstep(.35,1.,abs(vQ.x)))*(1.-smoothstep(.0,1.,abs(vQ.y+.1)))*.62; vec3 c=mix(vec3(.55,.42,.24),vec3(1.05,.78,.45),smoothstep(.45,.8,n)+vQ.y*.25); gl_FragColor=vec4(c*.72,a); }` })); fog.frustumCulled = false; fog.renderOrder = 1; G.add(fog);
  G.traverse((o) => { if (o.material?.isShaderMaterial) o.castShadow = o.receiveShadow = false; });
  // asteroids: they float around the hall
  const am = base('stone', 0x4a4038, { r: .92, scaling: 1.3 }), an = 18, ast = new THREE.InstancedMesh(xg[0], am, an), aj = [[-7.4, 4.4, 8.6, .8], [7.6, 3.6, 9.4, .9], [-7.5, 4.6, -6, .5], [8.2, 5, -7, .55], [-3.9, 6.9, -9, .28], [-7.2, 9.5, -15, .5], [-9, 7.5, -16, .7], [4.4, 2.1, -11.5, .34], [-4.8, 2.4, -13, .4], [9.6, 2.2, -13, .8], [-11, 1.6, -12, 1]];
  const isFree = ([x, y, z, s]) => SEATS.every((j) => Math.hypot(j.x - x, j.y + .5 - y, j.z - z) > 1.3 + s * 1.5);   // they do not touch the armchairs
  while (aj.length < an) { const a = [(r() < .5 ? -1 : 1) * (9 + r() * 14), -3 + r() * 14, -28 + r() * 26, .3 + r() * 1.1]; if (isFree(a)) aj.push(a); } const ab = aj.map(() => [r() * 6.28, r() * 6.28, r() * 2 - 1]); ast.castShadow = ast.receiveShadow = true; ast.frustumCulled = false; scene.add(ast);
  return { G, update(v, clock, come, gone) {
    G.visible = come > 0; G.position.y = -(1 - come) * 9; ast.visible = v > 3.6 && v < 36 && !gone;
    if (ast.visible) { const k = ease(3.6, 6.4, v); aj.forEach(([x, y, z, s], i) => { const [a, b, c] = ab[i]; put(ast, i, x * (1 + (1 - k) * 1.6), y + Math.sin(clock * .3 + a) * .12, z - (1 - k) * 8, s * (.1 + .9 * k), a + clock * .06 * c, b + clock * .05, 0); }); ast.instanceMatrix.needsUpdate = true; }
  } };
}
