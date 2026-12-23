// The photo hanging in the air: white border, slightly curved paper, dissolves from its lower edge
import * as THREE from 'three';
import { COMMON, U } from './glsl.js';
import { MU } from './marble.js';

export const TRIM = .94;
export function buildPicture(scene, Q) {
  const g = new THREE.PlaneGeometry(1, 1, 36, 24), uz = { ...U, tR: { value: null }, uE: { value: 0 }, uO: { value: 0 }, uC: { value: Array.from({ length: 5 }, () => new THREE.Vector3()) }, uN: { value: new THREE.Vector2(1.6, 1) }, uQ5: { value: new Float32Array(5).fill(1) } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uz, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; varying vec3 vW,vN; void main(){ vU=uv; vec3 p=position; p.z+=.10*(p.x*p.x*1.2-.1)+.05*p.y*p.x; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*vec3(-.24*p.x,-.05*p.x,1.)); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${COMMON}
      uniform sampler2D tR; uniform float uE,uO; uniform vec3 uC[5]; uniform float uQ5[5]; uniform vec2 uN; varying vec2 vU; varying vec3 vW,vN;
      void main(){ vec3 V=normalize(vW-cameraPosition), N=normalize(vN); vec2 c=abs(vU-.5)*2.; vec3 k; float ray=.86+.16*vU.y;
        if(!gl_FrontFacing){ k=vec3(.80,.76,.70)*(.70+.05*n3(vW*40.)); gl_FragColor=vec4(k,1.); return; }
        vec2 b=vec2(${(1 - TRIM).toFixed(3)}/uN.x*1.0,${(1 - TRIM).toFixed(3)}/uN.y)*1.0; vec2 u=(vU-b)/(1.-2.*b);
        float over=.13+.07*n3(vec3(vU.x*8.,uClock*.12,5.)), er=uE*smoothstep(over+.27,over,vU.y);
        vec2 t=u; t.y+=uE*.26*smoothstep(.50,.10,vU.y)*(.35+n3(vec3(vU.x*30.,vU.y*1.2,uClock*.2))); t.x+=uE*.012*sin(vU.y*30.+uClock)*smoothstep(.4,.0,vU.y);
        vec3 r=texture2D(tR,clamp(t,.002,.998)).rgb; float y=dot(r,vec3(.3,.6,.1)); r=mix(r,mix(vec3(y),vec3(.82,.78,.72),.45),uO*.72); r=min(r,vec3(.92));
        vec2 qk=fwidth(u)+1e-5, qi=clamp(min(u,1.-u)/qk+.5,0.,1.); float inside=qi.x*qi.y; k=mix(vec3(.90,.875,.84),r,inside)*ray;
        float q=clamp(vU.x*5.-.5,0.,4.), i0=floor(q), f=smoothstep(.36,.64,q-i0+(n3(vec3(vU*vec2(12.,5.),uClock*.2))-.5)*.4); int a=int(i0), d=int(min(4.,i0+1.));
        vec3 bo=mix(uC[a],uC[d],f); float present=mix(uQ5[a],uQ5[d],f); vec3 Nb=normalize(vec3((n3(vec3(vU*14.,uClock*.3))-.5)*.22*smoothstep(.16,.26,vU.y),.16,1.)); k=mix(k,paint(bo,vW,Nb,V),clamp(er*present*1.15,0.,1.));
        float fr=abs(fract(vU.x*5.)-.5)*2.; if(vU.y<uE*(.105*smoothstep(.15,1.,fr)+.02)*min(1.,present*2.)) discard; k+=vec3(1.,.96,.9)*.10*pow(max(dot(reflect(V,N),normalize(vec3(-.3,.5,.8))),0.),18.); gl_FragColor=vec4(k,1.); }`,
  });
  const o = new THREE.Mesh(g, mat); o.castShadow = true; scene.add(o);
  const M = new THREE.Matrix4();
  return {
    o, uz, breadth: 1, tallness: 1,
    texture(t, ratio) { uz.tR.value = MU.uRt.value = t; this.ratio = Math.min(2.1, Math.max(.62, ratio)); },
    put(x, y, z, rx, ry, rz, maxW, maxH) {
      const w = Math.min(maxW, maxH * this.ratio), h = w / this.ratio; this.breadth = w; this.tallness = h; uz.uN.value.set(w, h).multiplyScalar(1);
      o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.set(w, h, 1); o.updateMatrixWorld(); MU.uRm.value.copy(M.makeScale(2, 2, 1)).multiply(o.matrixWorld.clone().invert());
    },
    point: (u, v, z, out) => o.localToWorld(out.set(u - .5, v - .5, z)),
  };
}
