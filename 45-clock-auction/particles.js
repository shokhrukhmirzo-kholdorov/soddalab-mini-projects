// Dust in the air (tied to auction time: when time stops, it hangs still as well) and trails of sparks when a bid is confirmed
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';

const DUST = `attribute vec3 aR; uniform float uE,uPx; varying vec3 c;
void main(){ vec3 p=position+vec3(sin(uE*.21*aR.x+aR.y*6.3),sin(uE*.17+aR.z*6.3)*.8,sin(uE*.13*aR.z+aR.x*6.3))*.32; c=vec3(1.,.66,.34)*(.35+.4*sin(uE*.6*aR.y+aR.x*9.));
 vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=clamp(.020*(.5+aR.z)*uPx/-q.z,1.,14.); }`;
// every spark is a short trail: head and tail on one path, the tail a little behind
const SPARK = `attribute vec3 aR; attribute vec4 aV; uniform float uY; varying vec3 c;
void main(){ float y=uY-aR.x*.40, b=.35+.65*aR.y, z=max(0.,y-aV.w*(.045+.05*aR.z)); vec3 p=position+aV.xyz*z*(1.-.25*z)+vec3(0.,-2.4*z*z,0.);
 float k=step(0.,y)*smoothstep(b,b*.4,y)*(1.-aV.w); c=mix(vec3(3.2,.75,.08),vec3(4.2,2.3,.7),smoothstep(b*.6,0.,y))*k; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); if(y<0.||y>b) gl_Position=vec4(2.,2.,2.,1.); }`;
export function buildParticle(Q) {
  const T = mulberry32(12), n = Q.amount(420), m = 260, u = { uE: { value: 0 }, uY: { value: -1 }, uPx: { value: 1000 } }, G = new THREE.Group();
  const assemble = (Kind, vs, fs, l) => {
    const g = new THREE.BufferGeometry(); for (const [k, q, e] of l) g.setAttribute(k, new THREE.Float32BufferAttribute(q, e));
    const o = new Kind(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: vs, fragmentShader: `varying vec3 c; void main(){ ${fs} }` }));
    o.frustumCulled = false; o.renderOrder = 6; G.add(o);
  };
  const p = [], r = []; for (let i = 0; i < n; i++) { p.push((T() - .5) * 8, -1.4 + T() * 5, -5 + T() * 7.5); r.push(.4 + T(), T(), T()); }
  assemble(THREE.Points, DUST, 'float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c*smoothstep(1.,.1,r),1.);', [['position', p, 3], ['aR', r, 3]]);
  const a = [], b = [], v = [];   // the sparks fly from the two places behind the platform where the wheels mesh
  for (let i = 0; i < m; i++) {
    const s = i % 2 ? 1 : -1, x = s * (1.55 + T() * .1), y = -.05 + T() * .1, R = [T(), T(), T()], q = Math.pow(T(), 1.6) * 3.2 + .5, f = -.35 + T() * 1.5, V = [s * Math.cos(f) * q, Math.sin(f) * q + .4, .2 + T() * 1.3];
    for (const d of [0, 1]) { a.push(x, y, -1.95); b.push(...R); v.push(...V, d); }
  }
  assemble(THREE.LineSegments, SPARK, 'gl_FragColor=vec4(c,1.);', [['position', a, 3], ['aR', b, 3], ['aV', v, 4]]);
  return { o: G, u };
}
