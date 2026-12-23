// The shape of the silk: ruffles, folding (into four layers) and the pages of the book. The same math runs in JS and in GLSL.
import * as THREE from 'three';
import { PLACES, innerX } from './geo.js';
import { ease } from '../shared/utils.js';

// when the models grow, the embroidery under them sinks into the cloth (no thread crosses the lake or the courtyards)
const UNDER = PLACES.map((j) => j.id === 'charvak' ? [j.x + .32, j.z - .78, 2.34, 1.82] : [j.x, j.z, ...({ khiva: [1.48, 1.4], bukhara: [.45, .45], samarkand: [.55, .5], aydarkul: [.44, .36], ustyurt: [.6, .46] })[j.id]]);
export const BU = {
  uGrow: { value: new Float32Array(PLACES.length) },
  uFlaps: { value: new THREE.Vector4() },          // folding angles: front, back, left, right
  uBook: { value: new THREE.Vector4() },          // edge fold angle, page shape, V angle, lift
  uRuffle: { value: new THREE.Vector4() },          // ruffle strength, phase, book ornament, unused
  uNeedle: { value: new THREE.Vector4(0, 0, 0, 0) }, // slight lift under the needle: x, z, strength
};
// the cloth is flat under a model: center and half axes (inverse values)
const FLAT = PLACES.map((j) => (j.id === 'charvak' ? [j.x + .32, j.z - .75, 1 / 2.6, 1 / 2.1] : [j.x, j.z, 1 / (j.id === 'khiva' ? 1.8 : .78), 1 / (j.id === 'khiva' ? 1.8 : .78)]));
const CH = { x: 2.2, z: 1.47, r: [.2, .42, .09, .05], tx: 6.0, tz: 3.86 };

export const GLSL = `
uniform vec4 uFlaps,uBook,uRuffle,uNeedle; uniform float uGrow[${PLACES.length}];
vec3 egX(vec3 p,float a,float R,float th,float soft){ float s=p.x-a; if(s<=0.||th<=.0005) return p;
  float Re=R+soft*sin(min(th,3.14159)), L=Re*th, f=min(s,L)/Re, r=Re-p.y, e=max(s-L,0.);
  return vec3(a+r*sin(f)+e*cos(f), Re-r*cos(f)+e*sin(f), p.z); }
float ruffle(vec2 q){ float a=max(sin(q.x*.9-q.y*1.5+.8*sin(q.x*.6+q.y*.4)+uRuffle.y),0.), b=max(sin(q.x*1.7+q.y*.8+2.+.6*sin(q.y*1.3)-uRuffle.y),0.), c=max(sin(q.x*2.5-q.y*2.1+1.4*sin(q.y*.9)+uRuffle.y*1.5),0.);
  float m=1.; ${FLAT.map(([x, z, k, l]) => `m*=smoothstep(.86,1.5,length((q-vec2(${x.toFixed(4)},${z.toFixed(4)}))*vec2(${k.toFixed(4)},${l.toFixed(4)})));`).join(' ')}
  return (.5*a*a+.24*b*b+.13*c*c)*m*uRuffle.x + .05*m*uNeedle.z*exp(-(pow(q.x-uNeedle.x,2.)+pow(q.y-uNeedle.y,2.))*9.); }
float innerEdge(float x){ return 3.22-.5*pow(max(0.,1.-abs(x)/1.9),1.55)+.16*pow(max(0.,1.-abs(abs(x)-5.3)/1.1),1.55); }
float page(float x){ x=abs(x); return .52*(1.-exp(-x/.42))-.0045*x*x; }
vec3 fold(vec3 p){
  // in the book the border threads sink into the cloth and the threads of the page ornament come up
  if(p.y<-.1) p.y+=.2*uRuffle.z;
  else if(p.y>.0001&&p.y<.2&&max(abs(p.x)-${(innerX - .12).toFixed(3)},abs(p.z)-innerEdge(p.x)+.12)>0.&&abs(p.x)<5.96&&abs(p.z)<3.87) p.y-=.2*uRuffle.z;
  if(p.y>.0001&&p.y<.2){ ${UNDER.map(([x, z, a, b], i) => `if(length((p.xz-vec2(${x.toFixed(3)},${z.toFixed(3)}))/vec2(${a.toFixed(2)},${b.toFixed(2)}))<1.) p.y-=.13*uGrow[${i}];`).join(' ')} }
  p.y+=ruffle(p.xz);
  if(uFlaps.w>0.) p=egX(p,${CH.x.toFixed(3)},${CH.r[3].toFixed(3)},uFlaps.w,.8);
  if(uFlaps.z>0.){ p.x=-p.x; p=egX(p,${CH.x.toFixed(3)},${CH.r[2].toFixed(3)},uFlaps.z,.8); p.x=-p.x; }
  if(uFlaps.y>0.){ p=vec3(-p.z,p.y,p.x); p=egX(p,${CH.z.toFixed(3)},${CH.r[0].toFixed(3)},uFlaps.y,.6); p=vec3(p.z,p.y,-p.x); }
  if(uFlaps.x>0.){ p=vec3(p.z,p.y,-p.x); p=egX(p,${CH.z.toFixed(3)},${CH.r[1].toFixed(3)},uFlaps.x,.6); p=vec3(-p.z,p.y,p.x); }
  if(uBook.x>0.){ float g=p.x<0.?-1.:1.; vec3 q=egX(vec3(p.x*g,-p.y,p.z),${CH.tx.toFixed(3)},.035,uBook.x,.0); p=vec3(q.x*g,-q.y,q.z);
    g=p.z<0.?-1.:1.; q=egX(vec3(p.z*g,-p.y,p.x),${CH.tz.toFixed(3)},.055,uBook.x,.0); p=vec3(q.z,-q.y,q.x*g); }
  if(uBook.z>0.){ float g=p.x<0.?-1.:1.; vec3 q=egX(vec3(p.x*g,p.y,p.z),.0,.25,uBook.z,.0); p=vec3(q.x*g,q.y,q.z); }
  p.y+=page(p.x)*uBook.y+uBook.w; return p; }
`;

