// SoddaLab mini projects: 02 Puppeteer
// A wooden puppet hands you a sign-in form, then the show goes on. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter)
// URL options: ?quality=high|low|lite|cinema  ?start=seconds  ?lang=uz
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ease, lerp, keys, Cord } from './utils.js';
import { buildStage } from './stage.js';
import { buildPuppet, SCALE } from './puppet.js';
import { buildBoards } from './boards.js';
import { buildNight, buildSparks } from './night.js';

const PR = new URLSearchParams(location.search), LANG = PR.get('lang') === 'uz' ? 'uz' : 'en';
const TOTAL = 22;
const WAIT = 9.25, CLICK = 12.1, PI2 = Math.PI * 2, W = PI2 / TOTAL;

// ---- quality ----
const QUALITY = {
  cinema: { dpr: devicePixelRatio, shadow: 4096, curtain: 220, ndof: 48, mirror: .5, snow: 2200, puffs: 18, ms: 4 },
  high: { dpr: Math.min(devicePixelRatio, 1.75), shadow: 2048, curtain: 160, ndof: 22, mirror: .4, snow: 1500, puffs: 12, ms: 4 },
  low: { dpr: Math.min(devicePixelRatio, 2.5), shadow: 1024, curtain: 96, ndof: 12, mirror: .3, snow: 800, puffs: 8, ms: 2 },
  lite: { dpr: Math.min(devicePixelRatio, 1.5), shadow: 1024, curtain: 80, ndof: 10, mirror: .3, snow: 700, puffs: 6, ms: 2 },
};
// The browser says which graphics chip it uses: built-in (Intel, AMD APU) and software renderers start from the light scene.
const gpuName = (() => { try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } })();
const WEAK = /swiftshader|llvmpipe|basic render|software|intel(?!.*\barc\b.*\b[ab]\d{3})|radeon(\(tm\))? (vega \d+ )?graphics|vega \d+ mobile/i.test(gpuName);
const CHOICE = PR.get('quality');
const Q = QUALITY[CHOICE] || (matchMedia('(pointer: coarse)').matches ? QUALITY.low : WEAK ? QUALITY.lite : QUALITY.high), LITE = Q === QUALITY.lite || Q === QUALITY.low;
// Steps for slower devices: effects go first, sharpness last. mp = most megapixels to draw, every = shadows and mirror refresh once in N frames.
const STEPS = [
  { dof: 99, ms: 4, bloom: true, every: 1, mp: 99 },
  { dof: 10, ms: 4, bloom: true, every: 1, mp: 3.4 },
  { dof: 0, ms: 2, bloom: true, every: 2, mp: 2.6 },
  { dof: 0, ms: 2, bloom: false, every: 3, mp: 2.1 },
  { dof: 0, ms: 0, bloom: false, every: 4, mp: 1.5 },
  { dof: 0, ms: 0, bloom: false, every: 4, mp: 1 },
];
const ADAPT = CHOICE !== 'high' && CHOICE !== 'cinema';

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('stage'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.info.autoReset = false;

const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030201);
const camera = new THREE.PerspectiveCamera(34, 1, .5, 140); camera.layers.enable(1);

{ // warm theatre hall: reflections for lacquer and gold
  const e = new THREE.Scene(), q = (w, h, r, k, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  e.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x1a0d07, side: THREE.BackSide })));
  q(5, 5, 0xffd9a0, 14, 4, 9, 7); q(3, 6, 0xffb060, 7, -9, 4, 3); q(9, 1.2, 0xff9a48, 6, 0, -3, 9); q(3, 3, 0x7f9cff, 2.4, 6, 5, -8);
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(e, .03).texture; scene.environmentIntensity = .28; p.dispose();
}

const S = buildStage(scene, Q), QG = buildPuppet(scene, S), BOARDS = buildBoards(scene, S, { lang: LANG, sharp: Q === QUALITY.low ? .85 : 1 });
if (LITE) {   // fewer lights and simpler cloth: shaders become shorter
  S.footlights.forEach((l, i) => { if (i) l.visible = false; else { l.position.x = 0; l.intensity *= 3; l.distance = 11; } });
  scene.traverse((o) => { if (o.material?.sheen) o.material.sheen = 0; });
}
const NIGHT = buildNight(scene, Q);
const sparksClick = buildSparks(scene, 90, 11, { power: 2.6 }), sparksCut = buildSparks(scene, 46, 23, { power: 1.5, life: .6 }), sparksJoin = buildSparks(scene, 34, 37, { power: 1.1, life: .6 });
const ropeCord = new Cord(S.rope, .075, 60, 12); scene.add(ropeCord);
const flash = new THREE.HemisphereLight(0xffffff, 0x000000, 0); scene.add(flash);

