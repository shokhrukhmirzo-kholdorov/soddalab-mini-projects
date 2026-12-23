// The reflection in the lens: a camera at the place of the lens looks into the hall and draws the real scene into a small picture; the glass bends it like a convex mirror.
import * as THREE from 'three';
import { Assemble, KIND, slab, rounded, place } from './geo.js';
import { gearTrain, GOLDEN, BRASS, BRONZE } from './gears.js';

const BREADTH = 1.35;   // tangent of the half angle
export function buildMirror({ scene, mat, Q }) {
  const o = Q.low ? 640 : 1024, rt = new THREE.WebGLRenderTarget(o, o, { type: THREE.HalfFloatType, samples: Q.low ? 2 : 4 });
  const fewer = new THREE.PerspectiveCamera(2 * Math.atan(BREADTH) * 180 / Math.PI, 1, .25, 60); fewer.layers.set(2);
  const u = { tA: { value: rt.texture }, uE: { value: BREADTH }, uK: { value: 1 }, uM: { value: new THREE.Matrix4() } };
  const glass = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: 'varying vec3 n,w,p; void main(){ p=position; n=normalize(mat3(modelMatrix)*normal); vec4 q=modelMatrix*vec4(position,1.); w=q.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: `uniform sampler2D tA; uniform float uE,uK; varying vec3 n,w,p;
      vec3 take(vec3 r){ vec2 q=vec2(-r.x,r.y)/max(r.z,.05)/uE; float k=smoothstep(1.,.86,max(abs(q.x),abs(q.y)))*step(0.,r.z); return min(texture2D(tA,q*.5+.5).rgb,vec3(9.))*k; }
      void main(){ vec3 N=normalize(n), W=normalize(w), M=normalize(vec3(N.xy*.40,N.z)), R=reflect(W,M); float nv=clamp(-dot(N,W),0.,1.), r=length(p.xz)/.272;
        vec3 c=vec3(.006,.005,.006);
        float d=length(p.xz-vec2(-W.x,W.y)*-.10)/.272;                                   // the inner aperture and the rings lie deep
        c+=vec3(.050,.022,.007)*smoothstep(.62,.10,d);
        c+=vec3(.030,.016,.008)*smoothstep(.05,0.,abs(d-.80))+vec3(.016,.008,.004)*smoothstep(.3,0.,abs(d-.6));
        float fr=.42+.58*pow(1.-nv,3.); vec3 a=take(R)*vec3(1.0,1.10,.86);
        vec3 b=take(normalize(reflect(W,normalize(vec3(-N.x*.55,-N.y*.55,N.z)))))*vec3(.44,.28,.15);   // a second reflection from the rear lens, upside down and dim
        c+=(a*fr*2.5+b*.14)*uK; c*=smoothstep(1.02,.93,r)*.92+.08;
        gl_FragColor=vec4(c,1.); }`,
  });

  // the front half of the hall: behind the viewer, seen only in the reflection
  const G = new THREE.Group(), Y = new Assemble(); scene.add(G);
  const P = gearTrain([{ id: 'large', z: 46, x: 1.55, y: -.75, spoke: 5, color: GOLDEN }, { id: 'mid', z: 27, parent: 'large', side: 152, spoke: 5, color: BRASS }, { id: 'small', z: 15, parent: 'mid', side: 236, spoke: 4, color: GOLDEN }, { id: 'over', z: 34, parent: 'large', side: 74, spoke: 6, color: BRONZE }], .13, mat, { zz: 0, d: .3, shadow: false, layer: 2 });
  P.G.position.set(1.25, .0, 9.2); P.G.rotation.y = Math.PI; G.add(P.G);
  for (const [x, w, b] of [[-3.2, .16, 9], [2.7, .16, 9], [0, .12, 9]]) Y.add(slab(rounded(w, b, .02), [], .16, .02), BRONZE, KIND.brass, place(x, 1.5, 10.1));
  for (const y of [-2.6, .9, 3.6]) Y.add(slab(rounded(9, .16, .02), [], .14, .02), BRONZE, KIND.brass, place(0, y, 10.3));
  // arched window with a lattice
  for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) { const x = (i - 2.5) * .74, t = 1.5 + k * .80, limit = 5.2 + Math.sqrt(Math.max(0, 1 - (x / 2.4) ** 2)) * 1.9; if (t < limit) Y.add(new THREE.PlaneGeometry(.64, .70), k > 4 ? 0xffd9a0 : 0xffb765, KIND.lamp, place(2.7 + x, t + .7, 13.4, 0, Math.PI, 0)); }
  Y.add(new THREE.PlaneGeometry(40, 30), 0x2a170d, KIND.leather, place(0, 0, 15.5, 0, Math.PI, 0));
  const o3 = new THREE.Mesh(Y.ready(), mat); o3.layers.set(2); G.add(o3);
  let queue = 0;
  return {
    glass, rt, P, u,
    update(tooth) { P.update(tooth); },
    draw(renderer, spot, fast) {
      if (!fast && queue++ % 3) return;
      fewer.position.copy(spot); fewer.lookAt(spot.x, spot.y, spot.z + 10); fewer.updateMatrixWorld();
      const t = renderer.getRenderTarget(), shadow = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, fewer); renderer.setRenderTarget(t); renderer.shadowMap.needsUpdate = shadow;
    },
  };
}
