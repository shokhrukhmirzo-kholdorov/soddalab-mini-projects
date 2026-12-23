// Parts of the city: arched roads (plain copper traces in the board state), lamps, blocks on the horizon, the sky
import * as THREE from 'three';
import { mulberry32, lerp } from '../shared/utils.js';
import { radiantMat, U, DIODE } from './materials.js';
import { merge, prism, roundedBox, traceShape, roundCorners, offsetLine, put } from './shapes.js';
import { capacitor, MAIN_A, MAIN_B, PW, PD } from './board.js';

const ROAD_H = 4.4;
// axes of the arched roads (x, z)
const ARCHED = [
  [[43, -36], [43, -19], [40.4, -16], [40.4, -2], [43.5, 1.5], [43.5, 5], [39, 10], [24, 10], [20, 14], [20, 31], [16, 35.5]],
  [[-50, 11.2], [-27.5, 11.2], [-23.5, 15], [-23.5, 19.4], [-20, 22], [3, 22], [6, 19.5], [12, 19.5], [20, 19.5]],
];
function lengths(p) {
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return s;
}
function pointAt(p, s, m) {
  let i = 1;
  while (i < p.length - 1 && s[i] < m) i++;
  const a = p[i - 1], b = p[i], f = (m - s[i - 1]) / (s[i] - s[i - 1] || 1);
  return { x: lerp(a[0], b[0], f), z: lerp(a[1], b[1], f), a: -Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
export function buildPaths(mat) {
  const G = new THREE.Group(), copper = [], stone = [], lamp = [], SPAN = 3.1;
  const s = new THREE.Shape(), t = new THREE.Path(), w = SPAN / 2 + .02, h = ROAD_H - .28;
  s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(-w, h); s.lineTo(-w, 0);
  const q = w - .3;
  t.moveTo(-q, 0); t.lineTo(-q, h - q - .35); t.absarc(0, h - q - .35, q, Math.PI, 0, true); t.lineTo(q, 0); t.lineTo(-q, 0);
  s.holes.push(t);
  const arch = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1, curveSegments: 12 });
  arch.translate(0, 0, -.75);
  ARCHED.forEach((route, k) => {
    const p = roundCorners(route, 4, 7), L = lengths(p), T = L[L.length - 1], n = Math.round(T / SPAN);
    for (let i = -1; i <= 1; i++) copper.push(traceShape(offsetLine(p, i * .72), .6, .12, { y: ROAD_H, seed: 400 + k * 7 + i }));
    for (const i of [-1, 1]) stone.push(traceShape(offsetLine(p, i * 1.2), .16, .5, { y: ROAD_H - .1 }));
    stone.push(traceShape(p, 2.5, .3, { y: ROAD_H - .29 }));
    for (let i = 0; i < n; i++) {
      const m = pointAt(p, L, (i + .5) * T / n), c = pointAt(p, L, i * T / n);
      stone.push(put(arch.clone(), m.x, m.z, m.a));
      stone.push(put(prism(roundedBox(.62, 1.95, .06, 1), [[0, 0], [0, h], [-.08, h + .05], [-.08, h + .2]]), c.x, c.z, c.a));
      for (const y of [-1, 1]) lamp.push([c.x + Math.sin(c.a) * y * 1.2, ROAD_H + .38, c.z + Math.cos(c.a) * y * 1.2, .6]);
    }
  });
  const roadStoneMat = radiantMat(new THREE.MeshStandardMaterial({ color: 0x8a6a44, metalness: .7, roughness: .42 }), 'roadstone', `
    float a=fb3(vP*1.4), b=n3(vP*9.); diffuseColor.rgb*=.4+.7*a+.12*b; slH=a*.03+b*.008; slR=.8+.5*a;`,
  `slE+=AMBER*uM*(.10*exp(-abs(vP.y-${(ROAD_H - .3).toFixed(2)})*1.4)+.16*exp(-vP.y*1.5));`);
  const A = new THREE.Mesh(merge(copper), mat.copper), B = new THREE.Mesh(merge(stone), roadStoneMat);
  A.receiveShadow = B.receiveShadow = B.castShadow = true;
  G.add(A, B);
  G.lamps = lamp;
  G.roadStoneMat = roadStoneMat;
  return G;
}

