// SoddaLab mini projects: 03 Samarkand
// Mosaic tiles build a sign-in form on a snowy square, then "2027". No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter)
// URL options: ?quality=high|low|lite|cinema  ?start=seconds  ?lang=uz
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ease, keys } from './utils.js';
import { buildSquare } from './square.js';
import { buildTiles } from './tiles.js';
import { buildSparks } from './sparks.js';

const PR = new URLSearchParams(location.search), LANG = PR.get('lang') === 'uz' ? 'uz' : 'en';
const TOTAL = 22;
const WAIT = 9.25, CLICK = 12.1;

// ---- quality: weak graphics cards and phones are detected ----
const DPR = devicePixelRatio;
const QUALITY = {
  cinema:   { dpr: DPR, shadow: 4096, ndof: 48, mirror: .5, snow: 2600, sparks: 1, ms: 4 },
  high: { dpr: Math.min(DPR, 1.75), shadow: 2048, ndof: 22, mirror: .4, snow: 1800, sparks: 1, ms: 4 },
  low:   { dpr: Math.min(DPR, 2.5), shadow: 1024, ndof: 12, mirror: .3, snow: 900, sparks: .6, ms: 2, low: true },
  lite: { dpr: Math.min(DPR, 1.5), shadow: 1024, ndof: 10, mirror: .3, snow: 800, sparks: .6, ms: 2, low: true },
};
const gpuName = (() => { try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } })();
const WEAK = /swiftshader|llvmpipe|basic render|software|intel(?!.*\barc\b.*\b[ab]\d{3})|radeon(\(tm\))? (vega \d+ )?graphics|vega \d+ mobile/i.test(gpuName);
const CHOICE = PR.get('quality');
const Q = QUALITY[CHOICE] || (matchMedia('(pointer: coarse)').matches ? QUALITY.low : WEAK ? QUALITY.lite : QUALITY.high), LITE = !!Q.low;
const ADAPT = CHOICE !== 'high' && CHOICE !== 'cinema';
const STEPS = [   // steps for slower devices: background blur goes first, sharpness last
  { dof: 99, ms: 4, bloom: true, every: 1, mp: 99 }, { dof: 10, ms: 4, bloom: true, every: 1, mp: 3.4 }, { dof: 0, ms: 2, bloom: true, every: 2, mp: 2.6 },
  { dof: 0, ms: 2, bloom: false, every: 3, mp: 2.1 }, { dof: 0, ms: 0, bloom: false, every: 4, mp: 1.5 }, { dof: 0, ms: 0, bloom: false, every: 4, mp: 1 }];

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('stage'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.info.autoReset = false;

const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b1230);
const camera = new THREE.PerspectiveCamera(38, 1, .5, 260); camera.layers.enable(1);

{ // blue dusk and the warm portal: what glaze and gold reflect
  const e = new THREE.Scene(), q = (w, h, r, k, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  e.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x18244c, side: THREE.BackSide })));
  q(24, 7, 0x6f86d8, 2.2, 0, 14, 4); q(5, 5, 0xffdcae, 15, -7, 8, 8); q(7, 9, 0xffab55, 5, 0, 2, -13); q(3, 7, 0xffc27a, 7, 11, 3, 3); q(12, 1.2, 0xff9f4c, 4, 0, -4, 8); q(3, 3, 0x9db8ff, 5, 8, 9, 7);
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(e, .02).texture; scene.environmentIntensity = .42; p.dispose();
}

const S = buildSquare(scene, Q), TILES = buildTiles(scene, Q, { lang: LANG, sharp: LITE ? .7 : 1 }), SPARKS = buildSparks(scene, Q);

const mouse = { x: 0, y: 0, tx: 0, ty: 0 }, user = { l: '', p: '', f: -1, hover: 0 };   // user: what the visitor typed
let shakeNow = 0; const _b = new THREE.Vector3(), flash = new THREE.Color(), flashDir = new THREE.Vector3(0, .5, -1);

// ---- image pipeline ----
const sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: Q.ms });
sceneRT.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
// depth: the nearest of 3x3 pixels. Otherwise letter edges take the depth of the background and break into dots when blurred
const zRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
const zMat = new THREE.ShaderMaterial({ uniforms: { tDepth: { value: sceneRT.depthTexture }, uNear: { value: camera.near }, uFar: { value: camera.far } }, depthTest: false, depthWrite: false, toneMapped: false,
  vertexShader: VS, fragmentShader: `
  uniform highp sampler2D tDepth; uniform float uNear,uFar; varying vec2 vUv;
  void main(){ ivec2 p=ivec2(gl_FragCoord.xy), m=textureSize(tDepth,0)-1; float d=1.;
   for(int y=-1;y<2;y++) for(int x=-1;x<2;x++) d=min(d,texelFetch(tDepth,clamp(p+ivec2(x,y),ivec2(0),m),0).x);
   gl_FragColor=vec4(uNear*uFar/(uFar-(uFar-uNear)*d)); }` }), zQuad = new FullScreenQuad(zMat);
