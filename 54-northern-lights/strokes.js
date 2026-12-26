// The form drawn by the aurora: capsule outlines, star flares, the light that pours down, a constellation, the green button
import * as THREE from 'three';
import { ease } from './utils.js';
import { FAST_NOISE } from './noise.js';
import { flatText } from './fields.js';
import { FONT } from './labels.js';

const QUAD = new THREE.PlaneGeometry(1, 1);
export function flare(tint, size) {
  const m = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uR: { value: new THREE.Color(tint) }, uK: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform vec3 uR; uniform float uK; void main(){ vec2 a=abs(vU); float r=length(vU), ch=1.-smoothstep(.55,1.,r); float n=exp(-r*r*260.)*5.+exp(-r*13.)*.9+(exp(-a.y*70.)*exp(-a.x*5.5)+exp(-a.x*70.)*exp(-a.y*7.))*1.25; gl_FragColor=vec4(mix(uR,vec3(1.),clamp(n*.22,0.,.9))*n*ch*uK,1.); }' }));
  m.scale.setScalar(size); m.renderOrder = 9; return m;
}

export function outline(w, h, r1, r2) {
  const CH = .75, W = w + CH * 2, H = h + CH * 2;
  const U = { uT: { value: 0 }, uE: { value: 1 }, uA: { value: new THREE.Vector4() }, uR1: { value: new THREE.Color(...r1) }, uR2: { value: new THREE.Color(...r2) }, uGlow: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'varying vec2 vL; void main(){ vL=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: FAST_NOISE + /* glsl */`float kv(float x){ return x*x; }
varying vec2 vL; uniform float uT,uE,uGlow; uniform vec4 uA; uniform vec3 uR1,uR2;
      void main(){ vec2 o=vec2(${(w / 2).toFixed(3)},${(h / 2).toFixed(3)}); float r=o.y; vec2 q=abs(vL)-vec2(o.x-r,0.); float d=length(vec2(max(q.x,0.),q.y))-r;
        float x=(vL.x+o.x)/(2.*o.x), b=uT*1.16-.08, done=smoothstep(b,b-.05,x)*smoothstep(0.,.08,uT), head=exp(-kv((x-b)*2.*o.x/.16))*smoothstep(.01,.10,uT)*(1.-smoothstep(.97,1.,uT));
        float to=.62+.38*sin(x*9.-uA.y*2.+vL.y*2.), n=n3(vec3(vL.x*9.,vL.y*1.2,0.)+vec3(cos(uA.y),sin(uA.y),0.)), fine=n3(vec3(vL.x*26.,vL.y*2.,4.)+vec3(cos(uA.z),sin(uA.z),0.)*.7);
        float ad=abs(d), core=exp(-kv(ad/.0085))*1.25, i2=exp(-kv(abs(d+.045)/.008))*.22*n, halo=exp(-ad*24.)*.30+exp(-ad*6.5)*.055;
        float outside=smoothstep(-.005,.02,d); float veil=outside*exp(-max(d,0.)*(4.4+4.*(1.-n)))*(.25+.75*smoothstep(-.2,.6,vL.y/o.y))*(.18+1.15*n*fine);
        vec3 c=mix(uR1,uR2,clamp(x+.25*sin(uA.y+x*4.),0.,1.));
        float ch=smoothstep(0.,.35,.75-max(d,0.)); vec3 s=mix(c,vec3(1.),.02)*core*(.75+.35*to)+c*(halo*(.75+.5*to)+i2+veil*.42)*(1.+uGlow);
        s*=done; s+=(mix(c,vec3(1.),.6)*(core*1.2+halo*1.5))*head; gl_FragColor=vec4(s*ch*uE,1.); }` }));
  m.renderOrder = 4; m.position.z = .03; return { m, U };
}

// a ribbon of aurora that pours from the upper left into the form
export function pour(Q, r1, r2, power) {
  const N = Q.lite ? 160 : 260, g = new THREE.PlaneGeometry(1, 1, N, 10), U = { uP: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uT: { value: 0 }, uD: { value: 0 }, uE: { value: 1 }, uA: { value: new THREE.Vector4() }, uWide: { value: 1 }, uR1: { value: new THREE.Vector3(...r1) }, uR2: { value: new THREE.Vector3(...r2) }, uPower: { value: power } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: /* glsl */`uniform vec3 uP[8]; uniform float uWide; uniform vec4 uA; varying vec2 vU;
      vec3 e(float s){ float f=clamp(s,0.,.9999)*5.; int i=int(f); f-=float(i); vec3 a=uP[i],b=uP[i+1],c=uP[i+2],d=uP[i+3]; return .5*((2.*b)+(-a+c)*f+(2.*a-5.*b+4.*c-d)*f*f+(-a+3.*b-3.*c+d)*f*f*f); }
      void main(){ float s=position.x+.5, v=position.y; vU=vec2(s,v+.5); vec3 p=e(s), s1=e(min(s,.99)), q=e(min(s,.99)+.006), t=normalize(q-s1+vec3(1e-5,0.,0.)), n=normalize(vec3(-t.y,t.x,0.)); float k=mix(1.,.035,pow(max(smoothstep(.10,1.,s),1e-4),.8))*(1.+.12*sin(s*7.-uA.y)); 
        p+=n*v*1.05*uWide*k; p.y+=.08*sin(s*9.-uA.y)*(1.-s); p.z+=v*sin(s*6.)*.7; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: FAST_NOISE + /* glsl */`float kv(float x){ return x*x; }
varying vec2 vU; uniform float uT,uD,uE,uPower; uniform vec4 uA; uniform vec3 uR1,uR2;
      void main(){ float s=vU.x, v=vU.y, c=v*2.-1.; float t=n3(vec3(v*15.+s*3.,s*3.-uT*5.,1.)), t2=n3(vec3(v*46.-s*4.,s*4.-uT*8.,5.)); float strands=pow(clamp(t,1e-4,1.),2.6)*3.2*(.25+t2);
        float ch=pow(max(1.-c*c,1e-4),1.2), b=uT*1.15, on=smoothstep(b,b-.12,s)*smoothstep(uD*1.4-.4,uD*1.4,s), head=exp(-kv((s-b+.05)*16.))*smoothstep(.01,.06,uT)*(1.-smoothstep(.90,1.,uT));
        vec3 r=mix(uR1,uR2,smoothstep(.2,1.,v));
        gl_FragColor=vec4(uPower*(r*(strands+.04)+r*(exp(-c*c*90.)*1.1*smoothstep(.15,.8,s)))*ch*on*uE*smoothstep(0.,.16,s)*(1.+s*.5)+uR1*head*ch*.7*uE*smoothstep(.02,.30,s),1.); }` }));
  m.frustumCulled = false; m.renderOrder = 1; return { m, U };
}

