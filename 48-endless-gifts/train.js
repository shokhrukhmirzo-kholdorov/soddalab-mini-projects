// A tiny red steam engine with three carriages: it runs on an oval track and leaves white steam
import * as THREE from 'three';
import { Builder, G } from './builder.js';
import { Smoke } from './particles.js';
import { ease } from './utils.js';
import { glowSprite } from './nature.js';

const RED = 0x9c1410, BLACK = 0x1b1514, GOLD = 0xd9a04a, SNOW = 0xf0eeec, WARM = new THREE.Color(2.3, 1.12, .30), WARM2 = new THREE.Color(1.7, .74, .17);
export function buildTrain({ parent, rx, rz, cz, y0, Q, tree = [0, 0] }) {
  const paint = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, metalness: .15, clearcoat: .7, clearcoatRoughness: .2 }), glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const g = new THREE.Group(); parent.add(g); const PI = Math.PI, W = .125;
  const wheels = (y, x, r) => { for (const z of [-1, 1]) { y.add(G.tube, BLACK, [x, r + .012, z * .045], [r, .012, r], [PI / 2, 0, 0]); y.add(G.tube, GOLD, [x, r + .012, z * .0505], [r * .86, .004, r * .86], [PI / 2, 0, 0]); y.add(G.tube, 0x5d1210, [x, r + .012, z * .0522], [r * .70, .004, r * .70], [PI / 2, 0, 0]); for (let k = 0; k < 3; k++) y.add(G.box, GOLD, [x, r + .012, z * .0545], [r * 1.4, r * .15, .003], [0, 0, k * PI / 3]); y.add(G.tube, GOLD, [x, r + .012, z * .0565], [r * .26, .008, r * .26], [PI / 2, 0, 0]); } };
  const locomotive = () => {
    const y = new Builder(), n = new Builder(), o = new THREE.Group();
    y.add(G.box, BLACK, [0, .045, 0], [.40, .026, .10]); for (const x of [-.13, -.05, .03]) wheels(y, x, .036); for (const x of [.11, .16]) wheels(y, x, .022); for (const z of [-1, 1]) { y.add(G.box, 0xd8c4a0, [-.045, .036, z * .066], [.20, .011, .005]); y.add(G.tube, RED, [.105, .062, z * .058], [.018, .055, .018], [0, 0, PI / 2]); y.add(G.tube, GOLD, [.134, .062, z * .058], [.019, .006, .019], [0, 0, PI / 2]); y.add(G.box, GOLD, [-.01, .064, z * .055], [.36, .006, .006]); y.add(G.box, GOLD, [.045, .128, z * .053], [.20, .005, .005]); }
    y.add(G.tube, RED, [.055, .108, 0], [.050, .22, .050], [0, 0, PI / 2]); y.add(G.tube, BLACK, [.18, .108, 0], [.053, .05, .053], [0, 0, PI / 2]);
    for (const x of [-.04, .03, .10, .155]) y.add(G.tube, GOLD, [x, .108, 0], [.052, .008, .052], [0, 0, PI / 2]);
    y.add(G.cone, BLACK, [.178, .188, 0], [.030, .085, .030], [PI, 0, 0]); y.add(G.tube, GOLD, [.178, .224, 0], [.028, .008, .028]); y.add(G.ball, GOLD, [.09, .160, 0], [.024, .026, .024]); y.add(G.tube, RED, [.02, .165, 0], [.018, .03, .018]);
    y.add(G.box, RED, [-.115, .138, 0], [.13, .13, W]); y.add(G.box, GOLD, [-.115, .086, 0], [.134, .008, W + .004]); y.add(G.box, BLACK, [-.115, .208, 0], [.16, .014, W + .028]); y.add(G.ball, SNOW, [-.115, .216, 0], [.076, .020, W / 2 + .010]); y.add(G.box, GOLD, [-.115, .199, 0], [.136, .005, W + .008]); y.add(G.ball, SNOW, [.05, .156, 0], [.035, .010, .024]);
    y.add(G.box, RED, [.225, .042, 0], [.02, .035, .115]); y.add(G.roof, BLACK, [.245, .010, 0], [.10, .03, .05], [0, PI / 2, 0]);
    n.add(G.tube, new THREE.Color(5, 3.8, 2), [.207, .108, 0], [.024, .01, .024], [0, 0, PI / 2]); for (const z of [-1, 1]) for (const x of [-.143, -.09]) { n.add(G.box, WARM, [x, .158, z * W / 2], [.034, .042, .004]); y.add(G.box, GOLD, [x, .158, z * (W / 2 - .0005)], [.042, .050, .003]); y.add(G.box, 0x4a1a10, [x, .158, z * (W / 2 + .001)], [.003, .042, .004]); } for (const z of [-1, 1]) n.add(G.box, WARM, [-.049, .160, z * .040], [.004, .034, .026]);
    y.add(G.tube, GOLD, [.203, .108, 0], [.030, .012, .030], [0, 0, PI / 2]); o.add(y.build(paint), n.build(glow, false)); return o; };
  const carriage = () => {
    const y = new Builder(), n = new Builder(), o = new THREE.Group(), L = .35;
    y.add(G.box, BLACK, [0, .046, 0], [L, .022, .10]); for (const x of [-.12, -.075, .075, .12]) wheels(y, x, .024);
    y.add(G.box, RED, [0, .115, 0], [L, .115, W]); y.add(G.box, GOLD, [0, .082, 0], [L + .003, .006, W + .004]); y.add(G.box, GOLD, [0, .165, 0], [L + .003, .006, W + .004]);
    y.add(G.tube, 0x5d1210, [0, .168, 0], [.032, L + .02, .068], [0, 0, PI / 2]); y.add(G.tube, SNOW, [0, .1765, 0], [.031, L, .058], [0, 0, PI / 2]); for (const x of [-.10, 0, .10]) { y.add(G.tube, GOLD, [x, .209, 0], [.011, .016, .011]); y.add(G.ball, SNOW, [x, .218, 0], [.014, .007, .014]); } y.add(G.box, GOLD, [0, .064, 0], [L + .003, .004, W + .003]); for (const e of [-1, 1]) { y.add(G.box, GOLD, [e * L / 2, .115, W / 2], [.007, .115, .007]); y.add(G.box, GOLD, [e * L / 2, .115, -W / 2], [.007, .115, .007]); y.add(G.box, BLACK, [e * (L / 2 + .015), .048, 0], [.04, .010, .012]); }
    for (const z of [-1, 1]) { for (let i = 0; i < 6; i++) { const x = -.135 + i * .054; n.add(G.box, i % 3 === 1 ? WARM2 : WARM, [x, .126, z * W / 2], [.032, .046, .004]); y.add(G.box, GOLD, [x, .126, z * (W / 2 - .0005)], [.040, .054, .003]); y.add(G.box, 0x4a1a10, [x, .138, z * (W / 2 + .001)], [.032, .003, .004]); y.add(G.box, 0x4a1a10, [x, .126, z * (W / 2 + .001)], [.003, .046, .004]); } }
    o.add(y.build(paint), n.build(glow, false)); return o; };
  const V = [locomotive(), carriage(), carriage(), carriage()]; g.add(...V); const K = 1.38, offsets = [0, .43, .81, 1.19].map((x) => x * K); for (const o of V) o.scale.setScalar(K);
  // headlight: a bright disk and a cone of light that fades ahead
  const fg = new THREE.CylinderGeometry(.13, .018, .62, 24, 8, true).rotateZ(-PI / 2).translate(.52, 0, 0), fp = fg.attributes.position, fc = new Float32Array(fp.count * 3); for (let i = 0; i < fp.count; i++) { const u = (fp.getX(i) - .21) / .62, k = .30 * Math.pow(1 - u, 2.2); fc.set([k * 1.5, k, k * .45], i * 3); } fg.setAttribute('color', new THREE.BufferAttribute(fc, 3));
  const headlight = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); headlight.position.y = .100; headlight.rotation.z = -.05; const fy = glowSprite(0xffc070, .26, 1.5); fy.position.set(.235, .108, 0); V[0].add(headlight, fy);
  // table of distances along the track
  const N = 720, S = [0]; let px = rx, pz = 0; for (let i = 1; i <= N; i++) { const a = i / N * 2 * PI, x = Math.cos(a) * rx, z = Math.sin(a) * rz; S.push(S[i - 1] + Math.hypot(x - px, z - pz)); px = x; pz = z; } const L = S[N];
  const pointAt = (s, o) => { s = ((s % L) + L) % L; let i = Math.floor(s / L * N); while (i > 0 && S[i] > s) i--; while (S[i + 1] < s) i++; const a = (i + (s - S[i]) / (S[i + 1] - S[i])) / N * 2 * PI; o.x = Math.cos(a) * rx; o.z = cz + Math.sin(a) * rz; o.y = y0; return o; };
  const steam = new Smoke(Q.lite ? 24 : 30, { light: 0xfff4ea, shadow: 0xa39a9c, power: 1.0 }); parent.add(steam);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), cam = new THREE.Vector3(); const nb = Q.lite ? 24 : 30, RATE = 12;
  // the front of the oval (largest z) is at s = L/4; the engine is there at 14.4 s
  const track = (t) => L * .25 - (t - 14.4) * .62;   // runs to the right
  return { update(s) {
    const d = track(s.t); V.forEach((o, i) => { pointAt(d + offsets[i] - .13, A); pointAt(d + offsets[i] + .13, B); o.position.copy(A).add(B).multiplyScalar(.5); o.position.y = y0 + .002 * Math.sin(s.t * 23 + i); o.rotation.y = Math.atan2(-(A.z - B.z), A.x - B.x); });
    // steam fades where it passes in front of the tree: the lights and the foot of the tree stay visible
    parent.worldToLocal(cam.copy(s.camera.position)); const ax = tree[0] - cam.x, az = tree[1] - cam.z, al = Math.hypot(ax, az), clear = (p) => { const x = p.x - cam.x, z = p.z - cam.z, ahead = (x * ax + z * az) / al; return ahead > al ? 1 : ease(.36, .74, Math.abs(x * az - z * ax) / ahead); };
    for (let i = 0; i < nb; i++) { const age = ((s.t * RATE + i) % nb) / RATE, id = ((Math.floor((s.t * RATE + i) / nb) * nb - i) % 240 + 240) % 240; pointAt(track(s.t - age) - .178 * K, A); const k = age / (nb / RATE), r = Math.sin(id * 12.9) * .5;
      steam.put(i, A.x + r * .14 * k - .16 * k, y0 + .33 + .55 * Math.pow(k, .7), A.z + Math.cos(id * 7.3) * .07 * k - .08 * k, .08 + .27 * Math.pow(k, .6), .97 * Math.pow(1 - k, 2.3) * Math.min(1, age * 12) * clear(A), (id * .137) % 1); } steam.commit();
  } };
}
