// Table, lantern, spruce branches, pine cone, fruit and a blurred winter view
import * as THREE from 'three';
import { swap, pattern, mulberry32, gold, lerp } from './utils.js';
import { branchGeometry, spruceMaterial, snowMaterial, glowSprite, hills } from './nature.js';

// ---- backdrop: drawn on a canvas, then blurred heavily
export function backdrop() {
  const W = 1400, H = 910, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = mulberry32(5), px = (u) => (u + 20) * 35, py = (v) => (17 - v) * 35;
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05080f'); g.addColorStop(.45, '#101a30'); g.addColorStop(.72, '#1b2438'); g.addColorStop(1, '#101626'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const spruce = (u, v, h, k, q) => { const n = 13; for (let i = 0; i < n; i++) { const f = i / n, w = h * .30 * (1 - f * .93), y = v + h * f; x.fillStyle = k; x.beginPath(); x.moveTo(px(u), py(y + h * .17)); x.lineTo(px(u - w), py(y - h * .02 * r())); x.quadraticCurveTo(px(u), py(y + h * .05), px(u + w), py(y - h * .02 * r())); x.fill();
    x.strokeStyle = q; x.lineWidth = h * .8; for (let j = 0; j < 4; j++) { const s = r() * 2 - 1; x.globalAlpha = .55; x.beginPath(); x.moveTo(px(u + s * w * .9), py(y + h * .012)); x.lineTo(px(u + s * w * .45), py(y + h * .06)); x.stroke(); } x.globalAlpha = 1; } };
  for (let i = 0; i < 30; i++) spruce(-20 + i * 1.4 + r(), -1, 6 + r() * 4, '#17233a', '#46587a');
  g = x.createRadialGradient(px(4.2), py(1.6), 10, px(4.2), py(1.6), 290); g.addColorStop(0, 'rgba(255,150,60,.55)'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (const [u, h] of [[-15, 11], [-11, 13], [-7.6, 12], [-4.6, 14], [-1.6, 9.5], [1, 8], [7.8, 12], [10.6, 14], [14, 11], [18, 13]]) spruce(u, -2, h, '#0a1420', '#4d6284');
  g = x.createLinearGradient(0, py(.6), 0, py(-5)); g.addColorStop(0, '#33394c'); g.addColorStop(1, '#171c2c'); x.fillStyle = g; x.beginPath(); x.moveTo(0, H); for (let u = -20; u <= 20; u += .5) x.lineTo(px(u), py(.1 + .5 * Math.sin(u * .4) + .25 * Math.sin(u * 1.1))); x.lineTo(W, H); x.fill();
  // cabin
  const U0 = 1.5, V0 = .1; x.save(); x.translate(px(U0) * .3, py(V0) * .3); x.scale(.7, .7); x.fillStyle = '#3a1c0e'; x.fillRect(px(U0), py(V0 + 2.7), 4.9 * 35, 2.7 * 35); for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#5b2d14' : '#241008'; x.fillRect(px(U0), py(V0 + .3 * i + .3), 4.9 * 35, 5); }
  x.fillStyle = '#5c6882'; x.beginPath(); x.moveTo(px(U0), py(V0 + 2.7)); x.lineTo(px(U0 + 2.45), py(V0 + 4.7)); x.lineTo(px(U0 + 4.9), py(V0 + 2.7)); x.fill();
  x.strokeStyle = '#98a4be'; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(px(U0 - .7), py(V0 + 2.35)); x.lineTo(px(U0 + 2.45), py(V0 + 4.95)); x.lineTo(px(U0 + 5.6), py(V0 + 2.35)); x.stroke();
  x.fillStyle = '#5a2c16'; x.fillRect(px(U0 + 3.7), py(V0 + 5.6), 28, 50); x.fillStyle = '#e6eeff'; x.fillRect(px(U0 + 3.6), py(V0 + 5.75), 35, 10);
  for (const [u, v, w, h] of [[.55, .75, 1.1, 1.25], [3.2, .75, 1.1, 1.25], [2.0, .05, .85, 1.9], [2.05, 3.0, .75, .75]]) { x.shadowColor = '#ff9a30'; x.shadowBlur = 50; x.fillStyle = '#ffd27a'; x.fillRect(px(U0 + u), py(V0 + v + h), w * 35, h * 35); x.shadowBlur = 0; x.fillStyle = '#6a3414'; x.fillRect(px(U0 + u + w / 2) - 2, py(V0 + v + h), 4, h * 35); x.fillRect(px(U0 + u), py(V0 + v + h / 2), w * 35, 4); }
  x.restore();
  // blur: scaled down and up again several times
  let a = c; for (const w of [700, 350, 200, 350, 700]) { const b = document.createElement('canvas'); b.width = w; b.height = Math.round(w * H / W); const y = b.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(a, 0, 0, b.width, b.height); a = b; }
  const t = new THREE.CanvasTexture(a); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 26), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(.80, .78, .80), fog: false })); m.position.set(0, 4, -13);
  // windows wider than 16:9: mirrored continuations beyond the edges of the picture
  m.sides = new THREE.Group(); m.sides.visible = false; m.add(m.sides);
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(14, 26), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, s < 0 ? (1 - uv.getX(i)) * .35 : 1 - uv.getX(i) * .35); const side = new THREE.Mesh(g, m.material); side.position.x = s * 27; m.sides.add(side); }
  return m;
}
// bokeh circles: strings of lights and windows
export function bokeh(Q) {
  const r = mulberry32(19), L = [], n = Q.amount(1) ; for (let s = 0; s < 7; s++) { const y0 = 3.2 + s * 1.75, f = r() * 6; for (let i = 0; i < 15; i++) { const u = -13 + 26 * (i + r() * .7) / 15; L.push([u, y0 + .8 * Math.sin(u * .42 + f) + r() * .5, -10 + r() * 3 - 2, .17 + r() * .15, r()]); } }
  for (let i = 0; i < 26; i++) L.push([-12 + r() * 24, .3 + r() * 2.6, -11, .10 + r() * .17, r()]);
  for (let i = 0; i < 34; i++) { const a = i / 34; L.push([-4.7 + (1 - a) * 1.5 * Math.sin(i * 2.4), .6 + a * 7.5, -6.9, .06 + r() * .04, r()]); }
  // large warm circles: top left and right
  for (let i = 0; i < 24; i++) L.push([-4.6 + 4.4 * r(), 2.6 + 4.6 * r(), -8 - r(), .16 + .17 * r(), r()]);
  for (let i = 0; i < 26; i++) L.push([(i % 3 ? 1.6 : -4.4) + 2.8 * r(), 1.2 + 9 * r(), -8 - r(), .18 + .2 * r(), r()]);
  // lower circles that light up only in the shot of the bauble (negative size -> uK)
  for (let i = 0; i < 46; i++) L.push([-4.6 + 9.2 * ((i * .618) % 1), -1.2 + 5 * (i + r()) / 46, -8 - r(), -(.13 + .24 * r()), r()]);
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2); g.index = b.index; g.attributes.position = b.attributes.position; g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((x) => x.slice(0, 4))), 4)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(L.map((x) => x[4])), 1)); g.instanceCount = L.length * n;
  const U = { uF: { value: 0 }, uK: { value: 0 } }, m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec4 aB; attribute float aR; uniform float uK; varying vec2 q; varying float vR; void main(){ q=position.xy; vR=aR; vec4 v=viewMatrix*vec4(aB.xyz,1.); v.xy+=q*(aB.w<0.?-aB.w*uK:aB.w); gl_Position=projectionMatrix*v; }',
    fragmentShader: 'varying vec2 q; varying float vR; uniform float uF; void main(){ float d=length(q); float a=smoothstep(1.,.90,d)*(.62+.5*smoothstep(.55,.95,d)); float m=.72+.28*sin(6.2831853*(uF*(3.+floor(vR*5.))+vR*7.)); vec3 c=mix(vec3(1.,.42,.09),vec3(1.,.66,.26),fract(vR*9.)); gl_FragColor=vec4(c*a*m*(.17+.90*pow(fract(vR*23.),2.)),1.); }' });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = -5; M.U = U; return M;
}

