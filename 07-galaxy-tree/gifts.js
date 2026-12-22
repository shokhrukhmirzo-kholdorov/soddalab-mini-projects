// Star, planet ornaments, gifts and golden orbits
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, ease, lerp } from './utils.js';
import { U, PI2, VEIL, morphJs } from './morph.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), Qr = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), E = new THREE.Euler();

export function buildStar() {
  const g = new THREE.Group(), P = [], t = (a, b, c) => P.push(...a, ...b, ...c), tip = [];
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .25 : .62; tip.push([Math.cos(a) * r, Math.sin(a) * r, 0]); }
  for (let i = 0; i < 10; i++) { const a = tip[i], b = tip[(i + 1) % 10]; t([0, 0, .21], a, b); t([0, 0, -.21], b, a); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffdc92, metalness: .9, roughness: .24, emissive: 0xffb23c, emissiveIntensity: .3, envMapIntensity: 2.2, flatShading: true });
  const body = new THREE.Mesh(geo, mat); g.add(body);
  const nm = new THREE.ShaderMaterial({ uniforms: { uF: U.uF, k: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 p; void main(){ p=uv*2.-1.; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); c.xy+=position.xy*length(modelMatrix[0].xyz); c.z-=.35; gl_Position=projectionMatrix*c; }',
    fragmentShader: `varying vec2 p; uniform float uF,k; void main(){ float r=length(p), a=atan(p.y,p.x); vec2 b=abs(p);
      float q=exp(-b.x*150.)*exp(-b.y*4.2)+exp(-b.y*150.)*exp(-b.x*4.8); vec2 d=abs(vec2(p.x+p.y,p.x-p.y))*.7071; q+=.45*(exp(-d.x*170.)*exp(-d.y*9.)+exp(-d.y*170.)*exp(-d.x*9.));
      float glow=pow(.5+.5*sin(a*17.+6.28318*uF*2.),9.)*(.5+.5*sin(a*7.-6.28318*uF*3.));
      float h=exp(-r*9.)*.16+exp(-r*3.4)*.05+glow*exp(-r*5.)*.1; gl_FragColor=vec4((vec3(1.,.72,.34)*(q*1.1+h*1.5)+vec3(1.,.8,.45)*exp(-r*r*26.)*.55)*k*smoothstep(1.,.55,r),1.); }` });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), nm); glow.renderOrder = 6; glow.frustumCulled = false; g.add(glow);
  return { g, body, glow: nm.uniforms.k, mat };
}

// small shiny balls on the tree
export function buildPlanets({ Q }) {
  const r = mulberry32(12), n = 26, g = new THREE.Group(), jo = [];
  const mat = new THREE.MeshPhysicalMaterial({ metalness: .9, roughness: .2, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: 1.7 });
  const sh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, Q.lite ? 18 : 28, Q.lite ? 12 : 20), mat, n), tint = [0xffcf5a, 0x0d8a5e, 0xf4d488, 0x127a70, 0xffc548], cc = new THREE.Color();
  for (let i = 0; i < n; i++) { const v = .14 + .78 * Math.pow((i + .5) / n, .8), a = i * 2.4; jo.push({ v, a, o: (.035 + .05 * r()) * (.75 + .5 * v), dr: .8 + .35 * r(), b: r() * 6 }); sh.setColorAt(i, cc.set(tint[(r() * tint.length) | 0])); }
  sh.frustumCulled = false; g.add(sh);
  return { g, update() { const m = U.uM.value; sh.visible = m > .02; jo.forEach((j, i) => { morphJs(j.v, j.a, j.dr, Math.sin(j.b) * 1.5, V); sh.setMatrixAt(i, M.compose(V, Qr.identity(), S.setScalar(j.o * ease(.1, .9, m)))); }); sh.instanceMatrix.needsUpdate = true; } };
}