const dofMat = new THREE.ShaderMaterial({ defines: { NDOF: Q.ndof },
  uniforms: { tCol: { value: sceneRT.texture }, tZ: { value: zRT.texture }, uRes: { value: new THREE.Vector2() }, uFocus: { value: 18 }, uA: { value: 1 }, uMaxR: { value: 8 } },
  vertexShader: VS, fragmentShader: `
  uniform sampler2D tCol; uniform sampler2D tZ; uniform vec2 uRes; uniform float uFocus,uA,uMaxR; varying vec2 vUv;
  float zOf(vec2 uv){ return texture2D(tZ,uv).x; }
  float coc(float z){ return min(uA*abs(1./uFocus-1./z), uMaxR); }
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ float zc=zOf(vUv), cc=coc(zc); vec3 sum=min(texture2D(tCol,vUv).rgb,vec3(30.)); float ws=1.; float rot=h(gl_FragCoord.xy)*6.2831853;
   for(int i=0;i<NDOF;i++){ float r=sqrt((float(i)+.5)/float(NDOF))*uMaxR, th=float(i)*2.39996+rot; vec2 uv=vUv+vec2(cos(th),sin(th))*r/uRes;
    float zs=zOf(uv), cs=coc(zs); if(zs>zc) cs=min(cs,cc*2.); float w=clamp(cs-r+1.,0.,1.); sum+=min(texture2D(tCol,uv).rgb,vec3(30.))*w; ws+=w; }
   gl_FragColor=vec4(sum/ws,1.); }` });
const gradeMat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uFrame: { value: 0 }, uSharp: { value: 0 }, uRes: { value: new THREE.Vector2() } },
  vertexShader: VS, fragmentShader: `
  uniform sampler2D tDiffuse; uniform float uFrame,uSharp; uniform vec2 uRes; varying vec2 vUv;
  void main(){ vec2 c=vUv-.5; float d=dot(c,c); vec2 o=c*d*.010;
   vec3 col=vec3(texture2D(tDiffuse,vUv-o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv+o).b);
   if(uSharp>0.){ vec2 px=1./uRes; vec3 a=texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb, b=texture2D(tDiffuse,vUv-vec2(px.x,0.)).rgb, e=texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb, f=texture2D(tDiffuse,vUv-vec2(0.,px.y)).rgb;
    vec3 lo=min(col,min(min(a,b),min(e,f))), hi=max(col,max(max(a,b),max(e,f))), amt=sqrt(clamp(min(lo,1.-hi)/max(hi,.001),0.,1.))*uSharp; col=(col-(a+b+e+f)*amt)/(1.-4.*amt); }
   col*=mix(1.,.72,smoothstep(.08,.55,d*1.6));
   vec3 q=fract(vec3(floor(vUv*uRes).xyx+mod(uFrame*vec3(5.588,3.137,5.588),997.))*.1031); q+=dot(q,q.yzx+33.33); float g=fract((q.x+q.y)*q.z)-.5;
   col=clamp(col,0.,1.); float luma=dot(col,vec3(.299,.587,.114)); col=mix(vec3(luma),col,1.02); col=mix(col,col*col*(3.-2.*col),.14); gl_FragColor=vec4(col+g*.02,1.); }` });
const composer = new EffectComposer(renderer);
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .26, .5, 2.6);
composer.addPass(new ShaderPass(dofMat, 'none')); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(new ShaderPass(gradeMat));

// ---- size ----
let pxScale = 1, kw = 1, kh = 1, dprNow = Q.dpr, step = 0, tickNo = 0;
const HALFW = 2.3, DIST = 11.2, MINTG = .345;
function resize() {
  kw = innerWidth; kh = innerHeight; const A = kw / kh; dprNow = Math.min(Q.dpr, Math.sqrt(STEPS[step].mp * 1e6 / (kw * kh)));
  renderer.setPixelRatio(dprNow); renderer.setSize(kw, kh, false);
  const w = Math.floor(kw * dprNow), h = Math.floor(kh * dprNow); sceneRT.setSize(w, h); zRT.setSize(w, h); composer.setPixelRatio(dprNow); composer.setSize(kw, kh);
  S.mirrorRT.setSize(Math.floor(w * Q.mirror), Math.floor(h * Q.mirror)); camera.aspect = A;
  const tg = Math.max(HALFW / DIST / A, MINTG);
  camera.fov = 2 * Math.atan(tg) * 180 / Math.PI; camera.updateProjectionMatrix(); pxScale = h / (2 * tg);
  dofMat.uniforms.uRes.value.set(w, h); dofMat.uniforms.uMaxR.value = .0085 * h; dofMat.uniforms.uA.value = 10 * .007 * h; gradeMat.uniforms.uRes.value.set(w, h);
  gradeMat.uniforms.uSharp.value = CHOICE === 'cinema' ? 0 : dprNow < Math.min(DPR, 2) - .02 ? .16 : step > 1 ? .08 : 0;
}
function setStep(n) {
  step = n; const L = STEPS[n], ms = Math.min(L.ms, Q.ms), dof = Math.min(L.dof, Q.ndof);
  if (sceneRT.samples !== ms) { sceneRT.dispose(); sceneRT.samples = ms; } if (dofMat.defines.NDOF !== dof) { dofMat.defines.NDOF = dof; dofMat.needsUpdate = true; }
  bloom.enabled = L.bloom; resize();
}

