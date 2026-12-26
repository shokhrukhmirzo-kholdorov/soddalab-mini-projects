// Golden sparks: twinkles, drips, splashes, the swirl behind the star; and the big felt star
import * as THREE from 'three';
import { mulberry32, glow } from './utils.js';
import { buildBeam, buildRays, beamPoint } from './beams.js';
import { feltMaterial, fuzz, stitches, stitchPath, starGeometry, starRadius, starDepth } from './felt.js';

const GOLDS = [0xffb640, 0xffd98a, 0xff9c2e].map((c) => new THREE.Color(c));
// shared particle system: the placing code runs in the vertex shader; q is a random vec4, each point is a small star or a round dot
function points(n, seed, code, uniforms = {}, fill) {
  const r = mulberry32(seed), g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), q = new Float32Array(n * 4), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { q.set([r(), r(), r(), r()], i * 4); fill?.(i, p, r, q); const k = GOLDS[Math.floor(r() * 3)]; c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 4)); g.setAttribute('tint', new THREE.BufferAttribute(c, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 }, uK: { value: 1 }, uT: { value: 0 }, uP: { value: 800 }, ...uniforms },
    vertexShader: `attribute vec4 q; attribute vec3 tint; varying vec3 vC; varying float vY; uniform float uA,uK,uT,uP; ${Object.entries(uniforms).map(([k, v]) => `uniform ${v.value.isVector3 ? 'vec3' : v.value.isVector4 ? 'vec4' : 'float'} ${k};`).join('')}
      void main(){ vec3 p=position; float o=.04, a=1.; ${code} vC=tint*a*uK; vY=step(.8,q.w); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float sz=o*(1.+vY*1.2)*uP/max(-mv.z,.1); gl_PointSize=max(sz,1.5); vC*=min(1.,sz/1.5); if(a*uK<.002) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec3 vC; varying float vY; void main(){ vec2 u=gl_PointCoord*2.-1.; float r=length(u); float d=exp(-r*r*7.)*1.6; float x=max(0.,1.-r)*(.045/(abs(u.x)+.045)*.045/(abs(u.y)+.045)*9.+exp(-r*r*16.)); float k=mix(d*(1.-r),x,vY); if(r>1.) discard; gl_FragColor=vec4(vC*k*1.7,1.); }` });
  const P = new THREE.Points(g, m); P.frustumCulled = false; P.renderOrder = 5; P.u = m.uniforms; return P;
}

export function buildSparks({ Q, total, SEA, HOOK_X, HOOK_Z }) {
  const G = new THREE.Group(), T = [];
  const twinkle = points(Q.amount(230), 3, `float n=floor(2.+q.y*7.); p.y+=.12*sin(uA*2.+q.x*6.28); a=pow(.5+.5*sin(uA*n+q.z*40.),2.)*(.5+q.w); o=.022+.04*q.y*q.y*q.y;`, {}, (i, p, r) => { const z = 4 - r() ** 1.4 * 20, e = 3.5 + (6 - z) * .6; p.set([(r() * 2 - 1) * e, SEA + .15 + r() * r() * 2.4, z], i * 3); }); G.add(twinkle); T.push(twinkle);
  // splashes: time, power
  const SPLASHES = [[3.45, 1, 1], [10.05, .75, 1], [11.0, 1.35, 1.2], [17.1, .3, .5]], count = Q.amount(520);
  for (const [t0, k, e] of SPLASHES) { const s = points(Math.round(count * Math.min(1, k)), 20 + t0 * 10, `float h=uT-uT0-q.x*.35; float L=.8+1.1*q.y; float f=h/L; float b=q.z*6.2831853; float v=(.35+q.w*q.w)*uE; p=vec3(cos(b)*v*1.7*h,(2.6+3.2*q.y)*uF*h-3.1*h*h,sin(b)*v*1.2*h); a=f>0.&&f<1.?(1.-f)*smoothstep(0.,.06,f)*1.6:0.; a*=1.-smoothstep(17.5,17.95,uT); o=.05+.06*q.x;`, { uT0: { value: t0 }, uE: { value: e }, uF: { value: Math.sqrt(k) } }); s.position.set(HOOK_X, SEA, HOOK_Z); G.add(s); T.push(s); }
  // the light ribbon that curls down from the star, and the fine dust around it
  const uS = { value: new THREE.Vector3() }, beam = buildBeam(uS), at = new THREE.Vector3(); G.add(beam);
  const swirl = points(Q.amount(900), 41, `p+=uS; p.y+=.04*sin(uA*5.+q.z*30.); a=smoothstep(q.x-.02,q.x+.08,uK*1.1)*(1.-q.x*.7)*(.35+.65*pow(.5+.5*sin(uA*floor(6.+q.y*12.)+q.z*90.),2.)); o=mix(.02,.03+.05*q.y,step(.8,q.w));`, { uS }, (i, p, r, q) => { beamPoint(q[i * 4], at); const k = .1 + .5 * r() ** 3, b = r() * 6.28, c = r() * 2 - 1; p.set([at.x + Math.cos(b) * k, at.y + Math.abs(c) * k * .8, at.z + Math.sin(b) * k], i * 3); }); G.add(swirl); T.push(swirl);
  // light particles that fly out of the star
  const burst = points(Q.amount(170), 51, `float u=fract(q.x+uA/6.2831853*5.); float b=q.y*6.2831853, z=q.z*2.-1.; vec3 d=vec3(cos(b)*sqrt(1.-z*z*.5),sin(b)*sqrt(1.-z*z*.5),z*.7); p=uS+d*(1.+u*(.7+1.6*q.w)); p.y-=u*u*.5; a=smoothstep(0.,.12,u)*(1.-u)*1.3; o=.024+.03*q.z;`, { uS }); G.add(burst); T.push(burst);
  // sparks where the visitor clicks
  const taps = Array.from({ length: 4 }, (_, i) => { const s = points(70, 60 + i, `float f=uT/(.6+q.x*.9); float b=q.y*6.2831853; p=vec3(cos(b),sin(b),q.z-.5)*(.2+1.1*q.w)*(1.-exp(-uT*2.6)); p.y-=uT*uT*.5; a=f<1.?(1.-f)*1.5:0.; o=.06+.05*q.z;`); s.visible = false; G.add(s); return s; });
  return { group: G, uS, update(s, { twinkle: a, swirl: b, burst: c }) {
    const P = s.px;
    for (const x of T) { x.u.uA.value = s.clock / total * Math.PI * 2; x.u.uT.value = s.t; x.u.uP.value = P; } twinkle.u.uK.value = a; swirl.u.uK.value = b; burst.u.uK.value = c; swirl.visible = beam.visible = b > .003; beam.u.uK.value = b; beam.u.uA.value = swirl.u.uA.value; burst.visible = c > .003;
    taps.forEach((x, i) => { const h = s.clicks[s.clicks.length - 1 - i]; x.visible = !!h && h.age < 1.6; if (x.visible) { x.u.uT.value = h.age; x.u.uP.value = P; h.spot ??= clickSpot(h, s.camera); x.position.copy(h.spot); } });
  } };
}
const clickSpot = (h, cam) => new THREE.Vector3(h.x, h.y, .5).unproject(cam).sub(cam.position).normalize().multiplyScalar(8.6).add(cam.position);

