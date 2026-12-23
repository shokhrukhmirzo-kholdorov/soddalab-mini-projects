// Hall: layered round arches, bright lines, a glossy floor and a rising platform
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';

export const R_INSIDE = 1.72, R_OUTER = 2.32;
export const ENVIRONMENT = { sky: 0x8a7868, power: .72,
  cards: [[12, 7, 0xfff4e6, 3.6, 0, 12, 5], [3.2, 11, 0xffffff, 6.5, -11, 4, 6], [2.4, 10, 0xffdfb8, 5, 12, 3, 1],
    [12, 5, 0xffe2c0, 2.4, 0, 4, -13], [24, 24, 0xb59f8b, .55, 0, -13, 0], [16, 7, 0xfff6ec, 1.0, 0, 6, 15]] };

export function buildHall({ scene, cream, Q }) {
  const G = new THREE.Group(); scene.add(G);
  const bo = new THREE.MeshBasicMaterial({ vertexColors: true }), M = [.52, 2.35];   // the center of the arches
  const paint = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const [k, s] = f(p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = lerp(.47, .96, s) * k;
      c[i * 3 + 1] = lerp(.37, .72, s) * k; c[i * 3 + 2] = lerp(.29, .48, s) * k; } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g; };
  // [inner r, outer r, z]: deeper towards the inside
  const Q4 = [[0, 2.5, -7.4], [2.5, 3.5, -6.4], [3.5, 5.0, -5.5], [5.0, 16, -4.7]],
    ray = (d, k = 1) => k * (Math.exp(-d * 2.6) * .85 + Math.exp(-d * .8) * .35);
  Q4.forEach(([a, b, z], i) => {
    const g = new THREE.RingGeometry(Math.max(a, .001), b, 128, 28);
    paint(g,
      (x, y) => { const r = Math.hypot(x, y), f = Math.atan2(y, x), y0 = y + M[1], side = .62 + .38 * Math.cos(f - 2.5),
        n = ray(b - r, i < 3 ? 1 : 0) * side, fall = i === 0 ? .92 - .18 * r / b : .70 - .06 * i;
        return [(fall + n * .62) * lerp(.74, 1.04, ease(-.4, 4.2, y0)), Math.min(1, n * 1.1)]; });
    const o = new THREE.Mesh(g, bo); o.position.set(M[0], M[1], z); G.add(o);
    if (i < 3) {   // the wall up to the next layer and its bright border
      const zz = Q4[i + 1][2], c = new THREE.CylinderGeometry(b, b, zz - z, 128, 6, true); c.rotateX(Math.PI / 2);
      const d = new THREE.Mesh(paint(c,
        (x, y, q) => { const f = Math.atan2(y, x), t = .5 - q / (zz - z), side = .62 + .38 * Math.cos(f - 2.5);
          return [.62 + 1.0 * Math.exp(-(1 - t) * 1.6) * side * .9, .75 * side]; }),
        new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
      d.position.set(M[0], M[1], (z + zz) / 2);
      G.add(d);
      const led = new THREE.Mesh(paint(new THREE.TorusGeometry(b - .035, .028, 6, 160),
        (x, y) => [1.5 + 2.6 * ease(-.2, 1, Math.cos(Math.atan2(y, x) - 2.5)), .92]),
        bo);
      led.position.set(M[0], M[1], z + .06);
      G.add(led);
    }
  });
  // floor: has a round hole for the platform
  const floorR = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .34, metalness: 0 });
  const pg = new THREE.RingGeometry(R_OUTER + .012, 17, 128, 30); pg.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(paint(pg, (x, y, z) => { const n = Math.exp(-Math.max(0, z + 4.7) * .55); return [.66 + .22 * n, .12 + .3 * n]; }),
    floorR);
  floor.receiveShadow = true;
  G.add(floor);
  const well = new THREE.CylinderGeometry(R_OUTER + .012, R_OUTER + .012, 5.6, 96, 14, true); well.translate(0, -2.8, 0);
  G.add(new THREE.Mesh(paint(well, (x, y) => [.85 * Math.exp(y * .55), .25]),
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const bottom = new THREE.CircleGeometry(R_OUTER + .1, 48);
  bottom.rotateX(-Math.PI / 2);
  bottom.translate(0, -5.5, 0);
  G.add(new THREE.Mesh(paint(bottom, () => [.015, 0]), bo));
  // side stairs
  for (const [x, z, w, h, d] of [[-5.3, -3.2, 3.2, .42, 1.6], [-6.1, -3.9, 3, .84, 1], [5.6, -3.0, 3.1, .46, 1.7],
    [6.6, -3.8, 3, .95, 1]]) { const o = new THREE.Mesh(softBox(w, h, d, .035, [.60, .49, .395]), cream);
    o.position.set(x, h / 2, z); o.castShadow = o.receiveShadow = true; G.add(o); }

  // platform: the inner disc and the outer ring rise separately
  const disk = (r0, r1, uz) => { const f = .035, P = [[r0, 0], [r1 - f, 0], [r1 - f * .3, -f * .3], [r1, -f], [r1, -uz]];
    if (r0 > 0) P.unshift([r0, -uz], [r0, -f], [r0 + f * .3, -f * .3]);
    const g = new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(...p)).reverse(), 128), n = g.attributes.position.count,
    c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const y = g.attributes.position.getY(i), k = y < -.03 ? lerp(.9, .55, ease(0, -1.2, y)) : 1; c[i * 3] = .62 * k;
      c[i * 3 + 1] = .51 * k; c[i * 3 + 2] = .415 * k; } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g; };
  const platformM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), inside = new THREE.Mesh(disk(0, R_INSIDE, 3.4), platformM),
    outer = new THREE.Mesh(disk(R_INSIDE + .012, R_OUTER, 3.4), platformM);
  for (const o of [inside, outer]) { o.castShadow = o.receiveShadow = true; G.add(o); }

  // lamps: their number does not change
  const keys = new THREE.DirectionalLight(0xfff1df, 2.7);
  keys.position.set(-4, 8.5, 6);
  keys.castShadow = true;
  keys.shadow.mapSize.setScalar(Q.shadow);
  keys.shadow.bias = -.0004;
  keys.shadow.normalBias = .018;
  keys.shadow.radius = 5;
  Object.assign(keys.shadow.camera, { left: -4.2, right: 4.2, top: 4.6, bottom: -3.4, near: 1, far: 20 });
  keys.target.position.set(0, 1.2, 0);
  scene.add(keys, keys.target);
  const outline = new THREE.DirectionalLight(0xffc890, 1.7); outline.position.set(5, 4.5, -6); scene.add(outline);
  const pointN = new THREE.PointLight(0xffb45c, 0, 5, 1.8); scene.add(pointN);
  return { inside, outer, keys, outline, pointN };
}

// a box with rounded edges (with vertex colors)
export function softBox(w, h, d, r, color) {
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.moveTo(-a, -b - r);
  s.lineTo(a, -b - r);
  s.absarc(a, -b, r, -Math.PI / 2, 0);
  s.lineTo(a + r, b);
  s.absarc(a, b, r, 0, Math.PI / 2);
  s.lineTo(-a, b + r);
  s.absarc(-a, b, r, Math.PI / 2, Math.PI);
  s.lineTo(-a - r, -b);
  s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s,
    { depth: Math.max(.001, d - 2 * r), bevelEnabled: true, bevelSize: 0.0001, bevelThickness: r, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -d / 2 + r);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set(color, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
