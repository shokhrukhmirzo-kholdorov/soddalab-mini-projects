// Scene engine: device quality, camera, image pipeline and live controls.
// runScene(o): o.build() returns { update, focus, resize, press, drawMirror }; only update is required. A frame depends on time alone, so the end of a loop runs into its start.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mulberry32 } from './utils.js';

export { THREE };
const PARAMS = new URLSearchParams(location.search), LANG = PARAMS.get('lang') === 'uz' ? 'uz' : 'en', CHOICE = PARAMS.get('quality');
export { LANG };

// ---------- quality: weak graphics cards and phones are detected ----------
const DPR = devicePixelRatio;
const QUALITY = {
  cinema:   { dpr: DPR, shadow: 4096, ndof: 48, mirror: .5, detail: 1, ms: 4, text: 1 },
  high: { dpr: Math.min(DPR, 1.75), shadow: 2048, ndof: 22, mirror: .4, detail: 1, ms: 4, text: .75 },
  low:   { dpr: Math.min(DPR, 2.5), shadow: 1024, ndof: 20, mirror: .3, detail: .6, ms: 2, text: .6, low: true },
  lite: { dpr: Math.min(DPR, 1.5), shadow: 1024, ndof: 16, mirror: .3, detail: .6, ms: 2, text: .6, low: true },
};
for (const n in QUALITY) Object.assign(QUALITY[n], { name: n, amount: (k) => Math.max(1, Math.round(k * QUALITY[n].detail)) });
const gpuName = () => { try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } };
const WEAK = /swiftshader|llvmpipe|basic render|software|intel(?!.*\barc\b.*\b[ab]\d{3})|radeon(\(tm\))? (vega \d+ )?graphics|vega \d+ mobile/i;
const STEPS = [   // for slower devices: background blur goes first, then sharpness
  { dof: 99, ms: 4, glow: true, every: 1, mp: 99 }, { dof: 16, ms: 4, glow: true, every: 1, mp: 3.4 }, { dof: 0, ms: 2, glow: true, every: 2, mp: 2.6 },
  { dof: 0, ms: 2, glow: false, every: 3, mp: 2.1 }, { dof: 0, ms: 0, glow: false, every: 4, mp: 1.5 }, { dof: 0, ms: 0, glow: false, every: 4, mp: 1 }];

// ---------- environment: a studio made in code, reflected by metal, glass and varnish ----------
// card: [width, height, color, power, x, y, z], a glowing plane that faces the center
export const ENVIRONMENTS = {
  studio: { sky: 0x1c2028, power: .6, cards: [[10, 6, 0xffffff, 5, 0, 13, 5], [4, 12, 0xdfe8ff, 7, -12, 3, 5], [3, 9, 0xffead0, 6, 12, 4, 2], [12, 2, 0xffffff, 2, 0, 2, -14], [8, 8, 0x8a8f9a, .5, 0, -13, 0], [20, 9, 0xf2f4ff, 1.1, 0, 6, 15]] },
  night:     { sky: 0x18244c, power: .42, cards: [[24, 7, 0x6f86d8, 2.2, 0, 14, 4], [5, 5, 0xffdcae, 15, -7, 8, 8], [7, 9, 0xffab55, 5, 0, 2, -13], [3, 7, 0xffc27a, 7, 11, 3, 3], [12, 1.2, 0xff9f4c, 4, 0, -4, 8], [3, 3, 0x9db8ff, 5, 8, 9, 7], [20, 9, 0xffd9a8, 1.5, 0, 6, 15]] },
  winter:    { sky: 0x3a4a66, power: .55, cards: [[22, 12, 0xbcd2ff, 2.4, 0, 14, 2], [4, 10, 0xeaf3ff, 7, -12, 4, 5], [4, 5, 0xffc98a, 7, 11, 2, 5], [26, 26, 0x9fb4d6, .5, 0, -13, 0], [10, 2, 0xffffff, 3, 0, 5, -13], [20, 9, 0xf4ead8, 1.3, 0, 6, 15]] },
  gold:   { sky: 0x2a1a10, power: .55, cards: [[12, 6, 0xffd9a0, 4, 0, 13, 4], [4, 9, 0xffb060, 8, -11, 3, 6], [3, 8, 0xffe6c4, 7, 11, 4, 4], [14, 2, 0xff8a3c, 3, 0, 1, -13], [4, 4, 0x8fb0ff, 3, 6, 9, -9], [20, 9, 0xffdcae, 1.3, 0, 6, 15]] },
};
export function buildEnvironment(renderer, m) {
  if (typeof m === 'string') { if (!ENVIRONMENTS[m]) throw new Error('Environment not found: ' + m); m = ENVIRONMENTS[m]; }
  const e = new THREE.Scene(), card = (w, h, r, k, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r).multiplyScalar(k), side: THREE.DoubleSide })); o.position.set(x, y, z); o.lookAt(0, 0, 0); e.add(o); return o; };
  if (typeof m === 'function') m(e, card);
  else { e.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: m.sky ?? 0x202020, side: THREE.BackSide }))); for (const k of m.cards || []) card(...k); }
  const p = new THREE.PMREMGenerator(renderer), tex = p.fromScene(e, m.soft ?? .02, .1, 100).texture; p.dispose();
  e.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return { tex, power: m.power ?? 1 };
}

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const el = (n) => document.getElementById(n);
const TEXT = LANG === 'en'
  ? { none: 'This device could not start 3D graphics (WebGL 2).', failed: 'The scene could not be opened. Please reload the page.', stopped: 'The scene has stopped. Tap to reload.' }
  : { none: 'Bu qurilmada 3D grafika (WebGL 2) ishga tushmadi.', failed: 'Sahna ochilmadi. Sahifani yangilang.', stopped: 'Sahna toʻxtab qoldi. Yangilash uchun bosing.' };
