// Particles (a stream of golden sand, spray, bubbles, snow, dust) and rings of light around Ctrl+K
import * as THREE from 'three';
import { LIB, U } from './glsl.js';
import { mulberry32 } from '../shared/utils.js';

export function buildParticles({ scene, Q }) {
  const r = mulberry32(7), P = [], X = [], count = [[0, 3400], [1, 1300], [2, 260], [3, 800], [4, 150]];
  for (const [x, n] of count) for (let i = 0, k = Q.amount(n); i < k; i++) {
    P.push(r(), r(), r());
    X.push(x, r());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aX', new THREE.Float32BufferAttribute(X, 2));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 aX; uniform float uPx; varying vec4 vC; varying float vKind; ${LIB}
      void main(){ vec3 s=position, p=vec3(0.); float k=0.,a=0.; vec3 c=vec3(1.); vKind=aX.x; float e=aX.y;
       if(aX.x<.5){ float t=fract(s.x+uT*(.34+.05*e)); float y=t*(.35+.65*t); vec2 of=vec2(s.y-.5,s.z-.5); p=vec3(1.1+of.x*(.22+1.0*y*y)+.12*sin(uT*1.4+y*5.)+.1*sin(y*17.+uT*3.),9.4-8.5*y,-1.5+of.y*(.25+.9*y)); if(t>.93) p.xz+=of*(t-.93)*22.; k=.020+.026*e*e; a=uFlow*smoothstep(0.,.06,t)*(1.-smoothstep(.96,1.,t))*.95; c=mix(vec3(1.5,.74,.2),vec3(1.25,1.3,1.4),uSnow)*(.7+1.1*e*e); }
       else if(aX.x<1.5){ float t=fract(s.x+uT*(.55+.35*e)); float z=ZN-s.y*s.y*13., d=.1+pow(s.z,1.6)*7.; float x=uF+.8*sin(z*.33+1.)+d; p=vec3(x,profile(vec2(x,z)),z); vec3 v=vec3(-2.6-2.2*e,2.2+3.2*fract(e*7.),(fract(e*13.)-.5)*2.); p+=v*t*.8+vec3(0.,-3.6*t*t,0.); k=.018+.045*e*e*e; a=step(.001,uW)*step(uW,.999)*(1.-t)*smoothstep(0.,.06,t)*.85*(1.-smoothstep(5.,7.5,d)); c=vec3(.75,.93,.95); }
       else if(aX.x<2.5){ float t=fract(s.x+uT*(.06+.05*e)); float u=step(s.y,.62); float q=floor(s.y*7.); vec3 b=vec3(-6.6+q*3.6,0.,-3.4); p=mix(vec3((s.z-.5)*15.,0.,(e-.6)*7.),b+vec3((s.z-.5)*.7,0.,(e-.5)*.6),u); p.y=-.6+t*9.; p.x+=.12*sin(uT*2.+e*40.+t*20.); k=.03+.075*e*e; a=smoothstep(0.,.5,waterO(p).x)*step(.02,damp(p))*smoothstep(0.,.05,t)*(1.-smoothstep(.85,1.,t))*.8; c=vec3(.6,1.,1.); }
       else if(aX.x<3.5){ vec3 bx=vec3(19.,9.,16.); p=vec3(fract(s.x+uT*mix(.022,.008,uSnow)*(1.+e)),fract(s.y-uT*mix(.004,.085,uSnow)*(.8+.4*e)),s.z)*bx-vec3(9.5,.3,10.); p.x+=.3*sin(uT*.7+e*30.)*uSnow; k=mix(.012,.036,uSnow)*(.6+.8*e); a=uQ*mix(.5,.9,uSnow)*(1.-smoothstep(-.4,.4,waterO(p).x)*step(.0001,uW)); c=mix(vec3(1.5,.72,.2),vec3(1.1,1.15,1.25),uSnow); }
       else { float t=fract(s.x+uT*.16); float z=2.4-s.y*8., x=uF-.6+s.z*3.4; p=vec3(x+.8*sin(z*.33+1.)+(e-.7)*3.4*t+(fract(e*17.)-.5)*1.6,.1+t*1.15*(.4+e),z); k=1.2+1.5*t; a=.30*uQ*(1.-uSnow*.6)*step(.001,uW)*step(uW,.999)*sin(t*3.14159)*smoothstep(-10.,-7.,uF); c=mix(vec3(.95,.52,.17),vec3(.8,.88,1.),uSnow); }
       vec4 w=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*w; gl_PointSize=a<=.002?0.:min(k*uPx/max(1.,-w.z),aX.x>3.5?260.:26.); vC=vec4(c,a); }`,
    fragmentShader: `varying vec4 vC; varying float vKind; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q); if(d>1.||vC.a<=.002) discard; float a=smoothstep(1.,.35,d); vec3 c=vC.rgb;
       if(vKind>1.5&&vKind<2.5){ float h=smoothstep(.62,.88,d)*smoothstep(1.,.92,d)+smoothstep(.28,.1,length(q-vec2(-.35,-.35))); a=h*.95+.08; } else if(vKind>3.5){ a=pow(1.-d,1.7); }
       gl_FragColor=vec4(c,a*vC.a); }` }));
  m.frustumCulled = false;
  m.renderOrder = 8;
  scene.add(m);

  // rings of light
  class Arc extends THREE.Curve {
    constructor(f) {
      super();
      this.f = f;
    } getPoint(t, o = new THREE.Vector3()) { return this.f(t, o); }
  }
  const L = [[(t, o) => {
    const a = t * 5.6 - 1.2;
    return o.set(-3.1 + Math.cos(a) * (2.1 + t * .8), 3.5 + Math.sin(a) * 1.9 + t * 1.6, -1.5 + Math.sin(a * .7) * 1.6);
  }, 0], [(t, o) => {
    const a = 4 - t * 5.4;
    return o.set(3.6 + Math.cos(a) * (2 + t * .7), 3.7 + Math.sin(a) * 2 + t * 1.3, -1.8 + Math.cos(a * .8) * 1.7);
  }, .33],
  [(t, o) => {
    const a = t * 5.8 + .5;
    return o.set(.2 + Math.cos(a) * 4.6, 7.1 + Math.sin(a) * 1.25 - Math.cos(a) * .5, .1 + Math.sin(a) * -2.4);
  }, .66]];
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vQ; varying vec3 vN,vV; void main(){ vQ=uv; vec4 w=viewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-w.xyz; gl_Position=projectionMatrix*w; }',
    fragmentShader: `varying vec2 vQ; varying vec3 vN,vV; ${LIB} void main(){ float o=smoothstep(.1,.9,uO)*smoothstep(0.,.12,vQ.x)*(1.-smoothstep(.8,1.,vQ.x)); float arrive=smoothstep(uO*1.3-.25,uO*1.3-.3,vQ.x); float n=pow(n2(vec2(vQ.x*6.-uT*.22,3.)),2.4); vec3 sp=clamp(.5+.6*cos(6.283*(vQ.x*2.4-uT*.05+vec3(0.,.33,.67))),0.,1.); float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.4);
      gl_FragColor=vec4((vec3(.08,.22,.75)*(.22+f*.8)+mix(vec3(.8,.9,1.2),sp*1.7,.65)*n*2.4)*o*arrive,1.); }`
  });
  const h = L.map(([f]) => {
    const y = new THREE.Mesh(new THREE.TubeGeometry(new Arc(f), 150, .032, 7), mat);
    y.frustumCulled = false;
    y.renderOrder = 5;
    scene.add(y);
    return y;
  });
  return { update(P) { for (const y of h) y.visible = P.o > .01; } };
}