// street lamps: posts with a glass cap
export function buildLamps(via, addMark) {
  const place = [...addMark], r = mulberry32(31);
  for (const [route, d] of [[MAIN_A, -3.05], [MAIN_B, 3.05]]) {
    const p = offsetLine(roundCorners(route, 2.5), d), L = lengths(p), T = L[L.length - 1];
    for (let m = 1.5; m < T; m += 6.2) {
      const c = pointAt(p, L, m);
      if (Math.hypot(c.x - DIODE.x, c.z - DIODE.z) > 9.6) place.push([c.x, 0, c.z, .75]);
    }
  }
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2;
    if (Math.abs(a - Math.PI) > .42) place.push([DIODE.x + Math.cos(a) * 8.6, 0, DIODE.z + Math.sin(a) * 8.6, .62]);
  }
  for (const [x, z] of via) if (Math.hypot(x - DIODE.x, z - DIODE.z) > 10 && r() < .8) place.push([x, 0, z, .38 + r() * .2]);
  const G = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scaleV = new THREE.Vector3();
  const glass = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.17, .42, 4, 10).translate(0, .52, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .40, .09).multiplyScalar(1.9) }), place.length);
  const sole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.24, .3, .2, 10).translate(0, .1, 0), new THREE.MeshStandardMaterial({ color: 0x3a2a1c, metalness: .8, roughness: .4 }), place.length);
  const hg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const halo = new THREE.InstancedMesh(hg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 q; uniform float uM; void main(){ float r=dot(q,q); if(r>1.) discard; gl_FragColor=vec4(vec3(1.,.42,.10)*exp(-r*4.2)*(1.-r)*.26*uM,1.); }',
  }), place.length);
  place.forEach(([x, y, z, o], i) => {
    M.compose(pos.set(x, y + .06, z), q, scaleV.setScalar(o));
    glass.setMatrixAt(i, M);
    sole.setMatrixAt(i, M);
    halo.setMatrixAt(i, M.compose(pos.set(x, y > 0 ? y - .2 : .125 + (i % 7) * .002, z), q, scaleV.set(5.5 * o, 1, 5.5 * o)));
  });
  for (const m of [glass, sole, halo]) m.frustumCulled = false;
  halo.renderOrder = 1;
  halo.layers.set(1);
  G.add(glass, sole, halo);
  return G;
}

// horizon: blocks beyond the edge of the board (the same capacitors and chips go on)
export function buildHorizon(mat, Q) {
  const G = new THREE.Group(), r = mulberry32(411), n = Q.low ? 18 : 26, kinds = [], copies = [];
  for (let i = 0; i < 3; i++) kinds.push(capacitor(5, 11 + i * 4, 60 + i * 7, n));
  const low = [0, 1, 2].map((i) => prism(roundedBox(11 + i * 3, 8, .5, 2), [[0, 0], [0, 2.4 + i], [.5, 3 + i]], { seed: 90 + i * 5 }));
  for (let i = 0; i < 6; i++) copies.push([]);
  const busy = [];
  for (let i = 0; i < 3000 && busy.length < 330; i++) {
    const x = (r() - .5) * 400 + 20, z = (r() - .5) * 380, o = .75 + r() * .8;
    const edge = Math.max(Math.abs(x) - PW / 2, Math.abs(z) - PD / 2);
    if (edge < 8 * o || busy.some(([a, b, c]) => Math.hypot(a - x, b - z) < 7.4 * (o + c))) continue;
    if (Math.abs(z + 5) < 11 && x < 0) continue;   // the way on from the main street stays open
    busy.push([x, z, o]);
    copies[Math.floor(r() * 3) + (r() < .3 ? 3 : 0)].push([x, z, o, Math.floor(r() * 4) * Math.PI / 2 + r() * .1, .42 + r() * .62 + Math.max(0, edge - 60) * .0035]);
  }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  const inst = (g, m, a) => {
    const o = new THREE.InstancedMesh(g, m, a.length);
    a.forEach(([x, z, c, b, h], i) => o.setMatrixAt(i, M.compose(p.set(x, 0, z), q.setFromAxisAngle(Y, b), s.set(c, h, c))));
    o.frustumCulled = false;
    G.add(o);
  };
  for (let i = 0; i < 3; i++) {
    if (copies[i].length) {
      inst(kinds[i].sleeve, mat.sleeve, copies[i]);
      inst(kinds[i].cap, mat.cap, copies[i]);
    }
    if (copies[i + 3].length) inst(low[i], mat.black, copies[i + 3]);
  }
  return G;
}

// sky: the dark of the workshop (0) -> the evening sky (1)
export function buildSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float uM,uL,uLight;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
      void main(){ vec3 v=normalize(d); float y=v.y;
       vec3 c=mix(vec3(.23,.115,.145),vec3(.058,.062,.20),smoothstep(-.02,.24,y)); c=mix(c,vec3(.010,.016,.072),smoothstep(.16,.75,y));
       c+=vec3(.34,.13,.045)*exp(-abs(y)*13.);
       vec2 p=v.xz/(abs(y)+.16)*1.15+vec2(uL*.012,uL*.004); float b=smoothstep(.36,.66,fb(p)), b2=smoothstep(.40,.95,fb(p*1.02+vec2(.10,.06)));
       vec3 bc=mix(vec3(.016,.018,.062),vec3(.34,.17,.25),b2*exp(-max(y,0.)*3.4)); c=mix(c,bc,b*.85*smoothstep(-.01,.045,y));
              vec3 u=mix(vec3(.030,.017,.010),vec3(.008,.005,.004),smoothstep(-.1,.5,y));
       gl_FragColor=vec4(mix(u,c,uM),1.); }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(330, 40, 24), m);
  o.frustumCulled = false;
  o.renderOrder = -10;
  return o;
}
