// Small scene engine: device quality, camera, image pipeline, live controls and the real form fields
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ease } from './utils.js';

const PARAMS = new URLSearchParams(location.search), CHOICE = PARAMS.get('quality');
export const LANG = PARAMS.get('lang') === 'uz' ? 'uz' : 'en';

// ---------- quality: weak graphics cards and phones are detected ----------
const DPR = devicePixelRatio;
const QUALITY = {
  cinema: { dpr: DPR, dof: 48, detail: 1, samples: 4, text: 1, shadow: 4096, mirror: .5 },
  high:   { dpr: Math.min(DPR, 1.75), dof: 22, detail: 1, samples: 4, text: .75, shadow: 2048, mirror: .4 },
  low:    { dpr: Math.min(DPR, 2.5), dof: 20, detail: .6, samples: 2, text: .6, shadow: 1024, mirror: .3, lite: true },
  lite:   { dpr: Math.min(DPR, 1.5), dof: 16, detail: .6, samples: 2, text: .6, shadow: 1024, mirror: .3, lite: true },
};
for (const q of Object.values(QUALITY)) q.amount = (n) => Math.max(1, Math.round(n * q.detail));
const gpuName = () => { try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } };
const WEAK = /swiftshader|llvmpipe|basic render|software|intel(?!.*\barc\b.*\b[ab]\d{3})|radeon(\(tm\))? (vega \d+ )?graphics|vega \d+ mobile/i;
const STEPS = [   // for slower devices: background blur goes first, sharpness last
  { dof: 99, samples: 4, bloom: true, every: 1, mp: 99 }, { dof: 16, samples: 4, bloom: true, every: 1, mp: 3.4 }, { dof: 0, samples: 2, bloom: true, every: 2, mp: 2.6 },
  { dof: 0, samples: 2, bloom: false, every: 3, mp: 2.1 }, { dof: 0, samples: 0, bloom: false, every: 4, mp: 1.5 }, { dof: 0, samples: 0, bloom: false, every: 4, mp: 1 }];

// what metal and glass reflect: a sky color and a few glowing cards, [width, height, color, power, x, y, z]
function buildEnvironment(renderer, { sky, cards, blur = .02 }) {
  const e = new THREE.Scene(); e.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: sky, side: THREE.BackSide })));
  for (const [w, h, color, power, x, y, z] of cards) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }
  const p = new THREE.PMREMGenerator(renderer), texture = p.fromScene(e, blur, .1, 100).texture; p.dispose(); e.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return texture;
}

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const el = (id) => document.getElementById(id);
const TEXT = LANG === 'uz'
  ? { none: 'Bu qurilmada 3D grafika (WebGL 2) ishga tushmadi.', failed: 'Sahna ochilmadi. Sahifani yangilang.', stopped: 'Sahna to‘xtab qoldi. Yangilash uchun bosing.', empty: 'Ikkala maydonni ham to‘ldiring', ok: 'Xush kelibsiz!' }
  : { none: 'This device could not start 3D graphics (WebGL 2).', failed: 'The scene could not be opened. Please reload the page.', stopped: 'The scene has stopped. Tap to reload.', empty: 'Please fill in both fields', ok: 'Welcome!' };
let failed = false;
function showError(text) {
  failed = true; let box = el('loading'); if (!box) { box = document.createElement('div'); box.id = 'loading'; document.body.append(box); }
  box.className = 'error'; box.setAttribute('role', 'alert'); box.replaceChildren(Object.assign(document.createElement('p'), { textContent: text })); box.onclick = () => location.reload();
}

export async function runScene(o) {
  const canvas = el('stage'); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
  catch (e) { showError(TEXT.none); throw e; }
  try { await start(o, renderer, canvas); } catch (e) { showError(TEXT.failed); throw e; }
}