function egX(p, a, R, th, soft) {
  const s = p[0] - a; if (s <= 0 || th <= .0005) return p;
  const Re = R + soft * Math.sin(Math.min(th, 3.14159)), L = Re * th, f = Math.min(s, L) / Re, r = Re - p[1], e = Math.max(s - L, 0);
  return [a + r * Math.sin(f) + e * Math.cos(f), Re - r * Math.cos(f) + e * Math.sin(f), p[2]];
}
export function ruffle(x, z) {
  const B = BU.uRuffle.value, I = BU.uNeedle.value, a = Math.max(Math.sin(x * .9 - z * 1.5 + .8 * Math.sin(x * .6 + z * .4) + B.y), 0), b = Math.max(Math.sin(x * 1.7 + z * .8 + 2 + .6 * Math.sin(z * 1.3) - B.y), 0), c = Math.max(Math.sin(x * 2.5 - z * 2.1 + 1.4 * Math.sin(z * .9) + B.y * 1.5), 0);
  let m = 1; for (const [jx, jz, k, l] of FLAT) m *= ease(.86, 1.5, Math.hypot((x - jx) * k, (z - jz) * l));
  return (.5 * a * a + .24 * b * b + .13 * c * c) * m * B.x + .05 * m * I.z * Math.exp(-((x - I.x) ** 2 + (z - I.y) ** 2) * 9);
}
const page = (x) => { x = Math.abs(x); return .52 * (1 - Math.exp(-x / .42)) - .0045 * x * x; };
export function fold(x, y, z, out) {
  const T = BU.uFlaps.value, Q = BU.uBook.value; let p = [x, y + ruffle(x, z), z], q, g;
  if (T.w > 0) p = egX(p, CH.x, CH.r[3], T.w, .8);
  if (T.z > 0) { p[0] = -p[0]; p = egX(p, CH.x, CH.r[2], T.z, .8); p[0] = -p[0]; }
  if (T.y > 0) { p = egX([-p[2], p[1], p[0]], CH.z, CH.r[0], T.y, .6); p = [p[2], p[1], -p[0]]; }
  if (T.x > 0) { p = egX([p[2], p[1], -p[0]], CH.z, CH.r[1], T.x, .6); p = [-p[2], p[1], p[0]]; }
  if (Q.x > 0) {
    g = p[0] < 0 ? -1 : 1; q = egX([p[0] * g, -p[1], p[2]], CH.tx, .035, Q.x, 0); p = [q[0] * g, -q[1], q[2]];
    g = p[2] < 0 ? -1 : 1; q = egX([p[2] * g, -p[1], p[0]], CH.tz, .055, Q.x, 0); p = [q[2], -q[1], q[0] * g];
  }
  if (Q.z > 0) { g = p[0] < 0 ? -1 : 1; q = egX([p[0] * g, p[1], p[2]], 0, .25, Q.z, 0); p = [q[0] * g, q[1], q[2]]; }
  return out.set(p[0], p[1] + page(p[0]) * Q.y + Q.w, p[2]);
}
// place and direction at the point (x,z): the models stay fixed to the cloth
const o = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), M = new THREE.Matrix4();
export function placeOnCloth(x, z, g) {
  fold(x, 0, z, o); fold(x + .05, 0, z, a).sub(o).normalize(); fold(x, 0, z + .05, b).sub(o).normalize(); c.crossVectors(b, a).normalize(); b.crossVectors(a, c).normalize();
  g.position.copy(o); g.quaternion.setFromRotationMatrix(M.makeBasis(a, c, b));
}

