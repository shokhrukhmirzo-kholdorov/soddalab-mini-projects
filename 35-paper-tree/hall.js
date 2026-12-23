// Arched hall: two floors of stone arches, lanterns, banners, a glass dome. One light shader, lighting by formula
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../shared/utils.js';
import { TABLE_NOISE, uNoise } from './noise.js';

const N = 14, RD = 17.5, KW = RD * 2 * Math.tan(Math.PI / N), FLOOR = -6.2, Q1 = 4.6, Q2 = 10.4;
// kind: 0 stone, 1 inner wall, 2 lamp, 3 banner, 4 sky glass, 5 leaf, 6 floor, 7 brass
const VS = `attribute float aT; varying vec3 vL; varying vec3 vW; varying vec3 vN; varying float vT; varying vec2 vU;
void main(){ vec4 p=instanceMatrix*vec4(position,1.); vec3 n=mat3(instanceMatrix)*normal; vL=position;
 vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); vT=aT; vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `${TABLE_NOISE}
uniform float uTeal; varying vec3 vL; varying vec3 vW; varying vec3 vN; varying float vT; varying vec2 vU;
void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing&&vT>2.5) N=-N; vec3 c;
 // lanterns: two in the middle of every arch, a warm light on the stone nearby
 vec3 a=vL-vec3(0.,1.6,1.3), b=vL-vec3(0.,7.6,1.3); float warm=3.4/(1.+dot(a,a)*.55)+1.7/(1.+dot(b,b)*.8);
 float top=smoothstep(${FLOOR.toFixed(1)},11.,vW.y); vec3 sky=mix(vec3(.17,.14,.115),vec3(.34,.42,.44),top)*(.55+.45*N.y)+vec3(.95,.74,.50)*max(0.,dot(N,normalize(vec3(-.45,.62,.5))))*.62;
 if(vT<.5){ vec2 g=vec2(vL.x*.9+vL.z,vL.y*1.25); float q=floor(g.y); vec2 k=fract(vec2(g.x+.5*mod(q,2.),g.y)); float ch=smoothstep(.03,.0,min(min(k.x,1.-k.x)*1.1,min(k.y,1.-k.y)));
  float s=fb3(vL*1.7), t=h12(vec2(floor(g.x+.5*mod(q,2.)),q)); vec3 st=mix(vec3(.25,.165,.10),vec3(.56,.40,.26),s*.8+.2*t); st*=1.-.38*ch; c=st*(sky*.80+vec3(1.,.52,.19)*warm*.62); }
 else if(vT<1.5){ float s=fb3(vL*1.1); float f=exp(-abs(vL.x)*.5)*smoothstep(${FLOOR.toFixed(1)},2.,vL.y); c=mix(vec3(.020,.026,.026),vec3(.66,.31,.10),f*.62)*(.5+s)+vec3(.012,.045,.047)*smoothstep(-2.,6.,vL.y); }
 else if(vT<2.5) c=vec3(5.2,2.9,1.05);
 else if(vT<3.5){ float x=abs(vU.x-.5)*2., y=vU.y; float ch=smoothstep(.80,.83,x)*(1.-smoothstep(.90,.93,x)); vec2 p=vec2(x*1.1,(y-.52)*5.); float r=length(p); float z=max(smoothstep(.09,.05,abs(r-.62)),smoothstep(.10,.05,abs(abs(p.x)+abs(p.y)*.55-.95))); z=max(z,smoothstep(.09,.04,abs(p.x-.25*sin(p.y*2.6)))*step(abs(p.y),2.));
  c=mix(vec3(.012,.17,.19),vec3(.80,.52,.20),clamp(z+ch,0.,1.)*.8)*(sky*1.9+vec3(1.,.6,.3)*warm*.35)*(.8+.35*sin(vU.x*19.)); }
 else if(vT<4.5){ vec2 g=abs(fract(vU)-.5); float r=smoothstep(.45,.485,max(g.x,g.y)); vec3 o=mix(vec3(.12,.62,.68),vec3(.95,1.35,1.30),n3(vW*.35)); c=mix(o,vec3(.16,.13,.09),r); }
 else if(vT<5.5){ c=mix(vec3(.012,.045,.018),vec3(.11,.19,.055),n3(vL*5.)*.8+.2*max(N.y,0.))*(sky*2.6+vec3(1.,.6,.3)*warm*.5); }
 else if(vT<6.5){ vec2 g=abs(fract(vW.xz*.32)-.5); c=mix(vec3(.05,.085,.08),vec3(.17,.14,.10),step(.46,max(g.x,g.y)))*(1.+warm*.4); }
 else c=vec3(.62,.38,.14)*(sky*1.6+vec3(1.,.6,.3)*warm*.7);
 c+=vec3(.008,.085,.075)*uTeal*(vT<1.5||vT>2.5?1.:0.)*(.5+c*2.2);
 c*=1.-.42*uTeal; float d=length(vW.xz); c=mix(c,vec3(.12,.10,.075)+vec3(0.,.05,.05)*uTeal,smoothstep(9.,34.,d)*.36); gl_FragColor=vec4(c,1.); }`;

const kind = (g, t) => { const o = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(n)) o.deleteAttribute(n); o.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count).fill(t), 1)); return o; };
const box = (w, h, d, x, y, z, t = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return kind(g, t); };
const lat = (P, x, z, t = 0, n = 20) => { const g = new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(...p)), n); g.translate(x, 0, z); return kind(g, t); };
function pillar(x, z, y0, y1, r) {
  return lat([[r * 1.7, y0], [r * 1.7, y0 + .35], [r * 1.35, y0 + .42], [r * 1.42, y0 + .58], [r * 1.05, y0 + .72], [r, y0 + 1], [r * .9, y1 - 1.05], [r * 1.12, y1 - .98], [r * .95, y1 - .88], [r * 1.05, y1 - .7], [r * 1.65, y1 - .22], [r * 1.75, y1 - .18], [r * 1.75, y1]], x, z);
}
function wall(w, y0, y1, openings, thick, z) {   // arched wall. openings: [x, half width, height where the arch starts]
  const s = new THREE.Shape(); s.moveTo(-w / 2, y0); s.lineTo(w / 2, y0); s.lineTo(w / 2, y1); s.lineTo(-w / 2, y1); s.closePath();
  for (const [x, a, y] of openings) { const p = new THREE.Path(); p.moveTo(x - a, y0 + .001); p.lineTo(x - a, y); p.absarc(x, y, a, Math.PI, 0, true); p.lineTo(x + a, y0 + .001); p.closePath(); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 1, curveSegments: 18 }); g.translate(0, 0, z); return kind(g, 0);
}
const arch = (x, y, a, r, z) => { const g = new THREE.TorusGeometry(a, r, 8, 26, Math.PI); g.translate(x, y, z); return kind(g, 0); };
function lantern(y) { const L = [lat([[0, y + .62], [.05, y + .6], [.3, y + .36], [.34, y + .3], [.28, y + .3]], 0, 1.3, 7, 6), lat([[.26, y + .28], [.31, y - .1], [.2, y - .36], [0, y - .4]], 0, 1.3, 2, 6), lat([[.22, y - .36], [.24, y - .42], [.08, y - .52], [0, y - .62]], 0, 1.3, 7, 6), box(.035, 1.4, .035, 0, y + 1.3, 1.3, 7)]; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; L.push(box(.035, .72, .035, Math.cos(a) * .3, y - .03, 1.3 + Math.sin(a) * .3, 7)); } return L; }
function placeKey(dome) {   // one arch section, its front faces +z
  const w = KW + .05, a = 2.55, L = [];
  L.push(wall(w, FLOOR, Q1, [[0, a, .85]], .9, -.45), arch(0, .85, a + .22, .17, .5), arch(0, .85, a + .5, .09, .5));
  L.push(pillar(-w / 2, .75, FLOOR, .7, .50), pillar(-a - .28, .55, FLOOR, .85, .26), pillar(a + .28, .55, FLOOR, .85, .26), box(1.5, .3, 1.7, -w / 2, .85, .4), lat([[.34, .9], [.30, 2], [.28, Q1 - .3]], -w / 2, .72));
  for (const [h, d, y] of [[.28, 1.5, Q1 - .1], [.16, 1.75, Q1 + .12], [.14, 1.35, Q1 - .38]]) L.push(box(w, h, d, 0, y, .1));
  for (let i = 0; i < 12; i++) L.push(box(.2, .2, .3, (i + .5) / 12 * w - w / 2, Q1 - .27, .85), lat([[.08, Q1 + .2], [.13, Q1 + .35], [.06, Q1 + .55], [.12, Q1 + .8], [.08, Q1 + 1]], (i + .5) / 12 * w - w / 2, .72, 0, 8));
  L.push(box(w, .16, .36, 0, Q1 + 1.08, .72));
  L.push(wall(w, Q1, Q2, [[-1.85, 1.25, 7.6], [1.85, 1.25, 7.6]], .7, -.75), arch(-1.85, 7.6, 1.42, .12, 0), arch(1.85, 7.6, 1.42, .12, 0), pillar(0, .1, Q1, 7.5, .24), pillar(-w / 2, .1, Q1, 7.5, .3));
  for (const [h, d, y] of [[.35, 1.3, Q2], [.2, 1.6, Q2 + .3]]) L.push(box(w, h, d, 0, y, 0));
  { const g = new THREE.PlaneGeometry(w * 1.12, Q2 - FLOOR, 1, 1); g.translate(0, (Q2 + FLOOR) / 2, -3.6); L.push(kind(g, dome ? 1 : 1)); }
  { const g = new THREE.PlaneGeometry(2.4, 4.6, 8, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .1 * Math.sin(p.getX(i) * 4)); g.translate(0, .1, -3.4); if (dome) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 3, u.getY(i) * 6); L.push(kind(g, 4)); } }
  { const g = new THREE.PlaneGeometry(1.25, 5.6, 10, 12), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const v = u.getY(i), x = p.getX(i); p.setZ(i, .07 * Math.sin(x * 7) * (1.2 - v)); if (v < .01) p.setY(i, p.getY(i) - .75 * (1 - Math.abs(x) / .62)); } g.translate(-w / 2, 4.2 - 1.6, 1.62); g.computeVertexNormals(); L.push(kind(g, 3), box(1.6, .07, .07, -w / 2, 5.42, 1.62, 7)); }
  return mergeGeometries([...L, ...lantern(1.75), ...(dome ? [] : lantern(7.7))]);
}
function leaves() {   // bushes in front of the arches and hanging greenery
  const r = mulberry32(8), P = [], n = 5200, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), wave = [];
  for (let k = 0; k < 24; k++) { const f = k / 24 * 6.283 + (r() - .5) * .12, d = 13.6 + r() * 1.6; wave.push([Math.sin(f) * d, k % 3 === 0 ? -1.2 : -3.6 + r() * 1.2, -Math.cos(f) * d, 1.25 + r() * .7, k % 3 === 0 ? 2.3 : 1.9]); }
  for (let i = 0; i < n; i++) { const [x, y, z, s, h] = wave[i % wave.length]; do a.set(r() - .5, r() - .5, r() - .5); while (a.length() > .5); a.multiplyScalar(2 * (.55 + .45 * r())); const p = [x + a.x * s, y + a.y * h, z + a.z * s]; b.set(r() - .5, r() - .2, r() - .5).normalize().multiplyScalar(.34); c.set(r() - .5, r() - .5, r() - .5).cross(b).normalize().multiplyScalar(.11); P.push(p[0] - c.x, p[1] - c.y, p[2] - c.z, p[0] + c.x, p[1] + c.y, p[2] + c.z, p[0] + b.x, p[1] + b.y, p[2] + b.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return kind(g, 5);
}
export function buildHall() {
  const G = new THREE.Group(), U = { uTeal: { value: 0 }, uNoise }, m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide }), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), single = new THREE.Vector3(1, 1, 1);
  const place = (i) => { const a = i / N * Math.PI * 2; q.setFromAxisAngle(Y, -a); return M.compose(new THREE.Vector3(Math.sin(a) * RD, 0, -Math.cos(a) * RD), q, single); };
  const A = new THREE.InstancedMesh(placeKey(false), m, N - 1), B = new THREE.InstancedMesh(placeKey(true), m, 1); for (let i = 1; i < N; i++) A.setMatrixAt(i - 1, place(i)); B.setMatrixAt(0, place(0));
  const d = new THREE.SphereGeometry(RD + .6, 56, 14, 0, Math.PI * 2, 0, Math.PI * .5), u = d.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 28, u.getY(i) * 14); d.scale(1, .55, 1); d.translate(0, Q2 + .3, 0);
  const floor = new THREE.CircleGeometry(RD + 4, 48); floor.rotateX(-Math.PI / 2); floor.translate(0, FLOOR, 0);
  // all three are InstancedMesh: one shader program is enough
  const C = new THREE.InstancedMesh(mergeGeometries([kind(d, 4), kind(floor, 6), leaves()]), m, 1); C.setMatrixAt(0, new THREE.Matrix4()); G.add(A, B, C); for (const o of G.children) o.frustumCulled = false; G.userData.u = U; return G;
}