function gift(mats, k) {
  const g = new THREE.Group(), h = .8 + .12 * (k % 3), b = new THREE.Mesh(new RoundedBoxGeometry(1, h, 1, 3, .05), mats.box[k % mats.box.length]), q = new THREE.Mesh(new RoundedBoxGeometry(1.09, .2, 1.09, 3, .04), mats.box[k % mats.box.length]);
  q.position.y = h / 2 - .04; g.add(b, q);
  const t1 = new THREE.Mesh(new RoundedBoxGeometry(.19, h + .02, 1.03, 2, .01), mats.gilt), t2 = new THREE.Mesh(new RoundedBoxGeometry(1.03, h + .02, .19, 2, .01), mats.gilt), t3 = new THREE.Mesh(new RoundedBoxGeometry(.2, .225, 1.12, 2, .01), mats.gilt), t4 = new THREE.Mesh(new RoundedBoxGeometry(1.12, .225, .2, 2, .01), mats.gilt);
  t3.position.y = t4.position.y = q.position.y; g.add(t1, t2, t3, t4); const upper = q.position.y + .1;
  // bow: loops of folded ribbon
  for (let i = 0; i < 6; i++) { const f = i < 4 ? i * Math.PI / 2 + .5 : (i - 4) * Math.PI + 1.2, L = i < 4 ? 1 : .62, top = i < 4 ? 0 : .1, eg = new THREE.CatmullRomCurve3([[0, 0, 0], [.2, .2, 0], [.42, .3, 0], [.5, .17, 0], [.32, .05, 0], [.04, .02, 0]].map(([x, y]) => new THREE.Vector3(x * L, y * L + top, 0)));
    g.add(turn(new THREE.Mesh(band(eg, .17 * L, 20), mats.band), f, upper)); }
  for (let i = 0; i < 2; i++) { const eg = new THREE.CatmullRomCurve3([[0, .02, 0], [.22, .05, 0], [.45, .02, 0], [.57, -.05, 0], [.59, -.3, 0], [.64, -.46, 0]].map((p) => new THREE.Vector3(...p))); g.add(turn(new THREE.Mesh(band(eg, .13, 18), mats.band), i * 1.9 + .95, upper)); }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10), mats.gilt); knot.position.y = upper + .05; knot.scale.y = .8; g.add(knot); return g;
}
const turn = (m, f, y) => { m.rotation.y = f; m.position.y = y; return m; };
function band(eg, w, n) { const P = [], I = []; for (let i = 0; i <= n; i++) { const p = eg.getPoint(i / n), k = w * (.55 + .45 * Math.sin(Math.PI * Math.min(1, i / n * 1.3 + .08))) / 2; P.push(p.x, p.y, -k, p.x, p.y + .012, 0, p.x, p.y, k); } for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }

