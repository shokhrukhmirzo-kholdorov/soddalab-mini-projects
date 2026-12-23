// Sky: a golden hour sea of clouds is computed once and stored in a cube map; near clouds are made of volumetric sprites
import * as THREE from 'three';
import { mulberry32, lerp } from '../shared/utils.js';

export const SUN = new THREE.Vector3(0.7, 0.56, 0.46).normalize();
function noiseMap() {
  const n = 32,
    r = mulberry32(77),
    d = new Uint8Array(n ** 3 * 2);
  for (let i = 0; i < d.length; i++) d[i] = r() * 256;
  const t = new THREE.Data3DTexture(d, n, n, n);
  t.format = THREE.RGFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
const HEAD = /* glsl */ `precision highp float; precision highp sampler3D; uniform sampler3D uSh; varying vec2 vUv;
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return texture(uSh,(i+f+.5)/32.).r; }
const mat3 AY=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
float puff(vec3 p){ float a=n3(p)*2.-1.; return 1.-sqrt(a*a+.012); }`;
const SKY =
  HEAD +
  /* glsl */ `
uniform vec3 uQ,uX,uY,uZ;
float dense(vec3 p, bool fine){
  float r=length(p); vec3 d=p/r;
  float yo=mix(.30,-.56,smoothstep(-.30,.02,d.y)); yo-=.60*smoothstep(.08,.36,d.y);
  vec3 l=d-vec3(-.55,.06,-.84); yo+=.46*exp(-dot(l,l)*12.); l=d-vec3(.62,.03,-.78); yo+=.40*exp(-dot(l,l)*14.); l=d-vec3(.02,.20,-.97); yo+=.22*exp(-dot(l,l)*40.);
  l=d-vec3(-.95,.05,.2); yo+=.4*exp(-dot(l,l)*8.); l=d-vec3(.9,.10,.4); yo+=.4*exp(-dot(l,l)*8.);
  vec3 q=p*.15+vec3(7.3,2.2,4.9); float a=n3(AY*q)*.60+n3(AY*AY*q*2.1+5.)*.29+n3(q*4.3+9.)*.14;
  float s=a-.555+yo*.42; if(s<-.24) return 0.;
  float b=puff(AY*p*.56+3.)*.46+puff(AY*AY*p*1.2+1.)*.28; if(fine) b+=puff(p*2.5)*.15+puff(AY*p*5.2)*.06; else b+=.10;
  s+=(b-.53)*.44; s*=smoothstep(12.,17.,r)*smoothstep(46.,34.,r); return clamp(s*8.5,0.,1.); }
void main(){
  vec2 c=vUv*2.-1.; vec3 d=normalize(uX*c.x+uY*c.y+uZ); float y=d.y;
  vec3 sky=mix(vec3(.30,.44,.74),vec3(.045,.135,.42),pow(clamp(y*1.15+.04,0.,1.),.60)); sky=mix(sky,vec3(.68,.58,.58),exp(-max(y+.06,0.)*8.5)*.62); if(y<-.06) sky=mix(vec3(.54,.52,.62),vec3(.20,.29,.50),smoothstep(-.06,-.7,y));
  float ko=max(dot(d,uQ),0.); sky+=vec3(1.,.74,.45)*(pow(ko,9.)*.20+pow(ko,420.)*5.);
  float T=1.; vec3 L=vec3(0.); float q=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  const int N=100; float st=34./float(N), t=12.+st*(.25+.5*q);
  for(int i=0;i<N;i++){ vec3 p=d*t; float a=dense(p,true);
    if(a>.002){ float so=0., k=.5; for(int j=0;j<5;j++){ so+=dense(p+uQ*k,j<2)*k*.95; k*=1.7; }
      float n=exp(-so*.85)*.95+exp(-so*.18)*.22, powder=1.-exp(-a*5.), over=.5+.5*clamp(p.y*.06+.4,-1.,1.);
      vec3 r=vec3(.86,.67,.52)*n*(.55+.45*powder)+mix(vec3(.10,.14,.29),vec3(.20,.25,.43),over)*(.60+.16*(1.-a));
      r=mix(r,sky,smoothstep(18.,46.,t)*.40); float e=exp(-a*st*2.5); L+=T*(1.-e)*r; T*=e; if(T<.015) break; }
    t+=st; }
  gl_FragColor=vec4(sky*T+L,1.); }`;
// cloud sprites: r lit part, g shaded part, a density (premultiplied)
const TOP =
  HEAD +
  /* glsl */ `
uniform vec2 uLayer; const vec3 Q=vec3(.68,.62,.38);
float dense(vec3 p,float s){ vec3 e=p/vec3(1.,.58,.72); float r=length(e+vec3(0.,.12,0.)); float a=n3(AY*p*1.7+s)*.6+n3(AY*AY*p*3.6+s*2.)*.4; float b=puff(AY*p*2.6+s)*.62+puff(AY*AY*p*5.7+s)*.30+puff(p*12.+s)*.07;
  return clamp((1.-r+(a-.5)*.9+(b-.55)*.62-.18)*8.,0.,1.); }
void main(){ vec2 g=vUv*uLayer, k=floor(g), c=(fract(g)*2.-1.)*1.02; float s=(k.x+k.y*uLayer.x)*3.71+4.6, T=1., L=0., S=0.; const int N=64; float st=2./float(N), q=.25+.5*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  for(int i=0;i<N;i++){ vec3 p=vec3(c,1.-(float(i)+q)*st); float a=dense(p,s); if(a>.004){ float so=0., h=.05; for(int j=0;j<5;j++){ so+=dense(p+Q*h,s)*h; h*=1.7; } float n=exp(-so*11.)*1.05+exp(-so*2.6)*.17, e=exp(-a*st*12.); L+=T*(1.-e)*n; S+=T*(1.-e)*(.55+.45*p.y); T*=e; } if(T<.01) break; }
  float ch=smoothstep(1.,.78,max(abs(c.x),abs(c.y))); gl_FragColor=vec4(L,S,0.,1.-T)*ch; }`;
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export function buildSky(renderer, scene, side) {
  const sh = noiseMap(),
    s = new THREE.Scene(),
    cam = new THREE.Camera(),
    kv = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)),
    old = renderer.autoClear;
  kv.frustumCulled = false;
  s.add(kv);
  renderer.autoClear = false;
  const mk = (f, u) =>
    new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
  const u = { uSh: { value: sh }, uQ: { value: SUN }, uX: { value: new THREE.Vector3() }, uY: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() } };
  const Y = [
    [
      [0, 0, -1],
      [0, -1, 0],
      [1, 0, 0],
    ],
    [
      [0, 0, 1],
      [0, -1, 0],
      [-1, 0, 0],
    ],
    [
      [1, 0, 0],
      [0, 0, 1],
      [0, 1, 0],
    ],
    [
      [1, 0, 0],
      [0, 0, -1],
      [0, -1, 0],
    ],
    [
      [1, 0, 0],
      [0, -1, 0],
      [0, 0, 1],
    ],
    [
      [-1, 0, 0],
      [0, -1, 0],
      [0, 0, -1],
    ],
  ];
  const rt = new THREE.WebGLCubeRenderTarget(side, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }),
    b = 4,
    q = side / b;
  kv.material = mk(SKY, u);
  rt.scissorTest = true;
  Y.forEach(([x, y, z], i) => {
    u.uX.value.set(...x);
    u.uY.value.set(...y);
    u.uZ.value.set(...z);
    for (let a = 0; a < b * b; a++) {
      rt.scissor.set((a % b) * q, Math.floor(a / b) * q, q, q);
      renderer.setRenderTarget(rt, i);
      renderer.render(s, cam);
      renderer.getContext().flush();
    }
  });
  rt.scissorTest = false;
  kv.material.dispose();
  const KX = 3,
    KY = 2,
    layer = side > 600 ? 336 : 256,
    atlas = new THREE.WebGLRenderTarget(KX * layer, KY * layer, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      depthBuffer: false,
    });
  kv.material = mk(TOP, { uSh: { value: sh }, uLayer: { value: new THREE.Vector2(KX, KY) } });
  renderer.setRenderTarget(atlas);
  renderer.render(s, cam);
  renderer.setRenderTarget(null);
  renderer.autoClear = old;
  kv.material.dispose();
  const p = new THREE.PMREMGenerator(renderer);
  scene.environment = p.fromCubemap(rt.texture).texture;
  p.dispose();
  const g = new THREE.Mesh(
    new THREE.SphereGeometry(180, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uK: { value: rt.texture }, uB: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:
        'uniform samplerCube uK; uniform float uB; varying vec3 vD; void main(){ vec3 d=normalize(vD); float c=cos(uB), s=sin(uB); d.xz=mat2(c,-s,s,c)*d.xz; gl_FragColor=vec4(textureCube(uK,d,.8).rgb,1.); }',
    }),
  );
  g.frustumCulled = false;
  g.renderOrder = -5;
  g.onBeforeRender = (r, sc, c) => {
    g.position.setFromMatrixPosition(c.matrixWorld);
    g.updateMatrixWorld();
    g.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse, g.matrixWorld);
  };
  scene.add(g);
  return { u: g.material.uniforms, satin: atlas.texture };
}

