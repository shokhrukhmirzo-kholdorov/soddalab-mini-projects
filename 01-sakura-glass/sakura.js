// SoddaLab mini projects: 01 Sakura
// A procedural cherry tree on an island at dawn. No models, no image files: everything is code.
//
// Drag to look around, scroll or pinch to zoom, double-click to return to the automatic camera.
// URL options: ?quality=cinema|high|lite|low   ?loop=12 (wind and petal loop, seconds)   ?start=20 (skip ahead, seconds)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- settings ----------
const P = new URLSearchParams(location.search);
const LOOP = Number(P.get('loop') || 12);
const START = Number(P.get('start') || 0);
const DPR = window.devicePixelRatio || 1;
const gpuName = (() => {
  try {
    const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info');
    const n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return n;
  } catch { return ''; }
})();
// graphics built into the processor (or no graphics card at all) start with the light version
const WEAK = /swiftshader|llvmpipe|basic render|software|intel(?!.*\barc\b.*\b[ab]\d{3})|radeon(\(tm\))? (vega \d+ )?graphics|vega \d+ mobile/i.test(gpuName);
const QUALITY = P.get('quality') || (matchMedia('(pointer:coarse)').matches ? 'low' : WEAK ? 'lite' : 'high');
const Q = {
  cinema:   { dpr: DPR, shadow: 4096, grass: 160000, blossoms: 14000, falling: 1600, front: 140, ground: 7000, water: 900, reflection: 1, dofSamples: 96, raySamples: 64 },
  high: { dpr: Math.min(DPR, 1.5), shadow: 2048, grass: 70000, blossoms: 10000, falling: 900, front: 90, ground: 5000, water: 600, reflection: 0.5, dofSamples: 40, raySamples: 32 },
  lite: { dpr: Math.min(DPR, 1.5), shadow: 1024, grass: 26000, blossoms: 7000, falling: 500, front: 50, ground: 3000, water: 300, reflection: 0.35, dofSamples: 20, raySamples: 20 },
  low:   { dpr: Math.min(DPR, 2.5), shadow: 1024, grass: 20000, blossoms: 5000, falling: 400, front: 40, ground: 2500, water: 300, reflection: 0.35, dofSamples: 24, raySamples: 24 },
}[QUALITY] || null;
if (!Q) throw new Error('Unknown quality: ' + QUALITY);
// If frames take too long, move one step down: fewer blur samples, then fewer megapixels. Move back up when there is room.
const STEPS = [
  { dof: 99, rays: 99, ms: 4, bloom: true, every: 1, mp: 99 },
  { dof: 16, rays: 16, ms: 4, bloom: true, every: 1, mp: 3.4 },
  { dof: 10, rays: 12, ms: 2, bloom: true, every: 2, mp: 2.6 },
  { dof: 0, rays: 10, ms: 2, bloom: true, every: 3, mp: 2.1 },
  { dof: 0, rays: 8, ms: 0, bloom: false, every: 4, mp: 1.5 },
  { dof: 0, rays: 6, ms: 0, bloom: false, every: 4, mp: 1 },
];
const ADAPT = !['high', 'cinema'].includes(P.get('quality'));

function mulberry32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const ease = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
function swap(s, a, b) { if (!s.includes(a)) throw new Error('Shader chunk not found: ' + a.slice(0, 50)); return s.replace(a, b); }

// ---------- shared GLSL ----------
const U = { uLoop: { value: 0 } };
// Stage and palette uniforms, shared by every shader
const v3 = (r, g, b) => new THREE.Vector3(r, g, b);
const G = {
  uSkyTop: { value: v3(.09, .14, .33) }, uSkyHorizon: { value: v3(1.25, .58, .32) }, uSkyShade: { value: v3(.78, .62, 1.05) },
  uSunGlow: { value: v3(1, .55, .25) }, uSunDisk: { value: v3(1, .8, .6) },
  uCloudDark: { value: v3(.32, .22, .42) }, uCloudLit: { value: v3(1.3, .6, .35) }, uCloudEdge: { value: v3(1.6, .9, .5) },
  uSkyLevel: { value: 1 }, uSunLevel: { value: 1 }, uWaterRadius: { value: 1e5 }, uGrowY: { value: 100 },
  uOpen: { value: 2 }, uGrassGrow: { value: 2 }, uPetalTint: { value: v3(1, 1, 1) }, uPetalSat: { value: 1 },
};
const SUN_DIR = new THREE.Vector3(0.42, 0.15, -1).normalize();
const NOISE = /* glsl */`
float h12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){ s+=a*vn(p); p=m*p; a*=.5; } return s; }`;
const ATMOSPHERE = /* glsl */`
const vec3 G_SUN_DIR = vec3(${SUN_DIR.x.toFixed(6)}, ${SUN_DIR.y.toFixed(6)}, ${SUN_DIR.z.toFixed(6)});
uniform vec3 uSkyTop,uSkyHorizon,uSkyShade,uSunGlow,uSunDisk; uniform float uSunLevel,uSkyLevel;
vec3 atmosphere(vec3 d){
  d=normalize(d); float y=d.y; float h=pow(1.-max(y,0.),5.);
  vec3 c=mix(uSkyTop,uSkyHorizon,h);
  float m=max(dot(d,G_SUN_DIR),0.);
  c=mix(c,c*uSkyShade,(1.-m)*.55*h);
  c+=(uSunGlow*(pow(m,6.)*.6+pow(m,48.)*1.3)+uSunDisk*pow(m,400.)*5.)*uSunLevel;
  c*=mix(1.,.25,smoothstep(0.,-.25,y));
  return c*uSkyLevel;
}`;
const SKY = /* glsl */`
uniform vec3 uCloudDark,uCloudLit,uCloudEdge;
vec3 sky(vec3 d){
  d=normalize(d); vec3 c=atmosphere(d);
  if(d.y>0.){
    vec2 p=d.xz/(d.y+.25); p.x*=.85; p+=.35*vec2(cos(uLoop),sin(uLoop));
    float n=fbm(p*1.6);
    float cl=smoothstep(.5,.78,n)*smoothstep(0.,.08,d.y);
    float m=max(dot(d,G_SUN_DIR),0.);
    vec3 cc=mix(uCloudDark,uCloudLit,clamp(pow(m,3.)*.8+.3*(1.-d.y),0.,1.));
    cc+=uCloudEdge*pow(m,20.)*(1.-smoothstep(.55,.75,n))*2.*uSunLevel; cc*=uSkyLevel;
    c=mix(c,cc,cl*.85);
  }
  return c;
}`;

// Fog: height fog in the color of the sky (applies to all standard materials)
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogDir;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogDir = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor; varying vec3 vFogDir;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear; uniform float fogFar;
#endif
${ATMOSPHERE}
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
{ float fD=length(vFogDir); vec3 fDir=vFogDir/fD;
  float fF=1.-exp(-pow(fogDensity*fD,2.)-fD*0.00015);
  fF*=exp(-max(fDir.y,0.)*6.);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,atmosphere(fDir),fF); }
#endif`;