// ---- hanging stars and moon ----
const DECOR = [];
{
  const star = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .43 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; };
  const moon = () => { const s = new THREE.Shape(); s.absarc(0, 0, 1, .62, PI2 - .62, false); s.absarc(.52, 0, .66, PI2 - 1.1, 1.1, true); s.closePath(); return s; };
  for (const [shape, r, x, y, z, f] of [[star, .32, -1.95, 6.35, -.7, 0], [star, .24, 1.35, 7.35, -1.3, 2], [star, .3, 2.05, 5.75, -.5, 4], [moon, .5, -1.15, 7.45, -1.2, 5]]) {
    const g = new THREE.ExtrudeGeometry(shape(), { depth: .16, bevelEnabled: true, bevelThickness: .09, bevelSize: .07, bevelSegments: 5, curveSegments: 40 }); g.translate(0, 0, -.08); g.scale(r, r, r);
    const m = new THREE.Mesh(g, S.goldMat); m.castShadow = true; const cord = new Cord(S.cord, .008, 4, 5), o = new THREE.Group(); o.add(m); scene.add(o, cord);
    const h = shape === moon ? r * .84 : r; DECOR.push({ o, m, cord, x, y, z, f, h, moon: shape === moon });
  }
}

// ---- puppet poses ----
const amb = (n, f = 0) => Math.sin(W * n * clockNow + f); let clockNow = 0;
const POSE = () => ({ x: 0, y: 0, z: 0, ry: 0, rx: 0, rz: 0, crouch: 0, bx: 0, by: 0, bz: 0, eye: 1, nx: 0, ny: 0, smile: .7, brow: 0,
  lx: -.8, ly: .95, lz: .15, rqx: .8, rqy: .95, rqz: .15, lkx: 0, lky: 0, lkz: 0, rkx: 0, rky: 0, rkz: 0, lm: .15, rm: .15,
  ox: -.27, moon: .22, oz: .02, px: .27, py: .22, pz: .02, u0: 0, u1: 0, dx: 0, dz: 0, cx: 0, cy: 7.4, cz: .1, crz: 0, crx: 0 });
const blend = (a, b, k) => { if (k <= 0) return a; const o = {}; for (const n in a) o[n] = a[n] + (b[n] - a[n]) * k; return o; };