// unroll: 0 folded, 1 unrolled; book: 0 map, 1 book
export function shapeCloth(unroll, bookK, ruffleStrength, phase) {
  const PI = Math.PI, T = BU.uFlaps.value, Q = BU.uBook.value;
  T.set(PI * (1 - ease(.0, .4, unroll)), PI * (1 - ease(.22, .58, unroll)), PI * (1 - ease(.42, .8, unroll)), PI * (1 - ease(.6, 1, unroll)));
  const lift = ease(0, .32, bookK) * (1 - ease(.68, 1, bookK));
  Q.set(PI * ease(.14, .52, bookK), ease(.55, .95, bookK), .42 * ease(.05, .4, bookK) * (1 - ease(.55, .97, bookK)), .035 + .275 * ease(.5, 1, bookK) + 1.05 * lift);
  // the ruffles grow only after the right wing has lifted: otherwise the lower layer pokes through the closed wing
  BU.uRuffle.value.set(ease(.66, 1, unroll) * (1 - .72 * ease(.2, .9, bookK)) * ruffleStrength, phase, ease(.42, .9, bookK), 0);
}

// the material and its shadow follow the cloth
const inside = (s, old) => s.replace(old, () => `vec3 bkP=fold(position);\n${old}\ntransformed=bkP;`);
export function followCloth(mat) {
  const before = mat.onBeforeCompile, name = mat.customProgramCacheKey?.() || '';
  mat.onBeforeCompile = (sh, r) => {
    before?.call(mat, sh, r); Object.assign(sh.uniforms, BU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', () => '#include <common>\n' + GLSL)
      .replace('#include <beginnormal_vertex>', () => `vec3 bkO=fold(position), bkX=normalize(fold(position+vec3(.02,0.,0.))-bkO), bkZ=normalize(fold(position+vec3(0.,0.,.02))-bkO), bkY=normalize(cross(bkZ,bkX));
        vec3 objectNormal=normalize(bkX*normal.x+bkY*normal.y+bkZ*normal.z);`)
      .replace('#include <begin_vertex>', () => 'vec3 transformed=bkO;');
  };
  mat.customProgramCacheKey = () => 'silk-' + name; return mat;
}
export function shadowOf(m) {
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  d.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, BU); sh.vertexShader = inside(sh.vertexShader.replace('#include <common>', () => '#include <common>\n' + GLSL), '#include <begin_vertex>'); };
  d.customProgramCacheKey = () => 'silk-shadow'; m.customDepthMaterial = d; m.frustumCulled = false; return m;
}
