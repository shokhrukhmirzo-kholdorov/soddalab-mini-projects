// Waterfall: a curtain of water over the lip of the island, the stream from the stairs and mist
import * as THREE from 'three';
import { NOISE } from '../shared/utils.js';
import { G } from './materials.js';

const LOOP_NOISE = `float hd(vec2 i,float p){ return h12(vec2(i.x,mod(i.y,p))); }
float dn(vec2 p,float per){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hd(i,per),hd(i+vec2(1,0),per),f.x),mix(hd(i+vec2(0,1),per),hd(i+vec2(1,1),per),f.x),f.y); }`;
const VS = 'varying vec2 vQ; varying vec3 vL,vN2; void main(){ vQ=uv; vL=position; vN2=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
// curtain: rolls over the lip at the top; u is the width, v the distance along the flow
function curtain(width, z0, segments = 60) {
  const P = [], U = [], ix = [], nx = 10, L = 5.4, pathPoint = (s) => s < .5 ? [-.03 - .02 * s, z0 - .5 + s] : [-.04 - Math.max(0, s - .5) * .96 - .04 * Math.min(1, (s - .5) * 6), z0 + .16 * Math.sqrt(Math.min(1, (s - .5) * 1.4))];
  for (let i = 0; i <= segments; i++) { const s = i / segments * L, [y, z] = pathPoint(s); for (let j = 0; j <= nx; j++) { const u = j / nx - .5; P.push(u * width * (1 + .1 * s / L), y, z + .07 * (1 - 4 * u * u)); U.push(j / nx, s); if (i && j) { const q = i * (nx + 1) + j; ix.push(q - nx - 2, q - 1, q - nx - 1, q - 1, q, q - nx - 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function waterfall(U) {
  const g = new THREE.Group(), uniformsFor = (k) => ({ ...G, uWater: U.uWater, uHaze: U.uHaze, uCh: U.uCh, uK: { value: k } });
  const FS = `${NOISE}${LOOP_NOISE} varying vec2 vQ; varying vec3 vL,vN2; uniform float uF,uWater,uHaze,uK,uCh; uniform vec3 uTR,uSunC;
    void main(){ float x=vQ.x*5.+uK*7., s=vQ.y, fast=pow(max(s,.02),.62);
      float a=dn(vec2(x*2.6,fast*3.2-uF*48.),48.), b=dn(vec2(x*7.5+3.,fast*5.2-uF*96.),48.), c=dn(vec2(x*19.,fast*8.-uF*144.),48.);
      float thread=a*.38+b*.37+c*.25; float edgeFade=smoothstep(0.,.10+.10*a,vQ.x)*smoothstep(1.,.90-.10*b,vQ.x);
      float rock=smoothstep(.36,.70,thread+.07*smoothstep(.5,1.4,s)); float y=-vL.y; float low=smoothstep(uWater,uWater*.42,y+a*.35);
      vec3 tint=mix(vec3(.16,.42,.47),vec3(1.0,1.08,1.08),rock); tint*=.80+.3*smoothstep(2.,0.,y); tint+=uSunC*.10*rock; tint+=vec3(1.,.6,.25)*uCh*.10*smoothstep(1.2,.2,s);
      float al=edgeFade*mix(.24,.95,rock)*low; if(uK>.5) al*=.45*smoothstep(.5,.9,s); gl_FragColor=vec4(mix(tint,uTR,uHaze),al); }`;
  for (const [width, z, k] of [[.62, 2.16, 0], [.8, 2.21, 1]]) { const m = new THREE.Mesh(curtain(width, z), new THREE.ShaderMaterial({ uniforms: uniformsFor(k), vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 6 + k; g.add(m); }
  return g;
}
