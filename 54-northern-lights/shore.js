// Left shore: snowy land, a red wooden cabin, spruces, small rocks; on the right a small cape
import * as THREE from 'three';
import { spruce, snowMaterial, glowSprite, hills } from './nature.js';
import { wood, mulberry32, ease } from './utils.js';
import { FAST_NOISE } from './noise.js';

const land = (width, len, a, b, f, mat) => { const g = new THREE.PlaneGeometry(width, len, a, b); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; };

function buildCabin() {
  const G = new THREE.Group(), red = wood(0x5a110b, 'x', { density: 3.4, dark: .08, r: .86, lacquer: 0 }), white = new THREE.MeshStandardMaterial({ color: 0xa39a90, roughness: .8 }), dark = new THREE.MeshStandardMaterial({ color: 0x1d1a1c, roughness: .8 }), snow = snowMaterial({ tint: 0x5b6d92 }), windowM = new THREE.MeshStandardMaterial({ color: 0x3a1c08, emissive: 0xff8a26, emissiveIntensity: 2, roughness: .4 });
  const q = (w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  const W = 2.5, D = 1.7, H = 1.15, T = .86;
  q(W + .1, .22, D + .1, dark, 0, .02, 0);
  { const s = new THREE.Shape([[-D / 2, 0], [D / 2, 0], [D / 2, H], [0, H + T], [-D / 2, H]].map((v) => new THREE.Vector2(...v))); const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-W / 2, .1, 0); g.computeVertexNormals(); const o = new THREE.Mesh(g, red); o.castShadow = o.receiveShadow = true; G.add(o); }
  // gaps between the boards
  for (let i = 0; i < 10; i++) q(W + .03, .018, D + .03, dark, 0, .2 + i * .1, 0);
  const A = Math.atan2(T, D / 2), L = Math.hypot(T, D / 2) + .26;
  for (const s of [-1, 1]) {
    const cy = H + .1 + T - Math.sin(A) * L / 2, cz = s * Math.cos(A) * L / 2;
    q(W + .42, .07, L, dark, 0, cy + .05, cz, s * A, 0, 0);
    const g = new THREE.BoxGeometry(W + .5, .2, L + .06, 26, 3, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.min(1, (W / 2 + .25 - Math.abs(x)) / .12, (L / 2 + .03 - Math.abs(z)) / .12); p.setY(i, y > 0 ? y * (.45 + .55 * Math.sqrt(Math.max(k, 0))) + (hills(x * 2 + s * 9, z * 2, 3) - .45) * .17 : y - (z * s > L / 2 - .1 ? .16 * hills(x * 3.4 + s, 3, 2) : 0)); if (z * s > L / 2 - .12) p.setZ(i, z + s * (hills(x * 2.3, 7, 3) - .45) * .22); if (Math.abs(x) > W / 2 + .1) p.setX(i, x + Math.sign(x) * (hills(z * 3, s * 4, 3) - .45) * .14); } g.computeVertexNormals();
    const o = new THREE.Mesh(g, snow); o.position.set(0, cy + .17, cz + s * .02); o.rotation.x = s * A; o.castShadow = o.receiveShadow = true; G.add(o);
  }
  // front windows and the door (z+), side windows (x+)
  const windowAt = (x, y, z, w, h, ry) => { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.PlaneGeometry(w, h), windowM); g.add(a); const r = (ww, hh, xx, yy) => { const o = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, .05), white); o.position.set(xx, yy, .01); g.add(o); }; r(w + .12, .06, 0, h / 2 + .02); r(w + .16, .07, 0, -h / 2 - .02); r(.06, h, -w / 2 - .02, 0); r(.06, h, w / 2 + .02, 0); r(.03, h, 0, 0); r(w, .03, 0, .03); g.position.set(x, y, z); g.rotation.y = ry; G.add(g); };
  windowAt(-.72, .74, D / 2 + .02, .46, .5, 0); windowAt(.78, .74, D / 2 + .02, .46, .5, 0); windowAt(W / 2 + .02, .74, .0, .5, .5, Math.PI / 2); windowAt(W / 2 + .02, 1.42, 0, .26, .28, Math.PI / 2);
  q(.46, .84, .05, dark, .05, .54, D / 2 + .02); q(.36, .3, .06, windowM, .05, .74, D / 2 + .025);
  // the porch
  q(1.5, .09, .72, dark, .05, .12, D / 2 + .4); for (const x of [-.62, .72]) q(.07, 1.0, .07, white, x, .6, D / 2 + .68); q(1.62, .06, .86, dark, .05, 1.16, D / 2 + .38, .2); const porchSnow = q(1.72, .15, .94, snow, .05, 1.27, D / 2 + .38, .2); porchSnow.receiveShadow = true;
  for (const x of [-.3, .4]) q(.62, .04, .04, white, x, .5, D / 2 + .7);
  q(.3, .7, .3, dark, -.7, H + T + .1, -.2); q(.38, .13, .38, snow, -.7, H + T + .5, -.2);
  const lamp = new THREE.PointLight(0xff7d28, 8, 11, 1.5); lamp.position.set(.1, .95, D / 2 + 1.9); G.add(lamp);
  const glow = glowSprite(0xff9a3c, 2.4, .18); glow.position.set(.5, .8, D / 2 + .5); G.add(glow);
  return { G, windowM, lamp, glow, snow };
}

