// Magnifier: telescopic rings that come out of the chest, a rim in segments, a handle. Its glass really enlarges the scene with a second camera
import * as THREE from 'three';
import { whiteColor, Assemble, uber, T, B, rotary, cylinder, box, ring, capsule } from './materials.js';
import { ease, lerp } from './place.js';
const V = THREE.Vector3,
  PI = Math.PI;
export const OPEN_BUTTON = 0.45,
  JOINT = 6;

export function buildMagnifier(scene, Q) {
  const G = new THREE.Group(),
    M = uber(),
    y = new Assemble(),
    X = T(0, 0, 0, PI / 2);
  y.add(
    rotary(
      [
        [OPEN_BUTTON + 0.004, -0.045],
        [OPEN_BUTTON + 0.045, -0.058],
        [OPEN_BUTTON + 0.085, -0.046],
        [OPEN_BUTTON + 0.094, 0],
        [OPEN_BUTTON + 0.085, 0.046],
        [OPEN_BUTTON + 0.045, 0.058],
        [OPEN_BUTTON + 0.004, 0.045],
        [OPEN_BUTTON + 0.004, -0.045],
      ],
      96,
      0.01,
    ),
    B.bronze,
    X,
  );
  for (const z of [-0.05, 0.05]) y.add(ring(OPEN_BUTTON + 0.02, 0.0125, 10, 96), { ...B.ray, e: 2.2 }, T(0, 0, z));
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5 + 0.16;
    y.add(ring(OPEN_BUTTON + 0.052, 0.05, 8, 18, 0.4), { ...B.white, color: 0xb7a386, r: 0.5 }, T(0, 0, 0, 0, 0, a, [1, 1, 1.12]));
    y.add(box(0.1, 0.035, 0.125, 0.008), { ...B.bronze, color: 0x4a3420 }, T(Math.cos(a - 0.1) * (OPEN_BUTTON + 0.05), Math.sin(a - 0.1) * (OPEN_BUTTON + 0.05), 0, 0, 0, a - 0.1));
    y.add(box(0.012, 0.05, 0.012, 0.003, 1), { ...B.ray, e: 2 }, T(Math.cos(a + 0.2) * (OPEN_BUTTON + 0.103), Math.sin(a + 0.2) * (OPEN_BUTTON + 0.103), 0, 0, 0, a + 0.2));
  }
  // the handle points down
  y.add(box(0.1, 0.07, 0.1, 0.016), B.bronze, T(0, -OPEN_BUTTON - 0.1, 0));
  y.add(cylinder(0.03, 0.09, 18), B.ash, T(0, -OPEN_BUTTON - 0.16, 0));
  y.add(
    rotary(
      [
        [0, -0.3],
        [0.04, -0.3],
        [0.05, -0.26],
        [0.04, -0.18],
        [0.047, -0.1],
        [0.04, -0.02],
        [0.034, 0],
        [0, 0],
      ],
      24,
      0.008,
    ),
    B.black,
    T(0, -OPEN_BUTTON - 0.18, 0),
  );
  y.add(
    rotary(
      [
        [0, -0.02],
        [0.052, -0.02],
        [0.052, 0.02],
        [0, 0.02],
      ],
      24,
      0.006,
    ),
    B.gold,
    T(0, -OPEN_BUTTON - 0.485, 0),
  );
  const rim = y.mesh(M);
  G.add(rim);
  const o = Q.low ? 512 : 900,
    rt = new THREE.WebGLRenderTarget(o, o, { type: THREE.HalfFloatType, samples: Q.low ? 0 : 4 }),
    fewer = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const u = { tX: { value: rt.texture }, uX: { value: 0 }, uY: { value: 0 }, uJ: { value: 0 } };
  const pane = new THREE.Mesh(
    new THREE.CircleGeometry(OPEN_BUTTON + 0.008, 72),
    new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.DoubleSide,
      vertexShader:
        'varying vec2 vU; varying vec3 vW,vN2; void main(){ vU=position.xy/.45; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz-cameraPosition; vN2=mat3(modelMatrix)*vec3(0.,0.,1.); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform sampler2D tX; uniform float uX,uY,uJ; varying vec2 vU; varying vec3 vW,vN2;
     void main(){ float r=dot(vU,vU); bool or=dot(vW,vN2)<0.; vec2 q=vU*(.80+.17*r*r); q.x*=or?1.:-1.; vec3 c=vec3(0.); float b=uX*.05;
      if(b<.002){ vec2 k=vU*r*.012; c=vec3(texture2D(tX,q*.5+.5+k).r,texture2D(tX,q*.5+.5).g,texture2D(tX,q*.5+.5-k).b); } else { for(int i=0;i<16;i++){ float a=float(i)*2.4, d=sqrt((float(i)+.5)/16.)*b; c+=texture2D(tX,q*.5+.5+vec2(cos(a),sin(a))*d).rgb; } c/=16.; }
      c*=1.-.35*smoothstep(.72,1.,r); float ch=smoothstep(.80,1.02,r); c+=vec3(1.,.55,.16)*ch*ch*.55*uJ;
      vec2 e=vU-vec2(-.30,.42); float yo=smoothstep(.055,.0,abs(length(vU)-.80))*smoothstep(.55,.95,dot(normalize(vU),normalize(vec2(-.62,.78)))); c+=vec3(.9,.93,1.)*yo*.34; yo=smoothstep(.05,0.,abs(dot(vU,normalize(vec2(.8,-.6)))+.18+uY*.5))*(1.-r); c+=vec3(1.,.95,.88)*yo*.10;
      gl_FragColor=vec4(c,1.); }`,
    }),
  );
  G.add(pane);
  scene.add(G);
  const h = new Assemble();
  h.add(
    rotary(
      [
        [0.06, -0.034],
        [0.088, -0.034],
        [0.098, -0.02],
        [0.098, 0.02],
        [0.088, 0.034],
        [0.06, 0.034],
        [0.06, -0.034],
      ],
      40,
      0.006,
    ),
    B.bronze,
  );
  h.add(ring(0.08, 0.017, 10, 40), { ...B.ray, e: 2.4 }, T(0, 0.04, 0, PI / 2));
  h.add(cylinder(0.062, 0.1, 28), B.black);
  for (let i = 0; i < 6; i++) h.add(box(0.014, 0.05, 0.03, 0.004, 1), B.gold, T(Math.cos(i * 1.047) * 0.099, 0, Math.sin(i * 1.047) * 0.099, 0, -i * 1.047, 0));
  const hm = new THREE.InstancedMesh(h.geo(), M, JOINT);
  hm.frustumCulled = false;
  hm.castShadow = hm.receiveShadow = true;
  whiteColor(hm);
  scene.add(hm);
  // cone of light
  const ray = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, OPEN_BUTTON * 0.96, 3.4, 40, 1, true).translate(0, 1.7, 0).rotateX(PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { uK: { value: 0 }, uF: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:
        'uniform float uK,uF; varying vec3 vP; void main(){ float a=atan(vP.y,vP.x), s=.5+.5*sin(a*9.+uF*6.2832)*sin(a*5.-uF*6.2832*2.+1.); float f=1.-vP.z/3.4; gl_FragColor=vec4(vec3(1.,.66,.26)*uK*f*f*(.05+.30*s*s*s),1.); }',
    }),
  );
  ray.renderOrder = 4;
  G.add(ray);
  const A = new V(),
    C = new V(),
    D = new V(),
    a = new V(),
    b = new V(),
    q = new THREE.Quaternion(),
    Y = new V(0, 1, 0),
    m = new THREE.Matrix4(),
    single = new V(),
    Z0 = new V(0, 0, 1);
  return {
    G,
    rt,
    fewer,
    u,
    pane,
    // the robot; how far it is open 0..1; center of the magnifier in the robot's own space; tilt
    put(rob, k, L, most, slanted, clock) {
      G.visible = hm.visible = k > 0.002;
      if (!G.visible) return;
      const s = lerp(0.1, 1, ease(0.12, 0.85, k)),
        z = 1 - (1 - k) ** 2;
      rob.bodyWorld(0, 0.02, 0.27, A);
      a.set(lerp(0, L.x, ease(0.15, 1, k)), lerp(0.66, L.y, ease(0.1, 1, k)), lerp(0.3, L.z, z));
      rob.world(a.x, a.y, a.z, G.position);
      G.quaternion.copy(rob.G.quaternion).multiply(q.setFromEuler(new THREE.Euler(most * k, slanted * k, (1 - k) * 2.6, 'YXZ')));
      G.scale.setScalar(s);
      G.updateMatrix();
      G.updateMatrixWorld();
      // telescope: a curve from the chest to the lower edge of the rim
      C.set(-0.62, -0.79, 0)
        .normalize()
        .multiplyScalar(OPEN_BUTTON + 0.06)
        .applyAxisAngle(Z0, -(1 - k) * 2.6)
        .applyMatrix4(G.matrix);
      D.set(0, 0, 1)
        .transformDirection(rob.G.matrix)
        .multiplyScalar(A.distanceTo(C) * 0.62)
        .add(A);
      for (let i = 0; i < JOINT; i++) {
        const t = (i + 0.35) / JOINT,
          e = 1 - t;
        a.set(0, 0, 0)
          .addScaledVector(A, e * e)
          .addScaledVector(D, 2 * e * t)
          .addScaledVector(C, t * t);
        b.subVectors(D, A).multiplyScalar(e).addScaledVector(single.subVectors(C, D), t).normalize();
        q.setFromUnitVectors(Y, b);
        const w = lerp(1.0, 0.74, t) * ease(0, 0.12, k - i * 0.02);
        m.compose(a, q, single.set(w, w * lerp(0.5, 1, k), w));
        hm.setMatrixAt(i, m);
      }
      hm.instanceMatrix.needsUpdate = true;
      ray.material.uniforms.uF.value = clock;
      u.uJ.value = k;
    },
    ray: ray.material.uniforms.uK,
    draw(renderer, scene, view) {
      if (!G.visible) return;
      const e = [G.visible, hm.visible];
      G.visible = hm.visible = false;
      view.forEach((o) => {
        o._k = o.visible;
        o.visible = false;
      });
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, fewer);
      renderer.setRenderTarget(null);
      [G.visible, hm.visible] = e;
      view.forEach((o) => {
        o.visible = o._k;
      });
    },
  };
}
