// Molten metal flowing from the sun: two streams around the edge of the watch, and sparks (in the scale of the case)
import * as THREE from 'three';
import { mulberry32, swap } from '../shared/utils.js';
import { SH, shU } from './noise.js';

const V = THREE.Vector3;
const ringPoint = (a, r, z) => [Math.sin(a) * r, Math.cos(a) * r, z];
const PATH = [
  { r: .165, p: (S) => [S, [S[0] + .45, S[1] - .28, S[2]], [-.62, 1.66, .36], ...[.05, .55, 1.05, 1.55, 2.1, 2.6, 3.1, 3.6].map((a) => ringPoint(a, 1.245, .10 + .05 * Math.sin(a * 2))), [-1.15, -.98, .34], [-1.95, -1.02, .55], [-2.35, -1.55, .5], [-1.75, -2.0, .35], [-1.1, -2.35, .2]] },
  { r: .135, p: (S) => [[S[0] + .2, S[1] - .1, S[2]], [-.35, 1.82, .25], [.65, 1.78, -.1], [1.65, 1.42, -.45], [2.22, .55, -.55], [2.05, -.42, -.35], [1.35, -1.02, .10], [.55, -1.24, .34], [-.35, -1.27, .36], [-1.05, -1.18, .42], [-1.6, -1.42, .5], [-1.95, -1.95, .4], [-1.45, -2.5, .2]] },
];

export function buildStream(Q) {
  const G = new THREE.Group(), n = Q.low ? 220 : 380, k = 14, u = { uT: { value: 0 }, uA: { value: 0 }, uB: { value: 0 }, uColor: { value: new THREE.Color() }, uPx: { value: 800 }, ...shU };
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: .10, clearcoat: 1, clearcoatRoughness: .05 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', `#include <common>\nattribute float aR; varying vec2 vQ; varying float vYo; uniform float uT,uA,uB;${SH}`);
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', `vQ=uv; float s=uv.x, thick=smoothstep(uB,uB-.055,s)*smoothstep(uA-.001,uA+.05,s); vYo=thick;
      float w=n3(vec3(s*16.-uT*1.6,uv.y*2.,1.)); vec3 transformed=position+normal*aR*(.42+.95*w)*sqrt(max(thick,0.));`);
    sh.fragmentShader = swap(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec2 vQ; varying float vYo; uniform float uT; uniform vec3 uColor;${SH}`);
    sh.fragmentShader = swap(sh.fragmentShader, '#include <color_fragment>', `if(vYo<.002) discard; float turn=vQ.y*6.28318+vQ.x*26.; vec3 q=vec3(vQ.x*30.-uT*1.5,cos(turn)*1.3,sin(turn)*1.3); float a=fb3(q*vec3(.55,1.5,1.5)), b=fb3(q*vec3(1.1,2.8,2.8)+4.);
      diffuseColor.rgb=uColor; float path=smoothstep(.52,.76,a*.6+b*.45);`);
    sh.fragmentShader = swap(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(uColor*vec3(1.,.55,.30)*.42+mix(uColor,vec3(1.,.62,.22),.6)*path*3.1)*(.6+.5*b);');
  };
  mat.customProgramCacheKey = () => 'stream';
  const sparks = [], paths = PATH.map((o) => {
    const curve = new THREE.CatmullRomCurve3(o.p([-1.62, 2.02, .35]).map((a) => new V(...a)), false, 'centripetal'), P = [], N = [], U = [], R = [], I = [], fr = curve.computeFrenetFrames(n, false), c = new V(), d = new V();
    for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, c); const rr = o.r * (.75 + .35 * Math.sin(i / n * 9 + 1)); for (let j = 0; j <= k; j++) { const a = j / k * Math.PI * 2; d.copy(fr.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)); P.push(c.x, c.y, c.z); N.push(d.x, d.y, d.z); U.push(i / n, j / k); R.push(rr); if (i < n && j < k) { const x = i * (k + 1) + j; I.push(x, x + 1, x + k + 1, x + k + 1, x + 1, x + k + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 1)); g.setIndex(I);
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; G.add(m); sparks.push(curve); return m;
  });
  // sparks along the stream
  const count = Q.amount(1500), r = mulberry32(9), pp = new Float32Array(count * 3), aa = new Float32Array(count * 4), c = new V(); for (let i = 0; i < count; i++) { const s = r(); sparks[i % 2].getPointAt(s, c); pp.set([c.x, c.y, c.z], i * 3); aa.set([s, r(), r(), r()], i * 4); }
  const ug = new THREE.BufferGeometry(); ug.setAttribute('position', new THREE.BufferAttribute(pp, 3)); ug.setAttribute('a', new THREE.BufferAttribute(aa, 4));
  const um = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 a; uniform float uT,uA,uB,uPx; uniform vec3 uColor; varying vec3 vC; void main(){ float um=fract(a.y+uT*(.22+.2*a.z)), o=um*(.12+.55*a.w*a.w); float x=a.z*40., y=a.y*77.; vec3 p=position+vec3(sin(x)*cos(y),sin(y),cos(x)*cos(y))*(.05+o)+vec3(0.,-.18*um*um,0.);
    float view=smoothstep(uB,uB-.03,a.x)*smoothstep(uA-.10,uA+.02,a.x)*smoothstep(0.,.1,um)*(1.-um); vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float s=(.012+.032*a.w*a.w*a.w)*uPx/-v.z; gl_PointSize=clamp(s,1.2,26.); vC=mix(uColor,vec3(1.,.5,.14),.6)*view*3.2; }`,
  fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*exp(-d*d*4.)*(1.-smoothstep(.8,1.,d)),1.); }' });
  const us = new THREE.Points(ug, um); us.frustumCulled = false; G.add(us);
  return { group: G, u, paths };
}