// Wind: the top of the tree sways slowly (whole-number harmonics make the loop seamless)
const WIND = /* glsl */`
uniform float uLoop;
vec3 wind(vec3 p){
  float k=pow(max(p.y-1.4,0.),2.)*.005; float ph=dot(p.xz,vec2(.21,.17));
  return vec3(sin(uLoop+ph)*.8+sin(2.*uLoop+1.3+ph*1.7)*.35+sin(3.*uLoop+ph*2.3)*.15, 0.,
              cos(uLoop+ph*1.3)*.5+sin(2.*uLoop+.4+ph)*.25)*k;
}`;
function patchWind(sh) {
  sh.uniforms.uLoop = U.uLoop;
  sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\n' + WIND);
  sh.vertexShader = swap(sh.vertexShader, '#include <project_vertex>',
    swap(THREE.ShaderChunk.project_vertex, 'mvPosition = modelViewMatrix * mvPosition;',
      'mvPosition.xyz += wind(mvPosition.xyz);\n\tmvPosition = modelViewMatrix * mvPosition;'));
  if (sh.vertexShader.includes('#include <worldpos_vertex>'))
    sh.vertexShader = sh.vertexShader.replace('#include <worldpos_vertex>',
      swap(THREE.ShaderChunk.worldpos_vertex, '\tworldPosition = modelMatrix * worldPosition;',
        '\tworldPosition = modelMatrix * worldPosition;\n\tworldPosition.xyz += wind(worldPosition.xyz);'));
}
// Translucency: petals glow when the sun is behind them
const CALL = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
function patchTranslucency(sh, strength) {
  sh.uniforms.uTrans = { value: strength };
  sh.fragmentShader = swap(sh.fragmentShader, '#include <common>', '#include <common>\nuniform float uTrans;');
  sh.fragmentShader = swap(sh.fragmentShader, '#include <lights_fragment_begin>',
    'vec3 oTrans = vec3(0.);\n' + THREE.ShaderChunk.lights_fragment_begin.replaceAll(CALL, CALL + ' oTrans += directLight.color;'));
  sh.fragmentShader = swap(sh.fragmentShader, '#include <opaque_fragment>',
    '{ float bl=pow(max(dot(-geometryViewDir,directionalLights[0].direction),0.),3.);\n' +
    '  outgoingLight += diffuseColor.rgb*oTrans*uTrans*(.12+1.8*bl); }\n#include <opaque_fragment>');
}
const normalFrom = (expr) => `float faceDirection = gl_FrontFacing ? 1.0 : -1.0;\nvec3 normal = ${expr};\nvec3 nonPerturbedNormal = normal;`;

// ---------- renderer, scene, camera ----------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Q.dpr);
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x000000, 0.0004);
const camera = new THREE.PerspectiveCamera(40, 1, 0.2, 6000);
camera.layers.enable(1);

// ---------- sky ----------
function skyMaterial(sun) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    defines: sun ? { SHOW_SUN: '' } : {},
    uniforms: { uLoop: U.uLoop, ...G },
    vertexShader: `varying vec3 vD; void main(){ vec4 wp=modelMatrix*vec4(position,1.); vD=wp.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform float uLoop; varying vec3 vD; ${NOISE} ${ATMOSPHERE} ${SKY}
      void main(){ vec3 d=normalize(vD); vec3 c=sky(d);
      #ifdef SHOW_SUN
        c+=uSunDisk*smoothstep(.99985,.99993,dot(d,G_SUN_DIR))*40.*uSunLevel*uSkyLevel;
      #endif
        gl_FragColor=vec4(c,1.); }`,
  });
}
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(5000, 64, 32), skyMaterial(true));
skyMesh.layers.set(1); skyMesh.frustumCulled = false; skyMesh.renderOrder = -1;
scene.add(skyMesh);
// ambient light (IBL) comes from the sky and is baked again when the palette changes
const envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 64, 32), skyMaterial(false)));
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
function bakeEnvironment() {
  const o = G.uSkyLevel.value, q = G.uSunLevel.value; G.uSkyLevel.value = 1; G.uSunLevel.value = 1;
  const previous = envRT; envRT = pmrem.fromScene(envScene, 0, 0.1, 100);
  scene.environment = envRT.texture; if (previous) previous.dispose();
  G.uSkyLevel.value = o; G.uSunLevel.value = q;
}
bakeEnvironment();
scene.environmentIntensity = 0.9;

// ---------- sun ----------
const sun = new THREE.DirectionalLight(new THREE.Color(1, 0.72, 0.5), 3);
sun.target.position.set(0, 3, 0);
sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(Q.shadow, Q.shadow);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 80 });
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

// ---------- island ----------
const islandGroup = new THREE.Group(); scene.add(islandGroup);
let grassMesh = null;
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vn2(x, y) { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
function fbm2(x, y) { let s = 0, a = 0.5; for (let i = 0; i < 5; i++) { s += a * vn2(x, y); const nx = 1.6 * x - 1.2 * y, ny = 1.2 * x + 1.6 * y; x = nx; y = ny; a *= 0.5; } return s; }
const islandRadius = (a) => 7 + 0.6 * Math.sin(2 * a + 0.5) + 0.35 * Math.sin(5 * a + 1.3) + 0.2 * Math.sin(9 * a + 2.1);
// noise breaks up the shoreline (coves and bulges)
const shoreRadius = (x, z) => islandRadius(Math.atan2(z, x)) * (1 + (fbm2(x * 0.9 + 40, z * 0.9 - 11) - 0.5) * 0.3 + (fbm2(x * 3.1, z * 3.1 + 5) - 0.5) * 0.04);
function groundHeight(x, z) {
  const r = Math.hypot(x, z), R = shoreRadius(x, z), q = r / R;
  let h = q < 1 ? 0.8 * Math.pow(1 - q * q, 1.2) : -(r - R) * 0.25;
  return h + 0.15 * Math.exp(-r * r / 2) - 0.04 + (fbm2(x * 0.6, z * 0.6) - 0.5) * 0.12;
}
{
  const g = new THREE.PlaneGeometry(20, 20, 256, 256); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = groundHeight(x, z); p.setY(i, h);
    const q = Math.hypot(x, z) / shoreRadius(x, z), n = fbm2(x * 1.3 + 7, z * 1.3), n2 = fbm2(x * 0.5 - 3, z * 0.5 + 9);
    let c = [0.09, 0.06, 0.04];
    const mx = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
    c = mx(c, [0.05, 0.09, 0.03], ease(0.4, 0.6, n) * (1 - ease(0.85, 1, q)));
    c = mx(c, [0.13, 0.1, 0.07], ease(0.8, 0.93, q) * (1 - ease(0.97, 1.0, q)) * (0.5 + n * 0.5)); // dry soil and sand
    c = mx(c, [0.035, 0.03, 0.028], ease(0.94, 1.0, q)); // wet shore
    c = mx(c, [0.75, 0.45, 0.52], ease(0.55, 0.7, n2) * (1 - ease(0.8, 0.95, q)) * 0.8);
    col.set(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  ground.receiveShadow = true; islandGroup.add(ground);

  // rocks along the shore
  const R = mulberry32(31), rockGeos = [];
  for (let i = 0; i < 34; i++) {
    let s = new THREE.IcosahedronGeometry(1, 3); s.deleteAttribute('normal'); s.deleteAttribute('uv'); s = mergeVertices(s);
    const sp = s.attributes.position, sd = R() * 50;
    for (let j = 0; j < sp.count; j++) {
      const v = new THREE.Vector3().fromBufferAttribute(sp, j);
      v.multiplyScalar(1 + (fbm2(v.x * 1.7 + sd, v.y * 1.7 + v.z * 1.3) - 0.5) * 0.6).multiply(new THREE.Vector3(1, 0.55, 0.85));
      sp.setXYZ(j, v.x, v.y, v.z);
    }
    const a = R() * Math.PI * 2, r = shoreRadius(Math.cos(a) * 7, Math.sin(a) * 7) * (0.93 + R() * 0.13), sc = (i < 16 ? 0.18 + R() * 0.45 : 0.06 + R() * 0.14);
    s.scale(sc, sc, sc); s.rotateY(R() * 6.28); s.translate(Math.cos(a) * r, groundHeight(Math.cos(a) * r, Math.sin(a) * r) - sc * 0.2, Math.sin(a) * r);
    s.computeVertexNormals(); rockGeos.push(s);
  }
  const rocks = new THREE.Mesh(mergeGeometries(rockGeos), new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.85 }));
  rocks.castShadow = rocks.receiveShadow = true; islandGroup.add(rocks);
}