function dance(t) {                       // dance on strings: 18 beats, weight shifts every two
  const f = PI2 * 18 * t / TOTAL, s = Math.sin(f / 2), c = Math.cos(f / 2), a = Math.max(0, s), b = Math.max(0, -s), hop = Math.abs(Math.cos(f / 2));
  return { ...POSE(), x: .24 * s, y: .52 + .34 * hop, ry: .38 * Math.sin(W * 3 * t), rx: .05 + .05 * Math.cos(f), rz: -.13 * s, crouch: .02,
    bx: .06 * Math.cos(f), by: .16 * Math.sin(W * 3 * t + .5), bz: .2 * Math.sin(f / 2 - .5), eye: 1, nx: .3 * s, ny: .15, smile: 1, brow: .5,
    lx: -1.08, ly: 1.85 + .62 * Math.sin(f / 2 + .4), lz: .42 + .1 * c, rqx: 1.08, rqy: 1.85 - .62 * Math.sin(f / 2 + .4), rqz: .42 - .1 * c, lkz: .35 * s, rkz: .35 * s, lm: .1, rm: .1,
    ox: -.33 - .12 * a, moon: .16 + .34 * a, oz: .06 + .5 * a, px: .33 + .12 * b, py: .16 + .34 * b, pz: .06 + .5 * b, u0: .35 - .75 * a, u1: .35 - .75 * b,
    dx: -.16 * c, dz: .22 * Math.sin(f / 2 - .9), cx: .1 * Math.sin(f / 2 + .5), cy: 7.42 + .1 * hop, crz: .2 * Math.sin(f / 2 + .7), crx: .09 * Math.sin(f + .4) };
}
const PULLS = [6.0, 6.9, 7.8];
const pulled = (t) => PULLS.reduce((s, a) => s + ease(a, a + .5, t), 0);           // 0..3
const strain = (t) => Math.max(...PULLS.map((a) => ease(a - .12, a + .2, t) * (1 - ease(a + .42, a + .8, t))));
function pull(t) {
  const k = strain(t);
  return { ...POSE(), x: 1.18 - .12 * k, z: .62, ry: .62, rx: -.05 - .2 * k, rz: -.05 * k, crouch: .05 + .2 * k, bx: .1 - .16 * k, by: -.05, bz: -.1 * k, eye: lerp(1, 0, ease(.1, .45, k)), nx: .4, ny: .3 - .2 * k,
    smile: .75 - .35 * k, brow: -.6 * k, lm: 1, rm: 1, ox: -.36, oz: .16, px: .34, pz: -.12 - .12 * k, dx: -.1 * k, dz: .14 * k, cx: .86, cy: 7.55, cz: .45, crz: -.08 + .05 * k };
}
function waiting(p) {                      // holds the rope and presents the boards
  const n = amb(9);
  return { ...POSE(), x: 1.18, z: .62, ry: .12, rx: .01 * n, rz: .015 * amb(5), crouch: .01 + .012 * n, bx: .05 - p.ny * .16 + .02 * n, by: -.16 + p.nx * .28, bz: .07 + .05 * amb(4, 1), eye: 1, nx: p.nx, ny: p.ny,
    smile: 1, brow: .35 + .3 * p.joy, lx: -1.0, ly: 1.42 + .04 * n, lz: .6, lkx: -.5, lky: 0, lkz: .5, lm: 0, rm: 1, ox: -.32, oz: .1, px: .3, pz: -.06,
    dz: .05 * amb(5, .6), dx: .04 * n, cx: .92 + .04 * amb(3), cy: 7.55 + .04 * n, cz: .45, crz: -.04 + .05 * amb(4) };
}
function greet(t) {                       // free: wonder and waving
  const s = Math.sin(PI2 * 2.1 * (t - 13));
  return { ...POSE(), x: .3, z: .7, ry: -.06, rx: -.05, rz: .05, crouch: .02 + .02 * s, bx: -.1, by: .08, bz: .13 + .03 * s, eye: 1, nx: 0, ny: .05, smile: 1, brow: .9,
    lx: -.92, ly: 1.12, lz: .3, lkz: -.2, rqx: 1.05 + .22 * s, rqy: 2.5, rqz: .4, rkz: -.35 * s, lm: 0, rm: 0, ox: -.31, px: .31, dz: .07 * s };
}
const BOW = () => ({ ...POSE(), x: .3, z: .7, ry: -.1, rx: .82, crouch: .05, bx: .34, by: 0, bz: .04, eye: 0, smile: 1, brow: .3, lx: -1.45, ly: 1.5, lz: .5, lkz: -.4, lm: 0, rqx: .08, rqy: 1.12, rqz: .72, rkx: 0, rky: -1.2, rm: .3,
  ox: -.3, oz: .12, px: .3, pz: -.1, dx: -.2 });
const blink = (s) => { let k = 1; for (const a of [2.1, 9.75, 11.35, 14.7, 18.35, 19.1]) k = Math.min(k, Math.abs(s - a) / .085); return ease(0, 1, Math.min(1, k)); };

function fromWorld(p, x, y, z, i) {        // world point -> puppet space
  const dx = x - p.x, dz = z - p.z, c = Math.cos(p.ry), s = Math.sin(p.ry), n = i ? 'rq' : 'l';
  return { [n + 'x']: (c * dx - s * dz) / SCALE, [n + 'y']: (y - p.y) / SCALE, [n + 'z']: (s * dx + c * dz) / SCALE };
}
// rope: x, z in the world, bends towards the puppet when pulled
const AR = { x: 2.02, z: 1.02 };
const ropeLift = (t) => keys(t, [[0, 6], [4.6, 6], [5.5, 0], [12.5, 0], [13.6, 7.2], [18.9, 7.2], [19.2, 6], [22, 6]]);