// ---- damp wooden table with a planar reflection
export function table(Q) {
  const U = { uAks: { value: null }, uVP: { value: new THREE.Matrix4() }, uSo: { value: 1 }, uBo: { value: 0 } };
  const m = pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, envMapIntensity: .32 }), 'mandarin-table', `
    float en=1.28, z=(vP.z+20.)/en, k=floor(z), f=fract(z), s=h13(vec3(k,3.,7.)); vec3 p=vec3(vP.z*1.15+s*9.,vP.x*.33+s*31.,s*5.+vP.z*.35); vec2 w=grain(p); float yo=smoothstep(.0,.016,min(f,1.-f));
    float n=fb3(vec3(vP.x*.8,2.,vP.z*1.6)), q=w.x*.6+w.y*.4; vec3 c=mix(vec3(.018,.0055,.002),vec3(.125,.040,.012),q*(.65+.6*s)); c*=(.7+.6*n)*(.12+.88*yo);
    float damp=smoothstep(.36,.62,fb3(vec3(vP.x*1.1,5.,vP.z*1.7))); c*=mix(1.,.62,damp);
    // dusting of snow
    float jo=smoothstep(.5,2.3,vP.x+.35*vP.z-.35)*smoothstep(-1.2,.8,vP.z)+.8*smoothstep(1.9,3.2,-vP.x), qo=smoothstep(.60,.74,fb3(vec3(vP.x*2.1+3.,1.,vP.z*2.1))*.75+.29*jo+.16*(n3(vP*24.)-.5)+.10*(n3(vP*60.)-.5))*(.5+.6*n3(vP*vec3(95.,1.,95.)));
    float ur=smoothstep(.80,.86,n3(vec3(vP.x*17.,2.,vP.z*17.)))*smoothstep(1.1,2.,length(vP.xz))*jo; qo=clamp(max(qo,ur),0.,1.); c=mix(c,vec3(.55,.56,.62),qo*.85);
    float ry=length(vP.xz); c*=1.-uSo*.96*exp(-pow(ry/1.32,3.)); c*=1.-.85*uBo*boS(vP.xz);
    diffuseColor.rgb=c; slR=mix(mix(1.15,.5,damp),1.7,qo); slH=(w.y*.004+w.x*.003)*(1.-.6*damp)-(1.-yo)*.03+qo*.012;
    vec4 cc=uVP*vec4(vP.x,0.,vP.z,1.); vec2 uv=cc.xy/cc.w*.5+.5; uv.y=1.-uv.y; uv+=vec2(w.y-.5,(w.x-.5)*1.5)*.010; vec3 V=normalize(cameraPosition-vP); float fr=.055+.945*pow(1.-max(V.y,0.),5.);
    float xi=mix(.020,.006,damp); vec3 a=vec3(0.); for(int i=0;i<9;i++){ float an=float(i)*2.4+h12(gl_FragCoord.xy)*6.28, rr=sqrt((float(i)+.5)/9.); a+=min(texture2D(uAks,uv+vec2(cos(an)*.6,sin(an)*1.7)*rr*xi).rgb,vec3(5.)); }
    totalEmissiveRadiance+=a/9.*fr*mix(1.25,2.6,damp)*(1.-uSo*.93*exp(-pow(ry/1.22,4.)))*(1.-qo)*yo*(1.-.8*uBo*boS(vP.xz));`, { uniforms: U, head: 'uniform sampler2D uAks; uniform mat4 uVP; uniform float uSo,uBo; float boS(vec2 p){ return exp(-pow(min(min(min(length(p-vec2(-1.75,.55)),length(p-vec2(1.72,.75))),min(length(p-vec2(-1.15,1.55)),length(p-vec2(1.28,1.62)))),length(p-vec2(.12,1.98)))/.40,3.)); }' });
  const base = m.onBeforeCompile; m.onBeforeCompile = (s, R) => { base(s, R); s.fragmentShader = swap(s.fragmentShader, '#include <lights_fragment_end>', '#include <lights_fragment_end>\n float tg=1.-uSo*.97*exp(-pow(length(vP.xz-vec2(.1,.0))/1.25,4.)); tg*=1.-.9*uBo*boS(vP.xz); reflectedLight.directSpecular*=tg; reflectedLight.indirectSpecular*=tg; reflectedLight.directDiffuse*=tg;'); };
  const g = new THREE.PlaneGeometry(34, 10.4); g.rotateX(-Math.PI / 2); g.translate(0, 0, 2.0); const M = new THREE.Mesh(g, m); M.receiveShadow = true; M.U = U; return M;
}
export function mirror(M) {
  const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }), cam = new THREE.PerspectiveCamera(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3(), B = new THREE.Matrix4(); cam.layers.set(2); cam.matrixAutoUpdate = false; M.U.uAks.value = rt.texture;
  return { resize: (px, aim, k) => rt.setSize(Math.max(64, Math.round(px * aim * k)), Math.max(64, Math.round(px * k))),
    draw: (R, scene, c) => { if (c.position.y > 5.2) return; c.updateMatrixWorld(); c.matrixWorld.extractBasis(X, Y, Z); P.setFromMatrixPosition(c.matrixWorld); X.y *= -1; Y.y *= -1; Y.negate(); Z.y *= -1; P.y *= -1;
      B.makeBasis(X, Y, Z).setPosition(P); cam.matrix.copy(B); cam.matrixWorld.copy(B); cam.matrixWorldInverse.copy(B).invert(); cam.matrixWorldAutoUpdate = false; cam.projectionMatrix.copy(c.projectionMatrix); cam.projectionMatrixInverse.copy(c.projectionMatrixInverse);
      M.U.uVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); const s = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; R.setRenderTarget(rt); R.clear(); R.render(scene, cam); R.setRenderTarget(null); R.shadowMap.needsUpdate = s; } };
}

