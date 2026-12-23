// One shader for the whole scene: brass, chrome, leather, velvet, wood, coins and so on (the kind is in the vertex)
import * as THREE from 'three';
import { swap, NOISE } from '../shared/utils.js';

export function primaryMat() {
  const u = { uSector: { value: new THREE.Color(0, 0, 0) }, uLamp: { value: 1 } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: 1 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = swap(swap(s.vertexShader, '#include <common>', '#include <common>\nattribute float aT; varying float vT; varying vec3 vP; varying vec3 vNo;'), '#include <begin_vertex>', '#include <begin_vertex>\nvT=aT; vP=position; vNo=normal;');
    let f = s.fragmentShader;
    f = swap(f, '#include <common>', `#include <common>
      varying float vT; varying vec3 vP; varying vec3 vNo; uniform vec3 uSector; uniform float uLamp; ${NOISE}
      vec3 bumpNormal(vec3 N, vec3 vp, float h){ vec3 dx=dFdx(vp), dy=dFdy(vp); vec3 r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1);
        vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>
      float gR=.4, gM=0., gH=0., gB=0.; vec3 gE=vec3(0.); float k=floor(vT+.5); vec3 original=diffuseColor.rgb;
      
      // the noises are computed once and only their scale depends on the kind: the shader stays small and compiles fast
      bool jz=k<.5||(k>8.5&&k<9.5), yg=k>3.5&&k<4.5, ch=k>1.5&&k<2.5; vec3 op=vP.yxz*vec3(.9,.42,.9); float rr=length(vP.xy);
      float A=fb3(jz?vP*2.6:yg?op*vec3(1.6,.35,1.6):k<1.5?vP*6.:vP*9.), c=fb3(jz?vP*7.+9.:yg?vP*1.6:vP*3.);
      float b=n3(yg?op*vec3(70.,2.2,70.):ch?vP*58.:k<.5||k>8.5?vP*38.:k<1.5?vP*210.:vP*90.), d=n3(yg?op*vec3(160.,5.,160.):ch?vP*97.+3.:vec3(rr*95.,vP.z*3.,1.));
      if(jz){                      // brass: stains, fine lines; circular machining marks on gears
        diffuseColor.rgb*=mix(.80,1.08,smoothstep(.25,.62,A)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.58,.50),smoothstep(.55,.80,c)*(k>5.?.25:.5));
        gM=1.; gR=.21+.20*smoothstep(.3,.7,c)+.07*b; gH=b*.0010; if(k>5.){ gR+=.05+.07*d*step(.7,abs(vNo.z)); diffuseColor.rgb*=.96+.06*d; } }
      else if(k<1.5){ gM=1.; gR=.24+.05*b+.10*smoothstep(.45,.75,A); diffuseColor.rgb*=.93+.08*b; }
      else if(ch){ float t=mix(.62,smoothstep(0.,.42,min(abs(b-.5),abs(d-.5)*1.3)*2.),1.-smoothstep(.25,1.1,length(fwidth(vP))*58.)); diffuseColor.rgb*=.5+.75*t; gR=.62-.17*t; gH=t*.0040; }
      else if(k<3.5){ diffuseColor.rgb*=.75+.35*b+.25*c; gR=.95; gB=1.;
        float bk=smoothstep(1.31,1.45,length(vP.xz)+max(0.,(.47+vP.y)*.2)); if(vP.y<-.06){ diffuseColor.rgb*=mix(.22,1.35,bk); original*=mix(.3,1.25,bk); } }   // dark between the folds
      else if(yg){ float w=sin((length(op.xz+vec2(.35,.2))*1.6+A*1.5)*24.)*.5+.5, m=b*.6+d*.4, q=w*.45+m*.55; diffuseColor.rgb*=mix(.45,1.35,q)*(.7+.6*c); gR=.20+.16*c+.06*m; }
      else if(k<5.5){ gR=.42+.2*b; diffuseColor.rgb*=.8+.4*b; }
      else if(k<6.5){ float a=atan(vP.z,vP.x), s=fract(a*58.+vP.y*16.), t=sin(s*3.14159); diffuseColor.rgb*=.28+.9*t; gM=.85; gR=.42; gH=t*.012; }
      else if(k<7.5){ gE=original*uLamp; diffuseColor.rgb*=.2; }
      else if(k<8.5){ gE=uSector; diffuseColor.rgb=mix(original*.25,vec3(.02),.3); gM=.6; gR=.35; }
      else if(k<10.5){ float r=length(vP.xz); gM=1.; gR=.17+.12*b+.10*A; diffuseColor.rgb*=.84+.2*b;
        float h=smoothstep(.016,0.,abs(r-.205))+.8*smoothstep(.012,0.,abs(r-.115)), a=atan(vP.z,vP.x); h+=.7*smoothstep(.25,.6,abs(sin(a*6.)))*step(.125,r)*step(r,.19); h*=step(.8,abs(vNo.y))*(1.-smoothstep(.010,.030,length(fwidth(vP.xz)))); gH=h*.005; diffuseColor.rgb*=1.-.18*step(.8,abs(vNo.y))*(1.-h); }
      else { diffuseColor.rgb*=.7+.6*A; gR=.30+.15*A; gH=A*.02; gB=.35; }`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.05,1.);');
    f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=gM;');
    f = swap(f, '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nif(k>3.5&&k<4.5) material.specularColor*=.32;');
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpNormal(normal,-vViewPosition,gH);');
    f = swap(f, '#include <emissivemap_fragment>', 'if(gB>0.){ float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.); gE+=original*gB*(1.15*pow(1.-nv,2.6)+.05); } totalEmissiveRadiance+=gE;');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'auction45';
  return { m, u };
}

// soft patch of light and star sparkle: one shader for all
const rayGeo = new THREE.PlaneGeometry(1, 1);
export function buildRay(color, size, { star = 0, stretch = 1 } = {}) {
  const u = { uC: { value: new THREE.Color(color) }, uK: { value: 1 }, uY: { value: star } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz)); c.xy+=position.xy*s; gl_Position=projectionMatrix*c; }',
    fragmentShader: `uniform vec3 uC; uniform float uK,uY; varying vec2 q; void main(){ float r=length(q), a=exp(-r*r*4.5)*smoothstep(1.,.6,r);
      if(uY>0.){ vec2 p=mat2(.88,-.47,.47,.88)*q; float s=exp(-abs(p.x)*46.)*exp(-abs(p.y)*4.2)+exp(-abs(p.y)*46.)*exp(-abs(p.x)*3.); a=exp(-r*r*150.)*1.6+s*.8*smoothstep(1.,.5,r)+exp(-r*r*18.)*.12; }
      gl_FragColor=vec4(uC*a*uK,1.); }`,
  });
  const o = new THREE.Mesh(rayGeo, m); o.scale.set(size, size * stretch, 1); o.userData.u = u; o.renderOrder = 5;
  return o;
}
