// Blocks of ice in Saturn's rings: faceted polyhedra with refracted light inside (a computed environment, not real reflections)
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { mulberry32 } from '../shared/utils.js';
import { NOISE } from './noise.js';

// Intersection of planes: every triangle of the hull of the dual points gives one corner. This makes large flat facets
function piece(seed, n, stretched) {
  const r = mulberry32(seed), D = [];
  for (let i = 0; i < n; i++) { const z = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r() * 1.3, q = Math.sqrt(1 - z * z), d = .74 + .26 * r();
    D.push(new THREE.Vector3(q * Math.cos(a), z, q * Math.sin(a)).normalize().multiplyScalar(1 / d)); }
  const shell = new ConvexGeometry(D), P = shell.attributes.position, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), corners = [];
  for (let i = 0; i < P.count; i += 3) { A.fromBufferAttribute(P, i); B.fromBufferAttribute(P, i + 1).sub(A); C.fromBufferAttribute(P, i + 2).sub(A);
    B.cross(C).normalize(); const d = B.dot(A), v = B.clone().divideScalar(d);
    if (v.length() < 1.5) corners.push(v.multiply(new THREE.Vector3(...stretched))); }
  const g = new ConvexGeometry(corners), G = g.attributes.position, N = g.attributes.normal, b = new Float32Array(G.count * 3), qir = new Map(), keys = (i) => [G.getX(i), G.getY(i), G.getZ(i)].map((x) => Math.round(x * 2e3)).join();
  const name = (i, j) => [keys(i), keys(j)].sort().join('|');
  for (let t = 0; t < G.count; t += 3) for (let k = 0; k < 3; k++) { const q = name(t + (k + 1) % 3, t + (k + 2) % 3);
    qir.set(q, [...(qir.get(q) || []), t]); }
  for (let t = 0; t < G.count; t += 3) for (let k = 0; k < 3; k++) {   // a diagonal inside one plane does not count as an edge
    const L = qir.get(name(t + (k + 1) % 3, t + (k + 2) % 3)), other = L.find((x) => x !== t), flattened = other !== undefined && N.getX(t) * N.getX(other) + N.getY(t) * N.getY(other) + N.getZ(t) * N.getZ(other) > .992;
    for (let i = 0; i < 3; i++) b[(t + i) * 3 + k] = flattened || i === k ? 1 : 0;
  }
  g.setAttribute('aB', new THREE.BufferAttribute(b, 3)); g.deleteAttribute('uv'); return g;
}

const VS = `
attribute vec3 aB; attribute vec3 aP,aO; attribute vec4 aS; uniform float uOs,uPhase,uWipe; varying vec3 vB,vN,vM,vG,vK; varying vec4 vR; varying float vX;
vec3 turn(vec3 p,vec3 o,float a){ float c=cos(a); return p*c+cross(o,p)*sin(a)+o*dot(o,p)*(1.-c); }
void main(){ float a=aS.y+uPhase*aS.z, k=aS.x*smoothstep(aS.w,aS.w+.35,uOs); vec3 q=aP; q.x+=uWipe*(1.+aS.w)*.6;
  vG=turn(position,aO,a)*k+q; vM=position; vN=normal; vB=aB; vR=vec4(aO,a); vX=fract(aS.y*3.7); vK=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(vG,1.); }`;
