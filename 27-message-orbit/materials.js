// Materials of the station: painted plating, dark inner parts, brushed metal and lights
import * as THREE from 'three';
import { pattern } from '../shared/utils.js';

export const KIND = { pane: 0, blue: 1, yellow: 2, beacon: 3, port: 4 };

export function materials() {
  // white plating: fine panel seams, dust and traces of heat
  const white = pattern(new THREE.MeshPhysicalMaterial({ color: 0xc9ced8, metalness: .28, roughness: .46, clearcoat: .18, clearcoatRoughness: .5, vertexColors: true }), 'plating27', `
    vec2 q=vQ*vec2(1.7,2.3)+.31; q.x+=floor(q.y)*.43; vec2 k=floor(q), f=fract(q), S=vec2(1.7,2.3);
    float h=h12(k+3.7); if(h>.72){ q.x*=2.; k=floor(q)+vec2(31.,0.); f=fract(q); S.x*=2.; }
    vec2 d=min(f,1.-f)/S; float w=max(fwidth(vQ.x)+fwidth(vQ.y),.0012), c=1.-smoothstep(.0022,.0022+w*1.2,min(d.x,d.y));
    c*=clamp(.007/w,.0,1.)*step(.28,h12(k+17.));
    float a=fb3(vP*2.3), b=fb3(vP*vec3(9.,2.,9.)), m=n3(vP*46.);
    diffuseColor.rgb*=.90+.16*h12(k+1.3); diffuseColor.rgb*=mix(.74,1.06,smoothstep(.25,.62,a));
    diffuseColor.rgb*=1.-.20*smoothstep(.56,.74,b); diffuseColor.rgb*=1.-.46*c;
    float approach=1.-smoothstep(.003,.009,w); slH=m*.00045*approach; slR=mix(1.35,.82,a)+.35*smoothstep(.55,.75,b);`, { relief: 1 });
  const black = pattern(new THREE.MeshStandardMaterial({ color: 0x59606d, metalness: .72, roughness: .44, vertexColors: true }), 'innermost27', `
    float a=fb3(vP*5.), m=n3(vP*60.); diffuseColor.rgb*=mix(.55,1.1,a); slH=m*.0008*(1.-smoothstep(.003,.009,length(fwidth(vP)))); slR=mix(1.4,.8,a);`);
  const metal = pattern(new THREE.MeshPhysicalMaterial({ color: 0x8a909c, metalness: .95, roughness: .34, clearcoat: .25, clearcoatRoughness: .4, vertexColors: true }), 'metal27', `
    float r=length(vP.xy), t=n3(vec3(r*120.,atan(vP.y,vP.x)*2.,1.))*.6+n3(vec3(r*260.,atan(vP.y,vP.x)*3.,5.))*.4, a=fb3(vP*4.);
    t=mix(.5,t,1.-smoothstep(.0015,.006,length(fwidth(vP)))); diffuseColor.rgb*=mix(.82,1.06,t)*mix(.78,1.05,a); slR=mix(.9,1.25,t);`);
  // blade of the diaphragm: brushed along the arc, its inner edge shines
  const blade = pattern(new THREE.MeshPhysicalMaterial({ color: 0x7d8490, metalness: .9, roughness: .33, clearcoat: .3, clearcoatRoughness: .35, side: THREE.DoubleSide }), 'blade27', `
    float r=length(vP.xy), a=atan(vP.y,vP.x), w=length(fwidth(vP));
    float t=n3(vec3(r*70.,a*2.5,1.))*.6+n3(vec3(r*170.,a*4.,5.))*.4;
    t=mix(.5,t,1.-smoothstep(.002,.010,w));
    diffuseColor.rgb*=mix(.74,1.08,t)*mix(.55,1.1,smoothstep(.96,.68,r)); diffuseColor.rgb*=1.+1.3*smoothstep(.674,.664,r)-.45*smoothstep(.0,.05,a+.02)*0.; slR=mix(.85,1.3,t);`);
  const u = {
    uK: { value: [1, 1, 1, 0, 1] },
    uR: { value: [0xffc983, 0x43b4ff, 0xffa84f, 0xff3b30, 0xffa347].map((c) => new THREE.Color(c)) }, uA: { value: 0 }
  };
  const ray = new THREE.ShaderMaterial({
    uniforms: u,
      vertexShader: 'attribute vec3 color; varying vec3 vC; varying vec2 vQ; varying vec3 vP; void main(){ vC=color; vQ=uv; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vC; varying vec2 vQ; varying vec3 vP; uniform float uK[5]; uniform vec3 uR[5]; uniform float uA;
      float h(float n){ return fract(sin(n*127.1)*43758.5); }
      void main(){ int t=int(vC.r+.5); vec3 r=uR[0]; float k=uK[0]; if(t==1){ r=uR[1]; k=uK[1]; } if(t==2){ r=uR[2]; k=uK[2]; } if(t==3){ r=uR[3]; k=uK[3]; } if(t==4){ r=uR[4]; k=uK[4]; }
        float g=vC.g; if(t==0){ float s=h(vC.b*91.); g*=mix(.30,1.,s)*(.72+.42*vQ.y); r=mix(r,vec3(1.,.90,.74),s*.55); float inside=step(.80,fract(vP.y*26.+s*7.))*.35; g*=1.-inside; }
        else g*=.86+.14*sin(uA*float(1+int(vC.b*3.))+vC.b*40.);
        vec3 c=r*k*g; gl_FragColor=vec4(c+.012*r,1.); }`,
  });
  return { white, black, metal, blade, ray, u };
}