function pose(t, m) {
  let p = dance(t);
  p = blend(p, pull(t), ease(4.25, 5.5, t));
  p = blend(p, waiting(m), ease(8.45, 9.2, t));
  p = blend(p, greet(t), ease(12.75, 13.45, t));
  p = blend(p, BOW(), ease(15.3, 16.05, t));
  const stand = { ...greet(t), lx: -.85, ly: 1.0, rqx: .85, rqy: 1.0, rqz: .25, rkz: 0, ny: .7, bx: -.28, bz: 0 };
  p = blend(p, stand, ease(17.15, 17.95, t));
  p = blend(p, dance(t), ease(19.95, 21.5, t));
  // hops
  const hop = (a, b, h) => { const u = ease(a, b, t); return 4 * h * u * (1 - u); };
  const settle = (a) => { const u = t - a; return u < 0 ? 0 : .26 * Math.exp(-7 * u) * Math.sin(Math.min(u * 11, Math.PI)); };
  if (t > 3 && t < 6) p.y = Math.max(0, p.y);
  p.x += keys(t, [[0, 0], [17.9, 0], [18.7, -.28], [22, 0]]) * (1 - ease(19.95, 21.5, t));
  p.y += hop(12.42, 12.86, .34) + hop(13.0, 13.4, .2) + hop(18.05, 18.55, .3);
  p.crouch += settle(5.45) + settle(12.86) + settle(13.4) + settle(18.55) + .16 * ease(17.85, 18.02, t) * (1 - ease(18.05, 18.2, t));
  if (t > 12.3 && t < 13.5) { const k = ease(12.36, 12.5, t) * (1 - ease(13.1, 13.5, t)); p.brow = lerp(p.brow, 1.2, k); p.ly += .7 * k; p.rqy += .55 * k; p.bx -= .12 * k; }
  // gripping the rope
  const gripL = ease(5.0, 5.7, t) * (1 - ease(8.45, 8.85, t)), gripR = ease(4.9, 5.6, t) * (1 - ease(12.38, 12.5, t));
  if (gripL > 0 || gripR > 0) {
    const h = (delay) => { let y = 3.25; for (const a of PULLS) y += -1.15 * ease(a, a + .5, t) + (a < 7.5 ? 1.15 * ease(a + .52 + delay, a + .82 + delay, t) : 1.15 * ease(a + .7, a + 1.3, t)); return y; };
    const k = strain(t), yR = h(.05) - .1, yL = h(0) - .5, ex = AR.x - .16 * k;
    Object.assign(p, blend(p, { ...p, ...fromWorld(p, ex, yR, AR.z, 1) }, gripR)); Object.assign(p, blend(p, { ...p, ...fromWorld(p, ex, yL, AR.z, 0) }, gripL));
  }
  return p;
}

const _q = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const applyPose = (p, cut, shake) => QG.update({ x: p.x, y: p.y, z: p.z, ry: p.ry, rx: p.rx, rz: p.rz, crouch: p.crouch, head: [p.bx, p.by, p.bz], eye: p.eye, gaze: [p.nx, p.ny], smile: p.smile, brow: p.brow,
  hand: [_q[0].set(p.lx, p.ly, p.lz), _q[1].set(p.rqx, p.rqy, p.rqz)], palm: [[p.lkx, p.lky, p.lkz], [p.rkx, p.rky, p.rkz]], fist: [p.lm, p.rm],
  foot: [_q[2].set(p.ox, p.moon, p.oz), _q[3].set(p.px, p.py, p.pz)], toe: [p.u0, p.u1], tail: [p.dx, p.dz], cross: { x: p.cx, y: p.cy, z: p.cz, rz: p.crz, rx: p.crx }, cut, shake });

// ---- boards ----
const HEIGHTS = [8.9, 4.0, 1.75, 0];
function boardState(t) {
  let y = HEIGHTS[0]; PULLS.forEach((a, i) => { y += (HEIGHTS[i + 1] - HEIGHTS[i]) * ease(a, a + .5, t); const u = t - a - .5; if (u > 0) y += .14 * Math.exp(-5 * u) * Math.sin(u * 15); });
  y += 8.9 * ease(12.6, 13.75, t);
  const swing = (delay, w) => { let s = 0; PULLS.forEach((a, i) => { const u = t - a - .28 - delay; if (u > 0) s += (i % 2 ? -1 : 1) * .06 * Math.exp(-1.25 * u) * Math.sin(w * u); }); const v = t - CLICK - delay; if (v > 0) s += .035 * Math.exp(-1.6 * v) * Math.sin(w * v); return s; };
  const n = ease(8, 10, t) * (1 - ease(12, 13, t));
  return { drop: y, a: [swing(0, 5.2) + .006 * n * amb(5), -swing(.1, 6.1) * 1.2 + .008 * n * amb(6, 1), swing(.2, 7) * 1.5 + .011 * n * amb(7, 2)], e: .05 * strain(t) + .008 * n * amb(4), pressed: ease(12.0, 12.1, t) * (1 - ease(12.24, 12.45, t)) };
}

// ---- pointer and state ----
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
const user = { l: '', p: '', f: -1, hover: 0, nx: -.6, ny: .2, joy: 0 };                         // what the visitor typed
const _a = new THREE.Vector3(), _b = new THREE.Vector3();

// ---- camera ----
const CAM = (t) => ({ z: keys(t, [[0, 15.6], [3.4, 15.9], [5.8, 18], [9, 17.7], [12.1, 16.6], [13.5, 18.2], [16.6, 17.1], [18.6, 17.8], [22, 15.6]]),
  y: keys(t, [[0, 4.35], [3.4, 4.35], [5.8, 4.4], [12.1, 4.3], [13.5, 4.65], [16.6, 4.35], [22, 4.35]]), x: keys(t, [[0, 0], [12.1, 0], [13.5, .25], [17, .15], [19.5, 0], [22, 0]]) });