// The light is really traced: a direction leaving the block hits the planet, the rings or the sky (in the axes of the rings)
const FS = `
uniform vec3 uQ; uniform float uSoft; varying vec3 vB,vN,vM,vG,vK; varying vec4 vR; varying float vX; ${NOISE}
vec3 turn(vec3 p,vec3 o,float a){ float c=cos(a); return p*c+cross(o,p)*sin(a)+o*dot(o,p)*(1.-c); }
vec3 trail(vec3 o,vec3 d){ vec3 e=vec3(1.,1./.902,1.),O=o*e,D=d*e; float A=dot(D,D),b=dot(O,D),c=dot(O,O)-100.,q=b*b-A*c; vec3 S=normalize(uQ), g=vec3(.003,.006,.020)+vec3(.042,.072,.165)*pow(max(d.y*.5+.5,0.),3.);
  if(q>0.&&b<0.){ vec3 n=normalize((O+D*(-b-sqrt(q))/A)*e); float y=n.y*9.,m=n3(vec3(1.3,y,2.))*.65+n3(vec3(7.3,y*3.,4.))*.35; vec3 k=mix(vec3(1.02,.50,.15),vec3(.52,.17,.035),smoothstep(.3,.7,m)); g=k*pow(max(dot(n,S),0.)+.01,.7)*1.35; }
  else { float t=-o.y/d.y; if(t>0.&&t<60.){ float R=length((o+d*t).xz); if(R>12.4&&R<22.7) g=mix(vec3(.62,.36,.15),vec3(.20,.12,.06),n3(vec3(R*4.,2.,3.)))*smoothstep(12.4,14.,R)*(.55+.5*n3(vec3(R*14.,1.,1.))); }
    float s=max(dot(d,S),0.); g+=vec3(1.,.88,.70)*(pow(s,90.)*9.+pow(s,14.)*.5); }
  return g; }
vec4 cell(vec3 p){ vec3 i=floor(p),f=fract(p),k=vec3(0.); float a=9.,b=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z),q=i+g,h=vec3(h13(q),h13(q+17.3),h13(q+41.7)); float d=length(g+h-f); if(d<a){ b=a; a=d; k=h; } else if(d<b) b=d; } return vec4(k-.5,b-a); }
void main(){
  float e=min(vB.x,min(vB.y,vB.z)), ch=smoothstep(.035+fwidth(e),.0,e); vec3 o=vR.xyz; float a=vR.w; vec3 V=turn(normalize(vK-vG),o,-a), N=normalize(vN), T=normalize(vM);
  N=normalize(mix(N,T,ch*.5)); vec3 b=vec3(n3(vM*5.+vX*9.),n3(vM*5.+9.),n3(vM*5.+19.))-.5; N=normalize(N+b*.10); if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.05);
  vec3 r=refract(-V,N,1./1.31); float bb=dot(vM,r), dd=max(bb*bb-dot(vM,vM)+.92,.02); vec3 C=vM+r*max(-bb+sqrt(dd),.12);   // exit point of the inner path
  vec4 k=cell(normalize(C)*2.1+vX*11.); vec3 n2=normalize(normalize(C)+k.xyz*1.15), d1=refract(r,-n2,1.31); if(dot(d1,d1)<.1) d1=reflect(r,n2);
  vec4 k3=cell((vM+r*.45)*1.9+vX*5.); vec3 n3b=normalize(k3.xyz+1e-3), d2=reflect(r,n3b); float labels=smoothstep(.05,.0,k3.w), al=smoothstep(.15,.55,abs(dot(n3b,V)));
  vec3 G1=trail(vG,normalize(turn(d1,o,a))), G2=trail(vG,normalize(turn(d2,o,a))), S=turn(normalize(uQ),o,-a); float nl=max(dot(N,S),0.), f=.03+.97*pow(1.-max(dot(N,V),0.),5.);
  vec3 c=mix(G1,G2,.18+.30*al)*vec3(.84,.97,1.12); c+=vec3(.55,.72,1.)*(labels*.13+smoothstep(.035,0.,k.w)*.07)*(.25+nl); float dull=smoothstep(.50,.74,fb3(vM*2.1+vX*20.));
  c=mix(c,mix(vec3(.30,.38,.52),vec3(.52,.45,.36),vX)*(nl*.8+.05),.04+.26*dull); c*=c*.55+.62; c+=vec3(.018,.030,.062)*(.3+nl); c+=trail(vG,normalize(turn(reflect(-V,N),o,a)))*f*1.4; c+=ch*vec3(.75,.88,1.)*(.03+.22*nl);
  c+=vec3(1.,.93,.82)*pow(max(dot(N,normalize(V+S)),0.),220.)*4.; gl_FragColor=vec4(c*uSoft,1.); }`;

// places lie in the ring plane (y is the normal). Camera point K, view direction F (horizontal)
export function iceField({ Q, viewPoint, forward, mainBlocks }) {
  const g = new THREE.Group(), r = mulberry32(77), U = { uOs: { value: 0 }, uPhase: { value: 0 }, uWipe: { value: 0 }, uQ: { value: new THREE.Vector3(0, 1, 0) }, uSoft: { value: 1 } };
  const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize(), P = [[], [], [], []];
  const add = (f, x, y, k, kind, exit) => { const o = new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize(), p = viewPoint.clone().addScaledVector(forward, f).addScaledVector(right, x);
    p.y = y; P[kind].push({ p, o, s: [k, r() * 6.283, (r() < .5 ? -1 : 1) * (r() < .25 ? 2 : 1), exit] }); };
  for (const b of mainBlocks) add(b[0], b[1], b[2], b[3], b[4], 0);
  const place = mainBlocks.map((b) => [b[0], b[1], b[3] * 1.3]);
  const sig = (f, x, k) => place.every((j) => Math.hypot(j[0] - f, j[1] - x) > j[2] + k * 1.2);
  let bump = 0; const mid = Q.low ? 70 : 130;
  for (let i = 0; i < mid && bump < 4000; bump++) { const f = 1.7 + Math.pow(r(), 1.5) * 16, x = (r() * 2 - 1) * (1.6 + f * .85), k = (.035 + .16 * Math.pow(r(), 2.6)) * (1 + f * .045);
    if (!sig(f, x, k)) continue; place.push([f, x, k]); add(f, x, (r() + r() - 1) * .42, k, 1 + Math.floor(r() * 2), r() * .5); i++; }
  const fine = Q.low ? 1500 : 4200;
  for (let i = 0; i < fine; i++) { const f = 1.2 + Math.pow(r(), 1.35) * 26, x = (r() * 2 - 1) * (1.4 + f * .95), k = (.006 + .034 * Math.pow(r(), 3.2)) * (1 + f * .10);
    add(f, x, (r() + r() + r() - 1.5) * .34, k, 3, r() * .65); }
  const geo = [piece(5, 46, [1.16, .84, 1]), piece(9, 32, [1.2, .82, .95]), piece(13, 28, [.9, .9, 1.2]), piece(21, 13, [1.1, .85, 1])];
  geo.forEach((b, i) => {
    const ig = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'aB']) ig.setAttribute(k, b.attributes[k]);
    const A = (n, f) => new THREE.InstancedBufferAttribute(new Float32Array(P[i].flatMap(f)), n); ig.setAttribute('aP', A(3, (q) => q.p.toArray()));
    ig.setAttribute('aO', A(3, (q) => q.o.toArray())); ig.setAttribute('aS', A(4, (q) => q.s)); ig.instanceCount = P[i].length;
    const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS })); m.frustumCulled = false; g.add(m);
  });
  g.visible = false;
  g.update = ({ os, phase, wipe, sun, soft = 1 }) => { g.visible = os > .002; g.hangUp = os; U.uOs.value = os * 1.15; U.uPhase.value = phase;
    U.uWipe.value = wipe; U.uQ.value.copy(sun); U.uSoft.value = soft; };
  return g;
}
