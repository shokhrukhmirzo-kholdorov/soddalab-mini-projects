// Surface of the wave: a steep wall of water from outside, a bright surface seen from below from inside
import * as THREE from 'three';
import { LIB, U, ZN } from './glsl.js';
import { SKY } from './sky.js';

export function buildWaves({ scene, Q }) {
  const nx = Q.low ? 110 : 170, nz = Q.low ? 60 : 100, P = [], I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) P.push(-.7 + (i / nx) ** 1.35 * 24, 0, ZN - (j / nz) ** 1.8 * 42);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + nx + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide, transparent: true, depthWrite: true,
    vertexShader: `varying vec3 vW; varying float vD; ${LIB}
      void main(){ vec3 p=position; p.x+=uF+skirt(p.z); vD=position.x; p.y=profile(p.xz); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 vW; varying float vD; ${LIB} ${SKY}
      void main(){ vec2 e=vec2(.05,0.); float h=profile(vW.xz); vec3 N=normalize(vec3(h-profile(vW.xz+e.xy),e.x,h-profile(vW.xz+e.yx)));
       vec2 q=vec2(vD*.95-uT*.9+vW.z*.35,vW.z*.42-vD*.18); float eg=n2(q*.8)*1.4; float a=n2(q*vec2(1.,1.3)+eg), b=n2(q*vec2(2.6,2.2)+eg*1.8-uT*.2), c1=n2(q*vec2(7.,5.)+uT*.3);
       N=normalize(N+vec3(a-.5,0.,b-.5)*.55+vec3(c1-.5,0.,.5-c1)*.10);
       vec3 V=normalize(cameraPosition-vW); bool low=waterO(vW).x>.0; if(dot(N,V)<0.) N=-N; float f=pow(1.-max(dot(N,V),0.),4.);
       vec3 R=reflect(-V,N); vec3 sky=mix(nightO(R),desertO(normalize(vec3(R.x,abs(R.y)+.02,R.z)),uSun,uSnow),max(uQ,.15));
       float trail=1.-abs(a*2.-1.); trail=pow(trail,5.); float iz2=pow(1.-abs(b*2.-1.),7.);
       vec3 deepWater=mix(vec3(.002,.075,.10),vec3(.010,.30,.33),clamp(.25+a*.8,0.,1.));
       vec3 col=deepWater+vec3(.05,.50,.50)*trail*.55+vec3(.30,.95,.9)*iz2*.5*(.2+a*a);
       col+=sky*vec3(.55,.8,.8)*(.02+.34*f)+vec3(1.2,.62,.18)*pow(max(dot(reflect(-V,N),uSun),0.),16.)*uQ*.45;
       float et=1.-smoothstep(.2,3.4,vD), kn=n2(vW.xz*vec2(3.,2.2)+vec2(-uT*2.2,uT*.4))*.55+n2(vW.xz*8.-uT*1.7)*.3+n2(vW.xz*21.+uT)*.2;
       float kick=n2(vec2(vD*.55-uT*.5,vW.z*.8+3.)); float ko=smoothstep(.72-et*.72,.96-et*.58,kn+.12*trail); float facet=exp(-pow((vD-7.5-1.5*kick)*.55,2.)); ko=max(ko,smoothstep(.62,.95,kn*.62+kick*.22+iz2*.10+facet*.24)*.85);
       col=mix(col,vec3(.70,.88,.90)*(.62+.6*n2(vW.xz*13.)),ko*(low?.75:.95));
       float d=length(vW-cameraPosition); if(low) col=mix(col,vec3(.010,.24,.28),1.-exp(-max(d-11.,0.)*.05));
       float al=smoothstep(-.6,.1,vD)*mix(.985,1.,ko)*(1.-smoothstep(17.,23.,vD))*(1.-smoothstep(28.,40.,-vW.z))*(1.-smoothstep(.90,.995,uW));
       gl_FragColor=vec4(col,al); }` }));
  m.frustumCulled = false;
  m.renderOrder = 4;
  scene.add(m);
  return { update(P) { m.visible = P.w > .001 && P.w < .999; } };
}