// landscape phones: the frame is low, so move closer to the boards and the puppet (z: zoom, y: centre shift)
const CLOSE = (t) => ({ z: keys(t, [[0, 1.14], [5.4, 1.14], [8.4, 1.72], [12.3, 1.72], [14, 1.4], [17.6, 1.4], [19.8, 1.14], [22, 1.14]]), y: keys(t, [[0, -.05], [5.4, -.05], [8.4, -.68], [12.3, -.68], [14, -.55], [17.6, -.55], [19.8, -.05], [22, -.05]]) });

// ---- image pipeline ----
const sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: Q.ms });
sceneRT.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const dofMat = new THREE.ShaderMaterial({ defines: { NDOF: Q.ndof },
  uniforms: { tCol: { value: sceneRT.texture }, tDepth: { value: sceneRT.depthTexture }, uRes: { value: new THREE.Vector2() }, uNear: { value: camera.near }, uFar: { value: camera.far }, uFocus: { value: 18 }, uA: { value: 1 }, uMaxR: { value: 8 } },
  vertexShader: VS, fragmentShader: `
  uniform sampler2D tCol; uniform sampler2D tDepth; uniform vec2 uRes; uniform float uNear,uFar,uFocus,uA,uMaxR; varying vec2 vUv;
  float zOf(vec2 uv){ float d=texture2D(tDepth,uv).x; return (uNear*uFar)/((uFar-uNear)*d-uFar)*-1.; }
  float coc(float z){ return min(uA*abs(1./uFocus-1./z), uMaxR); }
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ float zc=zOf(vUv), cc=coc(zc); vec3 sum=min(texture2D(tCol,vUv).rgb,vec3(30.)); float ws=1.; float rot=h(gl_FragCoord.xy)*6.2831853;
   for(int i=0;i<NDOF;i++){ float r=sqrt((float(i)+.5)/float(NDOF))*uMaxR, th=float(i)*2.39996+rot; vec2 uv=vUv+vec2(cos(th),sin(th))*r/uRes;
    float zs=zOf(uv), cs=coc(zs); if(zs>zc) cs=min(cs,cc*2.); float w=clamp(cs-r+1.,0.,1.); sum+=min(texture2D(tCol,uv).rgb,vec3(30.))*w; ws+=w; }
   gl_FragColor=vec4(sum/ws,1.); }` });
const gradeMat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uFrame: { value: 0 }, uRes: { value: new THREE.Vector2() }, uSharp: { value: 0 } },
  vertexShader: VS, fragmentShader: `
  uniform sampler2D tDiffuse; uniform float uFrame,uSharp; uniform vec2 uRes; varying vec2 vUv;
  void main(){ vec2 c=vUv-.5; float d=dot(c,c); vec2 o=c*d*.010;
   vec3 col=vec3(texture2D(tDiffuse,vUv-o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv+o).b);
   if(uSharp>0.){ vec2 px=1./uRes; vec3 a=texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb, b=texture2D(tDiffuse,vUv-vec2(px.x,0.)).rgb, e=texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb, f=texture2D(tDiffuse,vUv-vec2(0.,px.y)).rgb;
    vec3 lo=min(col,min(min(a,b),min(e,f))), hi=max(col,max(max(a,b),max(e,f))), amt=sqrt(clamp(min(lo,1.-hi)/max(hi,.001),0.,1.))*uSharp; col=(col-(a+b+e+f)*amt)/(1.-4.*amt); }
   col*=mix(1.,.72,smoothstep(.08,.55,d*1.6));
   vec3 q=fract(vec3(floor(vUv*uRes).xyx+mod(uFrame*vec3(5.588,3.137,5.588),997.))*.1031); q+=dot(q,q.yzx+33.33); float g=fract((q.x+q.y)*q.z)-.5;
   col=clamp(col,0.,1.); float yo=dot(col,vec3(.299,.587,.114)); col=mix(vec3(yo),col,.86); col=mix(col,col*col*(3.-2.*col),.14); gl_FragColor=vec4(col+g*.02,1.); }` });
const composer = new EffectComposer(renderer);
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .26, .5, 2.6);
composer.addPass(new ShaderPass(dofMat, 'none')); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(new ShaderPass(gradeMat));