// ---- frame: the whole scene is a function of t (and of clock for the waves) ----
// after the click the camera pulls back in one long, even move: speed changes only at the ends
const steady = (a, b, t, c = .3) => { const u = Math.min(Math.max((t - a) / (b - a), 0), 1), q = (x) => x < c ? x * x / (2 * c) : x - c / 2; return u <= 1 - c ? q(u) / (1 - c) : 1 - q(1 - u) / (1 - c); };
const CAM_Z = [[0, 17], [5, 11.2], [19, 19.4], [22, 17]], CAM_Y = [[0, 2], [5, 2.95], [19, 2], [22, 2]], CAM_TILT = [[0, .115], [5, .012], [19, .203], [22, .115]],
  camZ = (t) => t < 5 || t > 19 ? keys(t, CAM_Z) : 11.2 + 8.2 * steady(12.2, 17, t), camY = (t) => t < 5 || t > 19 ? keys(t, CAM_Y) : 2.95 - .95 * steady(12.2, 17, t), camTilt = (t) => t < 5 || t > 19 ? keys(t, CAM_TILT) : .012 + .191 * steady(12.2, 16.4, t),
  CAM_FOCUS = [[0, 34], [4.4, 11.2], [12.5, 11.2], [14.4, 35], [19.4, 35], [22, 34]];
function frame(te, clock = te) {
  const t = ((te % TOTAL) + TOTAL) % TOTAL, f = ((clock / TOTAL) % 1 + 1) % 1, to = (n, b = 0) => Math.sin(Math.PI * 2 * n * f + b);
  const pressed = ease(12, 12.1, t) * (1 - ease(12.24, 12.45, t));
  renderer.info.reset();
  const open = ease(12.7, 15, t) * (1 - ease(18.8, 21, t)), glow = .12 + .88 * ease(12.4, 14, t) * (1 - ease(19, 21.4, t)), night = ease(12.3, 15, t) * (1 - ease(18.9, 21.9, t));
  SPARKS.update({ t, f, px: pxScale, clickAt: CLICK, flash, flashDir, button: TILES.button.g });
  S.update({ open, glow, night, f, px: pxScale, flash, flashDir });
  TILES.update({ t, f, clock, hover: user.hover, pressed, typed: user, shake: shakeNow, cam: { y: camY(t), z: camZ(t) } });
  const nx = mouse.x * .55, ny = mouse.y * .3, tilt = camTilt(t) + .0035 * to(2) - ny * .012;
  camera.position.set(.25 + .16 * to(1) + nx, camY(t) + .05 * to(2, 1) + ny, camZ(t) + .1 * to(1, 2));
  camera.lookAt(camera.position.x * .72 - nx * .4 - .1, camera.position.y + Math.tan(tilt) * 12, camera.position.z - 12); camera.updateMatrixWorld();
  dofMat.uniforms.uFocus.value = keys(t, CAM_FOCUS); gradeMat.uniforms.uFrame.value = Math.round(clock * 60) % 997;
  if (tickNo++ % STEPS[step].every === 0) { renderer.shadowMap.needsUpdate = true; S.drawMirror(renderer, camera); }
  renderer.setRenderTarget(sceneRT); renderer.clear(); renderer.render(scene, camera); if (dofMat.defines.NDOF) { renderer.setRenderTarget(zRT); zQuad.render(renderer); } renderer.setRenderTarget(null); composer.render();
}

setStep(!ADAPT ? 0 : Q === QUALITY.low ? 1 : LITE ? 2 : 0);
{ renderer.setRenderTarget(sceneRT); const ready = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await ready; }
frame(7); frame(15);
if (ADAPT) {   // measure the device behind the loading screen and start at a step it can hold
  const g = renderer.getContext(), px = new Uint8Array(4), wait = () => { renderer.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); };
  const measure = () => { let best = 1e9; frame(9.6); wait(); for (let i = 0; i < 3 && (i < 1 || best < 120); i++) { const t0 = performance.now(); frame(9.7 + i * .02); frame(9.71 + i * .02); wait(); best = Math.min(best, (performance.now() - t0) / 2); } return best; };
  for (let ms = measure(); ms > 21 && step < STEPS.length - 1;) {
    const prev = step; setStep(ms > 90 ? STEPS.length - 1 : step + 1); const after = measure();
    if (after > ms * .9) { setStep(prev); break; }   // a lower step did not help: the slowness was random, keep the quality
    ms = after;
  }
}
tickNo = 0; frame(0);

