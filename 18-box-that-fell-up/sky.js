// Sky: heaps of clouds are computed once in 3D into a cube map, then shown on the dome and used as ambient light
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';

export const SUN = new THREE.Vector3(-.62, .33, .72).normalize();

function noiseMap() {
  const n = 32, r = mulberry32(11), d = new Uint8Array(n ** 3 * 2); for (let i = 0; i < d.length; i++) d[i] = r() * 256;
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const FRAG = /* glsl */`
precision highp float; precision highp sampler3D;
uniform sampler3D uSh; uniform vec3 uQ, uX, uY, uZ; varying vec2 vUv;
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return texture(uSh,(i+f+.5)/32.).r; }
float par(vec3 p){ float a=abs(n3(p)*2.-1.); return 1.-a; }
float dense(vec3 p, bool fine){
  float r=length(p); vec3 d=p/r;
  float yo=mix(.16,-.12,smoothstep(-.62,-.05,d.y)); yo-=.40*smoothstep(.12,.55,d.y);
  yo-=.42*exp(-dot(d-vec3(0.,.12,-.99),d-vec3(0.,.12,-.99))*5.);
  yo+=.20*exp(-pow((abs(d.x)-.72)*2.4,2.))*exp(-pow((d.y-.02)*2.6,2.));
  vec3 q=p*.135+vec3(3.1,0.,1.7); float a=n3(q)*.62+n3(q*2.1+5.)*.28+n3(q*4.3+9.)*.13;
  float s=a-.585+yo*.42; if(s<-.24) return 0.;
  float b=par(p*.52+3.)*.46+par(p*1.12+1.)*.28; if(fine) b+=par(p*2.3)*.17+par(p*4.9)*.10; else b+=.13;
  s+=(b-.55)*.50; s*=smoothstep(12.,17.,r)*smoothstep(46.,34.,r);
  return clamp(s*9.,0.,1.);
}
void main(){
  vec2 c=vUv*2.-1.; vec3 d=normalize(uX*c.x+uY*c.y+uZ);
  float y=d.y; vec3 sky=mix(vec3(.22,.47,.88),vec3(.035,.155,.56),pow(clamp(y*.95+.12,0.,1.),.62)); sky=mix(sky,vec3(.34,.56,.88),exp(-max(y+.12,0.)*6.5)*.75); if(y<-.12) sky=mix(vec3(.34,.56,.88),vec3(.10,.28,.66),smoothstep(-.12,-.8,y));
  float ko=max(dot(d,uQ),0.); sky+=vec3(1.,.86,.62)*(pow(ko,14.)*.16+pow(ko,420.)*5.);
  float T=1.; vec3 L=vec3(0.); float q=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  const int N=72; float st=34./float(N), t=12.+st*q;
  for(int i=0;i<N;i++){ vec3 p=d*t; float a=dense(p,true);
    if(a>.002){ float so=0., k=.5; for(int j=0;j<5;j++){ so+=dense(p+uQ*k,j<2)*k*.95; k*=1.7; }
      float ray=exp(-so*.80)*.95+exp(-so*.18)*.24; float powder=1.-exp(-a*5.);
      float over=.5+.5*clamp(p.y*.06+.4,-1.,1.);
      vec3 r=vec3(1.16,1.05,.90)*ray*(.70+.34*powder)+mix(vec3(.27,.36,.52),vec3(.33,.45,.68),over)*(.52+.16*(1.-a));
      r=mix(r,sky,smoothstep(20.,50.,t)*.22); float e=exp(-a*st*2.6); L+=T*(1.-e)*r; T*=e; if(T<.015) break; }
    t+=st; }
  gl_FragColor=vec4(sky*T+L,1.);
}`;
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export function buildSky(renderer, scene, side) {
  const rt = new THREE.WebGLCubeRenderTarget(side, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const sh = noiseMap(), u = { uSh: { value: sh }, uQ: { value: SUN }, uX: { value: new THREE.Vector3() }, uY: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false });
  const s = new THREE.Scene(), kv = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), cam = new THREE.Camera(); kv.frustumCulled = false; s.add(kv);
  const Y = [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]];
  const old = renderer.autoClear, b = 4, q = side / b; renderer.autoClear = false; rt.scissorTest = true;
  // drawn piece by piece, so a weak graphics card does not freeze for long either
  Y.forEach(([x, y, z], i) => { u.uX.value.set(...x); u.uY.value.set(...y); u.uZ.value.set(...z); for (let a = 0; a < b * b; a++) { rt.scissor.set((a % b) * q, Math.floor(a / b) * q, q, q); renderer.setRenderTarget(rt, i); renderer.render(s, cam); renderer.getContext().flush(); } });
  renderer.setRenderTarget(null); renderer.autoClear = old; rt.scissorTest = false; mat.dispose(); sh.dispose();
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromCubemap(rt.texture).texture; p.dispose();
  const g = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uX: { value: rt.texture }, uB: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform samplerCube uX; uniform float uB; varying vec3 vD; void main(){ float c=cos(uB), s=sin(uB); vec3 d=normalize(vD); d.xz=mat2(c,-s,s,c)*d.xz; gl_FragColor=vec4(textureCube(uX,d).rgb,1.); }' }));
  g.frustumCulled = false; g.renderOrder = -5; scene.add(g);
  return { update(cam, turn) { g.position.copy(cam.position); g.material.uniforms.uB.value = turn; } };
}
