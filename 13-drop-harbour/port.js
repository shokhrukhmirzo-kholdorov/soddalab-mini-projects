// The port: back and finger berths, cranes, ships, stacks, silos, lamps; live cargo at the chosen berth
import * as THREE from 'three';
import { Assembly, Mirror, buildSky } from './base.js';
import { skyDome, buildSea } from './sea.js';
import { buildCrane, BULBS } from './crane.js';
import { buildShip } from './ship.js';
import { buildContainer, buildCrates, pile, paintMat } from './container.js';
import { buildTruck } from './truck.js';
import { buildEnvironment } from '../shared/engine.js';
import { pattern, mulberry32 } from '../shared/utils.js';
import { BERTH, GROUND, CONTAINER, SLOT_X, CRANE, place } from './setting.js';

const V = THREE.Vector3;
function concreteMat() {
  return pattern(new THREE.MeshStandardMaterial({ color: 0x787c7c, roughness: .8, metalness: .05, vertexColors: true }), 'concrete', `
    float a=fb3(vP*.16), b=fb3(vP*1.3+4.), c=n3(vP*9.); float yu=step(.7,vNo.y); vec2 pl=abs(fract(vP.xz/7.5)-.5); float ch=smoothstep(.488,.497,max(pl.x,pl.y))*yu;
    diffuseColor.rgb*=.55+.55*b+.10*c; diffuseColor.rgb*=1.-.45*ch; float ho=smoothstep(.47,.60,a)*yu; diffuseColor.rgb*=1.-.45*ho; slR=mix(1.05+.2*c,.16,ho); slH=(b*.05+c*.008)*(1.-ho)-ch*.04;
    if(yu<.5){ float s=smoothstep(1.4,-.2,vP.y+b*.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.035,.026),s*.85); diffuseColor.rgb*=.75+.25*n3(vec3(vP.xz*2.,vP.y*.2)); }`);
}