function showError(text) {
  window.__error = text; let y = el('loading'); if (!y) { y = document.createElement('div'); y.id = 'loading'; document.body.append(y); }
  y.className = 'error'; y.setAttribute('role', 'alert'); y.replaceChildren(Object.assign(document.createElement('p'), { textContent: text })); y.onclick = () => location.reload();
}

let panel = null, reattach = null;
export function attachPanel(p) { panel = p; reattach?.(); }   // a page panel that leaves only part of the window to the scene: center() -> {x,y,w,h} in shares of the window

export async function runScene(o) {
  const canvas = el('stage'); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
  catch (e) { showError(TEXT.none); throw e; }
  try { return await start(o, renderer, canvas); } catch (e) { showError(TEXT.failed); throw e; }
}

async function start(o, renderer, canvas) {
  const TOTAL = o.total, COVER = o.cover ?? TOTAL * .5; if (!(TOTAL > 0) || typeof o.build !== 'function') throw new Error('runScene(): total and build() are required');
  const Q = QUALITY[CHOICE] || (matchMedia('(pointer: coarse)').matches ? QUALITY.low : WEAK.test(gpuName()) ? QUALITY.lite : QUALITY.high);
  const ADAPT = CHOICE !== 'high' && CHOICE !== 'cinema';
  const K = { near: .1, far: 200, halfw: 2.3, dist: 10, mintg: .345, parallax: [.35, .2], ...o.cam };
  if (K.fov) K.mintg = Math.tan(K.fov * Math.PI / 360);   // fov: the smallest vertical angle, used on tall screens
  const DOF = o.dof === false ? null : { power: 1, max: .0085, ...o.dof }, BLOOM = o.bloom === false ? null : o.bloom || [.26, .5, 2.6];
  const G = { vignette: .28, contrast: .14, saturation: 1.02, grain: .02, aberration: .01, ...o.color };
  const SHADOW = o.shadow ?? true;   // true | 'always' (every frame, even at low quality) | 'single' (nothing moves) | false

  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = o.exposure ?? 1;
  renderer.shadowMap.enabled = !!SHADOW; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(o.background ?? 0x0b1230);
  const camera = new THREE.PerspectiveCamera(38, 1, K.near, K.far); camera.layers.enable(1); camera.position.set(0, 0, K.dist);
  if (o.environment !== false) { const m = buildEnvironment(renderer, o.environment || 'studio'); scene.environment = m.tex; scene.environmentIntensity = m.power; }

  const S = await o.build({ THREE, scene, camera, renderer, Q, total: TOTAL, lang: LANG, lite: !!Q.low, random: mulberry32 }) || {};
  // ---------- image pipeline ----------
  const sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: Q.ms }); sceneRT.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
  // depth: nearest of 3x3 pixels, otherwise blurred letter edges get speckled
  const zRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const zMat = new THREE.ShaderMaterial({ uniforms: { tDepth: { value: sceneRT.depthTexture }, uNear: { value: K.near }, uFar: { value: K.far } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: VS, fragmentShader: `
    uniform highp sampler2D tDepth; uniform float uNear,uFar; varying vec2 vUv;
    void main(){ ivec2 p=ivec2(gl_FragCoord.xy), m=textureSize(tDepth,0)-1; float d=1.;
     for(int y=-1;y<2;y++) for(int x=-1;x<2;x++) d=min(d,texelFetch(tDepth,clamp(p+ivec2(x,y),ivec2(0),m),0).x);
     gl_FragColor=vec4(uNear*uFar/(uFar-(uFar-uNear)*d)); }` }), zQuad = new FullScreenQuad(zMat);
  const dofMat = new THREE.ShaderMaterial({ defines: { NDOF: DOF ? Q.ndof : 0 },
    uniforms: { tCol: { value: sceneRT.texture }, tZ: { value: zRT.texture }, uRes: { value: new THREE.Vector2() }, uFocus: { value: K.dist }, uA: { value: 1 }, uMaxR: { value: 8 } },
    vertexShader: VS, fragmentShader: `
    uniform sampler2D tCol; uniform sampler2D tZ; uniform vec2 uRes; uniform float uFocus,uA,uMaxR; varying vec2 vUv;
    float zOf(vec2 uv){ return texture2D(tZ,uv).x; }
    float coc(float z){ return min(uA*abs(1./uFocus-1./z), uMaxR); }
    float b2(vec2 a){ a=floor(mod(a,2.)); return mod(2.*a.x+3.*a.y,4.); }
    float h(vec2 p){ p=floor(p); return b2(p)*4.+b2(p*.5); }   // 4x4 order 0..15: the 4x4 smoothing that follows removes the noise completely
    void main(){ vec3 sum=min(texture2D(tCol,vUv).rgb,vec3(30.));
    #if NDOF > 0
     float zc=zOf(vUv), cc=coc(zc), ws=1., o=h(gl_FragCoord.xy), rot=o*.3926991, jit=(mod(o*7.+3.,16.)+.5)/16.;
     for(int i=0;i<NDOF;i++){ float r=sqrt((float(i)+jit)/float(NDOF))*uMaxR, th=float(i)*2.39996+rot; vec2 uv=vUv+vec2(cos(th),sin(th))*r/uRes;
      float zs=zOf(uv), cs=coc(zs); if(zs>zc) cs=min(cs,cc*2.); float w=clamp(cs-r+1.,0.,1.); sum+=min(texture2D(tCol,uv).rgb,vec3(30.))*w; ws+=w; }
     sum/=ws;
    #endif
     gl_FragColor=vec4(sum,1.); }` });
  const DU = dofMat.uniforms, smoothMat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, tZ: DU.tZ, uRes: DU.uRes, uFocus: DU.uFocus, uA: DU.uA, uMaxR: DU.uMaxR }, vertexShader: VS, fragmentShader: `
    uniform sampler2D tDiffuse,tZ; uniform vec2 uRes; uniform float uFocus,uA,uMaxR; varying vec2 vUv;
    float coc(vec2 u){ return min(uA*abs(1./uFocus-1./texture2D(tZ,u).x),uMaxR); }
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; float k=smoothstep(1.,3.,coc(vUv));
     if(k>0.){ vec3 s=vec3(0.); float w=0.; for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec2 u=vUv+(vec2(x,y)*2.-1.5)/uRes; float q=smoothstep(.6,2.,coc(u))+1e-4; s+=texture2D(tDiffuse,u).rgb*q; w+=q; } c=mix(c,s/w,k); }
     gl_FragColor=vec4(c,1.); }` }), smoothPass = new ShaderPass(smoothMat);
  const gradeMat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uFrame: { value: 0 }, uSharp: { value: 0 }, uRes: { value: new THREE.Vector2() }, uG: { value: new THREE.Vector4(G.vignette, G.contrast, G.saturation, G.grain) }, uShift: { value: G.aberration } },
    vertexShader: VS, fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uFrame,uSharp,uShift; uniform vec2 uRes; uniform vec4 uG; varying vec2 vUv;
    void main(){ vec2 c=vUv-.5; float d=dot(c,c); vec2 o=c*d*uShift;
     vec3 col=vec3(texture2D(tDiffuse,vUv-o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv+o).b);
     if(uSharp>0.){ vec2 px=1./uRes; vec3 a=texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb, b=texture2D(tDiffuse,vUv-vec2(px.x,0.)).rgb, e=texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb, f=texture2D(tDiffuse,vUv-vec2(0.,px.y)).rgb;
      vec3 lo=min(col,min(min(a,b),min(e,f))), hi=max(col,max(max(a,b),max(e,f))), amt=sqrt(clamp(min(lo,1.-hi)/max(hi,.001),0.,1.))*uSharp; col=(col-(a+b+e+f)*amt)/(1.-4.*amt); }
     col*=mix(1.,1.-uG.x,smoothstep(.08,.55,d*1.6));
     vec3 q=fract(vec3(floor(vUv*uRes).xyx+mod(uFrame*vec3(5.588,3.137,5.588),997.))*.1031); q+=dot(q,q.yzx+33.33); float g=fract((q.x+q.y)*q.z)-.5;
     col=clamp(col,0.,1.); float luma=dot(col,vec3(.299,.587,.114)); col=clamp(mix(vec3(luma),col,uG.z),0.,1.); col=mix(col,col*col*(3.-2.*col),uG.y); gl_FragColor=vec4(col+g*uG.w,1.); }` });
  const composer = new EffectComposer(renderer), bloom = BLOOM && new UnrealBloomPass(new THREE.Vector2(256, 256), ...BLOOM);
  composer.addPass(new ShaderPass(dofMat, 'none')); composer.addPass(smoothPass); if (bloom) composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(new ShaderPass(gradeMat));

  // ---------- size: with a panel the scene moves into the free part of the window ----------
  let pxScale = 1, baseTg = 1, kw = 1, kh = 1, dprNow = Q.dpr, tierNow = 0, tickNo = 0, shadowDue = true;
  function resize() {
    kw = Math.max(1, innerWidth); kh = Math.max(1, innerHeight); const A = kw / kh; dprNow = Math.min(Q.dpr, Math.sqrt(STEPS[tierNow].mp * 1e6 / (kw * kh)));
    renderer.setPixelRatio(dprNow); renderer.setSize(kw, kh, false);
    const w = Math.max(1, Math.floor(kw * dprNow)), h = Math.max(1, Math.floor(kh * dprNow)); sceneRT.setSize(w, h); zRT.setSize(w, h); composer.setPixelRatio(dprNow); composer.setSize(kw, kh); camera.aspect = A;
    if (panel) { const m = panel.center(); baseTg = Math.max(K.halfw / K.dist / A / m.w, K.mintg / m.h); camera.setViewOffset(kw, kh, (.5 - m.x) * kw, (.5 - m.y) * kh, kw, kh); }
    else { baseTg = Math.max(K.halfw / K.dist / A, K.mintg); camera.clearViewOffset(); }
    camera.fov = 2 * Math.atan(baseTg) * 180 / Math.PI; camera.updateProjectionMatrix(); pxScale = h / (2 * baseTg);
    dofMat.uniforms.uRes.value.set(w, h); gradeMat.uniforms.uRes.value.set(w, h);
    if (DOF) { dofMat.uniforms.uMaxR.value = DOF.max * h * (Q.low ? .72 : 1); dofMat.uniforms.uA.value = DOF.power * K.dist * .00625 * h; }
    gradeMat.uniforms.uSharp.value = CHOICE === 'cinema' ? 0 : dprNow < Math.min(DPR, 2) - .02 ? .16 : tierNow > 1 ? .08 : 0;
    S.resize?.({ w, h, px: pxScale, ratio: A, pane: panel ? A * panel.center().w / panel.center().h : A, Q }); tickNo = 0; shadowDue = true;   // pane: aspect of the visible part, differs from ratio when there is a panel
  }
  function setTier(n) {
    tierNow = n; const L = STEPS[n], ms = Math.min(L.ms, Q.ms), dof = DOF ? Math.min(L.dof, Q.ndof) : 0;
    if (sceneRT.samples !== ms) { sceneRT.dispose(); sceneRT.samples = ms; } smoothPass.enabled = dof > 0; if (dofMat.defines.NDOF !== dof) { dofMat.defines.NDOF = dof; dofMat.needsUpdate = true; }
    if (bloom) bloom.enabled = L.glow; resize();
  }

  // ---------- one frame: the whole scene is a function of t (and of the clock, for waves) ----------
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 }, caster = new THREE.Raycaster(), home = { p: new THREE.Vector3(), q: new THREE.Quaternion(), moved: false };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Vector3(), _q = new THREE.Quaternion();
  let live = false, presses = [], rayNow = null;
  const s = { mouse, camera, scene };
  function frame(te, clock = te) {
    const t = ((te % TOTAL) + TOTAL) % TOTAL, f = ((clock / TOTAL) % 1 + 1) % 1;
    if (home.moved) { camera.position.copy(home.p); camera.quaternion.copy(home.q); home.moved = false; }
    if (K.zoom) { const z = K.zoom(t); if (z !== camera.zoom) { camera.zoom = z; camera.updateProjectionMatrix(); } }
    s.t = t; s.f = f; s.clock = clock; s.px = pxScale * camera.zoom; s.tier = tierNow; s.live = live; s.presses = live ? presses : []; s.ray = live ? rayNow : null;
    s.wave = (n, b = 0) => Math.sin(Math.PI * 2 * n * f + b);
    renderer.info.reset(); S.update?.(s);
    camera.updateMatrixWorld(); let focus = S.focus ? S.focus(t, s) : K.dist;
    camera.getWorldDirection(_a);
    if (focus && typeof focus === 'object') { if (focus.isObject3D) { focus.updateWorldMatrix(true, false); _b.setFromMatrixPosition(focus.matrixWorld); } else _b.copy(focus); focus = _b.sub(camera.position).dot(_a); }
    focus = Math.max(focus, K.near * 2);
    // parallax: the camera moves sideways, the point it looks at stays in place
    if (K.parallax && (Math.abs(mouse.x) > 1e-4 || Math.abs(mouse.y) > 1e-4)) {
      home.p.copy(camera.position); home.q.copy(camera.quaternion); home.moved = true; _m.copy(_a).multiplyScalar(focus).add(camera.position);
      camera.position.addScaledVector(_b.setFromMatrixColumn(camera.matrixWorld, 0), mouse.x * K.parallax[0]).addScaledVector(_c.setFromMatrixColumn(camera.matrixWorld, 1), mouse.y * K.parallax[1]);
      _q.setFromUnitVectors(_a, _m.sub(camera.position).normalize()); camera.quaternion.premultiply(_q); camera.updateMatrixWorld();
    }
    dofMat.uniforms.uFocus.value = focus; gradeMat.uniforms.uFrame.value = Math.round(clock * 60) % 997;
    const every = tickNo++ % (SHADOW === 'always' ? 1 : STEPS[tierNow].every) === 0;
    if (SHADOW && (SHADOW === 'single' ? shadowDue : every)) { renderer.shadowMap.needsUpdate = true; shadowDue = false; }
    if (every) S.drawMirror?.(renderer, camera, s);
    renderer.setRenderTarget(sceneRT); renderer.clear(); renderer.render(scene, camera);
    if (dofMat.defines.NDOF) { renderer.setRenderTarget(zRT); zQuad.render(renderer); }
    renderer.setRenderTarget(null); composer.render(); panel?.frame?.(te);
  }
  reattach = () => { resize(); frame(0); };

  let external = false;   // for previews and tests: stops the live loop and draws the moment t, whatever the mouse or the earlier frames did
  window.__frame = (t) => { external = true; live = false; mouse.x = mouse.y = 0; tickNo = 0; shadowDue = true; frame(t); };
  window.__duration = window.__period = TOTAL; window.__coverTime = COVER;
  let state = () => ({ t: s.t }); window.__state = () => ({ ...state(), total: TOTAL, quality: Q.name, tier: tierNow, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles });

  setTier(!ADAPT ? 0 : Q === QUALITY.low ? 1 : Q.low ? 2 : 0);
  renderer.setRenderTarget(sceneRT); const p = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await p;
  for (const t of o.warmup || [TOTAL * .3, TOTAL * .75, COVER]) frame(t);
  if (ADAPT) {   // measure this device and pick a tier
    const g = renderer.getContext(), px = new Uint8Array(4), wait = () => { renderer.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); };
    const measure = () => { let best = 1e9; frame(COVER); wait(); for (let i = 0; i < 3 && (i < 1 || best < 120); i++) { const t0 = performance.now(); frame(COVER + .01 + i * .02); frame(COVER + .02 + i * .02); wait(); best = Math.min(best, (performance.now() - t0) / 2); } return best; };
    for (let ms = measure(); ms > 21 && tierNow < STEPS.length - 1;) {
      const previous = tierNow; setTier(ms > 90 ? STEPS.length - 1 : tierNow + 1); const after = measure();
      if (after > ms * .9) { setTier(previous); break; }   // the lower tier did not help: keep the quality
      ms = after;
    }
  }
  tickNo = 0; frame(0);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); external = true; showError(TEXT.stopped); });

  // ---------- live ----------
  let t = Math.min(Math.max(+(PARAMS.get('start') || 0) || 0, 0), TOTAL - .01), clock = t, old = performance.now(), sumMs = 0, count = 0, ceiling = 0, raisedAt = 0, calm = 0, limitMs = 25, trial = null, pointer = null;
  live = true; state = () => ({ t, clock, presses: presses.length });
  const ndc = (e) => [e.clientX / kw * 2 - 1, 1 - e.clientY / kh * 2], rayAt = (x, y) => { caster.setFromCamera({ x, y }, camera); return caster.ray.clone(); };
  addEventListener('resize', () => { if (!external) resize(); });
  addEventListener('pointermove', (e) => { [mouse.tx, mouse.ty] = ndc(e); pointer = [mouse.tx, mouse.ty]; });
  document.addEventListener('pointerleave', () => { mouse.tx = mouse.ty = 0; pointer = null; });
  if (matchMedia('(pointer: coarse)').matches) for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { mouse.tx = mouse.ty = 0; pointer = null; });
  let down = null;   // a press, not a drag: the scene gets the ray
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY, performance.now()]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || external || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 14 || performance.now() - down[2] > 700) return; down = null;
    const [x, y] = ndc(e), b = { x, y, t, clock, age: 0, ray: rayAt(x, y) }; const accepted = S.press?.(b, s); if (accepted !== false) presses.push(b); if (presses.length > 12) presses.shift();
  });
  document.addEventListener('visibilitychange', () => { old = performance.now(); sumMs = count = calm = 0; });
  const adapt = (avg) => {   // mean of 40 frames: step down when slow, step up again after a long smooth run
    const last = STEPS.length - 1;
    if (trial) {
      if (avg > trial.avg * .9) {   // the lower tier did not help (a 30 Hz display): after two tries the quality comes back
        if (!trial.two && tierNow < last) { trial.two = true; setTier(tierNow + 1); } else { limitMs = avg * 1.3; setTier(trial.tierNow); trial = null; }
        return;
      }
      if (trial.soon) ceiling = trial.tierNow + 1; trial = null;
    }
    if (avg > limitMs && tierNow < last) { trial = { tierNow, avg, soon: raisedAt && clock - raisedAt < 12 }; calm = 0; setTier(Math.min(last, tierNow + (avg > 50 ? 2 : 1))); }
    else if (avg < 17.6) { limitMs = 25; calm += avg * 48; if (calm > 9000 && tierNow > ceiling) { setTier(tierNow - 1); raisedAt = clock; calm = 0; } } else calm = 0;
  };
  const tick = (now) => {
    if (external) return; requestAnimationFrame(tick); const ms = now - old, dt = Math.min(.05, Math.max(0, ms / 1000)); old = now; clock += dt; t += dt;
    if (t >= TOTAL) t -= TOTAL;
    const e = 1 - Math.exp(-dt * 5); mouse.x += (mouse.tx - mouse.x) * e; mouse.y += (mouse.ty - mouse.y) * e;
    for (const b of presses) b.age = clock - b.clock; presses = presses.filter((b) => b.age < (o.pressLife ?? 6)); rayNow = pointer ? rayAt(...pointer) : null;
    frame(t, clock);
    if (ADAPT && ms < 1000) { if (++count > 8) sumMs += Math.min(ms, 150); if (count === 48) { const avg = sumMs / 40; sumMs = count = 0; adapt(avg); } }   // the first 8 frames after a change do not count
  };
  requestAnimationFrame((n) => { old = n; tick(n); requestAnimationFrame(() => { const y = el('loading'); if (y && !window.__error) { y.classList.add('ready'); setTimeout(() => { if (!window.__error) y.remove(); }, 1000); } }); });
  window.__ready = true;
  return { scene, camera, renderer, frame: window.__frame };
}
