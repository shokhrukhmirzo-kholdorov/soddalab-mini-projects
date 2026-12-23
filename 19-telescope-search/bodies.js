// The 3D look of every body in the catalog. Unit: a planet radius is 10 (at group scale 1)
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { RING } from './space.js';
import * as G from './body-shader.js';

export const R = 10;
const KINDS = { saturn: 0, jupiter: 1, uranus: 2, neptune: 3, mars: 4, venus: 5, mercury: 6, moon: 7, titan: 8 };
// [x tilt, z tilt]: tilt of the pole as seen here
const LEAN = { saturn: [.40, .34], jupiter: [.10, -.05], uranus: [.45, 1.43], neptune: [.25, .45], mars: [.18, -.40], venus: [.05, .04], mercury: [.02, 0], moon: [.06, .1], titan: [.2, .3] };
const joinedOne = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

function temperature(K) {   // star color from its temperature (saturated)
  const q = [[3000, [1, .42, .16]], [3600, [1, .50, .20]], [5400, [1, .82, .48]], [6000, [1, .88, .62]], [7700, [.93, .95, 1]], [9900, [.70, .82, 1]], [12500, [.52, .70, 1]]];
  let i = 1; while (i < q.length - 1 && K > q[i][0]) i++; const [a, b] = [q[i - 1], q[i]], f = Math.min(1, Math.max(0, (K - a[0]) / (b[0] - a[0])));
  return new THREE.Color(...a[1].map((x, k) => x + (b[1][k] - x) * f));
}

function ray(U, color, size, { rays = 0, inside = 0 } = {}) {
  const u = { uColor: { value: color }, uSoft: U.uSoft, uPhase: U.uPhase, uNear: U.uNear, uO: { value: size }, uRay: { value: rays }, uInside: { value: inside } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: G.RAY_VS, fragmentShader: G.RAY_FS, ...joinedOne }));
  m.frustumCulled = false; m.renderOrder = 3; m.u = u; return m;
}
function points(U, place, props, color) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  g.setAttribute('aX', new THREE.Float32BufferAttribute(props, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(color, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uSoft: U.uSoft, uPhase: U.uPhase, uPx: U.uPx }, vertexShader: G.POINT_VS, fragmentShader: G.POINT_FS, ...joinedOne }));
  m.frustumCulled = false; m.renderOrder = 2; return m;
}

