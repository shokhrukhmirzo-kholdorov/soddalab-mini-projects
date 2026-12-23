// Film studio room: table, window, lamp, reels, film cans, dust
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pattern, wood, mulberry32 } from '../shared/utils.js';
import { roomMat, accelerate } from './materials.js';

const V2 = (a) => a.map((p) => new THREE.Vector2(...p)),
  std = (o) => roomMat('smooth', o),
  M = (g, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    return o;
  };
export const TABLE_Y = -2.0;
export const METAL = {
  po: roomMat('po', { color: 0xa39482, metalness: 1, roughness: 0.33 }),
  reel: roomMat('reel', { color: 0xc9b79c, metalness: 1, roughness: 0.42 }),
  black: roomMat('black', { color: 0x2a211a, metalness: 0.3, roughness: 0.5 }),
  smooth: std({ color: 0x1c1712, metalness: 0.85, roughness: 0.3 }),
};

let gGeo = null;
export function reel(R = 1, size = 1) {
  // film reel: flange with holes, hub, wound film
  if (!gGeo) {
    const s = new THREE.Shape();
    s.absarc(0, 0, 1, 0, Math.PI * 2);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3,
        h = new THREE.Path(),
        x = Math.cos(a) * 0.58,
        y = Math.sin(a) * 0.58;
      h.absellipse(x, y, 0.235, 0.2, 0, Math.PI * 2, true, a);
      s.holes.push(h);
    }
    const m = new THREE.Path();
    m.absarc(0, 0, 0.06, 0, Math.PI * 2, true);
    s.holes.push(m);
    gGeo = new THREE.ExtrudeGeometry(s, {
      depth: 0.022,
      bevelEnabled: true,
      bevelSize: 0.014,
      bevelThickness: 0.01,
      bevelSegments: 3,
      curveSegments: 40,
    });
  }
  const G = new THREE.Group(),
    celluloid = roomMat('celluloid', { color: 0x3b1a0c, roughness: 0.35, metalness: 0.1 });
  for (const z of [0.13, -0.16]) G.add(M(gGeo, METAL.reel, 0, 0, z));
  const o = M(new THREE.CylinderGeometry(0.8 * size, 0.8 * size, 0.2, 64), celluloid);
  o.rotation.x = Math.PI / 2;
  G.add(o);
  const gu = M(
    new THREE.LatheGeometry(
      V2([
        [0, 0.24],
        [0.05, 0.24],
        [0.07, 0.22],
        [0.09, 0.2],
        [0.17, 0.185],
        [0.19, 0.17],
        [0.19, -0.2],
        [0, -0.2],
      ]),
      40,
    ),
    METAL.reel,
  );
  gu.rotation.x = Math.PI / 2;
  G.add(gu);
  const rim = M(new THREE.TorusGeometry(0.985, 0.02, 10, 96), METAL.reel, 0, 0, 0.145);
  G.add(rim);
  G.scale.setScalar(R);
  return G;
}
export function box(r = 0.8, h = 0.2) {
  // film can
  return M(
    new THREE.LatheGeometry(
      V2([
        [0, 0],
        [r - 0.03, 0],
        [r, 0.02],
        [r, h * 0.52],
        [r + 0.018, h * 0.54],
        [r + 0.018, h * 0.6],
        [r + 0.012, h * 0.62],
        [r + 0.012, h - 0.025],
        [r - 0.012, h],
        [r * 0.84, h],
        [r * 0.82, h - 0.012],
        [r * 0.3, h - 0.012],
        [r * 0.28, h],
        [0, h],
      ]),
      72,
    ),
    METAL.po,
  );
}