// ---- carved lantern
export function lantern() {
  const G = new THREE.Group(), br = gold(0x6e3f17, .36), lat = (p, n = 6) => { const m = new THREE.Mesh(new THREE.LatheGeometry(p.map((x) => new THREE.Vector2(...x)), n), br); m.castShadow = true; G.add(m); return m; };
  const pan = pattern(new THREE.MeshStandardMaterial({ color: 0x5e3614, metalness: 1, roughness: .42, side: THREE.DoubleSide }), 'mandarin-lattice', `
    vec2 q=vec2(vQ.x*6.,vQ.y*2.35); vec2 e=abs(fract(q)-.5); float casing=min(.5-e.x,min(vQ.y,1.-vQ.y)*2.35); vec2 g=fract(vec2(q.x,vQ.y*2.))-.5; float a=atan(g.y,g.x), rr=length(g), yu=cos(mod(a+.3927,.7854)-.3927)*rr; float a2=mod(a,.7854)-.3927; float yul=rr*mix(1.,1.75,abs(a2)/.3927);
    float ridge=abs(yul-.42), chz=min(abs(g.x),abs(g.y)), inner=abs(rr-.13); bool bor=casing<.06||ridge<.042||(chz<.026&&rr>.13)||inner<.032||(abs(yul-.27)<.028); if(!bor)discard; diffuseColor.rgb*=.8+.5*n3(vP*30.); totalEmissiveRadiance+=vec3(.55,.20,.04)*(gl_FrontFacing?.05:1.4);`);
  const T = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 1.06, 6, 1, true), pan); T.position.y = .82; T.castShadow = true; G.add(T);
  const flame = new THREE.MeshBasicMaterial({ color: 0xffffff });
  flame.onBeforeCompile = (s) => { s.uniforms.uK = flame.userData.uK; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; uniform float uK;').replace('#include <color_fragment>', 'float e=exp(-pow((vQ.y-.42)*3.,2.)); diffuseColor.rgb=mix(vec3(.60,.14,.012),vec3(3.4,1.6,.42),e)*uK;'); }; flame.userData.uK = { value: 1 };
  const I = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, 1.02, 18, 1, true), flame); I.position.y = .82; G.add(I);
  lat([[0, 0], [.56, 0], [.58, .05], [.52, .10], [.50, .16], [.54, .20], [.54, .25], [.44, .29], [0, .29]]); lat([[0, 1.33], [.50, 1.33], [.58, 1.37], [.58, 1.42], [.49, 1.46], [.43, 1.58], [.30, 1.74], [.16, 1.84], [.11, 1.88], [.13, 1.93], [.10, 2.0], [0, 2.03]]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, m = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, 1.08, 8), br); m.position.set(Math.sin(a) * .43, .82, Math.cos(a) * .43); G.add(m); const s = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), br); s.position.set(Math.sin(a) * .56, 1.45, Math.cos(a) * .56); G.add(s); }
  const h = new THREE.Mesh(new THREE.TorusGeometry(.17, .022, 8, 30), br); h.position.y = 2.17; h.rotation.y = .4; G.add(h); const qr = new THREE.Mesh(new THREE.SphereGeometry(.45, 24, 10, 0, 6.2832, 0, 1.2), snowMaterial()); qr.scale.set(.62, .22, .62); qr.position.y = 1.72; G.add(qr);
  const y = glowSprite(0xff9430, 3.4, .42); y.position.y = .85; G.add(y); const l = new THREE.PointLight(0xff8a30, 9, 9, 1.8); l.position.y = .95; G.add(l); Object.assign(G, { glow: l, glowTex: y, flame: flame.userData.uK }); return G;
}