// ---- size ----
let lowWide = false, baseTg = 1, pxScale = 1, kw = 1, kh = 1, dprNow = Q.dpr, step = 0, tickNo = 0;
function setStep(n) {
  step = n; const L = STEPS[n], ms = Math.min(L.ms, Q.ms), dof = Math.min(L.dof, Q.ndof);
  if (sceneRT.samples !== ms) { sceneRT.dispose(); sceneRT.samples = ms; }
  if (dofMat.defines.NDOF !== dof) { dofMat.defines.NDOF = dof; dofMat.needsUpdate = true; }
  bloom.enabled = L.bloom; resize();
}
function resize() {
  kw = innerWidth; kh = innerHeight; const A = kw / kh; dprNow = Math.min(Q.dpr, Math.sqrt(STEPS[step].mp * 1e6 / (kw * kh))); renderer.setPixelRatio(dprNow); renderer.setSize(kw, kh, false);
  const w = Math.floor(kw * dprNow), h = Math.floor(kh * dprNow); sceneRT.setSize(w, h); composer.setPixelRatio(dprNow); composer.setSize(kw, kh);
  S.mirrorRT.setSize(Math.floor(w * Q.mirror), Math.floor(h * Q.mirror)); camera.aspect = A;
  const tg = Math.max(3.1 / 18 / A, Math.tan(17 * Math.PI / 180));
  camera.fov = 2 * Math.atan(tg) * 180 / Math.PI; camera.zoom = 1; camera.updateProjectionMatrix(); pxScale = h / (2 * tg); baseTg = tg; lowWide = kh <= 500 && A >= 1.9;
  dofMat.uniforms.uRes.value.set(w, h); dofMat.uniforms.uMaxR.value = .007 * h; dofMat.uniforms.uA.value = 7 * .007 * h; gradeMat.uniforms.uRes.value.set(w, h); gradeMat.uniforms.uSharp.value = CHOICE === 'cinema' ? 0 : dprNow < Math.min(devicePixelRatio, 2) - .02 ? .16 : step > 1 ? .08 : 0;
}