// the constellation at the upper right
export function constellation() {
  const g = new THREE.Group(), Q = [[-1.0, .42], [-.52, .12], [-.02, .30], [.36, -.12], [.80, .06], [.62, -.56]], y = Q.map(([a, b], i) => { const s = flare(i % 2 ? 0x9fe8ff : 0xffffff, .62 - (i % 3) * .1); s.position.set(a, b, 0); g.add(s); return s; }), ch = [];
  for (let i = 0; i < 5; i++) { const a = new THREE.Vector2(...Q[i]), b = new THREE.Vector2(...Q[i + 1]), L = a.distanceTo(b), m = new THREE.Mesh(new THREE.PlaneGeometry(1, .012).translate(.5, 0, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(.55, 1.0, 1.1), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(a.x, a.y, 0); m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); m.userData.L = L; m.renderOrder = 3; g.add(m); ch.push(m); }
  return { g, update(p, e, s) { y.forEach((m, i) => { const k = ease(i / 6, i / 6 + .12, p), spark = Math.exp(-Math.pow((p - i / 6 - .10) * 14, 2)); m.material.uniforms.uK.value = e * k * (.72 + .22 * s.wave(3 + i % 3, i * 1.9) + spark * 1.6); }); ch.forEach((m, i) => { m.scale.x = Math.max(.001, m.userData.L * ease(i / 6 + .08, i / 6 + .22, p)); m.material.opacity = e * .55; }); } };
}

// a capsule without repeated points, otherwise the bevel breaks where the outline starts
function capsule(w, h) { const N = 40, r = h / 2, L = w / 2 - r, p = []; for (const k of [1, -1]) for (let i = 0; i <= N; i++) { const b = Math.PI * (i / N - k / 2); p.push(new THREE.Vector2(k * L + Math.cos(b) * r, Math.sin(b) * r)); } return new THREE.Shape(p); }

// a shiny green button: a solid capsule with a crisp white label
export function buildButton(w, h, text) {
  const g = new THREE.Group(), s = capsule(w - .1, h - .1), geo = new THREE.ExtrudeGeometry(s, { depth: .10, bevelEnabled: true, bevelThickness: .085, bevelSize: .05, bevelSegments: 8, curveSegments: 40 }); geo.translate(0, 0, -.12);
  const U = { uGlow: { value: 0 }, uA: { value: new THREE.Vector4() } };
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x0a9a45, roughness: .16, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, transparent: true, envMapIntensity: .5 });
  mat.onBeforeCompile = (x) => { Object.assign(x.uniforms, U); x.vertexShader = x.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
    x.fragmentShader = x.fragmentShader.replace('#include <common>', '#include <common>\nfloat kv(float x){ return x*x; }\nvarying vec3 vL; uniform float uGlow; uniform vec4 uA;').replace('#include <opaque_fragment>', `{ vec2 o=vec2(${(w / 2).toFixed(3)},${(h / 2).toFixed(3)}); float y=vL.y/o.y, x0=vL.x/o.x; vec2 q=abs(vL.xy)-vec2(o.x-o.y,0.); float d=-(length(vec2(max(q.x,0.),q.y))-o.y);
      vec3 b=mix(vec3(.0,.16,.025),vec3(.004,.36,.045),smoothstep(-1.,.9,y)); b+=vec3(.02,.80,.08)*exp(-d*13.)*.55; b+=vec3(.30,.9,.38)*smoothstep(.10,.0,abs(y-.66))*smoothstep(.95,.55,abs(x0))*.42; b+=vec3(.02,.9,.10)*exp(-kv((y+.80)/.16))*.35; b+=vec3(.05,.85,.20)*exp(-kv((x0-1.5*sin(uA.y)-y*.25)*3.))*.22; b+=vec3(.03,.8,.12)*exp(-x0*x0*3.-kv(y+.25)*2.5)*.30; float edge=exp(-d*9.); diffuseColor.a*=mix(.68,.97,clamp(edge+smoothstep(.2,1.,y)*.25,0.,1.));
      outgoingLight=outgoingLight*.10+b*(1.0+uGlow); }\n#include <opaque_fragment>`); };
  mat.customProgramCacheKey = () => 'aurora-button'; const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.renderOrder = 3; g.add(m);
  const y = flatText(text, { height: .43, font: FONT, tint: 0xffffff, power: 1.6, shadow: 'rgba(0,40,18,.9)' }); y.position.z = .09; y.renderOrder = 5; g.add(y);
  return { g, U, mat, y };
}
