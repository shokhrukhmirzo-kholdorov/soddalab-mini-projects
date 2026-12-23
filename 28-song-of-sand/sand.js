// Sand relief: every angle behind the needle is the spectrum of the sound played at that second. Bands run along the radius: bass outside, high notes inside
import * as THREE from 'three';
import { pattern, ease, lerp, mulberry32 } from '../shared/utils.js';
import { reliefAt, bandAt, levelAt } from './state.js';
import { STATE_K, NEEDLE_A } from './record.js';
import { n2, SLAB } from './scenery.js';

const PI2 = Math.PI * 2, HEIGHT = [.44, .42, .37, .33, .29, .25, .22, .19], RC = [2.56, 2.42, 2.28, 2.13, 1.99, 1.85, 1.72, 1.59], S2 = 1 / (.185 * .185);
const mod = (a) => ((a % PI2) + PI2) % PI2;

export function buildSand(Q) {
  const na = Q.low ? 210 : 340, R = []; for (let r = 0; r < 1.3; r += .13) R.push(r); const q1 = Q.low ? .062 : .042; for (let r = 1.3; r < 2.95; r += q1) R.push(r); for (const r of [2.95, 2.99, 3.04, 3.1, 3.2, 3.35, 3.55, 3.8, 4.1, 4.45, 4.8, 5.15, 5.5]) R.push(r);
  const nr = R.length, N = na * nr, Y = new Float32Array(N).fill(-.02), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), ix = [], C = [], S = [];
  for (let i = 0; i < na; i++) { C[i] = Math.cos(i / na * PI2); S[i] = Math.sin(i / na * PI2); for (let j = 0; j < nr; j++) { const k = i * nr + j; pos[k * 3] = C[i] * R[j]; pos[k * 3 + 2] = S[i] * R[j]; uv[k * 2 + 1] = R[j]; } }
  for (let i = 0; i < na; i++) for (let j = 0; j < nr - 1; j++) { const a = i * nr + j, b = ((i + 1) % na) * nr + j; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
  const U = { uAy: { value: 0 }, uQ1: { value: new THREE.Color(.33, .032, .040) }, uQ2: { value: new THREE.Color(.62, .105, .050) }, uQ3: { value: new THREE.Color(1, .42, .16) } };
  const mat = pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .88 }), 'q74sand', `
    float ca=cos(uAy), sa=sin(uAy); vec3 p=vec3(ca*vP.x+sa*vP.z,vP.y,-sa*vP.x+ca*vP.z); float D=length(cameraPosition-vP), yq=smoothstep(7.5,1.4,D);
    vec3 i1=floor(p*190.), i2=floor(p*83.); float d1=h13(i1), d2=h13(i2), d3=n3(p*24.); float q=vQ.x+.010*(d3-.5);
    if(vQ.y<2.93){ if(q<.002) discard; if(q<.030&&d1>q/.030*.9+.04) discard; }
    float inside=smoothstep(2.6,1.5,vQ.y)*.6, slope=smoothstep(.10,.42,vP.y);
    vec3 c=mix(uQ1,uQ2,clamp(inside+slope*.55+(n3(p*3.1)-.5)*.5,0.,1.)); c*=mix(.94,.52+.96*d1,yq); c*=.86+.28*d2; c=mix(c,uQ3*.62,step(.975,d1)*yq*.6);
    float wave=sin(atan(p.z,p.x)*vQ.y*46.+n3(p*5.)*5.); slH=(d1*.0026+d3*.011)*yq+wave*.0012*yq; diffuseColor.rgb=c;
    vec3 V=normalize(cameraPosition-vP), yn=normalize(vec3(h13(i1+3.7),h13(i1+8.1),h13(i1+1.9))-.5); float ya=pow(max(dot(reflect(-V,yn),normalize(vec3(0.,.3,-1.))),0.),26.);
    totalEmissiveRadiance+=uQ3*ya*step(.86,d2)*yq*1.5;`, { uniforms: U, head: 'uniform float uAy; uniform vec3 uQ1,uQ2,uQ3;' });
  const M = new THREE.Mesh(g, mat); M.castShadow = M.receiveShadow = true; M.frustumCulled = false;

  const heights = new Float32Array(8), hz = new Float32Array(8); let H = null, dg = 0, qm = 0, lv = 0; const dA = { x: 0, z: 0, k: 0 }, dB = { x: 0, z: 0, k: 0 };
  const heightsAt = (a) => {                                                   // heights of the 8 bands at one angle
    const b = mod(a - NEEDLE_A), back = b / STATE_K, w = ease(.16, .62, b) * ease(6.2, 5.7, b), p = H.playedAt(back); if (qm * w < 1e-3) { heights.fill(0); return; }
    for (let c = 0; c < 8; c++) heights[c] = p < 0 ? 0 : HEIGHT[c] * w * qm * reliefAt(H.albumName, p, c) * (.40 + .62 * hz[c] + .22 * lv);
  };
  const heightAt = (a, r) => {                                                  // after heightsAt(a): the height at this radius
    let y = 0; const il = .15 * Math.sin(a * 5 + 1.3) + .07 * Math.sin(a * 11 + H.playedAt(0) * .1);
    if (r > 1.05 && r < 3.02) { for (let c = 0; c < 8; c++) if (heights[c] > 0) { const d = r - RC[c] - il; y += heights[c] * Math.exp(-d * d * S2); } y = y * y / (y + .07) / (1 + .5 * y) * ease(1.12, 1.45, r) * ease(2.93, 2.74, r); }
    if (H.X.trail > 0 && y > 0) { const b = mod(yo.aB - a), k = b < yo.uz ? b / yo.uz : -1; if (k >= 0) { const d = r - lerp(yo.rB, yo.rN, k); y *= 1 - H.X.trail * Math.min(1, 1.25 * Math.exp(-d * d * 26)); } }      // the sand above the bright groove is pushed to both sides
    const x = Math.cos(a) * r, z = Math.sin(a) * r; for (const o of [dA, dB]) if (o.k > 0) { const d2 = ((x - o.x) ** 2 + (z - o.z) ** 2); if (d2 < 1.4) y += o.k * Math.exp(-d2 / .085) * .11 + o.k * .10 * Math.exp(-d2 / .30) * ease(3.0, 2.82, r); }
    if (dg > 0) { const t = .5 + .5 * Math.sin(x * 2.3 + z * .9 + 2.2 * n2(x * .7 + 4, z * .7)), k = n2(x * .75 + 2, z * .95 + 5), den = (.10 + .30 * t * t * k + .16 * k) * (.75 + .5 * lv);
      const ch = Math.abs(mod(a - NEEDLE_A + .5) - .5), ig = 1 - .85 * ease(.62, .25, ch) * ease(1.3, 1.7, r); if (r < 2.9) y += den * dg * ig; else { const t2 = ease(2.9, 3.12, r), e = lerp(-.5, den * ig - .02 - (r - 3) * .11, dg); return lerp(y + den * dg * ig * (1 - t2), e, t2); } }
    else if (r > 2.96) return -.7; return y - .02;
  };
  const heightOf = (a, r) => { heightsAt(a); return heightAt(a, r); };
  let preparing = false;
  const yo = { aB: 0, uz: 1, rB: 2, rN: 2 };
  function update(h, s, placeA, placeB, trail) {
    Object.assign(yo, trail);
    H = h; dg = ease(0, 1, h.X.ring); qm = h.X.sand; lv = h.isPlaying ? levelAt(h.albumName, h.p) : 0; for (let c = 0; c < 8; c++) hz[c] = h.isPlaying ? bandAt(h.albumName, h.p, c) : 0; U.uAy.value = h.playedAt(0) !== undefined ? s.clockQ * STATE_K : 0;
    dA.x = placeA.x; dA.z = placeA.z; dA.k = ease(0, .5, h.X.a); dB.x = placeB.x; dB.z = placeB.z; dB.k = ease(0, .5, h.X.b);
    const e = s.live && preparing ? 1 - Math.exp(-h.dt * 9) : 1; preparing = true;                                   // in live mode the sand never jumps
    for (let i = 0; i < na; i++) { const a = i / na * PI2; heightsAt(a); for (let j = 0; j < nr; j++) { const k = i * nr + j; Y[k] += (heightAt(a, R[j]) - Y[k]) * e; } }
    for (let i = 0; i < na; i++) { const i0 = ((i + na - 1) % na) * nr, i1 = ((i + 1) % na) * nr; for (let j = 0; j < nr; j++) {
      const k = i * nr + j, r = Math.max(R[j], .05), da = (Y[i1 + j] - Y[i0 + j]) / (2 * PI2 / na * r), j0 = Math.max(0, j - 1), j1 = Math.min(nr - 1, j + 1), dr = (Y[i * nr + j1] - Y[i * nr + j0]) / (R[j1] - R[j0]);
      const nx = -dr * C[i] + da * S[i], nz = -dr * S[i] - da * C[i], l = 1 / Math.hypot(nx, 1, nz); nor[k * 3] = nx * l; nor[k * 3 + 1] = l; nor[k * 3 + 2] = nz * l; pos[k * 3 + 1] = Y[k]; uv[k * 2] = Y[k]; } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.uv.needsUpdate = true;
  }
  const gauge = (a, r) => { const u = mod(a) / PI2 * na, i = Math.floor(u) % na, f = u - Math.floor(u); let j = 0; while (j < nr - 2 && R[j + 1] < r) j++; const w = Math.min(1, Math.max(0, (r - R[j]) / (R[j + 1] - R[j]))), i2 = ((i + 1) % na) * nr; return lerp(lerp(Y[i * nr + j], Y[i * nr + j + 1], w), lerp(Y[i2 + j], Y[i2 + j + 1], w), f); };
  return Object.assign(M, { U, update, gauge, heightOf });
}

