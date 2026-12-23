// Backdrop dome: moves between a warm room (dim lights) and an open sky; the water surfaces are here too
import * as THREE from 'three';
import { swap } from '../shared/utils.js';
import { U, NOISE_CODE, DECL, HEAD } from './glsl.js';
import { POOL, WINDOW } from './plan.js';

const SKY = `
vec3 sky(vec3 d){ float y=max(d.y,0.); vec2 q=d.xz/(y+.22)*1.1+vec2(uClock*.006,0.); float a=fb3(vec3(q*1.1,1.)), b=fb3(vec3(q*2.6+a*2.,4.)); float cloud=smoothstep(.40,.72,a*.62+b*.42);
  vec3 k=mix(vec3(.93,.70,.47),vec3(.24,.40,.64),smoothstep(0.,.42,y)); vec3 bq=mix(vec3(1.05,.80,.58),vec3(.62,.58,.60),smoothstep(.45,.8,b)); k=mix(k,bq,cloud*smoothstep(0.,.12,y)*.85);
  float s=max(0.,dot(d,normalize(vec3(-.62,.30,-.72)))); k+=vec3(1.,.62,.30)*(pow(s,10.)*.35+pow(s,90.)*.8); return k; }`;
export function buildSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `${NOISE_CODE} ${DECL} ${SKY} varying vec3 vD;
    void main(){ vec3 d=normalize(vD); vec3 k=vec3(0.);
      if(uSkyMix<1.){ float a=atan(d.x,-d.z); vec3 x=mix(vec3(.030,.016,.010),vec3(.085,.045,.024),smoothstep(-.1,.5,d.y)+.3*n3(d*3.)); 
        for(int i=0;i<3;i++){ float c=-.95+float(i)*.62; vec2 u=vec2((a-c)/.20,(d.y-.30)/.27); float w=smoothstep(1.,.82,abs(u.x))*smoothstep(1.,.86,abs(u.y)); float r=smoothstep(.02,.07,abs(abs(u.x)-.0))*smoothstep(.02,.07,abs(u.y-.2)); x+=vec3(1.5,.80,.36)*w*r*(.55+.4*n3(d*9.))*.9; x+=vec3(.5,.24,.10)*exp(-dot(u,u)*.55)*.30; } k=x; }
      if(uSkyMix>0.){ vec3 o=sky(d)*mix(vec3(.66,.68,.74),vec3(1.),uInside); float a=atan(d.x,-d.z);
        for(int i=0;i<3;i++){ float f=float(i), h=.010+(.115-f*.032)*(.10+fb3(vec3(a*(3.6+f*2.6)+f*9.,f,1.))*1.25); float t=smoothstep(h+.004,h-.002,d.y); o=mix(o,mix(vec3(.60,.57,.55),vec3(.17,.20,.17),f*.42)*(.9+.25*n3(vec3(a*60.,d.y*220.,f))),t*(.62+.16*f)); }
        k=mix(k,o,uSkyMix); }
      gl_FragColor=vec4(k,1.); }` }));
  m.frustumCulled = false; m.renderOrder = -5; return m;
}
export function buildWater() {
  const G = new THREE.Group(), L = [];
  POOL.forEach((h, i) => {
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: i ? .35 : .8 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vW;'); sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      let f = sh.fragmentShader; f = swap(f, '#include <common>', `#include <common>\nvarying vec3 vW;\n${HEAD}${SKY}
        vec3 sN; float wave(vec2 p){ float t=uClock; return n3(vec3(p*1.7,t*.55))*.6+n3(vec3(p*3.9+vec2(t*.4,0.),t*.8))*.3+n3(vec3(p*8.+vec2(0.,t*.6),t))*.12; }`);
      f = swap(f, '#include <color_fragment>', `#include <color_fragment>
      { vec2 p=vW.xz; float e=.04, a=wave(p), k=${i ? '.045' : '.085'}; sN=normalize(vec3((a-wave(p+vec2(e,0.)))/e*k,1.,(a-wave(p+vec2(0.,e)))/e*k)); vec3 Vv=normalize(vW-cameraPosition), R=refract(Vv,sN,.75); vec2 b=p+R.xz/max(.25,-R.y)*.75;
        float t=uClock*.5, c=pow(1.-min(1.,crack(vec3(b*1.05+.3*sin(b.yx*1.7+t),t))*2.6),3.)*.8+pow(1.-min(1.,crack(vec3(b*1.9+4.+.2*sin(b.yx*3.+t),t*1.3))*2.6),3.)*.35;
        vec2 g=abs(fract(b/.42)-.5); float pl=smoothstep(.485,.46,max(g.x,g.y)); float ch=min(min(p.x-(${h.x0.toFixed(2)}),${h.x1.toFixed(2)}-p.x),min(p.y-(${h.z0.toFixed(2)}),${h.z1.toFixed(2)}-p.y));
        vec3 k0=mix(vec3(.05,.25,.25),vec3(.006,.085,.115),smoothstep(0.,1.2,ch))*(.72+.28*pl)*(.9+.2*h12(floor(b/.42))); diffuseColor.rgb=k0*.75; sW2=k0*(.25+c*1.5)*vec3(1.,1.08,1.);
        ${i ? `vec3 Rr=reflect(Vv,sN); if(Rr.z<0.){ float q=(${WINDOW.z1.toFixed(2)}-vW.z)/Rr.z; vec2 w=vW.xy+Rr.xy*q-vec2(${WINDOW.x},${WINDOW.y}); float r=length(w); vec3 ak=r<${WINDOW.r}?sky(normalize(Rr+vec3(0.,.05,0.)))*1.05:r<${(WINDOW.r + .22).toFixed(2)}?vec3(1.1,.68,.26):vec3(.34,.24,.16);
          float fr=.10+.9*pow(1.-max(0.,dot(-Vv,sN)),3.2); sW2=mix(sW2*.7,ak,clamp(fr,0.,1.)*uSkyMix); diffuseColor.rgb*=1.-fr*uSkyMix; }` : ''} }`);
      f = f.replace('vec3 sN; float wave', 'vec3 sN,sW2; float wave');
      f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(sN,0.)).xyz); '); f = swap(f, '#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal=normalize((viewMatrix*vec4(sN,0.)).xyz);');
      f = swap(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=sW2*.55;'); sh.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'water11' + i;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(h.x1 - h.x0, h.z1 - h.z0).rotateX(-Math.PI / 2), m); o.position.set((h.x0 + h.x1) / 2, h.water, (h.z0 + h.z1) / 2); o.receiveShadow = true; G.add(o); L.push([o, h]);
  });
  return { group: G, update(k) { for (const [o, h] of L) { o.visible = k > .002; o.position.y = .17 + (h.water - .17) * k; } } };
}
