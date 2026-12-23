// Blue threads: each one is a thin tube bent in the vertex shader. kind 0: circles the form, kind 1: from the box to the soles
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { sink, highT, wideT, core } from './upper.js';

const NK = 25, VS = `
attribute vec3 aF; attribute vec4 aA; attribute vec3 aB; attribute vec3 aC;
uniform vec3 cutU[${NK}]; uniform float uKind,uXf,uSpin,uG0,uG1,uR,uSol; uniform float wipeU; uniform mat4 uM,uM2; varying vec3 vN,vC,vV; varying float vB;
vec3 cut(float x){ float f=clamp((x+1.6)/3.2,0.,1.)*${NK - 1}.; int i=int(min(f,${NK - 2}.)); return mix(cutU[i],cutU[i+1],f-float(i)); }
// a spiral that winds around the form in front of the knitting line: it enters the cloth at q=1
vec3 circle(float q){ float g=1.-q, xo=uXf+aB.z*.05*g+aB.x*pow(g,1.2), psi=6.2832*(aA.w+aC.z*mix(1.,.55,q))+aA.x*(uSpin-6.2832*aA.y*g);
  vec3 k=cut(xo), n=vec3(mix(k.x,-.06,g),max(k.yz,vec2(.40,.36)*g)); float off=.012+aB.y*pow(g,1.25);
  return vec3(xo,n.x+cos(psi)*(n.y+off),sin(psi)*(n.z+off)); }
vec3 path(float u){
  if(uKind>.5){ vec3 e=(aC.z<0.?uM*vec4(aB,1.):uM2*vec4(aB,1.)).xyz-vec3(0.,wipeU,0.), a=aF, b=aF+vec3(-aF.x*.35,.85,0.), c=e+vec3(-aA.w*.55,-.62,-e.z*.0); float w=1.-u; return w*w*w*a+3.*w*w*u*b+3.*w*u*u*c+u*u*u*e; }
  const float S=.56; vec3 p;
  if(u<S){ vec3 e=circle(0.), h=normalize(circle(.03)-e); float f=u/S, g=1.-f; vec3 b=aF+vec3(-sign(aF.x)*2.6,sin(uSpin*.9+aA.w*6.)*.10-.36*step(aF.x,0.),0.), c=e-h*1.35;
    p=g*g*g*aF+3.*g*g*f*b+3.*g*f*f*c+f*f*f*e; }
  else p=circle((u-S)/(1.-S));
  vec3 q=cut(p.x); vec2 d=vec2((p.y-q.x)/(q.y+.045),p.z/(q.z+.045)); float n=length(d); if(n<1.&&abs(p.x)<1.6){ d*=1./max(n,.02); p.y=q.x+d.x*(q.y+.045); p.z=d.y*(q.z+.045); }
  if(uSol>.01){ float yT=mix(-.42,-.08,smoothstep(-.3,.8,p.x)), hy=(yT+.82)*.5; vec2 s=vec2(hy,.66), e=vec2((p.y-yT+hy)/s.x,p.z/s.y); float m=pow(dot(e*e,e*e),.25);   // goes around the sole as well
    if(m<1.) p.yz=mix(p.yz,vec2(yT-hy,0.)+e/max(m,.05)*s,uSol*(1.-smoothstep(1.55,2.3,abs(p.x)))); }
  return p; }
void main(){
  float late=fract(aA.w*7.31)*.25, g1=clamp(uG1*1.25-late,0.,1.), g0=clamp(uG0*1.25-late,0.,1.), u=mix(g0,max(g0,g1),position.x);
  vec3 p=path(u), t=normalize(path(min(u+.006,1.))-path(max(u-.006,0.))+1e-5), a=normalize(cross(t,vec3(.13,.31,.94))), b=cross(t,a);
  float r=uR*aC.x*smoothstep(g0,g0+.02,u)*(1.-smoothstep(g1-.015,g1+.0001,u)*step(g1,.999)); r*=step(.004,g1-g0);
  vec3 n=a*cos(position.y)+b*sin(position.y); vN=normalMatrix*n; vC=mix(vec3(.010,.022,.30),vec3(.035,.085,.72),aC.y); vB=u*900.*aA.y+position.y;
  vec4 m=modelViewMatrix*vec4(p+n*r,1.); vV=-m.xyz; gl_Position=projectionMatrix*m; }`;