// ---------- flying grains and points of light ----------
export function buildGrains(Q, total) {
  const n = Q.amount(2600), nu = Q.amount(150), N = n + nu * 2, T = mulberry32(5), D = [], pos = new Float32Array(N * 3), color = new Float32Array(N * 4), g = new THREE.BufferGeometry();
  for (let i = 0; i < N; i++) D.push({ a: T() * PI2, r: 1.45 + 1.4 * Math.sqrt(T()), k: 6 + Math.floor(T() * 16), f: T(), b: T(), s: .5 + T(), c: T(), w: T() * PI2 });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.BufferAttribute(color, 4)); const U = { uPx: { value: 1 }, uQ: { value: new THREE.Color() }, uO: { value: new THREE.Color() } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 aR; uniform float uPx; varying vec4 vR; void main(){ vR=aR; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=clamp(aR.w*uPx*.0085/-q.z,1.,7.); if(aR.x<=0.) gl_Position=vec4(2.,2.,2.,1.); }',
    fragmentShader: 'uniform vec3 uQ,uO; varying vec4 vR; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(mix(uQ,uO,vR.y)*(1.+vR.z),vR.x*smoothstep(.5,.25,d)); }' });
  const P = new THREE.Points(g, m); P.frustumCulled = false; P.renderOrder = 4;
  P.update = (h, s, sand, jA, jB) => {
    U.uPx.value = s.px; const l = h.isPlaying ? levelAt(h.albumName, h.p) : 0, qm = Math.min(1.1, h.X.sand);
    for (let i = 0; i < n; i++) {                                          // they bounce off the dunes with the beat
      const d = D[i], u = (s.clock * d.k / total + d.f) % 1, a = d.a + s.clockQ * STATE_K + u * .10, y0 = sand.gauge(a, d.r), isSet = y0 > .012 ? 1 : 0, bounce = 4 * u * (1 - u) * d.b * d.b * (.07 + .42 * y0 + .30 * l) * qm;
      const r = d.r + .05 * u * Math.sin(d.w); pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = y0 + .006 + bounce; pos[i * 3 + 2] = Math.sin(a) * r; color[i * 4] = isSet * Math.min(1, u * 8) * Math.min(1, (1 - u) * 8) * Math.min(1, qm * 3); color[i * 4 + 1] = d.c * d.c; color[i * 4 + 2] = d.c > .9 ? 1.6 : 0; color[i * 4 + 3] = d.s;
    }
    [[jA, h.X.a], [jB, h.X.b]].forEach(([j, k], q) => {                    // thrown up when a pillar breaks through
      for (let i = 0; i < nu; i++) { const o = n + q * nu + i, d = D[o], u = Math.min(1, Math.max(0, (k - .04 - d.f * .5) / .42)), r = .07 + (.12 + .38 * d.b) * u, y = j.y + .02 + 4 * u * (1 - u) * (.10 + .34 * d.b * d.c) - u * .05; pos[o * 3] = j.x + Math.cos(d.w) * r; pos[o * 3 + 1] = Math.max(y, sand.gauge(Math.atan2(j.z, j.x), Math.hypot(j.x, j.z)) - r * .5); pos[o * 3 + 2] = j.z + Math.sin(d.w) * r; color[o * 4] = u > 0 && u < 1 ? Math.min(1, (1 - u) * 4) : 0; color[o * 4 + 1] = d.c; color[o * 4 + 2] = .6; color[o * 4 + 3] = d.s * 1.1; }
    });
    g.attributes.position.needsUpdate = g.attributes.aR.needsUpdate = true;
  };
  return Object.assign(P, { U });
}

