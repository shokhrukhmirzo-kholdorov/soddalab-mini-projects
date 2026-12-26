// Snowy rocks: relief with erosion (a map of angle and distance), baked once into a panorama
import * as THREE from 'three';
import { FAST_NOISE } from './noise.js';

export const RANGE = { y0: -.012, y1: .42 };
// peaks: [direction x/z, distance, angular height, half width]
const WIDE = [[-.60, 9, .315, .40], [-.40, 10.5, .235, .24], [-.95, 8, .27, .36], [-.25, 15, .150, .17], [-.12, 21, .085, .11], [.72, 9, .30, .40], [.50, 11, .215, .24], [1.0, 8, .27, .30], [.31, 15.5, .140, .17], [.15, 22, .080, .11]];
const TALL = [[-.215, 9, .285, .19], [-.125, 12, .205, .115], [-.33, 8, .27, .2], [-.072, 17, .125, .07], [-.032, 24, .062, .045], [.205, 9, .31, .18], [.125, 12.5, .215, .105], [.33, 8, .30, .2], [.076, 18, .125, .068], [.036, 25, .060, .045]];

export function buildMountains(renderer, Q) {
  const W = Q.lite ? 1408 : 3072, H = W / 4, hw = Q.lite ? 1024 : 1792, hh = Q.lite ? 512 : 896;
  const cam = new THREE.Camera(), sc1 = new THREE.Scene(), sc2 = new THREE.Scene(), quad = new THREE.PlaneGeometry(2, 2);
  const mapRT = new THREE.WebGLRenderTarget(hw, hh, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const panRT = new THREE.WebGLRenderTarget(W, H, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
  const U = { uC: { value: WIDE.map((a) => new THREE.Vector4(...a)) }, uX: { value: 1 }, uM: { value: 1 }, uH: { value: mapRT.texture } };
  const vertexShader = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const COMMON = FAST_NOISE + /* glsl */`
    varying vec2 vU; uniform vec4 uC[10]; uniform float uX,uM; const float Z0=4.2, LZ=2.0;
    vec3 nd(vec2 x){ vec2 i=floor(x),f=fract(x),u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.); float a=h12(i),b=h12(i+vec2(1,0)),c=h12(i+vec2(0,1)),d=h12(i+vec2(1,1)); return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y, du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx)); }
    float v2(vec2 p){ return nd(p).x; }
    float treeAt(vec2 p){ float i=floor(p.x); p.y+=h12(vec2(i,3.7))*3.; float y=fract(p.y); return step(.25,h12(vec2(i,floor(p.y))))*smoothstep(-.03,.10,(1.-y)*.52-abs(fract(p.x)-.5)); }`;
  const reliefM = new THREE.ShaderMaterial({ vertexShader, depthTest: false, depthWrite: false, uniforms: U, fragmentShader: COMMON + /* glsl */`
    float erosion(vec2 p){ float a=0.,b=1.; vec2 d=vec2(0.); mat2 m=mat2(1.6,-1.2,1.2,1.6); for(int i=0;i<${Q.lite ? 9 : 11};i++){ vec3 n=nd(p); d+=n.yz; a+=b*n.x/(1.+dot(d,d)); b*=.5; p=m*p; } return a; }
    float ridge(vec2 p){ float s=0.,a=.6,w=1.; mat2 m=mat2(1.6,-1.2,1.2,1.6); for(int i=0;i<5;i++){ float n=1.-abs(2.*v2(p)-1.); n*=n*w; w=clamp(n*1.9,0.,1.); s+=a*n; a*=.5; p=m*p+3.1; } return s; }
    float heightAt(vec2 p){ float X=p.x/p.y, lz=log(p.y), S=0.; vec2 w=p*uM; X+=.030/uM*(v2(w*.9)-.5)*2.;
      for(int i=0;i<10;i++){ vec4 c=uC[i]; vec2 d=vec2((X-c.x)/c.w,(lz-log(c.y))/.27); float k=max(1.05-sqrt(dot(d,d)+.012),0.); S=max(S,c.z*c.y*k*(.72+.28*k)); }
      float e=erosion(w*.42+vec2(3.7,1.3)), q=ridge(w*.36+vec2(8.1,4.4));
      float h=S*(.44+.46*e+.62*q)+smoothstep(.0,.5,S)*.10*(e-.5);
      h+=smoothstep(24.,30.,p.y)*(.10+.42*q)*(1.-.6*exp(-X*X*uM*uM*220.))+smoothstep(.02,.30,S)*.05-.05; return h; }
    void main(){ float X=(vU.x*2.-1.)*uX, z=Z0*exp(vU.y*LZ), e=.0026*z; vec2 p=vec2(X*z,z); float h=heightAt(p); gl_FragColor=vec4((h-.012)/z,(heightAt(p+vec2(e,0.))-h)/e,(heightAt(p+vec2(0.,e))-h)/e,h); }` });
  const lightM = new THREE.ShaderMaterial({ vertexShader: vertexShader.replace('varying', 'out'), glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: U, fragmentShader: 'layout(location=0) out highp vec4 oA; layout(location=1) out highp vec4 oB;\n' + COMMON.replace('varying vec2', 'in vec2') + /* glsl */`
    uniform sampler2D uH;
    void main(){ float X=(vU.x*2.-1.)*uX, Y=mix(${RANGE.y0.toFixed(3)},${RANGE.y1.toFixed(3)},vU.y), v=0., pv=0., nearest=1., vb=0.; bool hit=false;
      for(int i=1;i<=${Q.lite ? 170 : 260};i++){ v=float(i)/${Q.lite ? '170.' : '260.'}; float g=Y-textureLod(uH,vec2(vU.x,v),0.).r; if(g<0.){ hit=true; break; } if(g<nearest){ nearest=g; vb=v; } pv=v; }
      float alpha=1.; if(hit){ for(int i=0;i<7;i++){ float m=.5*(v+pv); if(Y<textureLod(uH,vec2(vU.x,m),0.).r) v=m; else pv=m; } } else { v=vb; alpha=1.-smoothstep(0.,.0014,nearest); if(alpha<=0.){ oA=vec4(0.); oB=vec4(1.,0.,0.,0.); return; } }
      vec4 H=textureLod(uH,vec2(vU.x,v),0.); float z=Z0*exp(v*LZ); vec3 p=vec3(X*z,H.a,z); vec2 w=p.xz*uM;
      vec3 dt=nd(w*9.)+nd(w*21.+4.)*.8+nd(w*47.+9.)*.6; vec3 n=normalize(vec3(-H.g,1.,-H.b)), ns=normalize(vec3(-H.g,1.,-H.b)+vec3(dt.y,0.,dt.z)*.16);
      vec3 moon=normalize(vec3(.50,.56,-.55)); float shade=1., q=.05; for(int i=0;i<26;i++){ vec3 s=p+moon*q; vec2 c=vec2(s.x/s.z/uX*.5+.5,log(s.z/Z0)/LZ); if(c.y<0.||c.x<0.||c.x>1.) break; float g=s.y-textureLod(uH,c,0.).a; shade=min(shade,.5+g*6./q); q+=max(.05,g*.45); if(shade<0.||q>5.) break; } shade=smoothstep(0.,1.,shade);
      float slope=n.y, blotch=v2(w*5.)*.5+v2(w*13.)*.3+v2(w*31.)*.2-.5;
      float qk=uM>1.3?.02:.10, snow=smoothstep(.50+qk,.66+qk*1.2,slope+.15*(uM-1.)+.34*blotch+.05*(p.y-1.));                                   // snow on the flat parts, rock on the steep ones
      float strata=.65+.7*v2(vec2(p.y*16.+blotch*3.,w.x*1.5));                                         // layers of rock
      float forest=smoothstep(.50,.10,p.y*uM+.35*blotch)*smoothstep(.30,.55,slope+.3*blotch), trees=forest*max(treeAt(vec2(X*uM*190./(.35+z*.06),p.y*uM*13.)),treeAt(vec2(X*uM*230./(.35+z*.06)+7.3,p.y*uM*17.+.5)));
      float alb=mix(mix(.075*strata,.94,snow),.020,trees*.93), dif=max(dot(ns,moon),0.)*shade, ambient=.5+.5*ns.y;
      oA=vec4(alb*dif,alb*ambient,alb*max(ns.x*.7*sign(-X)+.35*ns.y,0.),alpha);
      oB=vec4(1.-exp(-max(z-6.5,0.)*.060),max(dot(ns,normalize(vec3(-X*2.,.35,.9))),0.)*alb,exp(-max(p.y,0.)/z*42.),1.); }` });
  const m1 = new THREE.Mesh(quad, reliefM), m2 = new THREE.Mesh(quad, lightM); m1.frustumCulled = m2.frustumCulled = false; sc1.add(m1); sc2.add(m2);
  const before = renderer.getRenderTarget(); renderer.setRenderTarget(mapRT); const k1 = renderer.compileAsync(sc1, cam); renderer.setRenderTarget(panRT); const k2 = renderer.compileAsync(sc2, cam); renderer.setRenderTarget(before);
  let baked = null;
  return {
    a: panRT.textures[0], b: panRT.textures[1], ready: Promise.all([k1, k2]), X: 1,
    bake(tall) {
      if (baked === tall) return; baked = tall; this.X = U.uX.value = tall ? .40 : 1.05; U.uM.value = tall ? 1.75 : 1; (tall ? TALL : WIDE).forEach((a, i) => U.uC.value[i].set(...a));
      const e = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false;
      renderer.setRenderTarget(mapRT); renderer.render(sc1, cam); renderer.setRenderTarget(panRT); renderer.render(sc2, cam); renderer.setRenderTarget(e); renderer.autoClear = ac;
    },
  };
}
