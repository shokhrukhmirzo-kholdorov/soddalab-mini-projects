// Sign-in form: frosted ice capsules, golden rims, crystal snowflakes and an emerald marble button
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildFields, roundedRect } from './fields.js';
import { pattern, mulberry32, ease, lerp, NOISE } from './utils.js';
import { rod } from './tower.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clean = (g) => { const y = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(y.attributes)) if (k !== 'position' && k !== 'normal') y.deleteAttribute(k); return y; };
const merge = (l) => mergeGeometries(l.map(clean));
export const FIELD_W = 2.6, BUTTON_W = 2.24, H = .92, BUTTON_H = .84;

// curve along the edge of a capsule: starts at the left end (u=0), the right end is u=.5
class Capsule extends THREE.Curve {
  constructor(w, h, z = 0) { super(); this.a = w / 2 - h / 2; this.r = h / 2; this.z = z; this.L = 4 * this.a + 2 * Math.PI * this.r; }
  getPoint(t, o = V(0, 0, 0)) {
    const { a, r, z } = this, q = Math.PI * r / 2, arc = (x, f) => o.set(x + Math.cos(f) * r, Math.sin(f) * r, z); let l = (((t % 1) + 1) % 1) * this.L;
    if (l < q) return arc(-a, Math.PI - l / r); l -= q;
    if (l < 2 * a) return o.set(-a + l, r, z); l -= 2 * a;
    if (l < 2 * q) return arc(a, Math.PI / 2 - l / r); l -= 2 * q;
    if (l < 2 * a) return o.set(a - l, -r, z); l -= 2 * a;
    return arc(-a, -Math.PI / 2 - l / r);
  }
}

// crystal snowflake with six faceted arms
export function snowflake(R = .3, seed = 1) {
  const r = mulberry32(seed), l = [], b = [[.34, .30], [.56, .36], [.78, .22]].map(([p, u]) => [p + (r() - .5) * .08, u * (.8 + r() * .4)]);
  for (let i = 0; i < 6; i++) {
    const t = [rod(V(0, 0, 0), V(0, R, 0), R * .062, R * .038, 4)];
    for (const [p, u] of b) for (const s of [-1, 1]) t.push(rod(V(0, R * p, 0), V(s * R * u * .82, R * (p + u * .55), 0), R * .042, R * .018, 4));
    const o = new THREE.OctahedronGeometry(R * .075); o.scale(.8, 1.5, .8); o.translate(0, R, 0); t.push(o);
    const g = merge(t); g.applyMatrix4(new THREE.Matrix4().makeRotationZ(i * Math.PI / 3)); l.push(g);
  }
  const c = new THREE.CylinderGeometry(R * .17, R * .17, R * .07, 6); c.rotateX(Math.PI / 2); l.push(c);
  const g = merge(l); g.computeVertexNormals(); return g;
}
export const crystalMaterial = () => new THREE.MeshPhysicalMaterial({ color: 0xf2f7ff, metalness: .82, roughness: .2, clearcoat: 1, flatShading: true, emissive: 0xc4d8f4, emissiveIntensity: .42, envMapIntensity: 3 });

// ice pattern: fern-like frost growing inwards from both ends
function frostPattern(w, h, seed, quality) {
  const c = document.createElement('canvas'), S = Math.round(620 * quality); c.width = w * S; c.height = h * S;
  const x = c.getContext('2d'), r = mulberry32(seed); x.scale(S, S); x.lineCap = 'round'; x.strokeStyle = '#fff';
  const leaf = (px, py, a, L, q, n) => {
    const N = Math.min(40, Math.max(5, Math.round(L / (n > 1 ? .085 : .055)))), bend = (r() - .5) * .9; let X = px, Y = py;
    for (let i = 0; i < N; i++) {
      const f = i / N, b = a + bend * f, d = L / N, x2 = X + Math.cos(b) * d, y2 = Y + Math.sin(b) * d;
      x.globalAlpha = lerp(.95, .45, f); x.lineWidth = q * lerp(1, .35, f); x.beginPath(); x.moveTo(X, Y); x.lineTo(x2, y2); x.stroke(); X = x2; Y = y2;
      if (n > 0 && i > 0) for (const s of [-1, 1]) leaf(X, Y, b + s * (.85 + r() * .25), L * .42 * Math.sin(Math.PI * (.18 + .8 * (1 - f))) * (.7 + r() * .5), q * .55, n - 1);
    }
  };
  for (const s of [0, 1]) for (let i = 0; i < 6; i++) { const f = (i + .5) / 6, a = (s ? Math.PI : 0) + (s ? 1 : -1) * (f - .5) * -1.1 + (r() - .5) * .5; leaf(s ? w : 0, h * f, a, (s ? .40 : .34) * (.6 + r() * .6), .0115, 2); }

  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}