const FS = `varying vec3 vN,vC,vV; varying float vB; void main(){ vec3 N=normalize(vN),V=normalize(vV); float l=max(dot(N,normalize(vec3(-.35,.75,.55))),0.), e=pow(1.-max(dot(N,V),0.),2.);
  vec3 c=vC*(.55+1.9*l)*(.82+.18*sin(vB))+vec3(.18,.28,.8)*pow(l,8.)*.35+vC*e*1.2; gl_FragColor=vec4(c,1.); }`;

export function buildThreads(count, kind, { piece = 72, box = null, soleSpots = null, back = false } = {}) {
  const r = mulberry32(kind ? 31 : back ? 17 : 11), base = new THREE.InstancedBufferGeometry(), P = [], ix = [], Q = 5;
  for (let i = 0; i <= piece; i++) for (let j = 0; j < Q; j++) P.push(i / piece, j / Q * Math.PI * 2, 0);
  for (let i = 0; i < piece; i++) for (let j = 0; j < Q; j++) { const a = i * Q + j, b = i * Q + (j + 1) % Q; ix.push(a, b, a + Q, b, b + Q, a + Q); }
  base.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); base.setIndex(ix); base.instanceCount = count;
  const F = [], A = [], B = [], C = [],
    // bundles: [outer side, y, z, direction of turning, angle of entering the cloth (share of a circle), turns, lead along x]
    bundles = back ? [[1, .5, -.5, 1, .75, .55, .55], [1, -.15, -.9, 1, .35, .60, .75], [1, .15, -.2, 1, .10, .5, .65]]
      : [[-1, -.55, .7, 1, .10, .60, .50], [1, -.75, .9, 1, .92, .42, .70], [1, .15, .3, 1, .82, 1.0, .55], [-1, -.40, -.3, 1, .98, .50, .85], [1, -.35, -.9, 1, .16, .58, .42]];
  const nT = count / bundles.length, TAG = soleSpots && [...soleSpots].sort((a, b) => a.x - b.x);
  for (let i = 0; i < count; i++) {
    const j = () => r() - .5;
    if (kind) { const s = i & 1 ? 1 : -1; const f = ((i >> 1) + .5) / Math.ceil(count / 2), t = TAG[Math.floor(f * TAG.length)];
      F.push(box[0] * s * .30 + (f - .5) * .55, box[1], j() * .22); A.push(s, j(), r(), f - .5); B.push(t.x, t.y, t.z); C.push(.7 + r() * .5, r(), s); }
    else { // l: place inside the bundle; neighboring threads run side by side
      const [s, y, z, d, ps, ay, xb] = bundles[i % bundles.length], l = (Math.floor(i / bundles.length) + .5) / nT * 2 - 1, m = j();
      F.push(s * 5.8, y + l * .42 + m * .10, z + m * .45); A.push(d, ay + m * .02, r(), ps);
      B.push(xb + l * .30 + m * .08, .24 + l * .13 + Math.abs(m) * .16, m); C.push(.55 + r() * r() * 1.3, r(), l * .085 + m * .02); }
  }
  for (const [n, a, k] of [['aF', F, 3], ['aA', A, 4], ['aB', B, 3], ['aC', C, 3]]) base.setAttribute(n,
    new THREE.InstancedBufferAttribute(new Float32Array(a), k));
  const cut = Array.from({ length: NK },
    (_, i) => { const x = -1.6 + 3.2 * i / (NK - 1); if (x <= -1.41 || x >= 1.40) return new THREE.Vector3(-.36, .02, .02);
      const X = Math.min(x, 1.325), b = sink(X), T = highT(X);
      return new THREE.Vector3((b + T) / 2 - .75 - .02, (T - b) / 2 * 1.16 + .03, Math.max(wideT(X, 1), wideT(X, -1)) * 1.05 + Math.abs(core(X))); });
  const u = { cutU: { value: cut }, uKind: { value: kind }, uXf: { value: 0 }, uSpin: { value: 0 }, uG0: { value: 0 }, uG1: { value: 0 },
    uR: { value: .0085 }, wipeU: { value: 0 }, uSol: { value: 0 }, uM: { value: new THREE.Matrix4() }, uM2: { value: new THREE.Matrix4() } };
  const m = new THREE.Mesh(base, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS }));
  m.frustumCulled = false;
  m.u = u;
  return m;
}