export function buildClouds(scene, Q, sky) {
  const r = mulberry32(404),
    L = [],
    add = (x, y, z, o) => L.push({ x, y, z, o, k: Math.floor(r() * 6), a: r() < 0.5 ? -1 : 1, f: r() * 6.28 });
  // the foot of the cliff, the sea under the islands, distant waves
  for (let i = 0; i < 16; i++) add(lerp(1.5, 13, r()), -lerp(4.0, 6.4, r()), lerp(-7, 5, r()), lerp(2.6, 4.4, r()));
  const n = Q.low ? 34 : 50;
  for (let i = 0; i < n; i++) {
    const a = lerp(-1.25, 1.35, (i + r()) / n),
      d = lerp(13, 44, r() ** 0.8);
    add(Math.sin(a) * d, -lerp(4.2, 7.5, r()) - d * 0.03, -Math.cos(a) * d, lerp(4.5, 9, r()) * (1 + d * 0.012));
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.28;
    add(-6 + Math.cos(a) * 9, -6.6 - r() * 1.5, 1 + Math.sin(a) * 8, lerp(4, 6, r()));
  }
  for (const [x, y, z, o] of [
    [-7, -0.8, -17, 4],
    [19, 0.2, -17, 4.5],
    [3, -2.6, -21, 6],
    [10.5, -2.8, -9, 3.4],
  ])
    add(x, y, z, o);
  const N = L.length,
    g = new THREE.InstancedBufferGeometry();
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  const iP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4),
    iK = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
  iP.setUsage(THREE.DynamicDrawUsage);
  iK.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iP', iP);
  g.setAttribute('iK', iK);
  g.instanceCount = N;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uA: { value: sky.satin }, uT: { value: new THREE.Color(0.42, 0.47, 0.66) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendEquation: THREE.AddEquation,
      vertexShader: `attribute vec4 iP; attribute vec2 iK; varying vec2 vU; varying float vF,vZ; void main(){ vec4 c=viewMatrix*vec4(iP.xyz,1.); vZ=-c.z; vF=smoothstep(iP.w*.5,iP.w*1.3,vZ); vec2 q=position.xy*vec2(iK.y,1.); c.xy+=position.xy*iP.w*vec2(1.,.9); float k=iK.x; vU=(vec2(mod(k,3.),floor(k/3.))+q*.5+.5)/vec2(3.,2.); gl_Position=projectionMatrix*c; }`,
      fragmentShader: `uniform sampler2D uA; uniform vec3 uT; varying vec2 vU; varying float vF,vZ; void main(){ vec4 a=texture2D(uA,vU); if(a.a*vF<.004) discard; vec3 c=vec3(.88,.69,.54)*a.r+vec3(.29,.35,.60)*a.g*.62; c=mix(c,uT*a.a,smoothstep(16.,70.,vZ)*.55); gl_FragColor=vec4(c,a.a)*vF; }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 2;
  scene.add(m);
  const d = new Float32Array(N),
    t = L.map((_, i) => i),
    dir = new THREE.Vector3();
  return {
    update(cam, s) {
      cam.getWorldDirection(dir);
      L.forEach((b, i) => {
        d[i] = (b.x - cam.position.x) * dir.x + (b.y - cam.position.y) * dir.y + (b.z - cam.position.z) * dir.z;
      });
      t.sort((a, b) => d[b] - d[a]);
      t.forEach((i, j) => {
        const b = L[i];
        iP.setXYZW(j, b.x + 0.6 * s.wave(1, b.f), b.y + 0.16 * s.wave(2, b.f * 2), b.z + 0.3 * s.wave(1, b.f + 1), b.o);
        iK.setXY(j, b.k, b.a);
      });
      iP.needsUpdate = iK.needsUpdate = true;
    },
  };
}
// seam of the loop and the way back: the camera passes through a cloud
export function buildCurtain(scene, sky) {
  const u = { uP: { value: 0 }, uN: { value: 1 }, uV: { value: 0 } };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 vU; void main(){ vU=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `uniform float uP,uN,uV; varying vec2 vU; float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+3.1; a*=.5; } return s; }
    void main(){ vec2 p=vU*vec2(uN,1.)*1.5; p*=1.25-uV*.5; float a=fb(p+vec2(0.,uV)), b=fb(p*1.9+a*1.5); float d=a*.62+b*.5; float k=smoothstep(1.12-uP*1.25,1.36-uP*1.10,d+uP*.12); float lit=smoothstep(.3,.8,fb(p*1.3+vec2(.25,.3)+a)); vec3 c=mix(vec3(.50,.55,.72),vec3(1.02,.92,.82),lit); gl_FragColor=vec4(c,k*smoothstep(0.,.05,uP)); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 90;
  scene.add(m);
  return {
    update(p, v, ratio) {
      m.visible = p > 0.001;
      u.uP.value = p;
      u.uV.value = v;
      u.uN.value = ratio;
    },
  };
}