// golden drops that fall from under a panel
export const buildDrips = (width, n, seed, drop = 1.1) => points(n, seed, `float lane=floor(q.x*18.), d=fract(q.x*18.); float rate=floor(3.+fract(lane*.37)*4.); float u=fract(fract(lane*.618)+d*.32+uA/6.2831853*rate); p=vec3(((lane+.5)/18.-.5)*${width.toFixed(2)},-u*${drop.toFixed(2)}*(.6+.6*fract(lane*.77)),.06*sin(lane*7.)); a=smoothstep(0.,.08,u)*(1.-u)*(.5+q.y); o=.035+.05*q.z*q.z;`);

// ---------- the big felt star ----------
export function buildStar({ Q, text }) {
  const G = new THREE.Group(), R = 1.42, thick = .46, g = starGeometry(R, thick, 220, 26);
  const m = feltMaterial(0xff9a14, { name: 'plain', lit: .3, sheenTint: 0xffe6a8 }), b = new THREE.Mesh(g, m); b.castShadow = true; G.add(b);
  const lines = text.length, onText = (x, y) => Math.abs(y - .05) < .22 * lines && Math.abs(x) < .8, t1 = new THREE.Color(0xff9816), t2 = new THREE.Color(0xffc552);
  const f = fuzz(g, Q.amount(33000), { len: .046, width: .0062, seed: 15, lit: .55, tint: (p, n, o) => { if (p.z > .1 && onText(p.x, p.y)) return false; o.copy(t1).lerp(t2, .5 + .5 * Math.sin(p.x * 5 + p.y * 7)); } }); G.add(f);
  const L = [], N = []; for (let i = 0; i <= 240; i++) { const a = i / 240 * Math.PI * 2, k = .845, r = starRadius(a) * R * k; L.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, thick * starDepth(k) + .005)); N.push(new THREE.Vector3(Math.cos(a) * .55, Math.sin(a) * .55, .8)); }
  const c = stitches(stitchPath(L, N, .165), { len: .115, r: .019, tint: 0xfff3cf, lit: .7 }); G.add(c);
  // the text lies on a grid that follows the surface
  const cv = document.createElement('canvas'), K = Q.text ?? 1; cv.width = 1024 * K; cv.height = 512 * K; const x = cv.getContext('2d'); x.scale(K, K); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = x.strokeStyle = '#0a1450'; x.lineJoin = 'round'; x.lineWidth = 9;
  text.forEach((s, i) => { let o = lines > 1 ? 212 : 250; x.font = `bold ${o}px "Trebuchet MS","Segoe UI",sans-serif`; const w = x.measureText(s).width; if (w > 960) { o *= 960 / w; x.font = `bold ${o}px "Trebuchet MS","Segoe UI",sans-serif`; } const y = 256 + (i - (lines - 1) / 2) * 218; x.strokeText(s, 512, y); x.fillText(s, 512, y); });
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const pg = new THREE.PlaneGeometry(1.56, .78, 40, 20), P = pg.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getY(i) + .05, P.getX(i)), r = Math.hypot(P.getX(i), P.getY(i) + .05) / (starRadius(a) * R); P.setY(i, P.getY(i) + .05); P.setZ(i, thick * starDepth(Math.min(r, .97)) + .02); }
  const label = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false })); label.renderOrder = 6; G.add(label);
  const h1 = glow(0xff9626, 5.4, .6), h2 = glow(0xffd07a, 3.8, .55); h1.position.z = h2.position.z = -.7; h1.renderOrder = h2.renderOrder = 2; G.add(h1, h2);
  const h3 = buildRays(8.6); h3.position.z = -.75; G.add(h3);
  return { group: G, h1, h2, h3, R, textMat: label.material, lits: [m.userData.u.uLit, f.material.userData.u.uLit] };
}
