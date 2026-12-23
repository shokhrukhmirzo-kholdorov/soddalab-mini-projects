// Film projector, cone of light and the large frame on the wall
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { reel, METAL, TABLE_Y } from './studio.js';
import { LENS } from './settings.js';
import { roomMat, NOISE_FAST as NOISE } from './materials.js';

const M = (g, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    return o;
  },
  L = (p, n = 48) =>
    new THREE.LatheGeometry(
      p.map((q) => new THREE.Vector2(...q)),
      n,
    );
export const PROJECTION = { w: 5.6, h: 3.5 };

export function buildProjector({ scene }) {
  const G = new THREE.Group(),
    { black, smooth, po } = METAL,
    S = { G };
  // main body (lamp house) and box of the mechanism
  G.add(M(new RoundedBoxGeometry(1.75, 1.35, 0.85, 5, 0.09), black, 3.62, 0.12, -0.42));
  G.add(M(new RoundedBoxGeometry(0.72, 1.75, 0.62, 5, 0.06), smooth, 4.72, 0.05, -0.4));
  G.add(M(new RoundedBoxGeometry(1.8, 0.05, 0.9, 3, 0.02), po, 3.62, 0.6, -0.42));
  for (let i = 0; i < 9; i++) G.add(M(new RoundedBoxGeometry(0.06, 0.62, 0.03, 2, 0.012), smooth, 3.05 + i * 0.115, 0.1, 0.015)); // ventilation grille
  const handle = M(new THREE.TorusGeometry(0.26, 0.032, 12, 40, Math.PI), smooth, 3.5, 0.8, -0.42);
  G.add(handle);
  for (const [x, y] of [
    [4.5, 0.62],
    [4.94, 0.62],
    [4.5, -0.52],
    [4.94, -0.52],
    [2.9, 0.5],
    [4.35, 0.5],
    [2.9, -0.38],
    [4.35, -0.38],
  ]) {
    const v = M(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 6), po, x, y, y === 0.5 || y === -0.38 ? 0.01 : -0.08);
    v.rotation.x = Math.PI / 2;
    G.add(v);
  }
  // sprocket rollers and handles
  const role = L([
      [0, 0.16],
      [0.05, 0.16],
      [0.055, 0.13],
      [0.1, 0.125],
      [0.115, 0.11],
      [0.115, 0.05],
      [0.095, 0.045],
      [0.095, -0.05],
      [0.115, -0.055],
      [0.115, -0.11],
      [0, -0.11],
    ]),
    tooth = new THREE.BoxGeometry(0.02, 0.03, 0.02),
    rl = (x, y, z, k = 1) => {
      const g = new THREE.Group(),
        o = M(role, po);
      o.rotation.x = Math.PI / 2;
      g.add(o);
      for (let i = 0; i < 12; i++)
        for (const w of [0.08, -0.08]) {
          const a = (i / 12) * 6.283,
            t = M(tooth, po, Math.cos(a) * 0.122, Math.sin(a) * 0.122, w);
          t.rotation.z = a - Math.PI / 2;
          g.add(t);
        }
      g.position.set(x, y, z);
      g.scale.setScalar(k);
      G.add(g);
      return g;
    };
  S.role = [rl(4.72, 0.98, 0.05, 1.1), rl(4.62, -0.72, 0.05, 1.1), rl(5.42, -1.28, 0.52, 1.0)];
  const kn = (x, y, z, r) => {
    const k = M(
      L(
        [
          [0, 0.12],
          [r * 0.8, 0.12],
          [r, 0.1],
          [r, 0.03],
          [r * 0.7, 0.02],
          [r * 0.4, 0],
          [r * 0.4, -0.2],
          [0, -0.2],
        ],
        28,
      ),
      po,
      x,
      y,
      z,
    );
    k.rotation.x = Math.PI / 2;
    G.add(k);
    return k;
  };
  kn(4.45, 0.28, 0.02, 0.07);
  kn(4.45, -0.12, 0.02, 0.095);
  kn(3.2, -0.36, 0.06, 0.055);
  kn(3.42, -0.36, 0.06, 0.055);
  // light tube behind the gate
  const tube = M(
    L([
      [0.0, 0],
      [0.17, 0],
      [0.19, 0.03],
      [0.19, 0.26],
      [0.15, 0.3],
      [0.15, 0.4],
      [0, 0.4],
    ]),
    smooth,
    4.66,
    0.1,
    0.02,
  );
  tube.rotation.x = Math.PI / 2;
  G.add(tube);
  // lens: to the right of the strip, facing the wall; its back tube joins the box of the mechanism
  const lens = roomMat('smooth', { color: 0x4b3a2a, metalness: 0.9, roughness: 0.36 }),
    connector = M(new THREE.CylinderGeometry(0.13, 0.13, 0.62, 40), lens, 5.28, LENS.y, LENS.z);
  connector.rotation.z = Math.PI / 2;
  G.add(connector);
  const ob = new THREE.Group(),
    tan = M(
      L(
        [
          [0.12, -0.52],
          [0.16, -0.52],
          [0.175, -0.5],
          [0.175, -0.36],
          [0.21, -0.34],
          [0.21, -0.2],
          [0.195, -0.18],
          [0.195, -0.1],
          [0.235, -0.07],
          [0.235, 0.1],
          [0.215, 0.12],
          [0.215, 0.16],
          [0.255, 0.19],
          [0.265, 0.3],
          [0.265, 0.36],
          [0.245, 0.385],
          [0.225, 0.385],
          [0.205, 0.33],
          [0.0, 0.3],
        ],
        64,
      ),
      lens,
    );
  ob.add(tan);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * 6.283,
      t = M(new THREE.BoxGeometry(0.012, 0.13, 0.012), lens, Math.cos(a) * 0.236, 0.015, Math.sin(a) * 0.236);
    t.rotation.y = -a;
    ob.add(t);
  }
  const hq = M(new THREE.TorusGeometry(0.222, 0.006, 8, 64), po, 0, 0.14, 0);
  hq.rotation.x = Math.PI / 2;
  ob.add(hq);
  const grow = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 40, 12, 0, 6.2832, 0, 0.43),
    new THREE.MeshPhysicalMaterial({ color: 0x0a0806, roughness: 0.04, clearcoat: 1, emissive: 0xffc27a, emissiveIntensity: 0 }),
  );
  grow.position.y = -0.135;
  ob.add(grow);
  ob.position.set(LENS.x - 1.18, LENS.y, LENS.z);
  ob.rotation.z = -Math.PI / 2;
  G.add(ob);
  G.add(M(new RoundedBoxGeometry(1.5, 0.09, 0.22, 3, 0.03), smooth, 5.35, -0.22, -0.1));
  G.add(M(new RoundedBoxGeometry(0.12, 0.16, 0.2, 3, 0.03), smooth, 6.0, -0.12, -0.02));
  // stand
  G.add(M(new RoundedBoxGeometry(2.7, 0.12, 1.0, 3, 0.04), black, 3.95, -1.86, -0.35));
  G.add(M(new RoundedBoxGeometry(1.0, 1.2, 0.55, 4, 0.06), black, 3.7, -1.2, -0.42));
  for (const x of [2.8, 5.1]) for (const z of [-0.7, 0]) G.add(M(new THREE.CylinderGeometry(0.08, 0.1, 0.09, 20), smooth, x, -1.955, z));
  G.add(M(new RoundedBoxGeometry(0.85, 0.14, 0.7, 3, 0.03), smooth, 5.35, TABLE_Y + 0.07, 0.45));
  G.add(M(new THREE.CylinderGeometry(0.045, 0.06, 0.62, 16), po, 5.42, -1.62, 0.34));
  // reels
  const manual = (x0, y0, x1, y1) => {
    const d = Math.hypot(x1 - x0, y1 - y0),
      o = M(new RoundedBoxGeometry(d, 0.13, 0.06, 3, 0.025), smooth, (x0 + x1) / 2, (y0 + y1) / 2, -0.12);
    o.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    G.add(o);
  };
  manual(4.3, 0.55, 4.05, 1.72);
  manual(4.3, -0.6, 4.12, -0.98);
  const g1 = reel(0.96),
    g2 = reel(0.84, 0.8);
  g1.position.set(4.05, 1.72, 0.12);
  g2.position.set(4.1, -1.03, 0.4);
  G.add(g1, g2);
  G.position.x = 0.8;
  scene.add(G);

  // screen on the wall
  const E = new THREE.Group(),
    U = { uT: { value: null }, uN: { value: 0 }, uF: { value: 0 }, uLight: { value: new THREE.Vector4(0.62, 0.8, 1, 0) } },
    eg = new THREE.PlaneGeometry(PROJECTION.w * 1.9, PROJECTION.h * 1.9);
  const dev = M(new THREE.PlaneGeometry(PROJECTION.w + 0.5, PROJECTION.h + 0.4), roomMat('smooth', { color: 0x6b5a48, roughness: 0.95 }));
  dev.position.z = -0.02;
  dev.castShadow = false;
  E.add(dev);
  const frame = METAL.smooth;
  for (const s of [1, -1]) {
    const b = M(new THREE.CylinderGeometry(0.045, 0.045, PROJECTION.w + 0.7, 14), frame, 0, s * (PROJECTION.h / 2 + 0.2), 0);
    b.rotation.z = Math.PI / 2;
    E.add(b);
  }
  const rs = new THREE.Mesh(
    eg,
    new THREE.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec2 vU; void main(){ vU=(uv-.5)*1.9+.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D uT; uniform float uN,uF; uniform vec4 uLight; varying vec2 vU; ${NOISE}
    void main(){ vec2 e=min(vU,1.-vU); float inside=smoothstep(-.004,.012,min(e.x*1.6,e.y)); vec3 c=inside>0.?texture2D(uT,clamp(vU,0.,1.)).rgb:vec3(0.); float wave=n3(vec3(vU*vec2(300.,190.),1.)); vec2 q=vU-.5; c*=(1.06-.5*dot(q,q)*1.5)*(.93+.12*wave)*(.985+.03*sin(uF*6.2831853*420.));
      vec2 d=(vU-uLight.xy)*vec2(1.6,1.); float r=length(d), a=atan(d.y,d.x*uLight.z), bk=abs(a-.10)-.02, k=0.; k=exp(-pow(max(0.,abs(a-.10))/(.115),2.))*smoothstep(.0,.05,r)*exp(-r*.72)*uLight.w; k*=.82+.3*fb3(vec3(d*5.,uF*38.));
      k*=smoothstep(-.42,-.05,vU.x)*smoothstep(1.42,1.1,vU.x)*smoothstep(1.4,1.05,vU.y); float halo=exp(-r*7.)*.35*abs(uLight.w); vec3 nr=vec3(1.,.66,.30)*(k*1.15+halo); float o=max(inside*.94,0.)*uN; float atr=exp(-max(0.,max(abs(q.x)*1.6-.8,abs(q.y)-.5))*5.)*.05*(1.-inside); gl_FragColor=vec4((c*inside*1.12+nr+vec3(1.,.5,.2)*atr)*uN,o); }`,
    }),
  );
  rs.position.z = 0.012;
  rs.renderOrder = 3;
  E.add(rs);
  scene.add(E);
  const rn = new THREE.PointLight(0xff9a55, 0, 12, 1.6);
  scene.add(rn);
  const lk = new THREE.PointLight(0xffb066, 0, 5, 1.9);
  lk.position.set(LENS.x + 0.12, LENS.y, LENS.z + 0.25);
  scene.add(lk);

  const ko = new THREE.PointLight(0xff9c50, 13, 7, 1.9);
  ko.position.set(6.3, 1.5, 2.4);
  scene.add(ko);
  const ko2 = new THREE.PointLight(0xffb070, 9, 5, 1.8);
  ko2.position.set(3.6, 2.2, -1.6);
  scene.add(ko2);
  // volumetric light: from the lens to the corners of the screen
  const kn2 = new THREE.BufferGeometry(),
    NN = 24,
    kp = new Float32Array((NN * 4 + 1) * 2 * 3),
    kt = new Float32Array((NN * 4 + 1) * 2),
    ix = [];
  for (let i = 0; i < NN * 4; i++) {
    const a = i * 2;
    ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  for (let i = 0; i <= NN * 4; i++) {
    kt[i * 2] = 0;
    kt[i * 2 + 1] = 1;
  }
  kn2.setAttribute('position', new THREE.BufferAttribute(kp, 3));
  kn2.setAttribute('aT', new THREE.BufferAttribute(kt, 1));
  kn2.setIndex(ix);
  const KU = {
    uN: { value: 0 },
    uF: { value: 0 },
    uHint: { value: 0 },
    uL: { value: new THREE.Vector3(LENS.x - 0.14, LENS.y, LENS.z) },
    uO: { value: new THREE.Vector3() },
    uR: { value: new THREE.Vector3() },
    uU: { value: new THREE.Vector3() },
  };
  // projection onto the plane of the screen: the light is strong inside the frame and is summed step by step along the view ray
  const cone = new THREE.Mesh(
    kn2,
    new THREE.ShaderMaterial({
      uniforms: KU,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aT; varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uN,uF,uHint; uniform vec3 uL,uO,uR,uU; varying vec3 vW; ${NOISE}
    void main(){ if(uN<.002) discard; vec3 ro=cameraPosition, rd=normalize(vW-ro), nn=normalize(cross(uR,uU)); float DL=dot(uO-uL,nn), tE=length(vW-ro), t0=tE, s=0., oT=0., dt, j=h12(gl_FragCoord.xy);
      for(int i=0;i<26;i++){ float q0=(float(i)+1.)/26., nT=6.8*q0*q0; dt=nT-oT; vec3 p=ro+rd*(t0+oT+dt*j); oT=nT; vec3 a=p-uL; float u=dot(a,nn)/DL; if(u<.0||u>1.) continue; vec3 h=uL+a/max(u,.001)-uO; float k=u+.045, X=dot(a-(uO-uL)*u,normalize(uR))/(length(uR)*k), Y=dot(a-(uO-uL)*u,normalize(uU))/(length(uU)*k);
        float m=smoothstep(1.02,.86,abs(X))*smoothstep(1.02,.84,abs(Y)); if(m<=0.) continue; vec2 g=vec2(X,Y); float st=.55+.75*n3(vec3(g*7.,uF*60.))*n3(vec3(g*17.,3.+uF*90.))*1.7; s+=m*st*dt/(.09+u*u*26.+u*1.3)*smoothstep(uHint+.12,uHint-.02,u)*smoothstep(1.,.8,u); }
      float ch=.8+.4*n3(vW*6.+uF*40.); gl_FragColor=vec4(vec3(1.,.57,.23)*s*.44*uN*ch,1.); }`,
    }),
  );
  cone.frustumCulled = false;
  cone.renderOrder = 20;
  scene.add(cone);

  S.putProjection = (upright, narrow) => {
    // on an upright phone the screen hangs higher
    if (upright) {
      E.position.set(7.12, 2.42, -2.5);
      E.rotation.set(0.1, -0.1, 0);
      E.scale.setScalar(0.6);
    } else if (narrow) {
      E.position.set(9.05, 0.95, -2.6);
      E.rotation.set(0, -0.3, 0);
      E.scale.setScalar(0.62);
    } else {
      E.position.set(9.95, 0.74, -2.7);
      E.rotation.set(0, -0.34, 0);
      E.scale.setScalar(0.88);
    }
    G.rotation.z = 0;
    ob.rotation.z = -Math.PI / 2 + (upright ? 0.42 : 0.02);
    ob.rotation.y = 0;
    E.updateMatrixWorld();
    const w = PROJECTION.w / 2,
      h = PROJECTION.h / 2,
      l = KU.uL.value,
      p = new THREE.Vector3();
    KU.uR.value
      .set(w, 0, 0)
      .transformDirection(E.matrixWorld)
      .multiplyScalar(w * E.scale.x);
    KU.uU.value
      .set(0, h, 0)
      .transformDirection(E.matrixWorld)
      .multiplyScalar(h * E.scale.x);
    KU.uO.value.copy(E.position);
    const turn = [
      [-w, -h],
      [w, -h],
      [w, h],
      [-w, h],
      [-w, -h],
    ];
    for (let i = 0; i <= NN * 4; i++) {
      const k = Math.min(3, Math.floor(i / NN)),
        u = i / NN - k,
        a = turn[k],
        b = turn[k + 1],
        x = a[0] + (b[0] - a[0]) * u,
        y = a[1] + (b[1] - a[1]) * u;
      p.set(x * 1.03, y * 1.03, 0).applyMatrix4(E.matrixWorld);
      const o = p.clone().sub(E.position).multiplyScalar(0.05).add(l);
      kp.set([o.x, o.y, o.z, p.x, p.y, p.z], i * 6);
    }
    kn2.attributes.position.needsUpdate = true;
    rn.position.copy(E.position).add(new THREE.Vector3(-0.6, 0.1, 1.6));
  };
  S.U = U;
  S.E = E;
  // light: 0..1 lamp; work: turn of the reels (radians); side: direction of the lighthouse beam
  S.update = (ray, f, turn, side, lighthouse, uv) => {
    KU.uN.value = ray;
    KU.uHint.value = ray * 1.25;
    KU.uF.value = f;
    U.uN.value = Math.max(0, ray - 0.35) / 0.65;
    U.uF.value = f;
    U.uLight.value.set(uv[0], uv[1], side >= 0 ? 1 : -1, lighthouse * Math.max(0, side) ** 0.8 * 1.1);
    cone.visible = rs.visible = ray > 0.002;
    grow.material.emissiveIntensity = ray * 13;
    rn.intensity = ray * 9;
    lk.intensity = ray * 7;
    ko.intensity = 13 + ray * 22; // the burning lamp also lights the body of the projector
    ko2.intensity = 9 + ray * 14;
    g1.rotation.z = -turn;
    g2.rotation.z = -turn * 1.5;
    S.role.forEach((r) => {
      r.rotation.z = -turn * 5;
    });
  };
  return S;
}