// soft spots of light: the eye of a pillar, the needle tip, the light running on the ring
export function buildGlows(n) {
  const pos = new Float32Array(n * 3), q = new Float32Array(n * 4), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aQ', new THREE.BufferAttribute(q, 4));
  const U = { uPx: { value: 1 } }, m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 aQ; uniform float uPx; varying vec4 vQ; void main(){ vQ=aQ; vec4 p=modelViewMatrix*vec4(position,1.); p.z+=.06; gl_Position=projectionMatrix*p; gl_PointSize=min(aQ.x*uPx/-p.z,900.); if(aQ.y<.002) gl_Position=vec4(2.,2.,2.,1.); }',
    fragmentShader: 'varying vec4 vQ; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p); float k=exp(-d*d*7.)*.7+exp(-d*d*90.)*3.*vQ.z; k+=vQ.w*exp(-abs(p.y)*60.)*exp(-p.x*p.x*9.)*.8; gl_FragColor=vec4(vec3(1.,.42,.085)*k*vQ.y*smoothstep(1.,.75,d),1.); }' });
  const P = new THREE.Points(g, m); P.frustumCulled = false; P.renderOrder = 6;
  P.lay = (i, v, size, strength, oz = 1, timeline = 0) => { pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; q[i * 4] = size; q[i * 4 + 1] = strength; q[i * 4 + 2] = oz; q[i * 4 + 3] = timeline; };
  P.finish = (px) => { U.uPx.value = px; g.attributes.position.needsUpdate = g.attributes.aQ.needsUpdate = true; }; return P;
}
export { SLAB };