const flatVS = 'varying vec3 vL; void main(){ vL=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const iceGlass = (u, w, h, frostTex, uFrost, edge, uCut) => new THREE.ShaderMaterial({ transparent: true, depthWrite: true, fog: false, uniforms: { ...u, uCut, uT: { value: frostTex }, uFrost, uEdge: { value: new THREE.Vector3(...edge) }, uW: { value: new THREE.Vector2(w, h) } }, vertexShader: flatVS,
  fragmentShader: `${NOISE} varying vec3 vL; uniform sampler2D uT; uniform float uShow,uGlow,uFrost,uCut; uniform vec2 uW; uniform vec3 uEdge;
    void main(){ if(vL.x>uCut) discard; vec2 q=vL.xy/uW+.5; float ch=uW.y*.5-length(vec2(max(abs(vL.x)-(uW.x-uW.y)*.5,0.),vL.y)); // distance to the edge
      float cloud=fb3(vec3(vL.xy*vec2(1.7,3.2),2.)), dust=n3(vec3(vL.xy*46.,1.)), m=(uW.x*.5-abs(vL.x))/uW.x*2., o=1.-smoothstep(uFrost*.86-.34,uFrost*.86,m+cloud*.2);
      float mat=max(smoothstep(-.92,-1.12,vL.x),smoothstep(.72,.98,vL.x)); float f=texture2D(uT,q).r*o*mat, rim=exp(-ch*13.);
      vec3 c=mix(vec3(.030,.105,.36),vec3(.15,.37,.78),smoothstep(.02,.95,q.y)); c*=.90+.18*cloud; c=mix(c,vec3(.36,.62,1.),(1.-smoothstep(.2,1.05,abs(vL.x)))*(1.-smoothstep(.0,.44,abs(vL.y)))*.62);
      c+=vec3(.55,.62,.68)*exp(-pow((vL.x*.55-vL.y-.18)*3.2,2.))*.13+vec3(.6,.75,.9)*smoothstep(.028,.040,ch)*(1.-smoothstep(.055,.085,ch))*smoothstep(.55,.9,q.y)*.45; // soft shine
      c=mix(c,vec3(1.0,1.08,1.18),clamp(smoothstep(.12,.8,f)*.92+rim*.16*(.4+dust)*o,0.,1.)); c+=vec3(.25,.45,.7)*uGlow*(.04+rim*1.); c+=uEdge*exp(-pow((q.x-uFrost*1.25+.1)*6.,2.))*step(uFrost,.999)*step(.001,uFrost);
      c+=vec3(1.)*step(.988,h12(floor(vL.xy*90.)))*o*(1.-smoothstep(.1,.55,m))*mat*.5;
      c+=uEdge*1.5*exp(-(uCut-vL.x)*16.); gl_FragColor=vec4(c,clamp(.93+rim*.07+f*.2,0.,1.)*uShow); if(uShow<.02) discard; }` });
const emerald = (u, w, h, uSweep, uCut) => new THREE.ShaderMaterial({ transparent: true, depthWrite: true, fog: false, uniforms: { ...u, uCut, uSweep, uW: { value: new THREE.Vector2(w, h) } }, vertexShader: flatVS,
  fragmentShader: `${NOISE} varying vec3 vL; uniform float uShow,uGlow,uSweep,uCut; uniform vec2 uW;
    float vein(float n,float k){ return pow(clamp(1.-abs(2.*n-1.),0.,1.),k); }
    void main(){ if(vL.x>uCut) discard; vec2 p=vL.xy; float ch=uW.y*.5-length(vec2(max(abs(p.x)-(uW.x-uW.y)*.5,0.),p.y)); float a=fb3(vec3(p*2.4,3.)), b=fb3(vec3(p*5.+a*3.2,7.));
      float veins=vein(fb3(vec3(p*1.9+a*1.6,1.5)),14.)*1.1+vein(b,18.)*.7;
      vec3 c=mix(vec3(.0005,.012,.014),vec3(.002,.060,.054),smoothstep(.25,.75,b)); c+=vec3(.05,.26,.22)*veins*.26; c+=vec3(1.,.72,.3)*vein(fb3(vec3(p*2.8+9.,4.)),34.)*.10;
      c*=mix(.45,1.15,smoothstep(0.,.16,ch)); c+=vec3(.35,.8,.75)*smoothstep(.10,.34,p.y)*(1.-smoothstep(.30,.42,p.y))*.09*(1.-smoothstep(.6,1.,abs(p.x)));
      c+=vec3(.02,.42,.30)*min(uGlow,.12)*(.03+exp(-ch*26.)*.9)+vec3(1.,.9,.6)*exp(-pow((p.x-p.y*.6-uSweep)*7.,2.))*.35; c+=vec3(1.5,.85,.3)*1.5*exp(-(uCut-p.x)*16.); gl_FragColor=vec4(c,.97*uShow); }` });