export function buildStudio({ scene, Q }) {
  const S = {},
    r = mulberry32(8);
  // table
  const topmost = M(
    new RoundedBoxGeometry(19, 0.16, 4.6, 4, 0.04),
    accelerate(wood(0x4a200e, 'x', { density: 0.8, snow: 0.35, r: 0.46, lacquer: 0.5 })),
    3,
    TABLE_Y - 0.08,
    0.1,
  );
  scene.add(topmost);
  // back wall: curtain with vertical folds, and brick
  const pg = new THREE.PlaneGeometry(26, 11, 420, 1),
    P = pg.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i);
    P.setZ(i, 0.16 * Math.sin(x * 5.2 + Math.sin(x * 1.3) * 1.6) + 0.05 * Math.sin(x * 13.7));
  }
  pg.computeVertexNormals();
  const sheet = M(
    pg,
    roomMat('sheet', { color: 0x3a2116, roughness: 0.95 }),
    5.5,
    1.2,
    -5.6,
  );
  sheet.castShadow = false;
  scene.add(sheet);
  const brick = M(
    new THREE.PlaneGeometry(9, 11),
    roomMat('brick', { color: 0x4a3022, roughness: 0.92 }),
    -9.2,
    1.2,
    -5.2,
  );
  brick.castShadow = false;
  scene.add(brick);
  // window
  const window = new THREE.Group(),
    pane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 4.2),
      new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying vec2 vU; void main(){ float d=.5+.5*sin(vU.x*9.+vU.y*3.); vec3 c=mix(vec3(.05,.07,.085),vec3(.20,.24,.27),pow(vU.y,1.3)); c*=.75+.35*d*vU.y; gl_FragColor=vec4(c*1.25,1.); }',
      }),
    );
  window.add(pane);
  const rom = std({ color: 0x140f0c, roughness: 0.6, metalness: 0.4 });
  for (const x of [-1.08, -0.36, 0.36, 1.08]) window.add(M(new THREE.BoxGeometry(0.07, 4.3, 0.1), rom, x, 0, 0.05));
  for (let i = 0; i < 6; i++) window.add(M(new THREE.BoxGeometry(2.2, 0.06, 0.1), rom, 0, -2.1 + i * 0.84, 0.05));
  window.position.set(-6.0, 2.0, -5.05);
  scene.add(window);
  // shelf at the back and the reel stand
  const current = accelerate(wood(0x2c150b, 'x', { density: 0.8, snow: 0.35, r: 0.6, lacquer: 0.15 }));
  scene.add(M(new RoundedBoxGeometry(3.4, 0.1, 1.2, 2, 0.02), current, -5.1, -1.0, -3.2));
  for (const x of [-6.6, -3.6]) scene.add(M(new THREE.BoxGeometry(0.12, 1.3, 0.9), current, x, -1.6, -3.2));
  const g1 = reel(1.02);
  g1.position.set(-4.72, 0.62, -2.9);
  g1.rotation.y = 0.42;
  scene.add(g1);
  scene.add(M(new THREE.CylinderGeometry(0.05, 0.07, 1.6, 14), METAL.smooth, -4.78, -0.18, -3.15));
  scene.add(M(new RoundedBoxGeometry(0.8, 0.1, 0.5, 3, 0.03), METAL.smooth, -4.78, -0.9, -3.15));
  for (let i = 0; i < 3; i++) {
    const q = box(0.42, 0.13);
    q.position.set(-3.95 + r() * 0.06, -0.95 + i * 0.133, -3.0);
    scene.add(q);
  }
  S.g1 = g1;
  // cans on the table
  const heap = (x, z, R, n, h = 0.235) => {
    for (let i = 0; i < n; i++) {
      const q = box(R, h);
      q.position.set(x + (r() - 0.5) * 0.07, TABLE_Y + i * (h + 0.004), z + (r() - 0.5) * 0.06);
      q.rotation.y = r() * 6;
      scene.add(q);
    }
  };
  heap(-3.75, 0.75, 0.7, 3);
  heap(2.75, 1.05, 0.62, 2, 0.2);
  heap(7.35, 0.55, 0.55, 1, 0.2);
  heap(9.9, -0.6, 0.62, 2, 0.22);
  // pieces of film and a magnifier on the table
  const block = accelerate(pattern(
    new THREE.MeshPhysicalMaterial({
      color: 0x5a2410,
      roughness: 0.25,
      clearcoat: 1,
      emissive: 0x3a1204,
      emissiveIntensity: 0.8,
      side: THREE.DoubleSide,
    }),
    'st-piece',
    'vec2 p=vP.xy; float h=max(abs(abs(p.y)-.115)-.018,abs(mod(p.x,.09)-.045)-.013); if(h<0.) discard; float w=max(abs(p.y)-.078,abs(mod(p.x+.13,.26)-.13)-.115); if(w<0.) diffuseColor.rgb*=.25; totalEmissiveRadiance*=.4+exp(-abs(w)*160.)*2.;',
  ));
  for (const [x, z, a, y] of [
    [-1.75, 1.0, 0.16, 0.012],
    [-1.35, 0.75, -0.34, 0.022],
  ]) {
    const g = new THREE.PlaneGeometry(1.35, 0.3, 30, 1),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * Math.sin(p.getX(i) * 4 + x) + 0.03);
    const o = M(g, block, x, TABLE_Y + y, z);
    o.rotation.set(-Math.PI / 2, 0, a);
    scene.add(o);
  }
  // lamp
  const ch = new THREE.Group(),
    thick = new THREE.LatheGeometry(
      V2([
        [0.1, 0.62],
        [0.13, 0.52],
        [0.3, 0.44],
        [0.62, 0.26],
        [0.8, 0.02],
        [0.815, 0],
        [0.8, 0],
        [0.6, 0.235],
        [0.28, 0.41],
        [0.0, 0.47],
      ]),
      64,
    );
  ch.add(M(thick, std({ color: 0x1d1812, metalness: 0.7, roughness: 0.34, side: THREE.DoubleSide })));
  ch.add(M(new THREE.CylinderGeometry(0.012, 0.012, 5, 8), METAL.smooth, 0, 3.1, 0));
  const inside = M(
    new THREE.LatheGeometry(
      V2([
        [0.785, 0.012],
        [0.585, 0.225],
        [0.27, 0.395],
        [0, 0.44],
      ]),
      48,
    ),
    std({ color: 0xffe1b0, roughness: 0.5, emissive: 0xff9c42, emissiveIntensity: 0.55, side: THREE.DoubleSide }),
  );
  inside.castShadow = false;
  ch.add(inside);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 24, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.62, 0.28).multiplyScalar(9) }),
  );
  lamp.position.y = 0.17;
  ch.add(lamp);
  ch.position.set(3.5, 1.72, -1.5);
  ch.rotation.z = 0.06;
  scene.add(ch);
  ch.traverse((o) => {
    o.castShadow = false;
  });
  const sp = new THREE.SpotLight(0xffa65a, 74, 16, 1.02, 0.75, 2);
  sp.position.set(3.45, 1.84, -1.45);
  sp.target.position.set(2.6, -2, -0.2);
  sp.castShadow = true;
  sp.shadow.mapSize.setScalar(Q.shadow);
  sp.shadow.bias = -0.0006;
  sp.shadow.normalBias = 0.02;
  sp.shadow.camera.near = 0.5;
  scene.add(sp, sp.target);
  const key = new THREE.DirectionalLight(0xffb27a, 1.25);
  key.position.set(-3, 5, 6);
  scene.add(key);
  const behind = new THREE.DirectionalLight(0xff8a3a, 1.6);
  behind.position.set(4, 2.5, -6);
  scene.add(behind);
  const cool = new THREE.PointLight(0x7d9cb8, 16, 9, 1.8);
  cool.position.set(-5.6, 1.6, -3.6);
  scene.add(cool);
  // light of the lamp and dust in the air
  const nk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 2.3, 3.9, 48, 1, true),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uK: { value: 1 } },
      vertexShader:
        'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vN=normalMatrix*normal; vec4 q=modelViewMatrix*vec4(position,1.); vV=-q.xyz; vY=uv.y; gl_Position=projectionMatrix*q; }',
      fragmentShader:
        'uniform float uK; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float e=pow(abs(dot(normalize(vN),normalize(vV))),2.2); gl_FragColor=vec4(vec3(1.,.55,.22)*e*vY*vY*.16*uK,1.); }',
    }),
  );
  nk.position.set(3.45, -0.24, -1.5);
  nk.renderOrder = 2;
  scene.add(nk);
  const N = Q.amount(420),
    a = new Float32Array(N * 3),
    b = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    a.set([-5 + r() * 15, -1.9 + r() * 4.4, -3.6 + r() * 5.4], i * 3);
    b[i] = r();
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(a, 3));
  dg.setAttribute('aF', new THREE.BufferAttribute(b, 1));
  const du = { uF: { value: 0 }, uPx: { value: 800 }, uK: { value: 1 } };
  const dn = new THREE.Points(
    dg,
    new THREE.ShaderMaterial({
      uniforms: du,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader:
        'attribute float aF; uniform float uF,uPx; varying float vK; void main(){ float a=6.2831853; vec3 p=position; float n=1.+floor(aF*3.); p+=vec3(sin(a*(uF*n+aF*7.)),cos(a*(uF*n+aF*11.))*.8,sin(a*(uF*n+aF*5.)))*.28; vK=.35+.65*pow(.5+.5*sin(a*(uF*(4.+floor(aF*6.))+aF*9.)),2.); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=uPx*(.006+.008*aF)/-q.z; }',
      fragmentShader:
        'varying float vK; uniform float uK; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.62,.32)*smoothstep(.5,0.,d)*vK*.30*uK,1.); }',
    }),
  );
  dn.frustumCulled = false;
  scene.add(dn);
  S.place = (upright) => {
    const x = upright ? 1.75 : 3.5,
      y = upright ? 2.2 : 1.72;
    ch.position.set(x, y, -1.5);
    sp.position.set(x - 0.05, y + 0.12, -1.45);
    sp.target.position.set(x - 0.9, -2, -0.2);
    nk.position.set(x - 0.05, y - 1.96, -1.5);
  };
  // the room dims for the film: k 0..1
  S.update = (f, k, px) => {
    du.uF.value = f;
    du.uPx.value = px;
    const q = 1 - k * 0.82;
    sp.intensity = 74 * q;
    lamp.material.color.setRGB(9 * q, 5.6 * q, 2.5 * q);
    inside.material.emissiveIntensity = 0.55 * q;
    nk.material.uniforms.uK.value = q;
    key.intensity = 1.25 * (1 - 0.45 * k);
    cool.intensity = 16 * (1 - 0.6 * k);
    g1.rotation.z = Math.sin(f * 6.2832) * 0.5;
  };
  return S;
}