// ---- frame ----
const look = { nx: -.6, ny: .2, joy: 0 };
let headShake = 0;
function frame(t, clock = t) {
  t = ((t % TOTAL) + TOTAL) % TOTAL; clockNow = clock;
  const near = lowWide ? CLOSE(t) : null; if (near) { camera.zoom = near.z; camera.updateProjectionMatrix(); pxScale = kh * dprNow * near.z / (2 * baseTg); }
  const val = user;
  const th = boardState(t); const hover = user.hover;
  BOARDS.update({ ...th, hover: hover }); BOARDS.g0.updateMatrixWorld(true); BOARDS.welcome(t);
  BOARDS.fields.forEach((m, i) => { const text = i ? val.p : val.l, focused = i === val.f; m.draw(i ? '•'.repeat(text.length) : text, focused ? (clock * 1.6 % 1 < .55 ? 1 : 0) : 0, focused ? 1 : 0); });
  BOARDS.button.g.getWorldPosition(_a);
  // gaze
  look.nx = user.nx; look.ny = user.ny; look.joy = user.joy;
  const p = pose(t, look); if (headShake) p.by += .3 * headShake * Math.sin(clock * 17);
  p.eye *= blink(((clock % TOTAL) + TOTAL) % TOTAL);
  // cross: goes up after the strings are cut, returns at the end
  const cut = ease(12.34, 12.7, t) * (1 - ease(19.35, 19.9, t)), kt = ease(12.7, 13.9, t) * (1 - ease(18.5, 19.5, t));
  if (t > 12.3 && t < 21.6) { p.cx = lerp(p.cx, keys(t, [[12.3, .92], [18.5, .55], [19.5, .05], [22, 0]]), ease(12.3, 12.8, t) * (1 - ease(20, 21.5, t))); p.cy = lerp(p.cy, 7.5, ease(12.3, 12.8, t) * (1 - ease(20, 21.5, t))); }
  p.cy += kt * 1.7; p.cz = lerp(p.cz, .45, cut); p.crz += .06 * cut * amb(6); 
  applyPose(p, cut, clock * W * 5); QG.root.updateMatrixWorld(true);
  // rope
  const kr = ropeLift(t), k = strain(t), s0 = pulled(t) * 1.15;
  ropeCord.visible = kr < 6 - 1e-3 || (t > 12.4 && t < 13.6);
  if (ropeCord.visible) { const bottomY = .05 + kr * 1.62, ex = AR.x - .16 * k * ease(5, 5.6, t); ropeCord.update((u, o) => { const y = lerp(10.4, bottomY, u), e = Math.exp(-Math.pow((y - 2.7) / 1.7, 2)); o.set(lerp(AR.x, ex, e) + .05 * (1 - k) * Math.sin(y * .8 + clock * W * 7) * (kr > 0 ? 1 : .35), y, AR.z + .03 * Math.sin(y * 1.1 + 1)); }, s0); }
  // ornaments
  const bz = 5 * (ease(4.5, 5.7, t) * (1 - ease(19.0, 20.4, t)));
  for (const b of DECOR) { const a = .05 * amb(3 + (b.f % 3), b.f), y = b.y + bz + .05 * amb(4, b.f); b.o.visible = b.cord.visible = bz < 4.9; if (!b.o.visible) continue;
    const x = b.x + a * 2; b.o.position.set(x, y, b.z); b.m.rotation.set(0, .55 * amb(2 + (b.f % 2), b.f * 1.7), b.moon ? -.55 : a); b.cord.update((u, o) => o.set(lerp(b.x, x, 1 - u), lerp(y + b.h, 12, u), b.z)); }
  // curtain and night
  const open = ease(12.7, 14.3, t) * (1 - ease(18.3, 19.8, t)); S.backCurtain(open, clock, W);
  const al = NIGHT.update(open, t, clock, TOTAL, pxScale), ay = Math.max(al.x, al.y, al.z) * open;
  flash.color.setRGB(al.x, al.y, al.z); if (ay > 0) flash.color.multiplyScalar(1 / Math.max(al.x, al.y, al.z)); flash.intensity = ay * .8;
  // lights
  const tn = 1 - .42 * open; S.head.intensity = 1500 * tn; S.topLight.intensity = 620 * (1 - .55 * open); S.leftLight.intensity = 160 * tn; S.footlights.forEach((l, i) => { l.intensity = 5 * (1 + .05 * amb(11 + i * 2, i)); });
  S.smokeU.uS.value = W * clock; S.smokeU.uK.value = 1 - .7 * open; S.dustU.uF.value = clock / TOTAL; S.dustU.uPx.value = pxScale; S.dustU.uK.value = 1 - .6 * open;
  // sparks
  sparksClick.center.set(_a.x + .3, _a.y, _a.z + .35); sparksClick.update(t - CLICK, pxScale);
  sparksCut.center.set(p.x, 4.6 + p.y, p.z + .3); sparksCut.update(t - 12.4, pxScale); sparksJoin.center.set(p.x, 4.6 + p.y, p.z + .3); sparksJoin.update(t - 19.62, pxScale);
  // camera
  const c = CAM(t), rest = t < 11.7 ? 0 : 1 - ease(11.7, 13.5, t);   // rest: signing in skips from WAIT to 11.7, the camera glides over the gap
  if (rest) { const a = CAM(WAIT), b = CAM(11.7); for (const n in c) c[n] += (a[n] - b[n]) * rest; }
  if (near) c.y += near.y; const nx = mouse.x * .55, ny = mouse.y * .3; camera.position.set(c.x + .1 * amb(2) + nx, c.y + .3 + .06 * amb(3, 1) + ny, c.z + .08 * amb(2, 2)); camera.lookAt(c.x * .8 + .02 * amb(3), c.y + .02 * amb(2, 1), 0); camera.updateMatrixWorld();
  dofMat.uniforms.uFocus.value = camera.position.z - lerp(.3, .8, ease(12.6, 13.6, t) * (1 - ease(18, 20, t)));
  gradeMat.uniforms.uFrame.value = Math.round(clock * 60) % 997;
  if (tickNo++ % STEPS[step].every === 0) { renderer.shadowMap.needsUpdate = true; S.drawMirror(renderer, camera); }
  renderer.setRenderTarget(sceneRT); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); composer.render();
}

setStep(!ADAPT ? 0 : Q === QUALITY.low ? 1 : LITE ? 2 : 0);
// shaders compile in parallel so the loading screen stays smooth
renderer.setRenderTarget(sceneRT); const ready = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await ready;
frame(7); frame(15);
if (ADAPT) {   // measure the device behind the loading screen and start at a step it can hold
  const g = renderer.getContext(), px = new Uint8Array(4), wait = () => { renderer.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); };
  const measure = () => { let best = 1e9; frame(9.6); wait(); for (let i = 0; i < 3 && (i < 1 || best < 120); i++) { const t0 = performance.now(); frame(9.7 + i * .02); frame(9.71 + i * .02); wait(); best = Math.min(best, (performance.now() - t0) / 2); } return best; };
  for (let ms = measure(); ms > 21 && step < STEPS.length - 1; ms = step < STEPS.length - 1 ? measure() : 0) setStep(ms > 90 ? STEPS.length - 1 : step + 1);
}
tickNo = 0; frame(0);

