// Stone tunnel: rough boulders, 2027 on the arch, a greeting board, icicles, two lanterns and a golden interior.
import * as THREE from 'three';
import { Kit, cylinder, turned, tube, extrude, scroll, cx, PORTAL, PX } from './kit.js';
import { A } from './materials.js';
import { groundH } from './ground.js';
import { text3d, roundedRect, frame } from './fields.js';
import { glowSprite, iceMaterial, hills } from './nature.js';
import { mulberry32, pattern, gold, NOISE } from './utils.js';

const R = 1.75, SP = 2.35, RO = 2.62;   // radius of the arch, height where it starts, outer radius of the stone ring
const stoneMat = (tint) => pattern(new THREE.MeshStandardMaterial({ color: tint, roughness: .92 }), 'p-boulder', 'float a=fb3(vP*1.3+7.), b=fb3(vP*7.), c=n3(vP*34.), y=abs(2.*fb3(vP*2.6+3.)-1.); diffuseColor.rgb*=(.3+1.05*a+.45*b)*(.55+.45*smoothstep(0.,.13,y)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.88,1.),smoothstep(.5,.9,vNo.y+(a-.5)*.5)); slH=b*.05+a*.03+c*.006+smoothstep(0.,.13,y)*.02; slR=.85+.25*b;');
// rough stone: broken edges, uneven faces
function boulder(w, h, d, r, wedge = 0) {
  const g = new THREE.BoxGeometry(w, h, d, Math.max(2, Math.round(w / .26)), Math.max(2, Math.round(h / .24)), 2), p = g.attributes.position, e = Math.min(.085, h * .2), K = new Map();
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], k = v.map((q) => q.toFixed(3)).join(); if (!K.has(k)) K.set(k, [r() - .5, r() - .5, r() - .5]); const s = K.get(k);
    const c = [w, h, d].map((q, j) => Math.max(-q / 2 + e, Math.min(q / 2 - e, v[j]))), f = v.map((q, j) => q - c[j]), m = Math.hypot(...f) || 1, o = c.map((q, j) => q + f[j] / m * e);
    const x = o[0] + s[0] * .05; p.setXYZ(i, x, (o[1] + s[1] * .05) * (1 + wedge * x), o[2] + s[2] * .11);
  }
  g.computeVertexNormals(); return g;
}
export async function tunnel({ lang }) {
  const G = new THREE.Group(), Y = new Kit(), r = mulberry32(77); G.position.set(PX, 0, PORTAL); G.rotation.y = Math.PI;   // local +z points towards us
  const T = [0x7d7f90, 0x9a96a0, 0x63677c].map(stoneMat), tm = () => T[Math.floor(r() * 3)], top = 7.7, width = 4.5;
  // wall: rows of boulders, filled up to the arch
  for (let y = -.5; y < top - .1;) {
    const h = Math.min(top - y, .48 + r() * .26), inside = y < SP ? RO : y - SP < RO ? Math.sqrt(RO * RO - (y - SP) ** 2) : 0;
    for (const b of [-1, 1]) for (let x = inside + (inside ? 0 : b * .12); x < width - .1;) { const w = Math.min(width - x + .1, .5 + r() * .65); Y.q(tm(), boulder(w - .03, h - .03, .8, r), [b * (x + w / 2), y + h / 2, -.08 + r() * .16]); x += w; }
    y += h;
  }
  Y.q(T[2], (() => { const s = new THREE.Shape(); s.moveTo(-width, -.5); s.lineTo(width, -.5); s.lineTo(width, top); s.lineTo(-width, top); s.lineTo(-width, -.5); const o = new THREE.Path(); o.moveTo(-R, -.5); o.lineTo(-R, SP); o.absarc(0, SP, R, Math.PI, 0, true); o.lineTo(R, -.5); o.lineTo(-R, -.5); s.holes.push(o); return extrude(s, .3); })(), [0, 0, -.24]);
  // wedge-shaped stones of the arch and two pillars
  const nV = 13, rm = (R + RO) / 2; for (let i = 0; i < nV; i++) { const a = (i + .5) / nV * Math.PI, u = i === 6, l = RO - R + (u ? .34 : (i % 2) * .12); Y.q(T[i % 2], boulder(l, rm * Math.PI / nV - .03, u ? 1.4 : 1.08 + r() * .14, r, 1 / rm), [Math.cos(a) * (R + l / 2), SP + Math.sin(a) * (R + l / 2), .18], [0, 0, a]); }
  for (const b of [-1, 1]) for (let i = 0, y = -.5; y < SP - .05; i++) { const h = Math.min(SP - y, .56), w = RO - R + (i % 2) * .2; Y.q(T[i % 2], boulder(w, h - .03, 1.12, r), [b * (R + w / 2), y + h / 2, .18]); y += h; }
  // buttresses, cornice, caps of snow
  for (const b of [-1, 1]) { for (let i = 0, y = -1.6; y < top + .2; i++) { const h = .7 + r() * .16, w = 1.2 + (i % 2) * .26 - Math.max(0, y) * .02; Y.q(tm(), boulder(w, h - .03, 1.5 - Math.max(0, y) * .05, r), [b * (width - .1), y + h / 2, .15]); y += h; } Y.q(A.snow, turned([[1.05, -.12], [1.0, .16], [.74, .46], [.36, .62], [0, .66]], 22), [b * (width - .1), top + .75, .15], [0, b, 0], [1, 1, .95]); }
  for (let x = -width + .5; x < width - .5;) { const w = Math.min(width - .5 - x, .8 + r() * .5); Y.q(tm(), boulder(w - .03, .42, 1.5, r), [x + w / 2, top + .12, .2]); x += w; }
  const sg = new THREE.PlaneGeometry(2, 2, 90, 12); { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), k = Math.max(0, 1 - Math.abs(v) ** 3), os = v < -.8 ? -.42 * hills(u * 9, 2, 3) : 0; p.setXYZ(i, u * (width - .3), k * (.5 + .55 * hills(u * 3, 5, 3)) + os, -v * .98); } sg.computeVertexNormals(); } Y.q(A.snow, sg, [0, top + .27, .2]);
  for (const b of [-1, 1]) for (const [x, z, k, h] of [[3.2, .9, 1.15, .62], [4.5, 1.2, 1.3, .9], [2.55, 1.0, .6, .34]]) { const s = new THREE.SphereGeometry(1, 22, 12, 0, 6.29, 0, Math.PI / 2), q = s.attributes.position; for (let j = 0; j < q.count; j++) { const m = .78 + .44 * hills(q.getX(j) * 1.7 + x * 3 * b, q.getZ(j) * 1.7 + z, 3); q.setXYZ(j, q.getX(j) * m, q.getY(j) * m, q.getZ(j) * m); } s.computeVertexNormals(); Y.q(A.snow, s, [b * x, -.3, z], [0, 0, 0], [k, h, k * .85]); }   // heaps at the foot
  // belt above the arch, and 2027
  const kr = 3.27, kh = .56, ka = 1.02, H = Math.PI / 2; { const s = new THREE.Shape(); s.absarc(0, 0, kr + kh, H - ka, H + ka, false); s.absarc(0, 0, kr - kh, H + ka, H - ka, true); Y.q(A.dark, extrude(s, .3, { curveSegments: 40, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), [0, SP, .52]); }
  for (const q of [kr - kh, kr + kh]) { const g = new THREE.TorusGeometry(q, .05, 8, 60, ka * 2); g.rotateZ(H - ka); Y.q(A.gold, g, [0, SP, .7]); }
  for (const b of [-1, 1]) { const a = H - b * ka; Y.q(A.gold, cylinder(.05, kh * 2, 8), [Math.cos(a) * kr, SP + Math.sin(a) * kr, .7], [0, 0, a - H]); const c = H - b * ka * .76; Y.q(A.gold, scroll(.62, .4, .028), [Math.cos(c) * kr, SP + Math.sin(c) * kr, .74], [0, 0, c - H + (b < 0 ? Math.PI : 0)]); }
  Y.q(A.snow, (() => { const g = new THREE.TorusGeometry(kr + kh + .07, .1, 8, 60, ka * 1.7); g.rotateZ(H - ka * .85); return g; })(), [0, SP, .5], [0, 0, 0], [1, 1, 2]);
  const mat = gold(0xffc45a, .22); mat.emissive.set(0xff9a2e); mat.emissiveIntensity = .55;
  for (let i = 0; i < 4; i++) { const m = await text3d('2027'[i], { size: .98, depth: .16, mat }), a = H - (i - 1.5) * .275; m.position.set(Math.cos(a) * kr, SP + Math.sin(a) * kr, .72); m.rotation.z = a - H; G.add(m); }
  // greeting board
  const axles = [0, 6.74, .66], bE = 4.35; Y.q(A.dark, extrude(roundedRect(bE, .84, .2), .16, { bevelEnabled: true, bevelSize: .03, bevelThickness: .03 }), axles); Y.q(A.gold, frame(bE, .84, .2, .06, .08), [0, axles[1], axles[2] + .1]);
  const xm = gold(0xffe2a0, .3); xm.emissive.set(0xffb950); xm.emissiveIntensity = 1; const xu = await text3d(lang === 'en' ? 'Welcome!' : 'Xush kelibsiz!', { size: lang === 'en' ? .56 : .465, depth: .06, mat: xm }); xu.position.set(0, axles[1], axles[2] + .1); G.add(xu);
  // icicles
  const ice = iceMaterial({ tint: 0xbfe0ff, clear: .7 }); for (let i = 0; i < 58; i++) { const a = .13 * Math.PI + r() * .74 * Math.PI, l = .14 + r() ** 2 * .62; Y.q(ice, new THREE.ConeGeometry(.026 + l * .06, l, 7), [Math.cos(a) * (R + .03), SP + Math.sin(a) * (R + .03) - l / 2 + .05, .4 + r() * .3], [Math.PI, 0, 0]); }
  for (let i = 0; i < 64; i++) { const x = (r() * 2 - 1) * (width - .4), l = (.16 + r() ** 2 * .9) * (Math.abs(x) < 2.3 ? .45 : 1); Y.q(ice, new THREE.ConeGeometry(.035 + l * .055, l, 7), [x, top - .02 - l / 2, .84], [Math.PI, 0, 0]); }
  // two hanging lanterns
  const glow = [], F = 1.55;
  for (const b of [-1, 1]) { const x = b * 3.02, y = 3.25, z = 1.25, k = (p) => p.map(([u, v]) => [u * F, v * F]); Y.q(A.gold, tube([[0, -.35, -.75], [0, .35, -.6], [0, .95, -.3], [0, .86, 0], [0, .52, 0]], .045), [x, y, z]); Y.q(A.gold, turned(k([[.3, 0], [.24, .08], [.1, .2], [.04, .32], [0, .34]]), 6), [x, y + .16 * F, z]); Y.q(A.lamp, turned(k([[0, -.34], [.14, -.32], [.22, .14], [0, .16]]), 6), [x, y, z]); Y.q(A.gold, turned(k([[0, -.5], [.05, -.42], [.17, -.34], [.16, -.3]]), 6), [x, y, z]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; Y.q(A.gold, tube([[Math.sin(a) * .15 * F, -.33 * F, Math.cos(a) * .15 * F], [Math.sin(a) * .235 * F, .15 * F, Math.cos(a) * .235 * F]], .018, 2, 5), [x, y, z]); } Y.q(A.snow, turned(k([[.3, 0], [.25, .12], [.1, .24], [0, .28]]), 14), [x, y + .2 * F, z]); const g = glowSprite(0xffa040, 3.6, .75); g.position.set(x, y, z + .15); G.add(g); glow.push(g); }
  G.add(Y.group());
  // stone ribs inside, lit by golden light
  const s = new THREE.Shape(); s.moveTo(-R, -.3); s.lineTo(-R, SP); s.absarc(0, SP, R, Math.PI, 0, true); s.lineTo(R, -.3); const nq = s.getPoints(20).reverse(), P = [], UV = [], K = [], ix = [], LEN = 54, row = [];
  for (let d = 0; d < LEN; d += 3) row.push([d, 0], [d + 1.2, 0], [d + 1.2, 1], [d + 1.75, 1], [d + 1.75, 0]); row.push([LEN, 0]);
  for (const [d, k] of row) nq.forEach((p, i) => { const m = Math.hypot(p.x, Math.max(0, p.y - SP)) || 1, o = k * .19; P.push(p.x - p.x / m * o, p.y - Math.max(0, p.y - SP) / m * o, -d); UV.push(i / (nq.length - 1), d); K.push(k); });
  const w = nq.length; for (let j = 0; j < row.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(ix);
  const im = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uK: { value: 1 } }, vertexShader: 'attribute float aK; varying vec2 u; varying vec3 p; varying float q; void main(){ u=uv; p=position; q=aK; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; varying vec3 p; varying float q; uniform float uK; ${NOISE}
    void main(){ float d=u.y, e=fract(d/3.)*3., qt=floor(d*1.6), a=fb3(p*2.3), b=fb3(p*9.); vec2 f=vec2(fract(u.x*11.+mod(qt,2.)*.5),fract(d*1.6)); float g=smoothstep(0.,.07,min(f.x,1.-f.x))*smoothstep(0.,.1,min(f.y,1.-f.y)), h=h13(vec3(floor(u.x*11.+mod(qt,2.)*.5),qt,2.));
      vec3 t=mix(vec3(.2,.17,.17)*(.55+.6*h),vec3(.36,.29,.24),q)*(.45+.8*a+.3*b)*mix(.3+.7*g,1.,q); float shadow=1.-.6*(1.-q)*(smoothstep(.55,0.,abs(e-1.47)-.27));
      vec3 nr=mix(vec3(2.5,.9,.17),vec3(8.5,3.5,.7),smoothstep(0.,30.,d))*(1.+.5*q); float fn=exp(-pow((p.y-1.9)*1.3,2.)-pow((abs(mod(d,6.)-3.)-.05)*1.1,2.)); nr+=vec3(3.,1.4,.4)*fn; vec3 cc=t*nr*shadow+vec3(1.,.47,.11)*(.05+.5*smoothstep(3.,40.,d)); gl_FragColor=vec4(cc*uK,1.); }` });
  G.add(new THREE.Mesh(g, im)); const ox = new THREE.Mesh(new THREE.PlaneGeometry(4, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.5, .7), fog: false })); ox.position.set(0, 2, -LEN + .1); G.add(ox);
  { const n = [], q = [], iy = [], u = []; for (let j = 0; j <= 36; j++) for (let i = 0; i <= 8; i++) { const x = (i / 8 - .5) * 2 * R; n.push(x, -.2 + .12 * hills(x * 2, j * .9, 3) * Math.abs(x), 1 - j * 1.55); u.push(i / 8, j); if (j < 36 && i < 8) { const a = j * 9 + i; iy.push(a, a + 1, a + 9, a + 1, a + 10, a + 9); } } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(n, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); f.setIndex(iy); f.computeVertexNormals();
    G.add(new THREE.Mesh(f, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 p; ${NOISE} void main(){ float d=max(0.,-p.z), a=fb3(p*3.), b=fb3(p*11.), uz=smoothstep(6.,54.,d); vec3 t=mix(vec3(.1,.08,.08),vec3(.3,.25,.22),b)*(.4+a); t=mix(t,vec3(.5,.45,.42),smoothstep(5.,0.,d+a*3.)); gl_FragColor=vec4(t*(mix(vec3(1.5,.7,.2),vec3(7.,3.6,1.),uz)),1.); }` }))); }   // gravel bed
  const inside = [[-LEN + 8, 7, .9], [-16, 4.6, .55], [-3, 4.4, .4]].map(([z, o, k]) => { const g = glowSprite(0xff9a34, o, k); g.position.set(0, 2.1, z); g.userData.k = k; G.add(g); return g; });
  // light that falls from the mouth on the snow and the track
  const qp = new THREE.PlaneGeometry(1, 1, 40, 50), pp = qp.attributes.position; for (let i = 0; i < pp.count; i++) { const v = pp.getY(i) + .5, z = .2 + v * 15, x = pp.getX(i) * 2 * (R + .1 + z * .42), W = PORTAL - z, d = PX - x - cx(W); pp.setXYZ(i, x, Math.max(groundH(d, W), Math.abs(d) < 1.5 ? .02 : -9) + .06, z); qp.attributes.uv.setXY(i, pp.getX(i) * 2, v); }
  const nurM = (code) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u; varying vec3 p; varying float n; void main(){ u=uv; p=position; vec4 m=modelViewMatrix*vec4(position,1.); n=abs(dot(normalize(normalMatrix*normal),normalize(-m.xyz))); gl_Position=projectionMatrix*m; }', fragmentShader: `varying vec2 u; varying vec3 p; varying float n; uniform float k; ${NOISE} void main(){ ${code} }` });
  const vine = new THREE.Mesh(qp, nurM('float a=fb3(p*1.6), e=smoothstep(1.,.45,abs(u.x)); gl_FragColor=vec4(vec3(1.,.5,.13)*k*e*pow(clamp(1.-u.y,0.,1.),1.7)*(.35+1.1*a),1.);')); vine.renderOrder = 7; G.add(vine);
  const sg2 = new THREE.CylinderGeometry(R * 1.75, R * .98, 7, 48, 1, true); sg2.rotateX(H); const air = new THREE.Mesh(sg2, nurM('float v=clamp((p.z+3.5)/7.,0.,1.); gl_FragColor=vec4(vec3(1.,.52,.16)*k*n*n*pow(1.-v,1.6)*(.6+.8*fb3(p*.8)),1.);')); air.position.set(0, 1.9, 3.7); air.renderOrder = 8; G.add(air);
  return { g: G, update(k) { im.uniforms.uK.value = .8 + .35 * k; for (const g of inside) g.material.opacity = g.userData.k * (.45 + .55 * k); vine.material.uniforms.k.value = .75 * k; air.material.uniforms.k.value = .4 * k; mat.emissiveIntensity = .5 + .4 * k; for (const n of glow) n.material.opacity = .5 + .4 * k; } };
}
