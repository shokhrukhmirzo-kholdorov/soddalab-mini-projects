// Signs of life: chimney smoke, people out for a walk, soft shadows under the houses
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { Batch, place } from './batch.js';

// Smoke that rises slowly from the chimneys. spots: [[x,y,z],...]
export function smoke(spots, rise = .75, tint = [.62, .54, .74]) {
  const n = 18, r = mulberry32(31), p = [], q = []; spots.forEach(([x, y, z], k) => { for (let i = 0; i < n; i++) { p.push(x, y, z); q.push(i / n + r() * .04, r(), r(), 1 + (k % 3 === 0 ? 1 : 0)); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uF: { value: 0 }, uPx: { value: 1 }, uB: { value: rise }, uR: { value: new THREE.Vector3(...tint) }, uK: { value: 1 } },
    vertexShader: `attribute vec4 aQ; uniform float uF,uPx,uB,uK; varying float vA,vY; void main(){ float y=fract(uF*(1.+aQ.w)+aQ.x); vY=y; vec3 p=position; p.y+=uB*y; float w=y*y*.30; p.x+=w*(.55+.4*sin(6.2832*(uF+aQ.y)))+sin(y*9.+aQ.x*6.)*.018*y*4.; p.z+=(aQ.z-.5)*.12*y;
      vA=smoothstep(0.,.08,y)*pow(1.-y,1.4)*uK; vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=(.05+.24*y)*(.8+.4*aQ.z)*uPx/-v.z; }`,
    fragmentShader: 'varying float vA,vY; uniform vec3 uR; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=(exp(-d*d*3.)-.05)*vA*.30; if(a<=0.) discard; gl_FragColor=vec4(mix(vec3(1.15,.72,.50),uR,smoothstep(0.,.35,vY)),a); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; o.update = (s, k = 1) => { m.uniforms.uF.value = s.f; m.uniforms.uPx.value = s.px; m.uniforms.uK.value = k; o.visible = k > .01; }; return o;
}

// Soft shadow on the snow under a house or a tree: [[x,y,z,r],...]
export function softShadows(spots) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -30, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; void main(){ float d=max(length(vU),0.); gl_FragColor=vec4(.035,.022,.075,.62*smoothstep(1.,.35,d)); }' });
  const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m, spots.length), M = new THREE.Matrix4(); spots.forEach(([x, y, z, r], i) => o.setMatrixAt(i, M.copy(place(x, y, z, 0, 0, 0, r))));
  o.computeBoundingSphere(); o.renderOrder = 1; return o;
}

// A small person: thick coat, scarf, hat, a lantern in the hand. About 1 unit tall
function person(m, coat, scarf, hat, lantern) {
  const T = new Batch(), l = (a, c, x = 0, y = 0, z = 0, rz = 0, rx = 0) => T.add('plaster', new THREE.LatheGeometry(a.map(([p, q]) => new THREE.Vector2(p, q)), 14), place(x, y, z, rx, 0, rz), c);
  l([[0, .10], [.20, .10], [.205, .14], [.17, .36], [.135, .58], [.10, .70], [0, .73]], coat); l([[0, 0], [.055, 0], [.06, .14], [0, .16]], 0x1c1420, -.07); l([[0, 0], [.055, 0], [.06, .14], [0, .16]], 0x1c1420, .07);
  for (const e of [-1, 1]) l([[0, 0], [.045, .01], [.052, .16], [.04, .32], [0, .34]], coat, e * .165, .36, .02, e * .28, -.12);
  T.add('plaster', new THREE.SphereGeometry(.115, 16, 12), place(0, .83, 0), 0xe8b48c); T.add('plaster', new THREE.TorusGeometry(.088, .036, 8, 18), place(0, .72, .01, Math.PI / 2), scarf);
  T.box('plaster', .06, .22, .03, .05, .60, .125, scarf, .1);
  l([[.128, -.02], [.135, .02], [.115, .09], [.05, .16], [0, .17]], hat, 0, .87); T.add('snow', new THREE.SphereGeometry(.036, 10, 8), place(0, 1.06, 0));
  T.add('snow', new THREE.TorusGeometry(.126, .022, 7, 20), place(0, .87, 0, Math.PI / 2));
  if (lantern) { T.box('lamp', .075, .10, .075, .25, .30, .08, 0xffffff); T.box('gold', .095, .02, .095, .25, .36, .08, 0xffffff); T.box('gold', .095, .02, .095, .25, .245, .08, 0xffffff); }
  return T.build(m);
}
const CLOTHES = [[0x7c1f2c, 0xf0c060, 0x7c1f2c], [0x2b3a78, 0xd8482e, 0xe8e0d0], [0x5b2a78, 0xf4d9a0, 0x3a2050], [0x2e5a48, 0xc9322e, 0xc9322e], [0x8a4a1e, 0x4a62c0, 0x4a2a18]];

// paths: [{ a: [x,z], b: [x,z], y: (x,z) => height, h: size, lantern, walks: trips per loop, phase }]
export function people(m, paths) {
  const G = new THREE.Group(), R = paths.map((q, i) => { const o = new THREE.Group(); o.add(person(m, ...CLOTHES[i % CLOTHES.length], q.lantern)); o.scale.setScalar(q.h ?? .24); G.add(o); return o; });
  G.update = (s) => paths.forEach((q, i) => { const o = R[i], w = s.wave(q.walks || 1, q.phase || 0), u = q.walks ? .5 - .5 * Math.cos(w) : 0, speed = q.walks ? Math.sin(w) : 0, dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], x = q.a[0] + dx * u, z = q.a[1] + dz * u, stride = q.walks ? Math.sin(s.wave(28 * q.walks)) * Math.min(1, Math.abs(speed) * 3) : 0;
    o.position.set(x, q.y(x, z) + Math.abs(stride) * .010, z); const heading = Math.atan2(dx, dz), turn = Math.max(-1, Math.min(1, speed * 4));
    o.rotation.set(0, q.walks ? heading + Math.PI * .5 * (1 - turn) : heading + .25 * Math.sin(s.wave(2, i)), stride * .055 + (q.walks ? 0 : .03 * Math.sin(s.wave(5, i)))); });
  return G;
}
