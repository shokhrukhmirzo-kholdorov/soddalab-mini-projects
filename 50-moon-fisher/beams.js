// A ribbon of golden light that curls down from the star over the clouds, and the rays behind the star
import * as THREE from 'three';
import { mulberry32, NOISE } from './utils.js';

const V3 = THREE.Vector3;
// path around the center of the star: out from behind to the right, across the front from below to the left, ending in a fading curl
const path = new THREE.CatmullRomCurve3([[1.05, .75, -.5], [1.42, .1, -.25], [1.5, -.65, .25], [1.1, -1.3, .8], [.25, -1.66, 1.2], [-.75, -1.68, 1.2], [-1.65, -1.38, .85], [-2.12, -.92, .4], [-2.02, -.56, .1], [-1.66, -.58, 0], [-1.62, -.86, .1]].map((p) => new V3(...p)));
export const beamPoint = (u, o) => path.getPointAt(u, o);

export function buildBeam(uS) {
  const N = 170, STRANDS = [[0, .26, .09, 0], [.012, .030, 1.5, 0], [.09, .017, 1.1, 1.1], [.13, .014, .95, 2.6], [.17, .012, .8, 4.0], [.24, .009, .6, 5.3], [.1, .010, .7, 5.9]], rnd = mulberry32(8);
  const p = [], t = [], h = [], idx = [], a = new V3(), T = new V3(), B = new V3(), C = new V3(), UP = new V3(0, 1, 0);
  STRANDS.forEach(([r, width, power, f], n) => {
    const b0 = p.length / 3, f2 = rnd() * 6.28, shift = n * .012;
    for (let i = 0; i <= N; i++) {
      const u = i / N; path.getPointAt(u, a); path.getTangentAt(u, T); B.crossVectors(T, UP).normalize(); C.crossVectors(B, T);
      const w = f + u * 13, R = r * .8 * (.12 + 1.1 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + .25 * Math.sin(u * 17 + f2)); a.addScaledVector(B, Math.cos(w) * R).addScaledVector(C, Math.sin(w) * R * .8);
      for (const y of [-1, 1]) { p.push(a.x, a.y, a.z); t.push(T.x, T.y, T.z); h.push(u + shift, y, width, power); }
      if (i < N) { const k = b0 + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('side', new THREE.Float32BufferAttribute(t, 3)); g.setAttribute('h', new THREE.Float32BufferAttribute(h, 4)); g.setIndex(idx);
  const u = { uA: { value: 0 }, uK: { value: 0 }, uS };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: `attribute vec3 side; attribute vec4 h; varying vec4 vH; uniform vec3 uS; void main(){ vH=h; vec4 mv=viewMatrix*vec4(position+uS,1.); vec3 T=mat3(viewMatrix)*side; vec2 s=normalize(vec2(-T.y,T.x)+1e-5); float e=h.z*(.25+.9*sin(3.14159*clamp(h.x,0.,1.))); mv.xy+=s*h.y*e; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec4 vH; uniform float uA,uK; void main(){ float u=vH.x, c=1.-abs(vH.y); float k=c*c*(3.-2.*c); float reached=smoothstep(u-.02,u+.1,uK*1.12); float fade=smoothstep(0.,.05,u)*pow(max(0.,1.-u),.8);
      float flow=pow(.5+.5*sin(u*22.-uA*12.+vH.z*300.),3.); vec3 r=mix(vec3(1.,.42,.06),vec3(1.,.66,.2),c*c*.7+.3*flow); gl_FragColor=vec4(r*k*vH.w*fade*reached*smoothstep(.02,.4,uK)*(.75+1.3*flow),1.); }` }));
  m.frustumCulled = false; m.renderOrder = 5; m.u = u; return m;
}

// thin rays that spread from behind the star
export function buildRays(width) {
  const u = { uA: { value: 0 }, uK: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying vec2 p; void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: NOISE + `varying vec2 p; uniform float uA,uK; void main(){ float r=length(p); vec2 d=p/max(r,1e-3); float n=n3(vec3(d*5.,1.+.6*sin(uA*2.)))*.6+n3(vec3(d*13.,4.+.6*cos(uA*3.)))*.4; float y=pow(smoothstep(.42,.85,n),1.4)*exp(-r*4.2)*2.2+exp(-r*r*26.)*1.6; gl_FragColor=vec4(vec3(1.,.55,.16)*y*uK*.34*smoothstep(1.,.5,r),1.); }` }));
  m.renderOrder = 2; m.u = u; return m;
}