// orbit trail of golden sparks that fades behind the gift
function buildTrail(Q, bb, n) {
  const N = Q.lite ? 420 : 1100, r = mulberry32(60 + bb.length + n), A = new Float32Array(N * 4), g = new THREE.BufferGeometry(); for (let i = 0; i < N; i++) A.set([r() * PI2, r() + r() - 1, r() + r() - 1, r()], i * 4);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aA', new THREE.BufferAttribute(A, 4));
  const u = { uF: U.uF, uPx: U.uPx, uR: { value: 1 }, k: { value: 1 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aA; uniform float uF,uPx,uR,k; varying vec3 c; float iz(float b){ return mod((b+6.28318*uF*${n}.-aA.x)*${n}.,6.28318); }
    void main(){ float d=9.; ${bb.map((b) => "d=min(d,iz(" + b.toFixed(2) + "));").join(' ')} float w=aA.w, e=.012+.03*d; vec3 p=vec3(cos(aA.x)*(uR+aA.y*e),aA.z*e,sin(aA.x)*(uR+aA.y*e));
      vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; float t=.5+.5*sin(6.28318*(uF*floor(6.+w*20.)+w*31.)), y=step(.96,w);
      c=mix(vec3(1.,.5,.14),vec3(1.,.8,.45),w)*k*(.05+1.5*exp(-d*1.15))*(.25+.9*w*w*t+y*2.2*t); float z=(.012+.014*w*w+.05*y)*uPx/-q.z, l=min(1.,z/1.4); c*=l*l; gl_PointSize=max(1.4,z); }`,
    fragmentShader: 'varying vec3 c; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=1.-dot(p,p); if(r<0.) discard; gl_FragColor=vec4(c*r*r*r*1.8,1.); }' }));
  m.frustumCulled = false; m.renderOrder = 5; return { m, u };
}
// speed trail: green and gold streaks from A to B
function streak() {
  const u = { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uW: { value: .5 }, uK: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 8, 1), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform vec3 uA,uB; uniform float uW; varying vec2 q; void main(){ q=uv; vec4 a=viewMatrix*vec4(uA,1.), b=viewMatrix*vec4(uB,1.); vec3 n=normalize(cross(b.xyz-a.xyz+vec3(0.,0.,1e-4),a.xyz)); vec3 p=mix(a.xyz,b.xyz,uv.x)+n*(uv.y-.5)*uW; gl_Position=projectionMatrix*vec4(p,1.); }',
    fragmentShader: 'varying vec2 q; uniform float uK; float h(float x){ return fract(sin(x*91.7)*4375.5); } void main(){ float y=q.y*22., i=floor(y), a=h(i), b=h(i+40.), e=1.-abs(fract(y)*2.-1.); float s=pow(max(0.,1.-q.x/(.25+.75*b)),1.6)*smoothstep(0.,.06,q.x)*e*smoothstep(0.,.18,q.y)*smoothstep(1.,.82,q.y); gl_FragColor=vec4(mix(vec3(.05,.75,.42),vec3(1.,.66,.24),step(.5,a))*s*(.25+1.3*a*a)*uK,1.); }' }));
  m.frustumCulled = false; m.renderOrder = 6; return { m, u };
}

// gift with motion blur: half-transparent copies stretched along the direction of travel
function blurredGift(mats, k, n) {
  const base = gift(mats, k), g = new THREE.Group(), parts = new Map(); base.updateMatrixWorld(true);
  base.traverse((o) => { if (!o.isMesh) return; const t = o.material === mats.box[k] ? 'q' : 't', ge = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); ge.deleteAttribute('uv'); (parts.get(t) || parts.set(t, []).get(t)).push(ge); });
  // faces of the ribbon inside the box are removed, or they would show in the transparent copies
  const inner = parts.get('q').map((ge) => { ge.computeBoundingBox(); return ge.boundingBox.clone().expandByScalar(-.004); });
  parts.set('t', parts.get('t').map((ge) => { const p = ge.attributes.position, nr = ge.attributes.normal, P = [], N = []; for (let i = 0; i < p.count; i += 3) { V.set(0, 0, 0); for (let j = 0; j < 3; j++) V.add(S.fromBufferAttribute(p, i + j)); V.divideScalar(3); if (inner.some((b) => b.containsPoint(V))) continue; P.push(...p.array.slice(i * 3, i * 3 + 9)); N.push(...nr.array.slice(i * 3, i * 3 + 9)); }
    const y = new THREE.BufferGeometry(); y.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); y.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return y; }));
  // in every copy the box is drawn before the ribbon, so gold at the back does not cover green in front
  const L = ['q', 't'].flatMap((t) => parts.get(t).map((ge) => { const c = new THREE.Color(t === 'q' ? 0x01653a : 0xf2b63c), n2 = ge.attributes.position.count, a = new Float32Array(n2 * 3); for (let i = 0; i < n2; i++) c.toArray(a, i * 3); ge.setAttribute('color', new THREE.BufferAttribute(a, 3)); return ge; }));
  const x = new THREE.InstancedMesh(mergeGeometries(L), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .1, roughness: .6, envMapIntensity: .5, transparent: true, depthWrite: false }), n); x.frustumCulled = false; x.renderOrder = 8; g.add(x);
  return { g, place(p, q, o, uz, vis) { g.visible = vis > .01; if (!g.visible) return; x.material.opacity = (n > 12 ? .15 : .24) * vis; for (let i = 0; i < n; i++) x.setMatrixAt(i, M.compose(V.set(p.x, p.y, p.z - uz * (1 - i / n)), q, S.setScalar(o))); x.instanceMatrix.needsUpdate = true; } };
}

export function buildGifts({ Q, times: B }) {
  const box = [0x015c36, 0x02664a, 0x046a38].map((c) => new THREE.MeshPhysicalMaterial({ color: c, metalness: .15, roughness: .44, clearcoat: .25, clearcoatRoughness: .25, envMapIntensity: .55, emissive: c, emissiveIntensity: .12 }));
  const gilt = new THREE.MeshStandardMaterial({ color: 0xffd45e, metalness: .72, roughness: .27, envMapIntensity: 1.7, emissive: 0xc8900f, emissiveIntensity: .3 }), tas = gilt.clone(); tas.side = THREE.DoubleSide;
  for (const x of [...box, gilt, tas]) { x.transparent = true; // sorted together with the dust
    x.onBeforeCompile = (s) => { s.uniforms.uForm = U.uForm; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + VEIL).replace('#include <opaque_fragment>', 'if(vViewPosition.z>uForm.z) diffuseColor.a*=veil(vec4(-vViewPosition,1.)); if(diffuseColor.a<.01) discard;\n#include <opaque_fragment>'); }; } // not visible through the fields
  const mats = { box, gilt, band: tas }, g = new THREE.Group(), jo = [];
  const joy = [[0, .3, .34], [0, 3.6, .3], [1, .5, .4], [1, 2.9, .34], [2, 3.95, .52], [1, 4.9, .36], [2, 1.7, .4], [2, 6, .36]];
  // [y and r on the tree, y and r on the disk, tilt, direction, tilt around x]
  const orb = [[1.45, 1.2, .35, 1.75, .3, 1, .12], [-1.6, 1.72, -.02, 2.95, -.12, 1, .04], [-1.3, 1.6, .1, 3.7, .2, 1, .03]].map(([y, r, y2, r2, lean, n, ox], k) => {
    const o = new THREE.Group(), z = buildTrail(Q, joy.filter((j) => j[0] === k).map((j) => j[1]), n); o.add(z.m); g.add(o); return { o, z, y, r, y2, r2, lean, n, ox }; });
  joy.forEach(([ob, b, o], k) => { const s = gift(mats, k), c = streak(); g.add(s, c.m); jo.push({ s, c, ob: orb[ob], b, o, k, x: k % 2 ? 1 : -1, y: [1.5, -1.7, -.2, 2.5, -2.6, .9, 2, -1][k] }); });
  // two large gifts fly past us at the strike: [x, y, size, arrival time, turn]
  const blur = [[-1.2, -1.5, .95, 8.5, .5], [1.12, 1.62, .66, 9.75, 2], [-1.1, 1.75, .62, 10.45, 1]].map((d, i) => { const x = blurredGift(mats, i % 3, Q.lite ? 12 : 30); g.add(x.g); return { x, d }; });
  const T1 = 1.05, T2 = .95;
  // the strike: flies past the edge of the screen twice, then returns to its orbit from far away
  function path(j, t, cam, X, h, out) {
    const c1 = B + .12 + (j.k % 4) * .16, u = (t - c1) / T1, d1 = B + 1.3 + j.k * .22, u1 = (t - d1) / T2, d2 = d1 + T2, u2 = (t - d2) / (2.5 - j.k * .05), z1 = cam.position.z + 1.6, x = j.x * X;
    out.copy(h); if (u <= 0) return 0;
    if (u < 1) { const e = u * u * u, y = ease(0, .55, u); out.set(lerp(h.x, x, y), lerp(h.y, cam.position.y + j.y * .7, y), lerp(h.z, z1, e)); return 1; }
    if (u1 < 0) { out.z = 60; return 0; }
    if (u1 < 1) { const e = u1 * u1; out.set(x * lerp(1.5, 1.05, u1), cam.position.y - j.y * lerp(1.1, .75, u1), lerp(-42, z1, e)); return 1; }
    if (u2 < 1) { const e = 1 - Math.pow(1 - Math.max(0, u2), 2.6); W.set(x * 4, j.y * 3.4, -46); out.lerpVectors(W, h, e); out.x += x * .9 * Math.sin(Math.PI * e); return .8 * (1 - e); }
    return 0;
  }
  const H = new THREE.Vector3(), V2 = new THREE.Vector3();
  return { g, update(s, group, cam, wide = 0) {
    const m = U.uM.value, { t } = s;
    for (const q of orb) { q.o.position.copy(group.position).addScaledVector(V.set(0, 1, 0).applyQuaternion(group.quaternion), lerp(q.y2, q.y, m)); q.o.quaternion.copy(group.quaternion).multiply(Qr.setFromEuler(E.set(lerp(q.lean * .6, q.ox, m), 0, q.lean * lerp(1, .5, m)))); q.R = lerp(q.r2, q.r * lerp(1, U.uWide.value, .9), m); q.z.u.uR.value = q.R * (1 + U.uZ.value * .5); q.z.u.k.value = 1 - ease(B + .05, B + .6, t) * (1 - ease(B + 3.6, B + 5.4, t)); }
    for (const { x, d } of blur) { const gap = 6.6 - 8.5 * (t - d[3]), vis = ease(26, 15, gap) * ease(1.2, 2.6, gap); x.place(H.set(cam.position.x * .4 + d[0] * lerp(1, 1.9, wide), cam.position.y + d[1], cam.position.z - gap), Qr.setFromEuler(E.set(.35, d[4] + (t - d[3]) * .35, -.25 * Math.sign(d[0]))), d[2], 1.5, vis); }
    const X = lerp(1.32, 2.5, wide);
    for (const j of jo) {
      const a = j.b + PI2 * s.f * j.ob.n; H.set(Math.cos(a) * j.ob.R, .06 * s.wave(3, j.k), Math.sin(a) * j.ob.R).applyQuaternion(j.ob.o.quaternion).add(j.ob.o.position);
      const k = path(j, t, cam, X, H, V), o = j.o * lerp(.8, 1, m); j.s.visible = V.z < cam.position.z + 1.5;
      j.s.position.copy(V); const sorted = V.z > 0 ? 4.5 : 0; if (j.sorted !== sorted) { j.sorted = sorted; j.s.traverse((x) => { x.renderOrder = sorted; }); } j.s.scale.setScalar(o); j.s.rotation.set(.35 * s.wave(2, j.k) + .25, PI2 * s.f * (j.k % 2 ? 2 : -2) + j.k, .3 * s.wave(1, j.k * 2));
      j.c.m.visible = k > 0; if (k > 0) { path(j, t - .05, cam, X, H, V2); j.c.u.uA.value.copy(V); j.c.u.uB.value.lerpVectors(V, V2, 3.2); const L = V.distanceTo(V2); j.c.m.visible = V2.z < 30 && L < 8; j.c.u.uW.value = o * 1.25; j.c.u.uK.value = Math.min(1.3, L * 2.2) * k; }
    } } };
}