export async function buildPort({ renderer, Q }) {
  const scene = new THREE.Scene(), sky = buildSky(renderer, Q.low), tex = sky.tex, r = mulberry32(59);
  scene.environmentIntensity = .95;
  scene.fog = new THREE.FogExp2(0x7f98a4, 0);
  const sun = new THREE.DirectionalLight(0xffd2a0, 3.6), target = new V();
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(Q.shadow);
  sun.shadow.bias = -.0006;
  sun.shadow.normalBias = .12;
  sun.shadow.radius = 2;
  scene.add(sun, sun.target);
  const side = new THREE.DirectionalLight(0x9cc4ea, .9);
  side.position.set(80, 60, -40);
  scene.add(side, new THREE.HemisphereLight(0x9fc3e4, 0x3a4a48, .55));
  const dome = skyDome(tex); scene.add(dome); const mirror = new Mirror(0), sea = buildSea(tex, mirror); scene.add(sea);

  // ---------- body of a berth ----------
  const y = new Assembly(), S = 0xffffff, slab = (x0, x1, z0, z1) => {
    y.crate(x1 - x0, 1.7, z1 - z0, S, (x0 + x1) / 2, GROUND - .85, (z0 + z1) / 2, .15);
    y.plain(x1 - x0 - 1.4, 6, z1 - z0 - 1.4, 0x6c706c, (x0 + x1) / 2, -1.6, (z0 + z1) / 2);
  };
  slab(-48, -4, -45, 51); slab(-80, 80, -56, -44); slab(-70, 70, -67.6, -55.6); slab(-55, 55, -80, -67.2);
  const d = new Assembly(), yo = new Assembly(), bulb = [], BLACK = 0x1a1c1d, YELLOW = 0xe8a81c;
  const edge = (a, b, drop) => {   // yellow and black stripe, fenders, tires, bollards
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.9), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], heading = Math.atan2(t[0], t[1]);
    for (let i = 0; i < n; i++) {
      const s = (i + .5) * l / n;
      d.crate(.7, .42, l / n * .98, i % 2 ? YELLOW : BLACK, a[0] + t[0] * s - drop[0] * .4, GROUND + .2, a[1] + t[1] * s - drop[1] * .4, .05, 0, heading);
    }
    for (let s = 6; s < l - 3; s += 11) {
      const x = a[0] + t[0] * s, z = a[1] + t[1] * s;
      const m = new THREE.Matrix4().makeRotationY(Math.atan2(drop[0], drop[1])).setPosition(x + drop[0] * .55, 1.35, z + drop[1] * .55);
      d.geo(new THREE.TorusGeometry(1.15, .46, 9, 22), 0x111213, m);
      d.crossbeam([x + drop[0] * .5, 2.4, z + drop[1] * .5], [x, GROUND + .2, z], .1, .1, 0x40464a, 0);
      const bx = x + t[0] * 5.5 - drop[0] * 2, bz = z + t[1] * 5.5 - drop[1] * 2;
      d.cylinder(.42, .55, 1.0, 0x3b4246, bx, GROUND + .5, bz, 0, 0, 0, 16);
      d.cylinder(.75, .62, .38, 0x4a5358, bx, GROUND + 1.1, bz, 0, 0, 0, 18);
      d.cylinder(.85, .95, .16, 0x2f3538, bx, GROUND + .08, bz, 0, 0, 0, 18);
    }
  };
  edge([-4, -43], [-4, 51], [1, 0]);
  edge([-48, -43], [-48, 51], [-1, 0]);
  edge([-48, 51], [-4, 51], [0, 1]);
  edge([-4, -44], [80, -44], [0, 1]);
  edge([-80, -44], [-48, -44], [0, 1]);
  const v = new V(), column = (x, z, h = 11) => {
    d.cylinder(.16, .28, h, 0x2f373b, x, GROUND + h / 2, z, 0, 0, 0, 10);
    d.crate(.9, .5, .9, 0x2f373b, x, GROUND + .25, z, .1);
    d.crossbeam([x, GROUND + h, z], [x, GROUND + h + .4, z + 1.6], .2, .2, 0x2f373b, 0);
    d.crate(.7, .25, 1.4, 0x2f373b, x, GROUND + h + .45, z + 2, .08);
    bulb.push([x, GROUND + h + .15, z + 2]);
  };
  for (const [x, z] of [[-45, 47], [-26, 48], [-26, 20], [-26, -8], [-26, -34], [-15, -53.5], [24, -47], [70, -47], [-57, -47], [-74, -47]]) column(x, z);
  // crane rails, road lines
  BERTH.forEach((p) => {
    const uz = p.long * .5 + 4, m = new THREE.Matrix4();
    for (const x of [CRANE.sea, CRANE.land]) for (const k of [-.12, .12]) {
      place(p, x + k, GROUND + .04, 4, v);
      m.makeRotationY(p.heading).setPosition(v);
      d.geo(new THREE.BoxGeometry(.1, .12, uz * 2), 0x8a9296, m);
    }
  });

  // ---------- background: silos, warehouses, towers ----------
  const f = new Assembly();
  for (let i = 0; i < 6; i++) {
    const x = -42 + (i % 3) * 7, z = -69 - Math.floor(i / 3) * 6.4;
    f.cylinder(3, 3, 17, 0xa9adaa, x, GROUND + 8.5, z, 0, 0, 0, 22);
    f.cylinder(.4, 3.05, 1.6, 0x8d928f, x, GROUND + 17.8, z, 0, 0, 0, 22);
  }
  f.lattice([-45, GROUND + 18.6, -66], [-25, GROUND + 18.6, -66], 1.1, 0x6d7577, 2);
  f.crate(24, 1.2, 1.6, 0x7a4c30, -35, GROUND + 20.4, -72, .15);
  f.crossbeam([-22, GROUND, -70], [-22, GROUND + 21, -70], 1.8, 1.8, 0x8d928f, .1);
  for (const [x, z, w, h, l, c] of [[-10, -74, 17, 9, 10, 0x7b8a8e], [9, -74, 17, 7, 10, 0x6b5a50], [29, -74, 19, 10, 10, 0x5e7078], [47, -73, 13, 8, 9, 0x8a8478]]) {
    f.crate(w, h, l, c, x, GROUND + h / 2, z, .2);
    f.crate(w + .8, .5, l + .8, 0x3f484c, x, GROUND + h + .2, z, .1);
    for (let i = 0; i < Math.floor(w / 4); i++) {
      f.plain(2.6, h * .5, .1, 0x2c3437, x - w / 2 + 2.6 + i * 4, GROUND + h * .26, z + l / 2 + .04);
      f.plain(1.6, .7, .1, 0xffc98a, x - w / 2 + 2.6 + i * 4, GROUND + h * .76, z + l / 2 + .04);
    }
    for (let i = 0; i < 3; i++) f.crate(1.6, 1.0, 1.4, 0x8d979a, x - w / 3 + i * w / 3, GROUND + h + .9, z, .1);
  }
  f.cylinder(1.1, 1.7, 34, 0x9a8f85, -52, GROUND + 17, -73, 0, 0, 0, 16);
  for (let i = 0; i < 3; i++) f.cylinder(1.24 + .1 * i, 1.28 + .1 * i, 1.4, 0xa03a28, -52, GROUND + 31 - i * 7, -73, 0, 0, 0, 16);
  const bm = paintMat(); for (const [g, m] of [[y, concreteMat()], [d, bm], [f, bm]]) scene.add(g.mesh(m));
  // far shore: visible only inside the drop
  const far = new Assembly();
  for (let i = 0; i < 130; i++) {
    const a = -2.6 + 5.2 * (i / 130) + (r() - .5) * .03 + Math.PI, R = 330 + r() * 130,
      h = 5 + r() * r() * 34;
    far.plain(8 + r() * 18, h, 10, [0x54676f, 0x5c7078, 0x4a5b64][i % 3], Math.sin(a) * R, h / 2 - 1, Math.cos(a) * R, 0, a);
    if (i % 9 === 0) {
      far.crossbeam([Math.sin(a) * R, 0, Math.cos(a) * R], [Math.sin(a) * R, 44, Math.cos(a) * R], 2, 2, 0x7a5a48, 0);
      far.crossbeam([Math.sin(a) * R - 14, 38, Math.cos(a) * R], [Math.sin(a) * R + 24, 38, Math.cos(a) * R], 2, 2, 0x7a5a48, 0);
    }
  }
  const coast = far.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), false); scene.add(coast);
  // spare stacks
  const J = [], rg = [0x4f6672, 0x6f777b, 0x2c5a78, 0x7b4434, 0x55685a, 0x8b8272, 0x39495a, 0x5b6b74],
    sm4 = new THREE.Matrix4();
  const stack = (x, z, heading, max) => {
    const h = 1 + Math.floor(r() * max);
    for (let q = 0; q < h; q++) J.push({ m: new THREE.Matrix4().makeRotationY(heading + (r() - .5) * .02).setPosition(x, GROUND + CONTAINER.h * (q + .5) + .02, z), color: rg[Math.floor(r() * rg.length)] });
  };
  for (let z = -41; z < -9; z += 5.6) if (Math.abs(z + 24) > 9.5) stack(-15.5, z, 0, 3);
  for (let z = 29; z < 49; z += 5.4) stack(-36.5, z, 0, 3);
  stack(-7, -62.5, Math.PI / 2, 1); for (const x of [0, 7, 14]) stack(x, -62.5, Math.PI / 2, 1);   // the path of the camera stays clear
  scene.add(pile(J));

  // ---------- berths ----------
  const ropesM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  const B = BERTH.map((p, i) => {
    const g = new THREE.Group();
    g.position.set(p.place[0], 0, p.place[1]);
    g.rotation.y = p.heading;
    scene.add(g);
    const crane = buildCrane(), ship = buildShip(p);
    g.add(crane, ship);
    // the containers of the list, in their slots
    const box = p.cargoes.map((yk, j) => {
      const o = pile([{ m: new THREE.Matrix4(), color: yk.color }]);
      o.position.set(SLOT_X, GROUND + CONTAINER.h / 2, p.slots[j]);
      g.add(o);
      return o;
    });
    // ropes
    const ropes = new Assembly(), bx = ship.position.x;
    for (const [k, z2, y0] of [['old', p.long / 2 - 13, 0], ['old', p.long / 2 - 5, .1], ['back', -p.long / 2 + 14, 0]]) {
      const a = [ship.tie[k][0] + bx, ship.tie[k][1], ship.tie[k][2]], b = [-2, GROUND + 1, z2];
      ropes.fiber([a, [(a[0] * .6 + b[0] * .4), a[1] * .52 + b[1] * .48 - 1.0, a[2] * .6 + b[2] * .4], [(a[0] * .25 + b[0] * .75), a[1] * .18 + b[1] * .82 - .7, a[2] * .25 + b[2] * .75], b], .13, 0xcbb892, 24, 6);
    }
    const rope = ropes.mesh(ropesM); g.add(rope);
    return { p, g, crane, ship, box, ropes: rope };
  });
  const crane2 = buildCrane(); crane2.scale.setScalar(.92); B[2].g.add(crane2); crane2.position.y = .2;      // second crane of the main berth
  const crane3 = buildCrane(); B[3].g.add(crane3); crane3.scale.setScalar(.8); crane3.position.y = .5;
  // lamps: a soft circle of light
  const NN = bulb.length + 6 * BULBS.length, np = new Float32Array(NN * 3),
    ng = new THREE.BufferGeometry();
  ng.setAttribute('position', new THREE.BufferAttribute(np, 3));
  bulb.forEach((l, i) => np.set(l, i * 3));
  const nm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uPx: { value: 800 }, uK: { value: 1 } }, vertexShader: 'uniform float uPx; varying float vK; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; float s=uPx*3.1/-m.z; vK=min(1.,s/5.); gl_PointSize=clamp(s,5.,190.); m.z+=.5; }', fragmentShader: 'uniform float uK; varying float vK; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float a=exp(-r*r*16.)*1.6+exp(-r*4.5)*.42*(1.-r); gl_FragColor=vec4(vec3(1.,.62,.27)*a*uK*vK*1.5,1.); }' });
  const lampGlow = new THREE.Points(ng, nm);
  lampGlow.frustumCulled = false;
  lampGlow.renderOrder = 6;
  scene.add(lampGlow);
  const lampCore = new THREE.InstancedMesh(new THREE.SphereGeometry(.42, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc886).multiplyScalar(5) }), bulb.length);
  bulb.forEach((l, i) => lampCore.setMatrixAt(i, sm4.makeTranslation(...l)));
  scene.add(lampCore);

  // ---------- live cargo: the separating container, crates, the truck ----------
  const container = buildContainer(), crate = buildCrates(), truck = buildTruck(); scene.add(container, crate, truck);
  sky.draw();
  const mu = buildEnvironment(renderer, (e) => {
    const g = skyDome(tex);
    g.scale.setScalar(20);
    g.material.uniforms.uSeabed.value.set(0x24424a);
    e.add(g);
  });
  scene.environment = mu.tex;
  return { scene, B, crane2, crane3, container, crate, truck, mirror, dome, sea, sun, target, coast, lampGlow, tex, bulbQuantity: bulb.length, lampCore, foam: sea.foam,
    hangingCargo(i) { return pile([{ m: new THREE.Matrix4().makeTranslation(0, -CONTAINER.h / 2, 0), color: [0x2f6d8c, 0x9b4a35][i] }]); },
    placeCraneLights() {   // the lamps of a crane move with it
      let i = bulb.length * 3;
      for (const k of [...B.map((b) => b.crane), crane2, crane3]) {
        k.updateWorldMatrix(true, false);
        for (const l of BULBS) {
          v.set(...l).applyMatrix4(k.matrixWorld);
          np[i++] = v.x;
          np[i++] = v.y;
          np[i++] = v.z;
        }
      }
      ng.attributes.position.needsUpdate = true;
    } };
}
