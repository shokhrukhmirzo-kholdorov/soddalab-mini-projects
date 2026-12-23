// Sky dome: color gradient, the glow around the sun and sparse clouds. The museum and the project pictures share one shader
import * as THREE from 'three';
import { NOISE, uSh, uPhase } from './materials.js';

export function buildSky({
  top = 0x1f6fc4,
  horizon = 0xb9d9ee,
  sun = new THREE.Vector3(-0.45, 0.75, 0.55),
  cloud = 1,
  ray = 0xfff0d8,
  star = 0,
  r = 160,
} = {}) {
  const u = {
    uSh,
    uF: uPhase,
    uA: { value: new THREE.Color(top) },
    uB: { value: new THREE.Color(horizon) },
    uN: { value: new THREE.Color(ray) },
    uQ: { value: sun.clone().normalize() },
    uK: { value: cloud },
    uY: { value: star },
  };
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: u,
      vertexShader:
        'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vD; uniform vec3 uA,uB,uN,uQ; uniform float uF,uK,uY; ${NOISE}
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(uB,uA,pow(clamp(y*1.7,0.,1.),.62));
        float q=max(dot(d,uQ),0.); c+=uN*(pow(q,6.)*.10+pow(q,90.)*.35);
        vec2 p=d.xz/(y+.16); float s=6.28318*uF; vec3 e=vec3(p*vec2(.8,1.9)+vec2(cos(s),sin(s))*.35,2.3);
          float a=fb3(e+fb3(e*1.7)*1.1), b=smoothstep(.50,.80,a)*smoothstep(.02,.16,y);
        c=mix(c,vec3(1.02,.99,.96)*(.80+.2*n3(e*3.)),b*.62*uK);
        if(uY>0.){ vec3 g=floor(d*150.); float h=h13(g+4.); c+=vec3(1.,.95,.85)*step(.9965,h)*smoothstep(.12,.5,y)*uY*(.4+h*0.6); }
        gl_FragColor=vec4(c,1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = -5;
  m.castShadow = m.receiveShadow = false;
  return { m, u };
}