// ---------- tree ----------
const anchors = [];
{
  const R = mulberry32(7), parts = [], up = new THREE.Vector3(0, 1, 0), MAXD = 6;
  function cylinder(a, b, ra, rb, d) {
    const L = a.distanceTo(b), g = new THREE.CylinderGeometry(rb, ra, L, d < 2 ? 12 : 6, 1, true);
    g.translate(0, L / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()));
    g.translate(a.x, a.y, a.z); parts.push(g);
    if (ra > 0.05) { const s = new THREE.SphereGeometry(ra, d < 2 ? 12 : 6, d < 2 ? 8 : 4); s.translate(a.x, a.y, a.z); parts.push(s); }
  }
  function branch(p, dir, len, r, d) {
    const n = Math.max(1, Math.round(len / 0.35)), r1 = r * (d === 0 ? 0.72 : 0.78);
    let cur = p.clone(); const dv = dir.clone().normalize();
    for (let i = 0; i < n; i++) {
      const ra = r + (r1 - r) * i / n, rb = r + (r1 - r) * (i + 1) / n;
      dv.add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.25));
      if (d >= 3) dv.y -= 0.06;
      dv.normalize();
      const nxt = cur.clone().addScaledVector(dv, len / n);
      cylinder(cur, nxt, ra, rb, d);
      if (d >= 3) anchors.push(nxt.clone());
      cur = nxt;
    }
    if (d >= MAXD || r1 < 0.012) { anchors.push(cur.clone()); return; }
    const kids = d === 0 ? 4 : 2 + (R() < 0.5 ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const tilt = d === 0 ? 0.75 + R() * 0.2 : 0.45 + R() * 0.35, az = k / kids * Math.PI * 2 + R() * 1.2;
      const perp = new THREE.Vector3().crossVectors(dv, Math.abs(dv.y) < 0.9 ? up : new THREE.Vector3(1, 0, 0)).normalize().applyAxisAngle(dv, az);
      const nd = dv.clone().applyAxisAngle(perp, tilt), h = new THREE.Vector3(nd.x, 0, nd.z);
      if (h.lengthSq() > 1e-6) nd.addScaledVector(h.normalize(), 0.25);
      nd.normalize();
      branch(cur, nd, len * (d === 0 ? 0.95 : 0.72 + R() * 0.1), r1 * (k === 0 ? 0.82 : 0.72), d + 1);
    }
  }
  branch(new THREE.Vector3(0, 0.4, 0), new THREE.Vector3(0.05, 1, 0.02), 2.0, 0.34, 0);
  const geo = mergeGeometries(parts);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  mat.onBeforeCompile = (sh) => {
    patchWind(sh);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vWP;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvWP = position;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uGrowY;\n' + NOISE);
    sh.fragmentShader = swap(sh.fragmentShader, '#include <clipping_planes_fragment>', 'if(vWP.y>uGrowY) discard;\n#include <clipping_planes_fragment>');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.,.45,.6)*smoothstep(uGrowY-.3,uGrowY,vWP.y)*2.5;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      { float n=fbm(vec2(atan(vWP.z,vWP.x)*3.,vWP.y*22.)); float n2=fbm(vWP.xz*4.+vWP.y*2.);
        vec3 bark=mix(vec3(.05,.035,.03),vec3(.13,.09,.07),n2); bark*=mix(.7,1.1,smoothstep(.45,.6,n));
        float moss=smoothstep(1.8,.6,vWP.y)*smoothstep(.4,.7,n2); bark=mix(bark,vec3(.06,.09,.03),moss*.7);
        diffuseColor.rgb=bark; }`);
  };
  mat.customProgramCacheKey = () => 'trunk';
  const dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  dmat.onBeforeCompile = (sh) => { // the tree grows in the shadow map too
    patchWind(sh);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vWP;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvWP = position;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uGrowY;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <clipping_planes_fragment>', 'if(vWP.y>uGrowY) discard;\n#include <clipping_planes_fragment>');
  };
  dmat.customProgramCacheKey = () => 'trunk-d';
  const trunk = new THREE.Mesh(geo, mat); trunk.customDepthMaterial = dmat;
  trunk.castShadow = trunk.receiveShadow = true; scene.add(trunk);
}
const crownBox = new THREE.Box3().setFromPoints(anchors);
const crownCenter = crownBox.getCenter(new THREE.Vector3()), crownExtent = crownBox.getSize(new THREE.Vector3()).multiplyScalar(0.5);

// ---------- textures (drawn on a canvas) ----------
function petalPath(ctx, L, W) {
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.bezierCurveTo(W * 0.9, L * 0.25, W * 0.8, L * 0.85, W * 0.25, L);
  ctx.lineTo(0, L * 0.88); ctx.lineTo(-W * 0.25, L);
  ctx.bezierCurveTo(-W * 0.8, L * 0.85, -W * 0.9, L * 0.25, 0, 0); ctx.closePath();
}
function blossomAtlas() {
  const S = 1024, mk = (bg) => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, S, S); return [c, x]; };
  const [cm, xm] = mk('#f3c9d5'), [ca, xa] = mk('#000');
  for (const [x, alpha] of [[xm, false], [xa, true]]) {
    const R = mulberry32(99);
    for (let cy = 0; cy < 2; cy++) for (let cx = 0; cx < 2; cx++) {
      const n = 4 + Math.floor(R() * 3);
      for (let f = 0; f < n; f++) {
        const rad = 70 + R() * 50, px = cx * 512 + rad + R() * (512 - 2 * rad), py = cy * 512 + rad + R() * (512 - 2 * rad), rot = R() * 6.28;
        for (let k = 0; k < 5; k++) {
          x.save(); x.translate(px, py); x.rotate(rot + k * Math.PI * 2 / 5);
          petalPath(x, rad, rad * 0.62);
          if (alpha) { x.fillStyle = '#fff'; x.fill(); }
          else {
            const gr = x.createRadialGradient(0, 0, 0, 0, 0, rad);
            gr.addColorStop(0, '#d9779a'); gr.addColorStop(0.35, '#f2b8cb'); gr.addColorStop(1, '#fff3f6');
            x.fillStyle = gr; x.fill();
            x.strokeStyle = 'rgba(200,100,130,0.22)'; x.lineWidth = 1.2;
            for (let v = -2; v <= 2; v++) { x.beginPath(); x.moveTo(0, rad * 0.1); x.quadraticCurveTo(v * rad * 0.08, rad * 0.5, v * rad * 0.14, rad * 0.85); x.stroke(); }
          }
          x.restore();
        }
        if (!alpha) for (let s = 0; s < 14; s++) {
          const a = R() * 6.28, d = rad * (0.12 + R() * 0.18);
          x.strokeStyle = 'rgba(230,150,160,0.8)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * d, py + Math.sin(a) * d); x.stroke();
          x.fillStyle = '#f7d36a'; x.beginPath(); x.arc(px + Math.cos(a) * d, py + Math.sin(a) * d, 3, 0, 6.28); x.fill();
        } else for (let s = 0; s < 14; s++) { R(); R(); }
      }
    }
  }
  return [cm, ca];
}
function toTexture(c, srgb) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8; return t;
}
const [atlasM, atlasA] = blossomAtlas();
const blossomMap = toTexture(atlasM, true), blossomAlpha = toTexture(atlasA, false);
function petalTextures() {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 128; return c; };
  const cm = mk(), ca = mk(), xm = cm.getContext('2d'), xa = ca.getContext('2d');
  xm.fillStyle = '#f4c6d3'; xm.fillRect(0, 0, 128, 128); xa.fillStyle = '#000'; xa.fillRect(0, 0, 128, 128);
  for (const [x, alpha] of [[xm, false], [xa, true]]) {
    x.save(); x.translate(64, 6); petalPath(x, 116, 72);
    if (alpha) x.fillStyle = '#fff';
    else { const g = x.createLinearGradient(0, 0, 0, 116); g.addColorStop(0, '#e08aa5'); g.addColorStop(0.4, '#f5c2d1'); g.addColorStop(1, '#fde8ee'); x.fillStyle = g; }
    x.fill(); x.restore();
  }
  return [toTexture(cm, true), toTexture(ca, false)];
}
const [petalMap, petalAlpha] = petalTextures();

// ---------- blossoms (crown) ----------
{
  const R = mulberry32(11), N = Q.blossoms;
  const g = new THREE.PlaneGeometry(1, 1);
  const aN = new Float32Array(N * 3), aO = new Float32Array(N), aS = new Float32Array(N), aC = new Float32Array(N * 2);
  const mat = new THREE.MeshStandardMaterial({ map: blossomMap, alphaMap: blossomAlpha, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.6 });
  const mesh = new THREE.InstancedMesh(g, mat, N), o = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const an = anchors[Math.floor(R() * anchors.length)];
    const off = new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); if (off.length() > 1) off.normalize();
    o.position.copy(an).addScaledVector(off, 0.32);
    o.rotation.set(R() * 6.28, R() * 6.28, R() * 6.28);
    o.scale.setScalar(0.22 + R() * 0.2); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    const q = o.position.clone().sub(crownCenter).divide(crownExtent);
    aN.set([q.x + (R() - 0.5) * 0.6, q.y + 0.5 + (R() - 0.5) * 0.6, q.z + (R() - 0.5) * 0.6], i * 3);
    aO[i] = Math.min(Math.max(0.15 + 0.85 * q.length() + (R() - 0.5) * 0.2, 0), 1);
    aS[i] = R(); aC[i * 2] = R() < 0.5 ? 0 : 0.5; aC[i * 2 + 1] = R() < 0.5 ? 0 : 0.5;
  }
  g.setAttribute('aN', new THREE.InstancedBufferAttribute(aN, 3));
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(aO, 1));
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(aS, 1));
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 2));
  const ATTRS = 'attribute vec3 aN; attribute float aO; attribute float aS; attribute vec2 aC; uniform float uOpen;';
  const OPEN = 'transformed *= smoothstep(aS*.85, aS*.85+.15, uOpen);'; // blossom opening
  const FLUTTER = 'transformed.z += sin(floor(5.+aS*5.)*uLoop + aS*40. + transformed.x*2.)*0.05;';
  mat.onBeforeCompile = (sh) => {
    patchWind(sh);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\n' + ATTRS + '\nvarying vec3 vNrm; varying float vAO;');
    sh.vertexShader = swap(sh.vertexShader, '#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = uv*.5+aC; vAlphaMapUv = vMapUv;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\n' + OPEN + FLUTTER + '\nvNrm = normalize(mat3(viewMatrix)*aN); vAO = aO;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vNrm; varying float vAO; uniform vec3 uPetalTint; uniform float uPetalSat;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <normal_fragment_begin>', normalFrom('normalize(vNrm)'));
    sh.fragmentShader = swap(sh.fragmentShader, '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(.25,1.,vAO);\n{float l=dot(diffuseColor.rgb,vec3(.299,.587,.114)); diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,uPetalSat)*uPetalTint;}');
    patchTranslucency(sh, 0.9);
  };
  mat.customProgramCacheKey = () => 'blossoms';
  const dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: blossomAlpha, alphaTest: 0.5 });
  dmat.onBeforeCompile = (sh) => {
    patchWind(sh);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nattribute float aS; attribute vec2 aC; uniform float uOpen;');
    sh.vertexShader = swap(sh.vertexShader, '#include <uv_vertex>', '#include <uv_vertex>\nvAlphaMapUv = uv*.5+aC;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\n' + OPEN + FLUTTER);
  };
  dmat.customProgramCacheKey = () => 'blossoms-d';
  mesh.customDepthMaterial = dmat; mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
}

// ---------- grass ----------
{
  const R = mulberry32(5), N = Q.grass;
  const pos = [], col = [], nor = [], idx = [], nn = new THREE.Vector3(0, 0.8, 0.6).normalize();
  for (let i = 0; i <= 4; i++) {
    const y = i / 4, w = 0.035 * (1 - 0.92 * y) / 2, z = 0.25 * y * y;
    pos.push(-w, y, z, w, y, z);
    for (let k = 0; k < 2; k++) { col.push(0.015 + y * 0.1, 0.03 + y * 0.17, 0.008 + y * 0.03); nor.push(nn.x, nn.y, nn.z); }
    if (i < 4) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uLoop = U.uLoop;
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nuniform float uLoop; uniform float uGrassGrow;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      { vec2 ip=instanceMatrix[3].xz; float delay=length(ip)/8.*.65+fract(sin(dot(ip,vec2(12.9898,78.233)))*43758.5)*.25;
        transformed.y *= smoothstep(delay, delay+.12, uGrassGrow); }`);
    sh.vertexShader = swap(sh.vertexShader, '#include <project_vertex>', swap(THREE.ShaderChunk.project_vertex, 'mvPosition = modelViewMatrix * mvPosition;',
      `{ float hy=position.y; float f=dot(instanceMatrix[3].xz,vec2(1.3,1.7));
         mvPosition.x += (sin(2.*uLoop+f)*.7+sin(5.*uLoop+1.9*f)*.3)*.06*hy*hy;
         mvPosition.z += (cos(2.*uLoop+1.3*f)*.5+sin(5.*uLoop+.7*f)*.25)*.05*hy*hy; }
       mvPosition = modelViewMatrix * mvPosition;`));
    sh.fragmentShader = swap(sh.fragmentShader, '#include <normal_fragment_begin>', normalFrom('normalize(vNormal)'));
    patchTranslucency(sh, 0.5);
  };
  mat.customProgramCacheKey = () => 'grass';
  const mesh = new THREE.InstancedMesh(g, mat, N), o = new THREE.Object3D(), c = new THREE.Color();
  let n = 0, guard = 0;
  while (n < N && guard++ < N * 20) {
    const a = R() * Math.PI * 2, r = Math.sqrt(R()) * islandRadius(a) * 0.97;
    if (r < 0.5) continue;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = groundHeight(x, z);
    if (h < 0.03) continue;
    if (fbm2(x * 0.8 + 20, z * 0.8) < 0.38 && R() < 0.8) continue;
    // near the shore the grass gets thinner and shorter, so there is no carpet edge
    const q = r / shoreRadius(x, z), edge = Math.min(Math.max((q - 0.6) / 0.32, 0), 1);
    if (R() < edge * (0.55 + 0.6 * fbm2(x * 2.3, z * 2.3 + 7))) continue;
    const hg = (0.12 + R() * 0.23) * (1 - 0.75 * edge);
    o.position.set(x, h - 0.01, z); o.rotation.set((R() - 0.5) * 0.3, R() * 6.28, (R() - 0.5) * 0.3);
    o.scale.set(1, hg, hg); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix);
    const v = 0.7 + R() * 0.6; c.setRGB(v * (1 + (R() < 0.15 ? 0.6 : 0)), v, v * 0.9); mesh.setColorAt(n, c);
    n++;
  }
  mesh.count = n; mesh.receiveShadow = true; islandGroup.add(mesh); grassMesh = mesh;
}