// ---- live mode ----
{
  const el = (n) => document.getElementById(n), L = el('username'), P = el('password'), K = el('signin'), X = el('message');
  const M = LANG === 'uz' ? { empty: 'Ikkala maydonni ham to‘ldiring', ok: 'Xush kelibsiz!' } : { empty: 'Please fill in both fields', ok: 'Welcome!' };
  if (LANG === 'uz') { L.setAttribute('aria-label', 'Login'); P.setAttribute('aria-label', 'Parol'); K.textContent = 'Kirish'; el('note').textContent = 'Namoyish: hech narsa yuborilmaydi va saqlanmaydi'; }
  let lastUp = 0, ceiling = 0, calm = 0;   // ceiling: the best step this device can hold
  let t = +PR.get('start') || 0, clock = t, old = performance.now(), free = t > WAIT, hover = 0, hoverTarget = 0, shakeAmt = 0, avgMs = 16, frames = 0;
  addEventListener('resize', resize);
  addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = 1 - e.clientY / innerHeight * 2; });
  K.addEventListener('pointerenter', () => { hoverTarget = 1; }); K.addEventListener('pointerleave', () => { hoverTarget = 0; }); K.addEventListener('focus', () => { hoverTarget = 1; }); K.addEventListener('blur', () => { hoverTarget = 0; });
  const submit = () => { if (free || t < WAIT - .3) return; if (!L.value.trim() || !P.value) { shakeAmt = 1; X.textContent = ''; setTimeout(() => { X.textContent = M.empty; }, 30); (L.value.trim() ? P : L).focus(); return; } free = true; X.textContent = M.ok; document.activeElement.blur(); };
  K.addEventListener('click', submit); L.addEventListener('keydown', (e) => { if (e.key === 'Enter') P.focus(); }); P.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  const place = (e, g, w, h, show) => { e.style.display = show ? 'block' : 'none'; if (!show) return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { _b.set(a * w / 2, b * h / 2, .1).applyMatrix4(g.matrixWorld).project(camera); const x = (_b.x + 1) / 2 * innerWidth, y = (1 - _b.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    e.style.transform = `translate(${x0}px,${y0}px)`; e.style.width = x1 - x0 + 'px'; e.style.height = y1 - y0 + 'px'; };
  const tick = (now) => {
    requestAnimationFrame(tick); const ms = now - old, dt = Math.min(.05, ms / 1000); old = now; clock += dt; t += dt;
    if (!free && t > WAIT) t = Math.min(t, WAIT); if (free && t < 11.7) t = 11.7 + dt;
    if (t >= TOTAL) { t -= TOTAL; free = false; L.value = P.value = ''; }
    const e = 1 - Math.exp(-dt * 5); mouse.x += (mouse.tx - mouse.x) * e; mouse.y += (mouse.ty - mouse.y) * e; hover += ((free ? 0 : hoverTarget) - hover) * (1 - Math.exp(-dt * 12)); shakeAmt *= Math.exp(-dt * 2.6); headShake = shakeAmt > .03 ? shakeAmt : 0;
    const f = document.activeElement === L ? 0 : document.activeElement === P ? 1 : -1;
    Object.assign(user, { l: L.value, p: P.value, f, hover });
    const mx = f >= 0 ? -.7 : THREE.MathUtils.clamp(mouse.x * 1.4 - .5, -1, 1), my = f >= 0 ? (f ? .15 : .45) : THREE.MathUtils.clamp(mouse.y * 1.1, -.8, .8); user.nx += (mx - user.nx) * e; user.ny += (my - user.ny) * e; user.joy += ((L.value && P.value ? 1 : 0) - user.joy) * e;
    frame(t, clock);
    const show = t > 8.9 && !free; place(L, BOARDS.fields[0].g, BOARDS.fields[0].w, BOARDS.fields[0].h, show); place(P, BOARDS.fields[1].g, BOARDS.fields[1].w, BOARDS.fields[1].h, show); place(K, BOARDS.button.g, BOARDS.button.w, BOARDS.button.h, show);
    if (ADAPT && ms < 1000) {   // a longer gap means the tab was hidden
      avgMs += (Math.min(ms, 150) - avgMs) * .06; frames++;
      if (frames > 45 && avgMs > 25 && step < STEPS.length - 1) { if (lastUp && clock - lastUp < 12) ceiling = step + 1; setStep(step + (avgMs > 50 && step < STEPS.length - 2 ? 2 : 1)); frames = 0; calm = 0; avgMs = 16; }
      else if (avgMs < 17.6) { calm += ms; if (calm > 9000 && step > ceiling) { setStep(step - 1); lastUp = clock; frames = 0; calm = 0; } } else calm = 0;
    }
  };
  requestAnimationFrame((n) => { old = n; tick(n); requestAnimationFrame(() => { const y = el('loading'); y.classList.add('ready'); setTimeout(() => { if (!y.classList.contains('error')) y.remove(); }, 1000); }); });
}