export function buildBody(o, { ringT, Q }) {
  const g = new THREE.Group(), tilted = new THREE.Group(); g.add(tilted);
  const U = { uSoft: { value: 1 }, uNear: { value: 0 }, uPhase: { value: 0 }, uTurn: { value: 0 }, uPx: { value: 800 }, uQ: { value: new THREE.Vector3(0, .3, 1) }, uQd: { value: new THREE.Vector3(0, .3, 1) }, uRingT: { value: ringT }, uRingK: { value: 0 } };
  const J = { o, group: g, tilted, U, ringed: false, extent: 1, speed: 1 }, r = mulberry32(31 + (o.shape === 'cluster' ? 6 : o.id.length) * 7);
  const blue = new THREE.Color(.55, .72, 1), segments = Q.low ? 72 : 128;

  if (o.shape === 'planet') {
    const kind = KINDS[o.id], [ox, oz] = LEAN[o.id]; tilted.rotation.set(ox, 0, oz, 'ZXY');
    const sf = new THREE.SphereGeometry(R, segments, segments / 2); if (kind < 2) sf.scale(1, kind === 0 ? .902 : .935, 1);
    const m = J.ball = new THREE.Mesh(sf, new THREE.ShaderMaterial({ defines: { KIND: kind }, uniforms: U, vertexShader: G.PLANET_VS, fragmentShader: G.PLANET_FS }));
    m.castShadow = true; tilted.add(m);
    if (kind === 0 || kind === 2) {
      // Uranus has only the thin epsilon ring: the F line of the same section is moved there (2.006 radii)
      const [a, b, R0] = kind === 0 ? [RING.inside, RING.outer, 1] : [1.985, 2.03, 2.3265 / 2.006], hg = new THREE.RingGeometry(R * a, R * b, Q.low ? 160 : 256, 3);
      hg.rotateX(-Math.PI / 2);
      const h = J.ring = new THREE.Mesh(hg, new THREE.ShaderMaterial({ uniforms: { ...U, uR0: { value: R0 } }, vertexShader: G.PLANET_VS, fragmentShader: G.RING_FS, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
      h.renderOrder = 1; tilted.add(h);
      J.ringed = kind === 0; if (kind === 0) { U.uRingK.value = 1; J.extent = 2.3; }
    }
    J.speed = kind === 5 || kind === 2 ? -1 : 1;   // Venus and Uranus spin backward
  } else if (o.shape === 'star') {
    const color = temperature(o.K), k = J.small = o.km > 5e6 ? .55 : .42;
    const m = J.ball = new THREE.Mesh(new THREE.SphereGeometry(R * k, 64, 40), new THREE.ShaderMaterial({ uniforms: { ...U, uColor: { value: color } }, vertexShader: G.PLANET_VS, fragmentShader: G.STAR_FS }));
    if (o.id === 'altair') m.scale.y = .8; tilted.add(m);
    J.crown = ray(U, color, R * 3.4, { rays: 2.2, inside: k / 3.4 * .96 }); g.add(J.crown); J.core = ray(U, color, R * 3.4, { rays: 2.6 }); g.add(J.core);
    J.extent = 1;
  } else if (o.shape === 'galaxy') {
    tilted.rotation.set(.50, 0, .52, 'ZXY');
    const d = new THREE.Mesh(new THREE.PlaneGeometry(R * 4.4, R * 4.4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: G.PLANET_VS, fragmentShader: G.GALAXY_FS, side: THREE.DoubleSide, ...joinedOne }));
    d.renderOrder = 1; tilted.add(d);
    const n = Q.low ? 5000 : 11000, P = [], X = [], C = [];
    for (let i = 0; i < n; i++) { const q = Math.pow(r(), .75), qo = r() < .5 ? 0 : Math.PI, a = Math.log(q + .03) * 3.4 + qo + (r() + r() - 1) * .75, ql = q * R * 2.1;
      P.push(Math.cos(a) * ql, (r() + r() + r() - 1.5) * (.5 + 1.6 * Math.exp(-q * 7)), Math.sin(a) * ql); const y = Math.pow(r(), 7);
      X.push(.09 + .32 * y, .5 + 2 * y, r() * 6.28, 1 + Math.floor(r() * 6));
      C.push(...(q < .25 ? [1, .78, .5] : r() < .7 ? [.6, .74, 1] : [1, .7, .55])); }
    tilted.add(points(U, P, X, C)); g.add(ray(U, new THREE.Color(1, .78, .5), R * .9)); J.extent = 2;
    const small = ray(U, new THREE.Color(.9, .85, .9), R * .28); small.position.set(5, -7, 5); g.add(small);   // M110
  } else {
    const cluster = o.shape === 'cluster', A = cluster ? new THREE.Color(.10, .24, .75) : new THREE.Color(.95, .20, .30), B = cluster ? new THREE.Color(.25, .45, 1) : new THREE.Color(.24, .55, .62);
    const layerCount = cluster ? 3 : Q.low ? 5 : 7;
    for (let i = 0; i < layerCount; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uSoft: { value: 1 }, uNear: U.uNear, uLayer: { value: i * .37 + (cluster ? 4 : 0) }, uA: { value: A }, uB: { value: B }, uO: { value: R * 2.3 } }, vertexShader: G.RAY_VS, fragmentShader: G.FOG_FS, ...joinedOne }));
      m.position.z = (i / (layerCount - 1) - .5) * -14; m.frustumCulled = false; m.renderOrder = 1; m.share = (cluster ? .55 : 1.5) / layerCount;
      (J.layers ||= []).push(m); g.add(m); }
    const P = [], X = [], C = [], n = cluster ? 260 : 420;
    for (let i = 0; i < n; i++) { const q = Math.pow(r(), .7) * R * 1.9, a = r() * 6.283, z = (r() - .5) * 16, y = Math.pow(r(), 6);
      P.push(Math.cos(a) * q, Math.sin(a) * q, z); X.push(.16 + .5 * y, .8 + 2.5 * y, r() * 6.28, 1 + Math.floor(r() * 6));
      C.push(...(r() < .7 ? [.6, .76, 1] : [1, .82, .66])); }
    g.add(points(U, P, X, C));
    // The nine bright stars of the Pleiades (close to their real places), the Trapezium in Orion
    const primary = cluster ? [[0, 0, 1.25], [7.6, .9, .85], [7.9, 3.0, .5], [-5.0, 1.2, .9], [-4.2, -5.0, .85], [-8.6, 1.0, .85], [-7.0, 5.0, .65], [-9.4, 4.4, .45], [-4.6, 6.0, .4]] : [[.2, .9, .5], [.95, .4, .42], [-.5, .3, .38], [.35, -.35, .4]];
    for (const [x, y, k] of primary) { const m = ray(U, blue, R * k * (cluster ? .75 : .45), { rays: cluster ? 2.4 : 1.4 });
      m.position.set(x, y, 1 + k * 2); g.add(m); }
    J.extent = 1.9;
  }

  const qt = new THREE.Quaternion();
  // sun: direction in world axes; turn: spin angle in radians, near: approach 0..1
  J.update = ({ sun, turn, phase, px, approach = 0, soft = 1 }) => {
    U.uTurn.value = -turn * J.speed;   // forward spin: left to right (north is up)
    U.uPhase.value = phase; U.uPx.value = px; U.uNear.value = approach; U.uSoft.value = soft; U.uQd.value.copy(sun).normalize();
    tilted.updateWorldMatrix(true, false); tilted.getWorldQuaternion(qt).invert(); U.uQ.value.copy(sun).normalize().applyQuaternion(qt);
    if (J.layers) for (const m of J.layers) m.material.uniforms.uSoft.value = soft * m.share;
  };
  // surface: the distant glow of a star (0) becomes a ball up close (1)
  J.surface = (k) => { if (!J.crown) return; J.crown.visible = k > .001; J.core.visible = k < .999; J.crown.u.uColor.value = J.colorT ||= temperature(o.K);
    J.core.u.uRay.value = 2.6 * (1 - k); J.crown.u.uRay.value = 1.3; J.ball.scale.setScalar(Math.max(.001, k));
    if (o.id === 'altair') J.ball.scale.y *= .8; J.core.scale.setScalar(Math.max(.001, 1 - k)); J.crown.scale.setScalar(Math.max(.001, k)); };
  J.layer = (...n) => g.traverse((x) => { x.layers.disableAll(); n.forEach((i) => x.layers.enable(i)); });
  return J;
}