// ---------- petals ----------
const petalMat = new THREE.MeshStandardMaterial({ map: petalMap, alphaMap: petalAlpha, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.55 });
petalMat.onBeforeCompile = (sh) => {
  sh.fragmentShader = swap(sh.fragmentShader, '#include <common>', '#include <common>\nuniform vec3 uPetalTint; uniform float uPetalSat;');
  sh.fragmentShader = swap(sh.fragmentShader, '#include <color_fragment>', '#include <color_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.299,.587,.114)); diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,uPetalSat)*uPetalTint;}');
  patchTranslucency(sh, 0.8);
};
petalMat.customProgramCacheKey = () => 'petal';
const petalGeo = new THREE.PlaneGeometry(1, 1);
let groundPetals, groundPetalCount = 0;
{ // on the ground (static)
  const R = mulberry32(21), N = Q.ground, mesh = new THREE.InstancedMesh(petalGeo, petalMat, N), o = new THREE.Object3D();
  let n = 0, guard = 0;
  while (n < N && guard++ < N * 20) {
    const a = R() * 6.283, r = Math.pow(R(), 0.7) * islandRadius(a) * 0.95, x = Math.cos(a) * r, z = Math.sin(a) * r, h = groundHeight(x, z);
    if (h < 0.03) continue;
    o.position.set(x, h + 0.012, z); o.rotation.set(-Math.PI / 2 + (R() - 0.5) * 0.5, (R() - 0.5) * 0.5, R() * 6.28);
    o.scale.setScalar(0.025 + R() * 0.012); o.updateMatrix(); mesh.setMatrixAt(n++, o.matrix);
  }
  mesh.count = n; mesh.receiveShadow = true; islandGroup.add(mesh); groundPetals = mesh; groundPetalCount = n;
}
// moving: 0 = falling from the tree, 1 = close to the camera, 2 = floating on the water
const R2 = mulberry32(77), movers = [];
for (let i = 0; i < Q.falling; i++) {
  const S = anchors[Math.floor(R2() * anchors.length)].clone().add(new THREE.Vector3(R2() - 0.5, R2() - 0.5, R2() - 0.5).multiplyScalar(0.5));
  const E = S.clone().add(new THREE.Vector3(2 + R2() * 4, 0, 1 + R2() * 3));
  const ri = Math.hypot(E.x, E.z) / islandRadius(Math.atan2(E.z, E.x));
  E.y = ri < 0.97 ? Math.max(groundHeight(E.x, E.z), 0) + 0.012 : 0.004;
  movers.push({ t: 0, S, E, k: 1 + (R2() < 0.5 ? 1 : 0), s: R2(), sp: 3 + Math.floor(R2() * 4), ph: R2() * 6.28, amp: 0.12 + R2() * 0.18,
    w: [1 + Math.floor(R2() * 4), 1 + Math.floor(R2() * 3), 1 + Math.floor(R2() * 3)], p: [R2() * 6.28, R2() * 6.28, R2() * 6.28], yaw: R2() * 6.28, sc: 0.03 + R2() * 0.012 });
}
for (let i = 0; i < Q.front; i++) {
  const x = -4 + R2() * 6, z = 11 + R2() * 8, y0 = 5 + R2() * 3;
  movers.push({ t: 1, S: new THREE.Vector3(x, y0, z), E: new THREE.Vector3(x + 1 + R2() * 1.5, -1, z + R2()), k: 2 + (R2() < 0.5 ? 1 : 0), s: R2(), sp: 2 + Math.floor(R2() * 3), ph: R2() * 6.28, amp: 0.2 + R2() * 0.2,
    w: [1 + Math.floor(R2() * 3), 1 + Math.floor(R2() * 3), 1 + Math.floor(R2() * 2)], p: [R2() * 6.28, R2() * 6.28, R2() * 6.28], yaw: 0, sc: 0.03 + R2() * 0.01 });
}
for (let i = 0; i < Q.water; i++) {
  const a = R2() * 6.283, r = islandRadius(a) + 0.2 + Math.pow(R2(), 1.5) * 6;
  movers.push({ t: 2, S: new THREE.Vector3(Math.cos(a) * r, 0.004, Math.sin(a) * r), m: 1 + (R2() < 0.5 ? 1 : 0), ph: R2() * 6.28, rr: 0.05 + R2() * 0.15, yaw: R2() * 6.28, sc: 0.025 + R2() * 0.012 });
}
const moverMesh = new THREE.InstancedMesh(petalGeo, petalMat, movers.length);
moverMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); moverMesh.frustumCulled = false; scene.add(moverMesh);
const _o = new THREE.Object3D(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
function updatePetals(tt, kk = 1) {
  const a = U.uLoop.value;
  for (let i = 0; i < movers.length; i++) {
    const d = movers[i];
    if (d.t === 2) {
      _o.position.set(d.S.x + Math.cos(a * d.m + d.ph) * d.rr, d.S.y, d.S.z + Math.sin(a * d.m + d.ph) * d.rr);
      _o.quaternion.setFromEuler(_e.set(-Math.PI / 2, 0, d.yaw + Math.sin(a * d.m + d.ph) * 0.5));
      _o.scale.setScalar(d.sc * kk + 1e-5);
    } else {
      const u = ((tt / LOOP) * d.k + d.s) % 1;
      const landAt = d.t === 1 ? 1 : 0.82, f = Math.min(u / landAt, 1);
      const sp = (1 - ease(0.85, 1, f)) * d.amp, ang = Math.PI * 2 * f * d.sp + d.ph;
      _o.position.lerpVectors(d.S, d.E, f);
      _o.position.x += Math.cos(ang) * sp; _o.position.z += Math.sin(ang) * sp;
      _q1.setFromEuler(_e.set(f * d.w[0] * 6.283 + d.p[0], f * d.w[1] * 6.283 + d.p[1], f * d.w[2] * 6.283 + d.p[2]));
      _q2.setFromEuler(_e.set(-Math.PI / 2, 0, d.yaw));
      _o.quaternion.slerpQuaternions(_q1, _q2, d.t === 1 ? 0 : ease(0.82, 1, f));
      const fade = d.t === 1 ? ease(0, 0.08, u) * (1 - ease(0.9, 1, u)) : ease(0, 0.03, u) * (1 - ease(0.9, 1, u));
      _o.scale.setScalar(d.sc * fade * kk + 1e-5);
    }
    _o.updateMatrix(); moverMesh.setMatrixAt(i, _o.matrix);
  }
  moverMesh.instanceMatrix.needsUpdate = true;
}

// ---------- water (reflective) ----------
function waterNormalMap() {
  const N = 256, R = mulberry32(3), W = [], buf = new Float32Array(N * N * 2), out = new Uint8Array(N * N * 4);
  for (let i = 0; i < 40; i++) {
    let kx = 0, ky = 0; while (kx === 0 && ky === 0) { kx = Math.round((R() - 0.5) * 16); ky = Math.round((R() - 0.5) * 16); }
    W.push([kx, ky, Math.pow(Math.hypot(kx, ky), -1.2) * (0.5 + R()), R() * 6.283]);
  }
  let mx = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let sx = 0, sy = 0;
    for (const [kx, ky, am, ph] of W) { const c = Math.cos(6.283185 * (kx * x / N + ky * y / N) + ph) * am; sx += c * kx; sy += c * ky; }
    const j = (y * N + x) * 2; buf[j] = sx; buf[j + 1] = sy; mx = Math.max(mx, Math.abs(sx), Math.abs(sy));
  }
  for (let i = 0; i < N * N; i++) { out[i * 4] = 128 + 127 * buf[i * 2] / mx; out[i * 4 + 1] = 128 + 127 * buf[i * 2 + 1] / mx; out[i * 4 + 2] = 255; out[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
const water = new Reflector(new THREE.PlaneGeometry(6000, 6000), {
  clipBias: 0.003, textureWidth: 512, textureHeight: 512, color: 0x05080a, multisample: 4,
  shader: {
    name: 'Water',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tNorm: { value: null }, uLoop: { value: 0 } },
    vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWP;
      void main(){ vUv=textureMatrix*vec4(position,1.); vec4 wp=modelMatrix*vec4(position,1.); vWP=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform sampler2D tNorm; uniform float uLoop; uniform float uWaterRadius;
      varying vec4 vUv; varying vec3 vWP; ${NOISE} ${ATMOSPHERE} ${SKY}
      void main(){
        if(length(vWP.xz)>uWaterRadius) discard;
        float c=uLoop/6.2831853; vec2 p=vWP.xz;
        vec2 s=(texture2D(tNorm,p/4.+vec2(c,0.)).rg*2.-1.)
              +.7*(texture2D(tNorm,p/2.7+vec2(-c,c)).rg*2.-1.)
              +.5*(texture2D(tNorm,p/11.+vec2(0.,c)).rg*2.-1.);
        float dist=length(cameraPosition-vWP);
        float st=.10*mix(1.,.25,smoothstep(8.,300.,dist));
        vec3 N=normalize(vec3(-s.x*st,1.,-s.y*st));
        vec3 V=(cameraPosition-vWP)/dist;
        vec4 uv=vUv; uv.xy+=N.xz*.04*uv.w;
        vec4 rc=texture2DProj(tDiffuse,uv);
        vec3 Rf=reflect(-V,N); Rf.y=abs(Rf.y);
        vec3 refl=mix(sky(Rf),rc.rgb,clamp(rc.a,0.,1.));
        float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);
        vec3 col=color*(1.-F)+refl*F;
        col+=uSunGlow*pow(max(dot(Rf,G_SUN_DIR),0.),1400.)*14.*uSunLevel;
        float fF=1.-exp(-pow(.0004*dist,2.)-dist*.00015);
        col=mix(col,atmosphere(-V),fF);
        gl_FragColor=vec4(col,1.);
      }`,
  },
});
water.rotation.x = -Math.PI / 2;
water.material.uniforms.tNorm.value = waterNormalMap();
water.material.uniforms.uLoop = U.uLoop;
Object.assign(water.material.uniforms, G);
scene.add(water);

// ---------- distant city ----------
const cityGroup = new THREE.Group(); scene.add(cityGroup);
{
  const R = mulberry32(55), N = 260, g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x1a2230, metalness: 0.7, roughness: 0.35 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vLoc; varying vec3 vSc; varying vec3 vNl; varying float vId;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      vLoc=position; vNl=normal; vId=float(gl_InstanceID);
      vSc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`);
    sh.fragmentShader = swap(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vLoc; varying vec3 vSc; varying vec3 vNl; varying float vId;\n' + NOISE);
    sh.fragmentShader = swap(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(abs(vNl.y)<.5){
        vec2 w = abs(vNl.x)>.5 ? vec2(vLoc.z*vSc.z, vLoc.y*vSc.y) : vec2(vLoc.x*vSc.x, vLoc.y*vSc.y);
        vec2 g=w/vec2(2.4,3.6); vec2 id=floor(g); vec2 fr=fract(g);
        float win=step(.18,fr.x)*step(fr.x,.82)*step(.2,fr.y)*step(fr.y,.75);
        float lod=1.-smoothstep(.3,.8,max(fwidth(g.x),fwidth(g.y)));
        win=mix(.33,win,lod);
        float lit=step(.62,h12(id+vId*17.3)*.55+h12(floor(id/vec2(4.,3.))+vId*3.1)*.6);
        float fl=step(1.,id.y)*step(id.y,floor(vSc.y/3.6)-2.);
        vec3 wc=mix(vec3(1.,.6,.3),vec3(.6,.8,1.),step(.75,h12(id*1.7+vId)));
        totalEmissiveRadiance+=wc*2.5*win*lit*fl;
      }`);
  };
  mat.customProgramCacheKey = () => 'city';
  const mesh = new THREE.InstancedMesh(g, mat, N), o = new THREE.Object3D(), towers = [];
  for (let i = 0; i < N; i++) {
    const x = (R() * 2 - 1) * 900, z = -1500 - R() * 1000, h = 40 + R() * (80 + 140 * Math.exp(-((x / 450) ** 2)));
    o.position.set(x, 0, z); o.rotation.set(0, (R() - 0.5) * 0.3, 0); o.scale.set(25 + R() * 50, h, 25 + R() * 50);
    o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    if (h > 170) towers.push(new THREE.Vector3(x, h + 3, z));
  }
  cityGroup.add(mesh);
  const land = new THREE.Mesh(new THREE.BoxGeometry(6000, 4, 1600), new THREE.MeshStandardMaterial({ color: 0x0d1014, roughness: 0.9 }));
  land.position.set(0, 1, -2200); cityGroup.add(land);
  if (towers.length) {
    const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 0.25, 0.12) });
    lm.onBeforeCompile = (sh) => {
      sh.uniforms.uLoop = U.uLoop;
      sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nuniform float uLoop; varying float vBl;');
      sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvBl=pow(.5+.5*sin(6.*uLoop+instanceMatrix[3].x*.05),12.);');
      sh.fragmentShader = swap(sh.fragmentShader, '#include <common>', '#include <common>\nvarying float vBl;');
      sh.fragmentShader = swap(sh.fragmentShader, '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.04+vBl;');
    };
    lm.customProgramCacheKey = () => 'beacon';
    const cm = new THREE.InstancedMesh(new THREE.SphereGeometry(2.5, 8, 6), lm, towers.length);
    towers.forEach((p, i) => { o.position.copy(p); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); cm.setMatrixAt(i, o.matrix); });
    cityGroup.add(cm);
  }
}

// ---------- camera movement ----------
const lookTarget = new THREE.Vector3();
let manual = false;
function updateCamera() {
  const a = U.uLoop.value;
  lookTarget.set(0.25 * Math.sin(a + 0.5), 3.4 + 0.08 * Math.sin(2 * a), 0);
  if (manual) {
    // keep the camera above the water
    controls.maxPolarAngle = Math.acos(THREE.MathUtils.clamp((0.7 - controls.target.y) / controls.getDistance(), -1, 1));
    controls.update(); return;
  }
  camera.position.set(-2.2 + 0.7 * Math.sin(a), 1.25 + 0.12 * Math.sin(2 * a + 0.7), 20.5 - 0.5 * Math.cos(a));
  camera.lookAt(lookTarget);
  controls.target.copy(lookTarget);
}
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.enablePan = false;
controls.minDistance = 10; controls.maxDistance = 34;
controls.minPolarAngle = 1.15;   // seen from above, the water turns black
controls.addEventListener('start', () => { manual = true; });
canvas.addEventListener('dblclick', () => { manual = false; });

// ---------- post-processing: depth of field, sun rays, bloom, color grade ----------
const sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
sceneRT.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const dofMat = new THREE.ShaderMaterial({
  defines: { NDOF: Q.dofSamples, NRAYS: Q.raySamples },
  uniforms: { tCol: { value: sceneRT.texture }, tDepth: { value: sceneRT.depthTexture }, uRes: { value: new THREE.Vector2() },
    uNear: { value: camera.near }, uFar: { value: camera.far }, uFocus: { value: 20 }, uA: { value: 1 }, uMaxR: { value: 8 },
    uSun: { value: new THREE.Vector2() }, uSunVisible: { value: 0 } },
  vertexShader: VS,
  fragmentShader: /* glsl */`
    uniform sampler2D tCol; uniform sampler2D tDepth; uniform vec2 uRes; uniform float uNear, uFar, uFocus, uA, uMaxR;
    uniform vec2 uSun; uniform float uSunVisible; varying vec2 vUv;
    float zOf(vec2 uv){ float d=texture2D(tDepth,uv).x; return (uNear*uFar)/((uFar-uNear)*d-uFar)*-1.; }
    float coc(float z){ return min(uA*abs(1./uFocus-1./z), uMaxR); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      float zc=zOf(vUv), cc=coc(zc);
      vec3 sum=texture2D(tCol,vUv).rgb; float ws=1.;
      float rot=h(gl_FragCoord.xy)*6.2831853;
      for(int i=0;i<NDOF;i++){
        float r=sqrt((float(i)+.5)/float(NDOF))*uMaxR, th=float(i)*2.39996+rot;
        vec2 uv=vUv+vec2(cos(th),sin(th))*r/uRes;
        float zs=zOf(uv), cs=coc(zs);
        if(zs>zc) cs=min(cs,cc*2.);
        float w=clamp(cs-r+1.,0.,1.);
        sum+=texture2D(tCol,uv).rgb*w; ws+=w;
      }
      vec3 col=sum/ws;
      if(uSunVisible>0.){
        vec2 dl=(vUv-uSun)/float(NRAYS)*.65, q=vUv; float dec=1.; vec3 gr=vec3(0.);
        for(int i=0;i<NRAYS;i++){ q-=dl; float m=step(3000.,zOf(q)); vec3 s=texture2D(tCol,q).rgb;
          gr+=max(s-2.5,0.)*m*dec; dec*=.97; }
        col+=gr/float(NRAYS)*.6*uSunVisible*1.4;
      }
      gl_FragColor=vec4(col,1.);
    }`,
});
const gradeMat = new THREE.ShaderMaterial({
  uniforms: { tDiffuse: { value: null }, uFrame: { value: 0 }, uRes: { value: new THREE.Vector2() },
    uGrade: { value: 1 }, uTint: { value: v3(1, 1, 1) }, uFade: { value: 1 }, uSharp: { value: 0 } },
  vertexShader: VS,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uFrame; uniform vec2 uRes; varying vec2 vUv;
    uniform float uGrade, uFade, uSharp; uniform vec3 uTint;
    void main(){
      vec2 c=vUv-.5; float d=dot(c,c); vec2 o=c*d*.012*uGrade;
      vec3 col=vec3(texture2D(tDiffuse,vUv-o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv+o).b);
      if(uSharp>0.){ vec2 px=1./uRes; vec3 a=texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb, b=texture2D(tDiffuse,vUv-vec2(px.x,0.)).rgb, e=texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb, f=texture2D(tDiffuse,vUv-vec2(0.,px.y)).rgb;
        vec3 lo=min(col,min(min(a,b),min(e,f))), hi=max(col,max(max(a,b),max(e,f))), amt=sqrt(clamp(min(lo,1.-hi)/max(hi,.001),0.,1.))*uSharp; col=(col-(a+b+e+f)*amt)/(1.-4.*amt); }
      vec3 raw=col;
      col*=mix(1.,.7,smoothstep(.08,.55,d*1.6));
      vec3 q=fract(vec3(floor(vUv*uRes).xyx+mod(uFrame*vec3(5.588,3.137,5.588),997.))*.1031); q+=dot(q,q.yzx+33.33); float g=fract((q.x+q.y)*q.z)-.5;
      col=clamp(col,0.,1.); col=mix(col,col*col*(3.-2.*col),.3);
      col+=g*.022;
      col=mix(clamp(raw,0.,1.),col,uGrade)*uTint;
      gl_FragColor=vec4(col*uFade,1.);
    }`,
});
const composer = new EffectComposer(renderer);
const dofPass = new ShaderPass(dofMat, 'none');
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.28, 0.45, 3.0);
composer.addPass(dofPass); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(new ShaderPass(gradeMat));

let dofMaxR = 8, step = 0, tick = 0;
function setStep(n) {
  step = n; const L = STEPS[n], dof = Math.min(L.dof, Q.dofSamples), rays = Math.min(L.rays, Q.raySamples);
  if (sceneRT.samples !== L.ms) { sceneRT.dispose(); sceneRT.samples = L.ms; }
  if (dofMat.defines.NDOF !== dof || dofMat.defines.NRAYS !== rays) { dofMat.defines.NDOF = dof; dofMat.defines.NRAYS = rays; dofMat.needsUpdate = true; }
  bloom.enabled = L.bloom;
  resize();
}
function resize() {
  const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(Q.dpr, Math.sqrt(STEPS[step].mp * 1e6 / (w * h)));
  renderer.setPixelRatio(dpr); renderer.setSize(w, h);
  const W = Math.floor(w * dpr), H = Math.floor(h * dpr);
  sceneRT.setSize(W, H);
  composer.setPixelRatio(dpr); composer.setSize(w, h);
  water.getRenderTarget().setSize(Math.floor(W * Q.reflection), Math.floor(H * Q.reflection));
  gradeMat.uniforms.uSharp.value = QUALITY === 'cinema' ? 0 : dpr < Math.min(DPR, 2) - 0.02 ? 0.16 : step > 1 ? 0.08 : 0;
  const aspect = w / h; camera.aspect = aspect;
  // on a narrow screen (phone) widen the view so the whole tree fits
  const fitWidth = 2 * Math.atan(6.4 / 20.5 / aspect) * 180 / Math.PI;
  camera.fov = Math.max(34, fitWidth);
  camera.updateProjectionMatrix();
  dofMat.uniforms.uRes.value.set(W, H); dofMaxR = 0.008 * H; dofMat.uniforms.uA.value = 8 * 0.008 * H;
  gradeMat.uniforms.uRes.value.set(W, H);
}

// ---------- stages: the scene builds itself step by step ----------
const STAGE_LENGTH = 2.2, STAGES_START = 1.2;
const DAWN_LEVEL = 0.3, START_FADE = 0.14;    // brightness of the first frame: a dim dawn sky
const COLORS_START = STAGES_START + 10 * STAGE_LENGTH;          // 23.2: palettes start to change here
const TOTAL = 36;                             // full build, in seconds (a multiple of LOOP)
// palettes (linear color)
const PALETTES = [
  { sky: [.09, .14, .33], horizon: [1.25, .58, .32], shadow: [.78, .62, 1.05], glow: [1, .55, .25], disk: [1, .8, .6],
    cloudDark: [.32, .22, .42], cloudLit: [1.3, .6, .35], cloudEdge: [1.6, .9, .5], sunColor: [1, .72, .5], sunIntensity: 3,
    petalTint: [1, 1, 1], petalSat: 1, exposure: .85, tint: [1, 1, 1] },
  { sky: [.1, .24, .55], horizon: [1.3, 1.0, .62], shadow: [.85, .85, 1.0], glow: [1, .78, .42], disk: [1, .92, .75],
    cloudDark: [.42, .42, .52], cloudLit: [1.45, 1.1, .75], cloudEdge: [1.7, 1.3, .8], sunColor: [1, .88, .68], sunIntensity: 3.4,
    petalTint: [1.08, 1.06, 1.0], petalSat: .18, exposure: .8, tint: [1.02, 1, .95] },
  { sky: [.015, .02, .07], horizon: [.42, .3, .85], shadow: [.7, .7, 1.1], glow: [.45, .55, 1], disk: [.85, .9, 1],
    cloudDark: [.06, .05, .14], cloudLit: [.55, .45, 1.1], cloudEdge: [.8, .8, 1.4], sunColor: [.55, .62, 1], sunIntensity: 2.2,
    petalTint: [.8, .72, 1.25], petalSat: 1.15, exposure: 1.0, tint: [.95, .97, 1.06] },
];
const lerpVec = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
const lerpPalette = (a, b, f) => { const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? lerpVec(a[k], b[k], f) : a[k] + (b[k] - a[k]) * f; return o; };
let sunIntensity = 3, exposure = 0.85, lastEnvKey = '';
function applyPalette(p) {
  G.uSkyTop.value.set(...p.sky); G.uSkyHorizon.value.set(...p.horizon); G.uSkyShade.value.set(...p.shadow);
  G.uSunGlow.value.set(...p.glow); G.uSunDisk.value.set(...p.disk);
  G.uCloudDark.value.set(...p.cloudDark); G.uCloudLit.value.set(...p.cloudLit); G.uCloudEdge.value.set(...p.cloudEdge);
  G.uPetalTint.value.set(...p.petalTint); G.uPetalSat.value = p.petalSat;
  sun.color.setRGB(...p.sunColor); sunIntensity = p.sunIntensity; exposure = p.exposure;
  gradeMat.uniforms.uTint.value.set(...p.tint);
  const key = p.sky.concat(p.horizon).map((x) => Math.round(x * 50)).join();
  if (key !== lastEnvKey) { lastEnvKey = key; bakeEnvironment(); }   // refresh the ambient light
}
// palette schedule: dawn -> gold -> night -> dawn
function paletteAt(t) {
  const q = [[COLORS_START + 2, 0, 1], [COLORS_START + 5.5, 1, 2], [COLORS_START + 9, 2, 0]];
  for (let i = q.length - 1; i >= 0; i--) {
    const [s, a, b] = q[i];
    if (t >= s) return lerpPalette(PALETTES[a], PALETTES[b], ease(s, s + 2, t));
  }
  return PALETTES[0];
}
const crownTop = crownBox.max.y + 0.4;
function applyStages(t) {
  const k = (i) => ease(STAGES_START + i * STAGE_LENGTH + 0.5, STAGES_START + i * STAGE_LENGTH + 2.2, t);
  const kSky = k(0), kSun = k(1), kWater = k(2), kIsland = k(3), kTree = k(4), kBlossom = k(5), kGrass = k(6), kPetals = k(7), kCity = k(8), kCinema = k(9);
  applyPalette(paletteAt(t));
  G.uSkyLevel.value = DAWN_LEVEL + (1 - DAWN_LEVEL) * kSky;
  G.uSunLevel.value = kSun;
  sun.intensity = sunIntensity * kSun;
  scene.environmentIntensity = 0.9 * kSky * (0.35 + 0.65 * kSun);
  G.uWaterRadius.value = kWater >= 1 ? 1e5 : Math.exp(kWater * 11) - 1;
  water.visible = kWater > 0;
  islandGroup.visible = kIsland > 0; islandGroup.position.y = -1.6 * (1 - kIsland);
  G.uGrowY.value = kTree >= 1 ? 100 : -0.2 + (crownTop + 0.2) * kTree;
  G.uOpen.value = kBlossom >= 1 ? 2 : kBlossom * 1.02;
  G.uGrassGrow.value = kGrass >= 1 ? 2 : kGrass * 1.15;
  if (grassMesh) grassMesh.visible = kGrass > 0;
  groundPetals.count = Math.floor(groundPetalCount * kPetals);
  cityGroup.visible = kCity > 0; cityGroup.position.y = -420 * (1 - kCity);
  dofMat.uniforms.uMaxR.value = dofMaxR * Math.max(kCinema, 0.002);
  bloom.strength = 0.06 + 0.22 * kCinema;
  gradeMat.uniforms.uGrade.value = kCinema;
  renderer.toneMappingExposure = exposure;
  gradeMat.uniforms.uFade.value = START_FADE + (1 - START_FADE) * Math.min(ease(0, 0.7, t), 1 - ease(TOTAL - 1.4, TOTAL, t));
  return { kPetals, kCinema };
}

window.addEventListener('resize', resize); resize();

// ---------- frame ----------
const _sun = new THREE.Vector3(), _fw = new THREE.Vector3();
// t: stage and palette time, clock: time for wind, water and petals
function renderFrame(t, clock = t) {
  const tt = ((clock % LOOP) + LOOP) % LOOP;
  U.uLoop.value = 2 * Math.PI * tt / LOOP;
  const te = Math.min(t, TOTAL);
  const { kPetals, kCinema } = applyStages(te);
  updateCamera(); updatePetals(tt, kPetals);
  camera.updateMatrixWorld();
  dofMat.uniforms.uFocus.value = camera.position.distanceTo(manual ? controls.target : lookTarget);
  _sun.copy(camera.position).addScaledVector(SUN_DIR, 1000).project(camera);
  camera.getWorldDirection(_fw);
  dofMat.uniforms.uSun.value.set(_sun.x * 0.5 + 0.5, _sun.y * 0.5 + 0.5);
  dofMat.uniforms.uSunVisible.value = (_fw.dot(SUN_DIR) > 0 ? 1 - ease(1.0, 1.6, Math.max(Math.abs(_sun.x), Math.abs(_sun.y))) : 0) * kCinema * G.uSunLevel.value;
  gradeMat.uniforms.uFrame.value = Math.round(clock * 60) % 997;
  if (tick++ % STEPS[step].every === 0) renderer.shadowMap.needsUpdate = true;
  renderer.setRenderTarget(sceneRT); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null);
  composer.render();
}

// connect the shared uniforms to every material
function bindUniforms(m) {
  if (!m || m.userData.g) return; m.userData.g = 1;
  const key = m.customProgramCacheKey.call(m), f = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { Object.assign(sh.uniforms, G); f.call(m, sh, r); };
  m.customProgramCacheKey = () => key;
}
scene.traverse((o) => { if (o.material) [].concat(o.material).forEach(bindUniforms); bindUniforms(o.customDepthMaterial); bindUniforms(o.customDistanceMaterial); });

renderFrame(TOTAL - 12);
renderer.compile(scene, camera);
if (ADAPT) {
  setStep(QUALITY === 'low' ? 1 : QUALITY === 'lite' ? 2 : 0);
  // time a few real frames and pick the step this device can hold
  const g = renderer.getContext(), px = new Uint8Array(4);
  const wait = () => { renderer.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); };
  const measure = () => {
    let best = 1e9; renderFrame(TOTAL - 12); wait();
    for (let i = 0; i < 3 && (i < 1 || best < 120); i++) {
      const a = performance.now(); renderFrame(TOTAL - 12 + i * 0.02); renderFrame(TOTAL - 11.99 + i * 0.02); wait();
      best = Math.min(best, (performance.now() - a) / 2);
    }
    return best;
  };
  for (let ms = measure(); ms > 21 && step < STEPS.length - 1; ms = step < STEPS.length - 1 ? measure() : 0) setStep(ms > 90 ? STEPS.length - 1 : step + 1);
}
tick = 0; renderFrame(0);

// Live view: the scene builds once, then stays alive while its colors slowly change
const BUILD_SPEED = 2, COLOR_SPEED = 0.5, COLOR_LOOP = 11.2;
function liveTime(s) {
  const buildTime = COLORS_START / BUILD_SPEED;
  return s < buildTime ? s * BUILD_SPEED : COLORS_START + ((s - buildTime) * COLOR_SPEED) % COLOR_LOOP;
}
const t0 = performance.now();
let last = t0, avg = 16, frames = 0, lastUp = 0, ceiling = 0, calm = 0;
function adapt(now) {
  const ms = now - last; last = now;
  if (!ADAPT || ms > 1000) return;
  avg += (Math.min(ms, 150) - avg) * 0.06; frames++;
  if (frames > 45 && avg > 25 && step < STEPS.length - 1) {
    if (lastUp && now - lastUp < 12000) ceiling = step + 1;
    setStep(step + (avg > 50 && step < STEPS.length - 2 ? 2 : 1)); frames = 0; calm = 0; avg = 16;
  } else if (avg < 17.6) {
    calm += ms;
    if (calm > 9000 && step > ceiling) { setStep(step - 1); lastUp = now; frames = 0; calm = 0; }
  } else calm = 0;
}
function loop() {
  const now = performance.now(), s = START + (now - t0) / 1000;
  adapt(now);
  renderFrame(liveTime(s), s);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
