// Sky: a clear and a stormy sea of clouds are computed once and written into a cube map. The near clouds are separate volumetric pictures
import * as THREE from 'three';
import { mulberry32, lerp } from '../shared/utils.js';
import { trackPoint, SUN } from './track.js';

function noiseMap() {
  const n = 32, r = mulberry32(11), d = new Uint8Array(n ** 3 * 2); for (let i = 0; i < d.length; i++) d[i] = r() * 256;
  const t = new THREE.Data3DTexture(d, n, n, n);
  t.format = THREE.RGFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
const HEAD = /* glsl */`precision highp float; precision highp sampler3D; uniform sampler3D uSh; varying vec2 vUv;
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return texture(uSh,(i+f+.5)/32.).r; }
const mat3 AY=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
float par(vec3 p){ float a=n3(p)*2.-1.; return 1.-sqrt(a*a+.012); }`;
const SKY = HEAD + /* glsl */`
uniform vec3 uQ, uX, uY, uZ; uniform float uB;
float dense(vec3 p, bool fine){
  float r=length(p); vec3 d=p/r;
  float yo=mix(.02,-.62,smoothstep(-.40,-.03,d.y)); yo-=.40*smoothstep(.10,.50,d.y);
  vec3 g=d-vec3(.62,.13,-.77); yo-=.30*exp(-dot(g,g)*5.);
  vec3 l=d-vec3(-.10,.16,-.98); yo+=.72*exp(-dot(l,l)*8.); l=d-vec3(.98,.05,.10); yo+=.5*exp(-dot(l,l)*9.); l=d-vec3(-.95,.12,-.2); yo+=.6*exp(-dot(l,l)*6.);
  yo=mix(yo, mix(.18,-.10,smoothstep(-.55,-.08,d.y))+.72*smoothstep(.16,.42,d.y), uB);
  vec3 q=p*.135+vec3(3.1,uB*4.,1.7); float a=n3(AY*q)*.62+n3(AY*AY*q*2.1+5.)*.28+n3(q*4.3+9.)*.13;
  float s=a-.585+yo*.42; if(s<-.24) return 0.;
  float b=par(AY*p*.52+3.)*.46+par(AY*AY*p*1.12+1.)*.28; if(fine) b+=par(p*2.3)*.15+par(AY*p*4.9)*.05; else b+=.10;
  s+=(b-.53)*.46; s*=smoothstep(12.,17.,r)*smoothstep(46.,34.,r);
  return clamp(s*9.,0.,1.);
}
void main(){
  vec2 c=vUv*2.-1.; vec3 d=normalize(uX*c.x+uY*c.y+uZ);
  float y=d.y; vec3 sky=mix(vec3(.12,.36,.82),vec3(.018,.105,.47),pow(clamp(y*1.05+.10,0.,1.),.62)); sky=mix(sky,vec3(.27,.50,.86),exp(-max(y+.12,0.)*7.5)*.7); if(y<-.12) sky=mix(vec3(.225,.458,.848),vec3(.10,.28,.66),smoothstep(-.12,-.8,y));
  vec3 osB=mix(vec3(.040,.080,.155),vec3(.013,.026,.060),smoothstep(-.05,.5,y)); sky=mix(sky,osB,uB);
  float ko=max(dot(d,uQ),0.); sky+=(1.-uB)*vec3(1.,.86,.62)*(pow(ko,14.)*.16+pow(ko,420.)*5.);
  float T=1.; vec3 L=vec3(0.); float q=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  const int N=112; float st=34./float(N), t=12.+st*(.25+.5*q);
  for(int i=0;i<N;i++){ vec3 p=d*t; float a=dense(p,true);
    if(a>.002){ float so=0., k=.5; for(int j=0;j<5;j++){ so+=dense(p+uQ*k,j<2)*k*.95; k*=1.7; }
      float ray=exp(-so*.80)*.95+exp(-so*.18)*.24; float haze=1.-exp(-a*5.);
      float over=.5+.5*clamp(p.y*.06+.4,-1.,1.);
      vec3 r=vec3(1.02,.95,.86)*ray*(.55+.45*haze)+mix(vec3(.07,.17,.38),vec3(.14,.27,.52),over)*(.50+.16*(1.-a));
      vec3 rb=vec3(.11,.155,.25)*ray*(.6+.4*haze)*smoothstep(.35,-.05,d.y)+mix(vec3(.034,.058,.105),vec3(.012,.019,.038),smoothstep(-.1,.45,d.y))*(.9+.5*(1.-a)); r=mix(r,rb,uB);
      r=mix(r,sky,smoothstep(20.,50.,t)*.22); float e=exp(-a*st*2.6); L+=T*(1.-e)*r; T*=e; if(T<.015) break; }
    t+=st; }
  gl_FragColor=vec4(sky*T+L,1.);
}`;
// one cloud picture: premultiplied color (light and shade apart: r, g) and opacity
const TOP = HEAD + /* glsl */`
uniform vec2 uLayer; const vec3 Q=vec3(.66,.66,.36);
float dense(vec3 p,float s){ vec3 e=p/vec3(1.,.60,.72); float r=length(e+vec3(0.,.10,0.)); float a=n3(AY*p*1.7+s)*.6+n3(AY*AY*p*3.6+s*2.)*.4; float b=par(AY*p*2.6+s)*.62+par(AY*AY*p*5.7+s)*.30+par(p*12.+s)*.07;
  return clamp((1.-r+(a-.5)*.9+(b-.55)*.62-.18)*9.,0.,1.); }
void main(){ vec2 g=vUv*uLayer, k=floor(g); vec2 c=(fract(g)*2.-1.)*1.02; float s=(k.x+k.y*uLayer.x)*3.71+1.3; float T=1., L=0., S=0.; const int N=72; float st=2./float(N), q=.25+.5*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  for(int i=0;i<N;i++){ vec3 p=vec3(c,1.-(float(i)+q)*st); float a=dense(p,s); if(a>.004){ float so=0., h=.05; for(int j=0;j<5;j++){ so+=dense(p+Q*h,s)*h; h*=1.7; } float n=exp(-so*11.)*1.05+exp(-so*2.6)*.17, e=exp(-a*st*13.); L+=T*(1.-e)*n; S+=T*(1.-e)*(.55+.45*p.y); T*=e; } if(T<.01) break; }
  float ch=smoothstep(1.,.80,max(abs(c.x),abs(c.y))); gl_FragColor=vec4(L,S,0.,1.-T)*ch; }`;
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export function buildSky(renderer, scene, side) {
  const sh = noiseMap(), s = new THREE.Scene(), cam = new THREE.Camera(), kv = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  kv.frustumCulled = false;
  s.add(kv);
  const u = { uSh: { value: sh }, uQ: { value: SUN }, uX: { value: new THREE.Vector3() }, uY: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() }, uB: { value: 0 } }, old = renderer.autoClear;
  const mk = (f, un) => new THREE.ShaderMaterial({ uniforms: un, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }), mat = mk(SKY, u);
  const Y = [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]];
  renderer.autoClear = false; kv.material = mat;
  const cube = (storm) => {   // tile by tile, so a weak graphics card does not freeze
    const o = Math.round(side * (storm ? .75 : 1) / 4) * 4, b = 4, q = o / b, rt = new THREE.WebGLCubeRenderTarget(o, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    u.uB.value = storm;
    rt.scissorTest = true;
    Y.forEach(([x, y, z], i) => { u.uX.value.set(...x);
      u.uY.value.set(...y);
      u.uZ.value.set(...z);
      for (let a = 0; a < b * b; a++) { rt.scissor.set((a % b) * q, Math.floor(a / b) * q, q, q);
        renderer.setRenderTarget(rt, i);
        renderer.render(s, cam);
        renderer.getContext().flush();
        } });
    rt.scissorTest = false;
    return rt;
  };
  const sunlight = cube(0), present = cube(1);
  const KX = 3, KY = 2, cell = side > 600 ? 352 : 288, satin = new THREE.WebGLRenderTarget(KX * cell, KY * cell, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
  kv.material = mk(TOP, { uSh: { value: sh }, uLayer: { value: new THREE.Vector2(KX, KY) } });
  renderer.setRenderTarget(satin);
  renderer.render(s, cam);
  renderer.setRenderTarget(null);
  renderer.autoClear = old;
  kv.material.dispose();
  mat.dispose();
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromCubemap(sunlight.texture).texture; p.dispose();
  const g = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uK: { value: sunlight.texture }, uD: { value: present.texture }, uF: { value: 0 }, uC: { value: 0 }, uR: { value: 0 }, uN: { value: new THREE.Vector3(.6, .5, -.62).normalize() }, uV: { value: 0 }, uS: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform samplerCube uK,uD; uniform float uF,uC,uR,uV,uS; uniform vec3 uN; varying vec3 vD;
     float h(float x){ return fract(sin(x*127.1)*43758.5453); } float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h(i),h(i+1.),f); }
     void main(){ vec3 d=normalize(vD); float c=cos(uS), s=sin(uS); vec3 e=d; e.xz=mat2(c,-s,s,c)*d.xz; vec3 k=textureCube(uK,e,.9).rgb; vec3 r=k; if(uF>0.){ float q=smoothstep(0.,1.,clamp(uF*1.6-.6*(1.-clamp(d.y*1.4+.45,0.,1.)),0.,1.)); vec3 b=textureCube(uD,e,.7).rgb; r=mix(k,b,q); r+=b*uC*vec3(2.6,3.2,5.)*q; }
      if(uR>0.){ float ko=dot(d,uN); vec3 a=normalize(cross(uN,vec3(0.,1.,0.))), b=cross(a,uN); float w=atan(dot(d,b),dot(d,a)); float n=n1(w*7.+uV)*.5+n1(w*17.-uV*1.7)*.35+n1(w*41.)*.15; float f=smoothstep(.42,.98,ko); r+=vec3(1.,.80,.48)*uR*(f*f*(.10+.85*pow(n,2.2))+pow(max(ko,0.),60.)*.9+pow(max(ko,0.),700.)*5.); }
      gl_FragColor=vec4(r,1.); }` }));
  g.frustumCulled = false; g.renderOrder = -5; scene.add(g);
  return { g, u: g.material.uniforms, satin: satin.texture, KX, KY };
}

// near clouds: volumetric pictures that face the camera, sorted from far to near
export function buildClouds(scene, Q, sky) {
  const r = mulberry32(2024), L = [], v = new THREE.Vector3(), add = (s, y, z, o, sk = 1) => { trackPoint(s, y, z, v);
    L.push({ x: v.x, y: v.y, z: v.z, o, sk, k: Math.floor(r() * 6), a: r() < .5 ? -1 : 1, f: r() * 6.28 }); };
  const n = Q.low ? 46 : 62;
  for (let i = 0; i < n; i++) { const s = lerp(-14, 66, (i + r()) / n), y = 4.4 * Math.min(1, Math.max(0, s / 44));
    add(s, -y * .75 - lerp(5.6, 8.6, r()), lerp(-15, 13, r()), lerp(5, 9.5, r())); }
  for (let i = 0; i < 26; i++) { const c = r() < .6 ? 1 : -1;
    add(lerp(2, 62, i / 26), -lerp(4.4, 6.8, r()), c > 0 ? lerp(12, 24, r()) : -lerp(13, 26, r()), lerp(6, 12, r())); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28;
    trackPoint(57.8, -3.7 - r() * 1.3, 0, v);
    L.push({ x: v.x + Math.cos(a) * 11.4, y: v.y, z: v.z + Math.sin(a) * 11.4, o: lerp(4, 6.4, r()), sk: 1, k: Math.floor(r() * 6), a: 1, f: r() * 6 }); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28;
    trackPoint(-6, -5.3 - r() * 1.8, 0, v);
    L.push({ x: v.x + Math.cos(a) * 8, y: v.y, z: v.z + Math.sin(a) * 7, o: lerp(4, 6, r()), sk: 1, k: Math.floor(r() * 6), a: 1, f: r() * 6 }); }
  const N = L.length, g = new THREE.InstancedBufferGeometry();
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  const iP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), iK = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
  iP.setUsage(THREE.DynamicDrawUsage);
  iK.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iP', iP);
  g.setAttribute('iK', iK);
  g.instanceCount = N;
  const u = { uA: { value: sky.satin }, uY: { value: new THREE.Color(1.22, 1.12, 1.0) }, uS: { value: new THREE.Color(.34, .47, .70) }, uT: { value: new THREE.Color(.5, .68, .93) } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    vertexShader: `attribute vec4 iP; attribute vec2 iK; varying vec2 vU; varying float vF,vZ; void main(){ vec4 c=viewMatrix*vec4(iP.xyz,1.); vZ=-c.z; vF=smoothstep(iP.w*.55,iP.w*1.25,vZ); vec2 q=position.xy*vec2(iK.y,1.); c.xy+=position.xy*iP.w*vec2(1.,.92); float k=iK.x; vU=(vec2(mod(k,3.),floor(k/3.))+q*.5+.5)/vec2(3.,2.); gl_Position=projectionMatrix*c; }`,
    fragmentShader: `uniform sampler2D uA; uniform vec3 uY,uS,uT; varying vec2 vU; varying float vF,vZ; void main(){ vec4 a=texture2D(uA,vU); if(a.a*vF<.004) discard; vec3 c=uY*a.r+uS*a.g*.62; c=mix(c,uT*a.a,smoothstep(24.,95.,vZ)*.45); gl_FragColor=vec4(c,a.a)*vF; }` }));
    m.frustumCulled = false;
    m.renderOrder = 2;
    scene.add(m);
  const d = new Float32Array(N), t = Array.from({ length: N }, (_, i) => i), dir = new THREE.Vector3();
  return { u, update(cam, s) {
    cam.getWorldDirection(dir);
    for (let i = 0; i < N; i++) { const b = L[i];
      d[i] = (b.x - cam.position.x) * dir.x + (b.y - cam.position.y) * dir.y + (b.z - cam.position.z) * dir.z;
      } t.sort((a, b) => d[b] - d[a]);
    for (let j = 0; j < N; j++) { const b = L[t[j]];
      iP.setXYZW(j, b.x + .5 * s.wave(1, b.f), b.y + .16 * s.wave(2, b.f * 2), b.z + .3 * s.wave(1, b.f + 1), b.o);
      iK.setXY(j, b.k, b.a);
      } iP.needsUpdate = iK.needsUpdate = true;
  } };
}
