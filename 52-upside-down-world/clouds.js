// A soft sea of clouds: volumetric puffs are ray-marched once on the GPU, then laid out in layers
import * as THREE from 'three';
import { mulberry32, NOISE } from './utils.js';

const VS = 'varying vec2 vU; void main(){ vU=position.xy; gl_Position=vec4(position.xy,0.,1.); }';
// R: sunlight, G: skylight, A: density (all multiplied by alpha)
const BAKE = `precision highp float; varying vec2 vU; uniform vec4 uS[13]; uniform float uD; ${NOISE}
  float puffs(vec3 p){ float m=0.; for(int i=0;i<13;i++){ vec3 q=p-uS[i].xyz; float a=max(0.,1.-dot(q,q)/(uS[i].w*uS[i].w)); m+=a*a*1.25; } return min(m,1.15)*smoothstep(-.62,-.30,p.y); }
  float density(vec3 p,float t){ float m=puffs(p); if(m<.02) return 0.; vec3 q=p*3.3+uD; q+=(n3(q*1.3)-.5)*.7; float b=n3(q), c=1.-abs(2.*n3(q*2.3+3.)-1.), e=.5; if(t>.5) e=n3(q*5.1+9.)*.5+n3(q*10.7)*.3+n3(q*22.)*.2; return clamp((m*1.55-.08-(1.-b)*.62-(1.-c)*.40-(1.-e)*.95)*2.3,0.,1.); }
  void main(){ const float N=46.; float ds=1.5/N, T=1.; vec2 u=vU*1.; vec3 lq=normalize(vec3(-.62,.62,-.28)), lo=vec3(.05,1.,.12); vec2 L=vec2(0.); float jitter=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);
    for(float i=0.;i<N;i++){ vec3 p=vec3(u,.75-(i+jitter)*ds); float d=density(p,1.); if(d<.004) continue;
      float a=0.,b=0.; for(float j=1.;j<6.;j++){ float h=j*j*.017+.012; a+=density(p+lq*h,0.)*(.034*j); } for(float j=1.;j<4.;j++) b+=density(p+lo*j*.10,0.)*.10;
      float q=exp(-d*ds*19.), w=T*(1.-q); L+=w*vec2(exp(-a*15.)*.85+exp(-a*3.5)*.15,exp(-b*9.)); T*=q; if(T<.01) break; }
    float ch=smoothstep(1.,.80,max(abs(vU.x),abs(vU.y))); gl_FragColor=vec4(L,0.,1.-T)*ch; }`;

function atlas(renderer, Q) {
  const K = Q.lite ? 256 : 448, rt = new THREE.WebGLRenderTarget(K * 4, K * 2, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType });
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: BAKE, depthTest: false, depthWrite: false, uniforms: { uS: { value: Array.from({ length: 13 }, () => new THREE.Vector4()) }, uD: { value: 0 } } });
  const sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), cam = new THREE.Camera(), r = mulberry32(12); q.frustumCulled = false; sc.add(q);
  const oldTarget = renderer.getRenderTarget(), oldClear = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.clear();
  for (let n = 0; n < 8; n++) {
    m.uniforms.uS.value.forEach((v, i) => { const x = i ? (r() * 2 - 1) : 0, k = 1 - Math.abs(x); v.set(x * .60, -.34 + (i ? r() * .62 * (.25 + k) : .2), (r() - .5) * .5, .17 + r() * .13 + k * .13); });
    m.uniforms.uD.value = 7 + n * 13.7;
    rt.viewport.set(n % 4 * K, (n >> 2) * K, K, K); rt.scissor.copy(rt.viewport); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(sc, cam);
  }
  rt.scissorTest = false; rt.viewport.set(0, 0, K * 4, K * 2); renderer.setRenderTarget(oldTarget); renderer.autoClear = oldClear; m.dispose(); q.geometry.dispose(); return rt.texture;
}