// o.build() returns the scene: { update, focus, form, resize, drawMirror, onClick }. Only update is required.
// Everything in it depends on time alone, so the last frame of a loop runs into the first one.
async function start(o, renderer, canvas) {
  const TOTAL = o.total, Q = QUALITY[CHOICE] || (matchMedia('(pointer: coarse)').matches ? QUALITY.low : WEAK.test(gpuName()) ? QUALITY.lite : QUALITY.high);
  const ADAPT = CHOICE !== 'high' && CHOICE !== 'cinema', K = { near: .1, far: 200, halfw: 2.3, dist: 10, mintg: .345, parallax: [.35, .2], ...o.cam };
  const DOF = o.dof === false ? null : { power: 1, max: .0085, ...o.dof }, G = { vignette: .28, contrast: .14, saturation: 1.02, grain: .02, aberration: .01, ...o.grade }, SHADOW = o.shadow !== false, ONCE = o.shadow === 'once';   // 'once': nothing that casts a shadow moves

  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = o.exposure ?? 1;
  renderer.shadowMap.enabled = SHADOW; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(o.background); 
  if (o.environment) { scene.environment = buildEnvironment(renderer, o.environment); scene.environmentIntensity = o.environment.power; }   // or build() sets its own
  const camera = new THREE.PerspectiveCamera(38, 1, K.near, K.far); camera.layers.enable(1); camera.position.set(0, 0, K.dist);

  const S = await o.build({ scene, camera, renderer, Q, lang: LANG, total: TOTAL, lite: !!Q.lite }), FORM = S.form;
  // the scene waits at `wait` until the visitor signs in, then goes on from `release`
  const times = FORM && { ready: Math.max(0, o.form.wait - 2), release: o.form.wait + 2.45, press: o.form.wait + 2.85, ...o.form }; if (times) times.close ??= times.press + 1.7;

  // ---------- image pipeline ----------
  const sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: Q.samples }); sceneRT.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
  // depth: nearest of 3x3 pixels, otherwise blurred letter edges get speckled
  const zRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const zMat = new THREE.ShaderMaterial({ uniforms: { tDepth: { value: sceneRT.depthTexture }, uNear: { value: K.near }, uFar: { value: K.far } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: VS, fragmentShader: `
    uniform highp sampler2D tDepth; uniform float uNear,uFar; varying vec2 vUv;
    void main(){ ivec2 p=ivec2(gl_FragCoord.xy), m=textureSize(tDepth,0)-1; float d=1.;
     for(int y=-1;y<2;y++) for(int x=-1;x<2;x++) d=min(d,texelFetch(tDepth,clamp(p+ivec2(x,y),ivec2(0),m),0).x);
     gl_FragColor=vec4(uNear*uFar/(uFar-(uFar-uNear)*d)); }` }), zQuad = new FullScreenQuad(zMat);
  const dofMat = new THREE.ShaderMaterial({ defines: { NDOF: DOF ? Q.dof : 0 },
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
  const composer = new EffectComposer(renderer), bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), ...o.bloom);
  composer.addPass(new ShaderPass(dofMat, 'none')); composer.addPass(smoothPass); composer.addPass(bloomPass); composer.addPass(new OutputPass()); composer.addPass(new ShaderPass(gradeMat));

  // ---------- size ----------
  let pxScale = 1, kw = 1, kh = 1, step = 0, tickNo = 0, shadowDue = true;
  function resize() {
    kw = Math.max(1, innerWidth); kh = Math.max(1, innerHeight); const A = kw / kh, dpr = Math.min(Q.dpr, Math.sqrt(STEPS[step].mp * 1e6 / (kw * kh)));
    renderer.setPixelRatio(dpr); renderer.setSize(kw, kh, false);
    const w = Math.max(1, Math.floor(kw * dpr)), h = Math.max(1, Math.floor(kh * dpr)); sceneRT.setSize(w, h); zRT.setSize(w, h); composer.setPixelRatio(dpr); composer.setSize(kw, kh);
    const tg = Math.max(K.halfw / K.dist / A, K.mintg); camera.aspect = A; camera.fov = 2 * Math.atan(tg) * 180 / Math.PI; camera.updateProjectionMatrix(); pxScale = h / (2 * tg);
    dofMat.uniforms.uRes.value.set(w, h); gradeMat.uniforms.uRes.value.set(w, h);
    if (DOF) { dofMat.uniforms.uMaxR.value = DOF.max * h * (Q.lite ? .72 : 1); dofMat.uniforms.uA.value = DOF.power * K.dist * .00625 * h; }
    gradeMat.uniforms.uSharp.value = CHOICE === 'cinema' ? 0 : dpr < Math.min(DPR, 2) - .02 ? .16 : step > 1 ? .08 : 0;
    S.resize?.({ w, h, px: pxScale, aspect: A }); tickNo = 0; shadowDue = true;
  }
  function setStep(n) {
    step = n; const L = STEPS[n], samples = Math.min(L.samples, Q.samples), dof = DOF ? Math.min(L.dof, Q.dof) : 0;
    if (sceneRT.samples !== samples) { sceneRT.dispose(); sceneRT.samples = samples; } smoothPass.enabled = dof > 0; if (dofMat.defines.NDOF !== dof) { dofMat.defines.NDOF = dof; dofMat.needsUpdate = true; }
    bloomPass.enabled = L.bloom; resize();
  }

  // ---------- one frame: the whole scene is a function of time (and of the clock, for waves) ----------
  let clicks = [];
  const caster = new THREE.Raycaster(), mouse = { x: 0, y: 0, tx: 0, ty: 0 }, typed = { l: '', p: '', f: -1 }, home = { p: new THREE.Vector3(), q: new THREE.Quaternion(), moved: false };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Vector3(), _q = new THREE.Quaternion();
  const s = { camera, scene, times, mouse, typed, hover: 0, shake: 0 };
  function frame(t, clock = t) {
    const f = (clock / TOTAL) % 1;
    if (home.moved) { camera.position.copy(home.p); camera.quaternion.copy(home.q); home.moved = false; }
    if (K.zoom) { const z = K.zoom(t); if (z !== camera.zoom) { camera.zoom = z; camera.updateProjectionMatrix(); } }
    s.t = t; s.f = f; s.clicks = clicks; s.clock = clock; s.px = pxScale * camera.zoom; if (times) s.pressed = ease(times.press - .1, times.press, t) * (1 - ease(times.press + .14, times.press + .35, t));
    s.wave = (n, b = 0) => Math.sin(Math.PI * 2 * n * f + b);   // whole number of waves per loop
    renderer.info.reset(); S.update(s); FORM?.update(s); camera.updateMatrixWorld(); camera.getWorldDirection(_a);
    let focus = S.focus ? S.focus(t, s) : K.dist; if (focus.isVector3) focus = _b.copy(focus).sub(camera.position).dot(_a); focus = Math.max(focus, K.near * 2);   // a distance, or a point to keep sharp
    // parallax: the camera moves sideways, the point it looks at stays in place
    if (K.parallax && (Math.abs(mouse.x) > 1e-4 || Math.abs(mouse.y) > 1e-4)) {
      home.p.copy(camera.position); home.q.copy(camera.quaternion); home.moved = true; _m.copy(_a).multiplyScalar(focus).add(camera.position);
      camera.position.addScaledVector(_b.setFromMatrixColumn(camera.matrixWorld, 0), mouse.x * K.parallax[0]).addScaledVector(_c.setFromMatrixColumn(camera.matrixWorld, 1), mouse.y * K.parallax[1]);
      _q.setFromUnitVectors(_a, _m.sub(camera.position).normalize()); camera.quaternion.premultiply(_q); camera.updateMatrixWorld();
    }
    dofMat.uniforms.uFocus.value = focus; gradeMat.uniforms.uFrame.value = Math.round(clock * 60) % 997;
    if (tickNo++ % STEPS[step].every === 0) { renderer.shadowMap.needsUpdate = SHADOW && (!ONCE || shadowDue); shadowDue = false; S.drawMirror?.(renderer, camera, s); }   // shadows and mirrors skip frames on slow devices
    renderer.setRenderTarget(sceneRT); renderer.clear(); renderer.render(scene, camera);
    if (dofMat.defines.NDOF) { renderer.setRenderTarget(zRT); zQuad.render(renderer); }
    renderer.setRenderTarget(null); composer.render();
  }

  setStep(!ADAPT ? 0 : Q === QUALITY.low ? 1 : Q.lite ? 2 : 0);
  renderer.setRenderTarget(sceneRT); const compiled = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await compiled;
  for (const t of o.warmup) frame(t);
  if (ADAPT) {   // measure this device on a heavy moment and pick a step
    const g = renderer.getContext(), px = new Uint8Array(4), wait = () => { renderer.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); };
    const measure = () => { let best = 1e9; frame(o.heavy); wait(); for (let i = 0; i < 3 && (i < 1 || best < 120); i++) { const t0 = performance.now(); frame(o.heavy + .01 + i * .02); frame(o.heavy + .02 + i * .02); wait(); best = Math.min(best, (performance.now() - t0) / 2); } return best; };
    for (let ms = measure(); ms > 21 && step < STEPS.length - 1;) {
      const prev = step; setStep(ms > 90 ? STEPS.length - 1 : step + 1); const after = measure();
      if (after > ms * .9) { setStep(prev); break; }   // the lower step did not help: keep the quality
      ms = after;
    }
  }
  tickNo = 0; frame(0);

  // ---------- live ----------
  const U = el('username'), P = el('password'), B = el('signin'), say = (m) => { if (!U) return; el('message').textContent = ''; setTimeout(() => { el('message').textContent = m; }, 30); };
  let t = Math.min(Math.max(+PARAMS.get('start') || 0, 0), TOTAL - .01), clock = t, old = performance.now(), free = !!times && t >= times.release, over = 0, shake = 0, lost = false, glide = null, sumMs = 0, frames = 0, ceiling = 0, raisedAt = 0, calm = 0, limitMs = 25, trial = null;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; for (const x of [U, P, B]) if (x) x.style.display = 'none'; showError(TEXT.stopped); });
  addEventListener('resize', () => { if (!lost) resize(); });
  addEventListener('pointermove', (e) => { mouse.tx = e.clientX / kw * 2 - 1; mouse.ty = 1 - e.clientY / kh * 2; });
  let down = null;   // a click or a tap, not a drag
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY, performance.now()]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || lost || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 14 || performance.now() - down[2] > 700) return; down = null;
    const x = e.clientX / kw * 2 - 1, y = 1 - e.clientY / kh * 2, c = { x, y, t, clock, age: 0, ray: null }; caster.setFromCamera({ x, y }, camera); c.ray = caster.ray.clone(); S.onClick?.(c, s); clicks.push(c); if (clicks.length > 12) clicks.shift();
  });
  const recenter = () => { mouse.tx = mouse.ty = 0; }; document.addEventListener('pointerleave', recenter);
  if (matchMedia('(pointer: coarse)').matches) for (const n of ['pointerup', 'pointercancel']) addEventListener(n, recenter);
  document.addEventListener('visibilitychange', () => { old = performance.now(); sumMs = frames = calm = 0; });
  if (FORM) {
    if (LANG === 'uz') { U.setAttribute('aria-label', 'Login'); P.setAttribute('aria-label', 'Parol'); B.textContent = 'Kirish'; el('note').textContent = 'Namoyish: hech narsa yuborilmaydi va saqlanmaydi'; }
    const note = el('note'), hint = note.textContent; let noteTimer = 0;   // an empty field is also reported in the visible note, for 3 seconds
    const warn = (m) => { note.textContent = m || hint; note.classList.toggle('warn', !!m); clearTimeout(noteTimer); if (m) noteTimer = setTimeout(warn, 3000); };
    for (const [n, v] of [['pointerenter', 1], ['pointerleave', 0], ['focus', 1], ['blur', 0]]) B.addEventListener(n, () => { over = v; });
    const signIn = () => { if (free || t < times.ready || lost) return; if (!U.value.trim() || !P.value) { shake = 1; say(TEXT.empty); warn(TEXT.empty); (U.value.trim() ? P : U).focus(); return; } free = true; glide = { t0: t, u: 0 }; say(TEXT.ok); warn(); document.activeElement?.blur(); };
    B.addEventListener('click', signIn); U.addEventListener('keydown', (e) => { if (e.key === 'Enter') P.focus(); }); P.addEventListener('keydown', (e) => { if (e.key === 'Enter') signIn(); });
  }

  const inView = (g) => { for (; g; g = g.parent) if (!g.visible) return false; return true; };
  const place = (e, m, on) => {   // the real field lies exactly over its 3D rectangle
    on = on && inView(m.g); const d = on ? 'block' : 'none'; if (e.style.display !== d) { if (!on && document.activeElement === e) e.blur(); e.style.display = d; } if (!on) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; m.g.updateWorldMatrix(true, false);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { _b.set(a * m.w / 2, b * m.h / 2, m.z).applyMatrix4(m.g.matrixWorld).project(camera); const x = (_b.x + 1) / 2 * kw, y = (1 - _b.y) / 2 * kh; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    e.style.transform = `translate(${x0}px,${y0}px)`; e.style.width = x1 - x0 + 'px'; e.style.height = y1 - y0 + 'px';
  };
  const adapt = (avg) => {   // mean of 40 frames: step down when slow, step up again after a long smooth run
    const last = STEPS.length - 1;
    if (trial) {
      if (avg > trial.ms * .9) {   // the lower step did not help (a 30 Hz display): after two tries the quality comes back
        if (!trial.twice && step < last) { trial.twice = true; setStep(step + 1); } else { limitMs = avg * 1.3; setStep(trial.step); trial = null; }
        return;
      }
      if (trial.soon) ceiling = trial.step + 1; trial = null;
    }
    if (avg > limitMs && step < last) { trial = { step, ms: avg, soon: raisedAt && clock - raisedAt < 12 }; calm = 0; setStep(Math.min(last, step + (avg > 50 ? 2 : 1))); }
    else if (avg < 17.6) { limitMs = 25; calm += avg * 48; if (calm > 9000 && step > ceiling) { setStep(step - 1); raisedAt = clock; calm = 0; } } else calm = 0;
  };
  const tick = (now) => {
    if (lost) return; requestAnimationFrame(tick); const ms = now - old, dt = Math.min(.05, Math.max(0, ms / 1000)); old = now; clock += dt; t += dt;
    if (FORM && !free && t > times.wait) t = times.wait;
    if (glide) {   // after sign-in the wait -> release stretch passes smoothly in 0.35 s and ends at normal speed
      const q = glide, u = q.u = Math.min(1, q.u + dt / .35); t = q.t0 + (times.release - q.t0) * u * u * (3 - 2 * u) + .35 * u * u * (u - 1); if (u === 1) glide = null;
    }
    if (t >= TOTAL) { t -= TOTAL; free = false; if (FORM) U.value = P.value = ''; }
    const e = 1 - Math.exp(-dt * 5); mouse.x += (mouse.tx - mouse.x) * e; mouse.y += (mouse.ty - mouse.y) * e; shake *= Math.exp(-dt * 2.6);
    for (const c of clicks) c.age = clock - c.clock; clicks = clicks.filter((c) => c.age < (o.clickLife ?? 6));
    if (FORM) { const a = document.activeElement, open = t < times.close; Object.assign(typed, { l: open ? U.value : '', p: open ? P.value : '', f: a === U ? 0 : a === P ? 1 : -1 }); }
    s.shake = shake > .03 ? shake : 0; s.hover += ((free ? 0 : over) - s.hover) * (1 - Math.exp(-dt * 12)); frame(t, clock);
    if (FORM) { const on = t >= times.ready && !free; place(U, FORM.fields[0], on); place(P, FORM.fields[1], on); place(B, FORM.button, on); }
    if (ADAPT && ms < 1000) { if (++frames > 8) sumMs += Math.min(ms, 150); if (frames === 48) { const avg = sumMs / 40; sumMs = frames = 0; adapt(avg); } }   // the first 8 frames after a change do not count
  };
  requestAnimationFrame((n) => { old = n; tick(n); requestAnimationFrame(() => { const y = el('loading'); if (y && !failed) { y.classList.add('ready'); setTimeout(() => { if (!failed) y.remove(); }, 1000); } }); });
}
