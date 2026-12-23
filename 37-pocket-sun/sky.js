// Sky: color gradient, clouds, the ball of the sun and its arc
import * as THREE from 'three';
import { mulberry32, ease, lerp } from '../shared/utils.js';
import { G as U, SKY } from './materials.js';
import { V3 } from './size.js';
import { sunPlace, ARC } from './tally.js';

function noiseTex() { const n = 256, a = new Uint8Array(n * n * 4), r = mulberry32(12); for (let i = 0; i < a.length; i++) a[i] = r() * 256; const t = new THREE.DataTexture(a, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
// pattern of puffy clouds: round heaps in three sizes, the edges join up, computed once
function cloudTex() {
  const n = 256, a = new Uint8Array(n * n * 4), r = mulberry32(29), K = [[5, .56], [11, .28], [23, .16]].map(([k, w]) => ({ k, w, p: Float32Array.from({ length: k * k * 2 }, () => r()) }));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0;
    for (const { k, w, p } of K) {
      const X = x / n * k, Y = y / n * k, i = Math.floor(X), j = Math.floor(Y); let most = 9;
      for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const q = (((j + v + k) % k) * k + (i + u + k) % k) * 2, dx = i + u + p[q] - X, dy = j + v + p[q + 1] - Y; most = Math.min(most, dx * dx + dy * dy); }
      s += w * Math.max(0, 1 - most * .95);
    }
    a.fill(s * 255, (y * n + x) * 4, (y * n + x) * 4 + 4);
  }
  const t = new THREE.DataTexture(a, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const C = (x) => new THREE.Color(x);
// [top, horizon, bright cloud, cloud shadow, cover]
const TONE = { dawn: [C(0x2f4e86), C(0x6f88b5), C(0x889cc4), C(0x3a5587), .72], day: [C(0x1f62bd), C(0x78b0e4), C(0xffffff).multiplyScalar(1.7), C(0x9dbde2), .44], dusk: [C(0x4a5590), C(0xf09a6c), C(0xc4848c), C(0x453f6c), .72], night: [C(0x131b3c), C(0x3a4166), C(0x505a80), C(0x1c2444), .74] };
const QN = { dawn: C(0xffb877), day: C(0xfff0d6), dusk: C(0xff8f48) };

export function buildSky({ lite }) {
  const G = new THREE.Group(), O = { tN: { value: noiseTex() }, tB: { value: cloudTex() }, uBY: { value: C(0xffffff) }, uBS: { value: C(0x86a8d0) }, uLid: { value: .5 }, dragU: { value: new THREE.Vector2() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, ...O }, defines: { OCTAVES: lite ? 4 : 5 },
    vertexShader: 'varying vec3 vD; void main(){ vD=(modelMatrix*vec4(position,0.)).xyz; vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+vD,1.); gl_Position=p; }',
    fragmentShader: `varying vec3 vD; uniform sampler2D tN,tB; uniform vec3 uBY,uBS; uniform float uLid; uniform vec2 dragU; ${SKY}
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(tN,(i+f+.5)/256.,0.).x; }
      float bl(vec2 q){ return texture2D(tB,q*.115).x*.74+texture2D(tB,q*.43+.37).x*.26; }
      void main(){ vec3 d=normalize(vD), c=sky(d); float az=atan(d.x,-d.z);
        // three layers of puffy clouds, from far to near: a closed sea at dawn and dusk, with sky between them by day
        float elevation=asin(clamp(d.y,-1.,1.)), dense=smoothstep(.5,.7,uLid), pour=max(dot(d,uQK),0.); vec2 p=vec2(az*cos(elevation),elevation), yq=normalize(vec2(atan(uQK.x,-uQK.z)*.7,.9));
        for(int i=0;i<3;i++){
          float I=float(i), a=.10+.07*I+.03*I*I, f=8.6-2.3*I, as=-.06-.17*I-.10*I*I; vec2 q=p*vec2(f,f*1.25)+vec2(I*17.3,I*9.1)+dragU*(.5+.35*I);
          float n=bl(q), m=bl(q+yq*.42), o=bl(q+yq*1.1);
          float h=as+a*(n2(vec2(p.x*f*.42+I*5.,I*3.7)+dragU*.4)*2.-1.)*1.1+(n-.5)*a*3.2-p.y;
          float al=smoothstep(0.,a*mix(.13,.32,dense),h)*mix(smoothstep(a*2.9,a*.7,h)*smoothstep(.46,.58,.10*I-.3*pow(pour,24.)+n2(vec2(p.x*f*.33+I*11.+40.,I*7.7)+dragU*.3)*.75+n*.35),1.,dense);
          float lit=clamp(.44+(n-m)*1.5+(n-o)*.7+.34*exp(-max(h,0.)/a*1.7),0.,1.); vec3 bc=mix(uBS,uBY,lit)+uQR*(pow(pour,5.)*.3+pow(pour,40.)*.5)*lit;
          c=mix(c,mix(bc,uHorizon,(.46-.2*I)*mix(.4,1.,dense)),al*mix(.94,.97,dense)); }
        gl_FragColor=vec4(c,1.); }` }));
  dome.renderOrder = 10; dome.frustumCulled = false; G.add(dome);

  // sun: boiling surface and the glow around it
  const QU = { uV: { value: 0 }, uR: { value: C(0xffb040) }, uNoon: { value: 0 }, uCol: { value: 0 } };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.25, 48, 32), new THREE.ShaderMaterial({ uniforms: { tN: O.tN, ...QU }, vertexShader: 'varying vec3 vP,vN,vV; void main(){ vP=position*4.; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 vP,vN,vV; uniform sampler2D tN; uniform float uV,uNoon,uCol; uniform vec3 uR; float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(tN,(i+f+.5)/256.,0.).x; }
      float tr(vec3 p){ vec3 w=abs(normalize(p)); w/=w.x+w.y+w.z; return n2(p.yz)*w.x+n2(p.zx+9.)*w.y+n2(p.xy+4.)*w.z; }
      void main(){ float f=max(dot(normalize(vN),normalize(vV)),0.); vec3 s=vec3(sin(uV),cos(uV),sin(uV+2.))*.8; float a=tr(vP*3.+s), b=tr(vP*7.-s*1.6+a*2.), c=tr(vP*15.+s); float y=abs(a+b*.6+c*.3-.95);
        vec3 k=mix(vec3(1.,.44,.02),uR*vec3(1.,.36,.05),smoothstep(.02,.6,y)); k=mix(k,vec3(1.,.72,.16),smoothstep(.16,0.,y)); k=mix(k,vec3(1.,.5,.05),.3+.3*f*f); gl_FragColor=vec4(k*(1.45+uCol*.5)*(.6+.6*pow(f,.8)),1.); }` }));
  const ray = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: QU, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vU; uniform float uV,uNoon; uniform vec3 uR; void main(){ float r=length(vU), a=atan(vU.y,vU.x); float n=.55+.25*sin(a*9.+uV)+.2*sin(a*14.-uV*2.); float g=.085/(r*r*6.+.035)-.013; g=min(g*1.25,.95); float nr=pow(max(0.,cos(a*6.+.3)),30.)+.6*pow(max(0.,cos(a*8.-1.1+sin(uV)*.08)),46.); g+=n*.16*exp(-r*4.2)*(1.+uNoon)+nr*exp(-r*5.)*(.35+.75*uNoon); g*=smoothstep(1.,.45,r); gl_FragColor=vec4(mix(uR,vec3(1.,.42,.05),.7)*max(g,0.),1.); }` })); ray.scale.setScalar(3.4); ray.renderOrder = 4;
  // hint for the visitor: a ring that widens when the ball can be grabbed
  const ring = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, depthWrite: false, depthTest: false })); ring.renderOrder = 9;
  // arc: a thin gold line from horizon to horizon
  const pt = Array.from({ length: 161 }, (_, i) => sunPlace(.035 + .93 * i / 160)), arcG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt), 240, .0085, 6), YU = { uK: { value: 0 }, uU: { value: 0 }, uV: QU.uV };
  const arc = new THREE.Mesh(arcG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: YU, vertexShader: 'varying float vX; void main(){ vX=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float vX; uniform float uK,uU,uV; void main(){ float d=abs(vX-uU), g=.42+1.6*exp(-d*13.)+.5*pow(.5+.5*sin(vX*190.-uV*3.),12.); g*=smoothstep(0.,.05,vX)*smoothstep(1.,.95,vX); gl_FragColor=vec4(vec3(1.5,.86,.26)*(1.+g*.5),clamp(g*1.35,0.,1.)*uK); }' })); arc.renderOrder = 4;
  G.add(ball, ray, arc, ring);

  const a = C(0), b = C(0), W = { dawn: 0, day: 0, dusk: 0, night: 0 }, t = V3();
  return {
    group: G, ball,
    // el: height (degrees); dusk: 0 morning, 1 evening
    update({ el, u, dusk, spread: yk, cue, col, camera, wave, place }) {
      const day = ease(5, 30, el), night = ease(1, -4.5, el); W.day = day; W.night = night; W.dusk = (1 - day) * (1 - night) * dusk; W.dawn = (1 - day) * (1 - night) * (1 - dusk);
      const ar = (i, out) => { out.setRGB(0, 0, 0); for (const k in W) out.add(a.copy(TONE[k][i]).multiplyScalar(W[k])); return out; };
      ar(0, U.uTop.value); ar(1, U.uHorizon.value); ar(2, O.uBY.value); ar(3, O.uBS.value); let lid = 0; for (const k in W) lid += TONE[k][4] * W[k]; O.uLid.value = lid; O.dragU.value.set(.35 * wave(1), .3 * wave(1, 1.57));
      b.copy(QN.day).multiplyScalar(day).add(a.copy(QN.dawn).multiplyScalar((1 - day) * (1 - dusk))).add(a.copy(QN.dusk).multiplyScalar((1 - day) * dusk)); U.uQR.value.copy(b).multiplyScalar(lerp(1, .3, day) * (1 - night * .9)); U.uQK.value.copy(t.copy(place).sub(camera.position).normalize());
      QU.uNoon.value = ease(50, 68, el); QU.uR.value.copy(QN.dusk).lerp(a.set(0xff9a1c), day); QU.uCol.value = col;
      ball.position.copy(place); ray.position.copy(place); ray.quaternion.copy(camera.quaternion); ray.scale.setScalar(lerp(4.8, 4.6, day) * (1 - night * .75)); ball.scale.setScalar(lerp(1.45, 1.05, day) * (1 + col * .08));
      ring.position.copy(place); ring.quaternion.copy(camera.quaternion); ring.scale.setScalar(.34 + cue.f * .3); ring.material.opacity = cue.k * (1 - cue.f) * .9;
      YU.uK.value = yk * (1 - night * .6); YU.uU.value = (u - .035) / .93; return b;
    },
    time(T) { QU.uV.value = T; },
  };
}
export { ARC };