export async function buildForm(ctx, shown) {
  const { scene, lite } = ctx, F = await buildFields(ctx, { width: FIELD_W, buttonWidth: BUTTON_W, corner: H / 2, text: '#071150', textPower: 1, grow: false, shown, welcomeShade: .85 });
  const uDraw = { value: 0 }, uFrost = { value: 0 }, uFlash = { value: 0 }, uSweep = { value: -9 };   // drawing of the rim, growth of the frost, flash
  // glass, text and ornaments appear only up to where the rim has been drawn: no pale ghost state
  const fieldCut = { value: 9 }, buttonCut = { value: 9 }, fieldEdge = new Capsule(FIELD_W + .075, H + .075), buttonEdge = new Capsule(BUTTON_W + .09, BUTTON_H + .09), tmp = V(0, 0, 0);
  const cutAt = (m, uCut) => { m.onBeforeCompile = (s) => { s.uniforms.uCut = uCut; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCutX;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCutX=position.x;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCutX; uniform float uCut;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vCutX>uCut) discard;'); }; m.customProgramCacheKey = () => 'tm-cutAt'; m.needsUpdate = true; };
  const goldLine = (name, hx, r, cool) => pattern(new THREE.MeshStandardMaterial({ color: hx, metalness: 1, roughness: r, envMapIntensity: 2.1 }), name, `
    float along=1.-abs(2.*vQ.x-1.); if(along>uDraw) discard; float head=exp(-(uDraw-along)*26.)*step(uDraw,.9995);
    diffuseColor.rgb*=.35+.75*smoothstep(-.5,.7,vNo.y+vNo.z*.35); float shine=pow(clamp(dot(normalize(vNo),normalize(vec3(-.25,.72,.62))),0.,1.),22.);
    totalEmissiveRadiance+=vec3(1.9,1.35,.62)*shine*(.30+.9*pow(.5+.5*sin(vP.x*3.1+1.2),6.)); totalEmissiveRadiance+=mix(vec3(2.6,1.5,.5),vec3(.6,2.2,2.6),${cool})*(head*1.6+uFlash*.34)+vec3(.10,.055,.014);`, { uniforms: { uDraw, uFlash }, head: 'uniform float uDraw,uFlash;' });
  const o1 = goldLine('tm-gold1', 0xffd488, .2, '1.'), o2 = goldLine('tm-gold2', 0xffd488, .2, '0.'), o3 = goldLine('tm-gold3', 0xffd890, .2, '.0');
  const tube = (w, h, q, z, m) => new THREE.Mesh(new THREE.TubeGeometry(new Capsule(w, h, z), lite ? 120 : 200, q, 12, true), m);
  const swapGlass = (g, w, h, mat) => g.traverse((o) => { if (o.isMesh && o.material.userData?.u) { const u = o.material.userData.u; o.geometry.dispose(); o.geometry = new THREE.ShapeGeometry(roundedRect(w, h, h / 2), 24); o.material = mat(u); o.renderOrder = 1; } });

  const flakes = [], crystal = crystalMaterial();
  [F.username, F.password].forEach((g, n) => {
    swapGlass(g, FIELD_W, H, (u) => iceGlass(u, FIELD_W, H, frostPattern(FIELD_W, H, 40 + n * 9, lite ? .7 : 1), uFrost, n ? [1.5, .85, .3] : [.25, 1.2, 1.5], fieldCut)); const inner = g.children[0];
    inner.add(tube(FIELD_W + .075, H + .075, .023, 0, n ? o2 : o1), tube(FIELD_W - .02, H - .02, .0095, .02, o3));
    for (const s of [-1, 1]) { const m = new THREE.Mesh(snowflake(.33, 6 + n * 2 + s), crystal); m.position.set(s * (FIELD_W / 2 + .055), n ? -.04 : .05, .085); inner.add(m); flakes.push(m); }
  });
  swapGlass(F.buttonG, BUTTON_W, BUTTON_H, (u) => emerald(u, BUTTON_W, BUTTON_H, uSweep, buttonCut)); const cap = F.buttonG.children[0];
  cap.add(tube(BUTTON_W + .09, BUTTON_H + .09, .036, 0, o2), tube(BUTTON_W - .05, BUTTON_H - .05, .013, .022, o3));
  for (const g of [F.username, F.password]) g.traverse((o) => { if (o.isMesh && o.material.map) cutAt(o.material, fieldCut); });
  F.buttonG.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial && o.material !== o2 && o.material !== o3) cutAt(o.material, buttonCut); });
  // golden curls
  const curls = [], CURLS = [[[[.60, .02], [.72, .10], [.86, .11], [.95, .03], [.91, -.05], [.84, -.03], [.86, .02]], .013], [[[.58, -.02], [.70, -.03], [.80, -.12], [.90, -.17], [.99, -.13]], .011], [[[.62, .08], [.74, .19], [.86, .21], [.97, .15]], .009]];
  for (const s of [-1, 1]) for (const [p, q] of CURLS) curls.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([x, y]) => V(s * x, y, .02))), 34, q, 7));
  const curlsMesh = new THREE.Mesh(merge(curls), new THREE.MeshStandardMaterial({ color: 0xffd890, metalness: 1, roughness: .22, envMapIntensity: 2.1, emissive: 0x7a4310, emissiveIntensity: .8 })); cutAt(curlsMesh.material, buttonCut); cap.add(curlsMesh);
  const warmLight = new THREE.PointLight(0xffc27a, 0, 9, 1.6); warmLight.position.set(-1.1, .4, 1.7); const coolLight = new THREE.PointLight(0x9fdcff, 0, 9, 1.6); coolLight.position.set(1.4, 1.9, 1.4); const lightRig = new THREE.Group(); lightRig.add(warmLight, coolLight); scene.add(lightRig);   // always visible: if the number of lights changed, every material would be compiled again
  const updateFields = F.update;
  F.welcomeG = new THREE.Group(); F.welcomeG.add(F.welcome); F.welcome.position.set(0, 0, 0); F.welcome.material.color.setRGB(1.9, 1.12, .30); F.welcomeG.traverse((x) => { if (x.material) { x.material.depthTest = false; x.renderOrder = x === F.welcome ? 41 : 40; } }); scene.add(F.welcomeG, F.group);
  F.move = (s, h, g) => {
    updateFields(s); const B = s.times.press; { const x = ease(B + 1.15, B + 1.5, s.t); F.welcome.material.opacity *= x; F.welcome.children.forEach((f) => { f.material.opacity *= x; }); } uDraw.value = h; uFrost.value = g; fieldCut.value = h > .999 ? 9 : fieldEdge.getPoint(h / 2, tmp).x; buttonCut.value = h > .999 ? 9 : buttonEdge.getPoint(h / 2, tmp).x; uFlash.value = ease(B - .05, B + .1, s.t) * (1 - ease(B + .25, B + .9, s.t)) * .5; cap.position.z *= .25; uSweep.value = lerp(-1.8, 1.8, ease(B - .05, B + .55, s.t));
    F.buttonG.traverse((x) => { const m = x.material; if (m?.emissiveIntensity > .7) m.emissiveIntensity = .7; });
    F.group.visible = h > .13; for (const x of [F.username, F.password, F.buttonG]) x.visible = h > .002;
    flakes.forEach((m, i) => { const k = ease(.35, .95, g - (i % 2 ? 0 : .06)); m.visible = k > .01; m.scale.setScalar(Math.max(k, .001)); m.rotation.z = s.wave(1, i) * .10 + (1 - k) * 2.2; m.rotation.y = s.wave(2, i * 1.7) * .28; }); curlsMesh.visible = h > .002;
    const on = h > .002 ? 1 : 0; warmLight.intensity = (7 * h + uFlash.value * 2) * on; coolLight.intensity = 5 * g * on;
    F.group.updateMatrix(); F.group.matrix.decompose(lightRig.position, lightRig.quaternion, lightRig.scale);
  };
  return F;
}