// ---- live mode ----
{
  const el = (n) => document.getElementById(n), L = el('username'), P = el('password'), K = el('signin'), X = el('message');
  const M = LANG === 'uz' ? { empty: 'Ikkala maydonni ham to‘ldiring', ok: 'Xush kelibsiz!' } : { empty: 'Please fill in both fields', ok: 'Welcome!' };
  if (LANG === 'uz') { L.setAttribute('aria-label', 'Login'); P.setAttribute('aria-label', 'Parol'); K.textContent = 'Kirish'; el('note').textContent = 'Namoyish: hech narsa yuborilmaydi va saqlanmaydi'; }
  let t = +PR.get('start') || 0, clock = t, old = performance.now(), free = t > WAIT, hover = 0, hoverTarget = 0, shake = 0, avgMs = 16, frames = 0, ceiling = 0, lastUp = 0, calm = 0;
  addEventListener('resize', resize);
  addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = 1 - e.clientY / innerHeight * 2; });
  K.addEventListener('pointerenter', () => { hoverTarget = 1; }); K.addEventListener('pointerleave', () => { hoverTarget = 0; }); K.addEventListener('focus', () => { hoverTarget = 1; }); K.addEventListener('blur', () => { hoverTarget = 0; });
  const submit = () => { if (free || t < 7) return; if (!L.value.trim() || !P.value) { shake = 1; X.textContent = ''; setTimeout(() => { X.textContent = M.empty; }, 30); (L.value.trim() ? P : L).focus(); return; } free = true; X.textContent = M.ok; document.activeElement.blur(); };
  K.addEventListener('click', submit); L.addEventListener('keydown', (e) => { if (e.key === 'Enter') P.focus(); }); P.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  const place = (e, g, w, h, show) => { e.style.display = show ? 'block' : 'none'; if (!show) return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { _b.set(a * w / 2, b * h / 2, .1).applyMatrix4(g.matrixWorld).project(camera); const x = (_b.x + 1) / 2 * innerWidth, y = (1 - _b.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    e.style.transform = `translate(${x0}px,${y0}px)`; e.style.width = x1 - x0 + 'px'; e.style.height = y1 - y0 + 'px'; };
  const tick = (now) => {
    requestAnimationFrame(tick); const ms = now - old, dt = Math.min(.05, ms / 1000); old = now; clock += dt; t += dt;
    if (!free && t > WAIT) t = Math.min(t, WAIT); if (free && t < 11.7) t = 11.7 + dt;
    if (t >= TOTAL) { t -= TOTAL; free = false; L.value = P.value = ''; }
    const e = 1 - Math.exp(-dt * 5); mouse.x += (mouse.tx - mouse.x) * e; mouse.y += (mouse.ty - mouse.y) * e; hover += ((free ? 0 : hoverTarget) - hover) * (1 - Math.exp(-dt * 12)); shake *= Math.exp(-dt * 2.6); shakeNow = shake > .03 ? shake : 0;
    const f = document.activeElement === L ? 0 : document.activeElement === P ? 1 : -1;
    Object.assign(user, { l: L.value, p: P.value, f, hover });
    frame(t, clock);
    const show = t > 7 && !free; place(L, TILES.fields[0].g, TILES.fields[0].w, TILES.fields[0].h, show); place(P, TILES.fields[1].g, TILES.fields[1].w, TILES.fields[1].h, show); place(K, TILES.button.g, TILES.button.w, TILES.button.h, show);
    if (ADAPT && ms < 1000) {   // slow: step down; smooth for a while: step up
      avgMs += (Math.min(ms, 150) - avgMs) * .06; frames++;
      if (frames > 45 && avgMs > 25 && step < STEPS.length - 1) { if (lastUp && clock - lastUp < 12) ceiling = step + 1; setStep(step + (avgMs > 50 && step < STEPS.length - 2 ? 2 : 1)); frames = 0; calm = 0; avgMs = 16; }
      else if (avgMs < 17.6) { calm += ms; if (calm > 9000 && step > ceiling) { setStep(step - 1); lastUp = clock; frames = 0; calm = 0; } } else calm = 0;
    }
  };
  requestAnimationFrame((n) => { old = n; tick(n); requestAnimationFrame(() => { const y = el('loading'); y.classList.add('ready'); setTimeout(() => { if (!y.classList.contains('error')) y.remove(); }, 1000); }); });
}