export function snowDrifts(joy, seed = 3, det = 14) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .55 + .55 * hills(x * 1.9 + z * 1.3 + seed * 5, y * 1.9 - z + 9, 4) + .42 * hills(x * 6.1 + z * 3.7, y * 6.3 - z * 4.9 + seed, 3); p.setXYZ(i, x * k, Math.max(y * k, -.05), z * k); } g.computeVertexNormals();
  const M = new THREE.InstancedMesh(g, snowMaterial({ fine: 1.6 }), joy.length), X = new THREE.Matrix4(), E = new THREE.Euler(), q = new THREE.Quaternion(); joy.forEach(([x, y, z, a, b, c], i) => M.setMatrixAt(i, X.compose(new THREE.Vector3(x, y, z), q.setFromEuler(E.set(0, i * 1.7, 0)), new THREE.Vector3(a, b, c)))); M.castShadow = M.receiveShadow = true; return M;
}

// branches: [x, y, z, turn, droop, roll, length]
export function branches(Q, joy, { density = .75, seed = 4, snow = .55 } = {}) {
  const g = branchGeometry({ seed, density: density * (Q.lite ? .5 : 1), snow, needle: .066, side: 10 }), M = new THREE.InstancedMesh(g, spruceMaterial({ snow }), joy.length * 2), home = [], P = new THREE.Vector3(), X = new THREE.Matrix4(), E = new THREE.Euler(), q = new THREE.Quaternion();
  // each branch is two turned copies, for volume, with snow on top
  joy.forEach(([x, y, z, a, b, c, l], i) => { for (let j = 0; j < 2; j++) { const k = l * (j ? .88 : 1); X.compose(new THREE.Vector3(x, y, z), q.setFromEuler(E.set(c + j * 1.35, a + j * .10, b - j * .12, 'YZX')), new THREE.Vector3(k, k, k)); M.setMatrixAt(i * 2 + j, X);
    if (snow > .4) for (let n = 0; n < 7; n++) { const u = .16 + .12 * n + .05 * Math.sin(n * 5 + i * 3 + j), h = .5 + .5 * Math.sin(n * 7.3 + i * 2.1 + j * 4); P.set(.985 * u, .1 * u - .3 * u * u + .13 * u ** 4, 0).applyMatrix4(X); home.push([P.x, P.y + .012 * l, P.z, (.034 + .034 * h) * l, (.017 + .016 * h) * l, (.026 + .020 * h) * l]); } } });
  M.castShadow = true; M.receiveShadow = true; M.frustumCulled = false; const G = new THREE.Group(); G.add(M); if (home.length) G.add(snowDrifts(home, seed, 4)); return G;
}