export async function buildShore({ Q }) {
  const left = new THREE.Group(), right = new THREE.Group(), snow = snowMaterial({ tint: 0xa9b8d6 }), R = mulberry32(9);
  // the land on the left: its shoreline leans towards x+
  const f = (x, z) => { const edge = 2.2 + z * -.10 + (hills(x * .3 + 3, z * .5, 3) - .45) * 2.6; const inland = Math.min((edge - x) * .30, (4.2 - z + (hills(x * .7, 2, 2) - .5) * 1.6) * .34), k = ease(-.2, 1.3, inland); return -.35 + k * (.62 + .55 * hills(x * .5 + 5, z * .5, 4)) + Math.max(0, -x - 2) * .11 * k; };
  left.add(land(16, 13, Q.lite ? 90 : 160, Q.lite ? 72 : 128, f, snow));
  const U = buildCabin(); U.G.position.set(.25, f(.25, .2) - .04, .2); U.G.rotation.y = .42; U.G.scale.setScalar(.78); left.add(U.G);
  for (const [x, z, a, b, c] of [[-1.45, -.7, .62, .34, .9], [1.4, -.8, .55, .3, .8], [-1.5, .95, .45, .26, .5], [1.55, .7, .5, .24, .55], [-.95, 1.35, .42, .17, .3]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 9), snow); d.scale.set(a, b, c); d.position.set(x, .02, z); d.receiveShadow = true; U.G.add(d); }
  const A1 = spruce({ Q, height: 5.4, width: 1.55, tiers: 17, snow: .12, seed: 4, density: .28, shadow: true }), A2 = spruce({ Q, height: 4.4, width: 1.35, tiers: 12, snow: .11, seed: 8, density: .15, shadow: false });
  const M = new Set(); for (const a of [A1, A2]) a.traverse((o) => { if (o.material?.color && !M.has(o.material)) { M.add(o.material); o.material.color.multiplyScalar(.36); } });   // dark spruces, close to a silhouette
  const plant = (g, a, x, z, s, ry, ff) => { const o = a.clone(); o.position.set(x, ff(x, z) - .08, z); o.scale.setScalar(s); o.rotation.y = ry; g.add(o); return o; };
  plant(left, A1, -2.1, 1.9, 1.02, .4, f);
  for (const [x, z, s, r] of [[-1.35, -1.3, 1.12, 1.2], [-3.3, -.4, 1.35, 2.6], [1.95, -2.1, .72, 4], [-4.4, 1.6, 1.25, .8], [-.2, -3.2, 1.18, 5.2], [-5.7, -1.2, 1.5, 2]]) plant(left, A2, x, z, s, r, f);
  const tg = new THREE.IcosahedronGeometry(1, 3), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(tp, i), k = .7 + .55 * hills(v.x * 1.7 + 5, v.y * 1.7 + v.z * 1.3, 3); tp.setXYZ(i, v.x * k, v.y * k * .7, v.z * k); } tg.computeVertexNormals();
  const tm = new THREE.InstancedMesh(tg, snow, 26), o = new THREE.Object3D();
  for (let i = 0; i < 26; i++) { const z = -4 + R() * 8.4; let x = 4; while (f(x, z) < -.06 && x > -6) x -= .08; const s = .07 + .2 * R() * R(); o.position.set(x + R() * .5 - .1, .0, z); o.rotation.set(R(), R() * 6, R()); o.scale.set(s * 1.3, s, s); o.updateMatrix(); tm.setMatrixAt(i, o.matrix); } tm.castShadow = tm.receiveShadow = true; tm.frustumCulled = false; left.add(tm);
  // the cape on the right
  const f2 = (x, z) => { const k = ease(-2.6, 2.4, x + (hills(z * .6, x * .3, 3) - .5) * 3) * ease(4, 1.4, Math.abs(z)); return -.3 + k * (.75 + .6 * hills(x * .5, z * .5 + 9, 4)); };
  right.add(land(12, 9, 70, 50, f2, snow)); for (const [x, z, s, r] of [[.2, -.3, .95, 1], [1.7, .9, 1.3, 3], [2.9, -1.0, 1.5, 5], [4.3, .8, 1.35, 2]]) plant(right, A2, x, z, s, r, f2);
  // smoke from the chimney
  const smokeM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: new THREE.Vector4() }, uR: { value: new THREE.Color(.10, .17, .19) } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: FAST_NOISE + 'varying vec2 vU; uniform vec4 uA; uniform vec3 uR; void main(){ float y=vU.y; float x=(vU.x-.12-y*y*.55-.05*sin(y*7.-uA.y*2.))/(.05+y*.30); float n=n3(vec3(vU.x*7.,y*8.,0.)+vec3(cos(uA.y)*.9,sin(uA.y)*.9,2.)); float a=exp(-x*x*2.2)*smoothstep(0.,.04,y)*pow(max(1.-y,0.),1.5)*(.35+n)*.5; gl_FragColor=vec4(uR*1.4,a); }' });
  const smoke = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2), smokeM); smoke.position.set(.45, 4.35, .7); left.add(smoke);
  return { left, right, U, smokeM };
}