export function cloudSea(renderer, Q) {
  const r = mulberry32(9), L = [], count = Q.lite ? 120 : 210;
  for (let i = 0; i < count; i++) {
    const u = (i + r()) / count, z = -80 + 82 * Math.pow(u, .72), far = 14 - z, x = (r() * 2 - 1) * Math.max(9, far * .62), o = (1.9 + r() * 1.9) * (.80 + far * .022);
    L.push([x, -7.7 - far * .013 + Math.pow(r(), 2.4) * 1.7 + o * .16, z, o, Math.floor(r() * 8), r(), 1 + Math.floor(r() * 2), .85 + r() * .5]);
  }
  // front row, so that the sea does not end at the bottom of a tall screen
  const r3 = mulberry32(57); for (let i = 0; i < 26; i++) L.push([(i / 25 * 2 - 1) * 9 + r3() - .5, -8.9 + r3() * .7, 1 + r3() * 4.4, 2.5 + r3() * 1.1, Math.floor(r3() * 8), r3(), 1 + Math.floor(r3() * 2), .85 + r3() * .5]);
  // very wide window (a phone on its side): extra clouds at the sides, otherwise the edge of the sea shows
  const r2 = mulberry32(31), extra = Q.lite ? 100 : 170, K = L.slice();
  for (let i = 0; i < extra; i++) {
    const u = (i + r2()) / extra, z = -80 + 78 * Math.pow(u, .72), far = 14 - z, x = (i % 2 ? 1 : -1) * far * (.56 + .62 * r2()), o = (1.9 + r2() * 1.9) * (.80 + far * .022);
    K.push([x, -7.7 - far * .013 + Math.pow(r2(), 2.4) * 1.7 + o * .16, z, o, Math.floor(r2() * 8), r2(), 1 + Math.floor(r2() * 2), .85 + r2() * .5]);
  }
  const geo = (L) => {
    L.sort((a, b) => a[2] - b[2]);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((q) => q.slice(0, 4))), 4)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((q) => q.slice(4))), 4));
    g.instanceCount = L.length; return g;
  };
  const g = geo(L); let wideGeo = null;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uF: { value: 0 }, uA: { value: atlas(renderer, Q) }, uLight: { value: new THREE.Vector4(0, -4, 0, 0) } },
    vertexShader: `attribute vec4 aP,aR; uniform float uF; varying vec2 vU,vT; varying vec3 vW; varying float vZ,vS;
      void main(){ vU=position.xy; vS=aR.y; vT=(vec2(mod(aR.x,4.),floor(aR.x/4.))+position.xy*.496+.5)/vec2(4.,2.); float f=6.2831853*(uF*aR.z+aR.y); vec3 c=aP.xyz+vec3(sin(f)*.45,cos(f)*.12,0.);
        vec4 mv=viewMatrix*vec4(c,1.); vZ=-mv.z; vec2 e=position.xy*aP.w*vec2(1.35*aR.w,1.05-.12*smoothstep(20.,80.,vZ)); mv.xy+=e; vW=c+vec3(e,0.); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 vU,vT; varying vec3 vW; varying float vZ,vS; uniform sampler2D uA; uniform float uF; uniform vec4 uLight; ${NOISE}
      void main(){ float f=6.2831853*uF; vec3 p=vec3(vU*3.+vS*40.,0.)+.35*vec3(sin(f),cos(f),sin(f+1.)); vec2 w=(vec2(n3(p),n3(p+9.))-.5)*.035; vec4 q=texture2D(uA,vT+w*vec2(.25,.5)); if(q.a<.004) discard; vec2 l=q.rg/q.a;
        float far=smoothstep(14.,78.,vZ), leftSide=smoothstep(.75,-.60,vW.x/vZ*2.6), tall=smoothstep(-8.4-far*.8,-5.2-far*.4,vW.y);
        vec3 c=mix(vec3(.026,.016,.092),vec3(.165,.088,.330),l.y*(.35+.65*tall)); c+=mix(vec3(.55,.21,.36),vec3(1.45,.58,.24),leftSide)*l.x*(.24+.76*leftSide)*(.20+.80*tall)*(.70+.30*far);
        c=mix(c,mix(vec3(.16,.075,.29),vec3(.60,.22,.26),leftSide),pow(far,1.35)*.70); float d=length(vW-uLight.xyz); c+=vec3(1.,.50,.18)*uLight.w*exp(-d*d*.045)*(.06+.30*l.y);
        float a=q.a*smoothstep(4.,9.,vZ)*(1.-.35*far); gl_FragColor=vec4(c*a,a); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -4; o.update = (s) => { m.uniforms.uF.value = s.f; }; o.glow = m.uniforms.uLight.value; o.setWide = (k) => { o.geometry = k ? wideGeo ||= geo(K) : g; };
  return o;
}