export function pineCone() {
  const N = 110, s = new THREE.SphereGeometry(1, 9, 6), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * .5, y * .13 + .10 * x * x * Math.sign(1) - .05, z * (.42 + .12 * x)); } s.translate(.42, 0, 0); s.computeVertexNormals();
  const m = pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .72 }), 'mandarin-pineCone', 'float u=vP.x, n=n3(vP*vec3(6.,20.,22.)); vec3 c=mix(vec3(.022,.008,.004),vec3(.19,.080,.030),smoothstep(.2,.85,u)*(.6+.6*n)); c=mix(c,vec3(.80,.86,.96),smoothstep(.84,.95,u+.12*n)*smoothstep(.45,.6,n3(vP*3.+vNo*2.))*.7); diffuseColor.rgb=c; slH=n*.02;');
  const M = new THREE.InstancedMesh(s, m, N), X = new THREE.Matrix4(), E = new THREE.Euler(), q = new THREE.Quaternion(); for (let i = 0; i < N; i++) { const u = (i + .5) / N, a = i * 2.39996, r = Math.sin(Math.PI * Math.pow(u, .72)) * .9 + .1, k = .40 * r + .06; q.setFromEuler(E.set(0, -a, lerp(-.5, 1.1, u), 'YZX')); M.setMatrixAt(i, X.compose(new THREE.Vector3(Math.cos(a) * .13 * r, u * 1.25 - .6, Math.sin(a) * .13 * r), q, new THREE.Vector3(k, k * 1.1, k))); } M.castShadow = M.receiveShadow = true; return M;
}
export function fruits(joy) {
  const m = pattern(new THREE.MeshPhysicalMaterial({ color: 0xc01512, roughness: .3, clearcoat: .8, clearcoatRoughness: .2 }), 'mandarin-carve', 'float yu=vNo.y, a=fb3(vP*4.), b=n3(vP*34.); float q=smoothstep(.55,.95,yu*.6+a*.55+b*.18); diffuseColor.rgb=mix(diffuseColor.rgb*(.5+a),vec3(.82,.88,.97),q); slH=q*.03*b; slR=1.+2.*q; totalEmissiveRadiance+=vec3(.05,.003,.002)*(1.-q);');
  const M = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), m, joy.length), X = new THREE.Matrix4(); joy.forEach(([x, y, z, r], i) => { X.makeScale(r, r, r); X.setPosition(x, y, z); M.setMatrixAt(i, X); }); M.castShadow = M.receiveShadow = true; return M;
}
