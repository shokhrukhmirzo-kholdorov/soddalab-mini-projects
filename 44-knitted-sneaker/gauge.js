// Golden measuring tools: arcs, their marks, beads and a length ruler
import * as THREE from 'three';
import { ease } from '../shared/utils.js';
import { colorize, clip } from './curve.js';

export function buildGauge() {
  const gold = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: 1, roughness: .24, emissive: 0x8a5210,
    emissiveIntensity: .8 }),
    G = new THREE.Group(), arcs = [], COLOR = 0xffc870;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), D = .90;   // the height of the foot sole above the floor
  // f(u) a point; marks: their number and length, away from the center
  const arc = (f, { n = 110, closed = false, mark = 0, uz = .07, m = V(0, 0, 0), r = .0085, beginning = 0, endOf = .4 }) => {
    const g = new THREE.TubeGeometry({ __proto__: THREE.Curve.prototype, getPoint: (u, o = V(0, 0, 0)) => o.copy(f(u)), arcLengthDivisions: 200 }, n,
      r, 6, closed),
      t = new THREE.Mesh(colorize(g, COLOR), gold);
    G.add(t);
    let b = null; const place = [];
    if (mark) { b = new THREE.InstancedMesh(colorize(new THREE.CylinderGeometry(.0055, .0055, 1, 5), COLOR), gold, mark); b.frustumCulled = false;
      for (let i = 0; i < mark; i++) { const p = f(i / (closed ? mark : mark - 1)), d = p.clone().sub(m).normalize(), l = uz * (i % 5 ? .6 : 1);
        place.push({ p: p.addScaledVector(d, l / 2), q: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), l }); } G.add(b);
      }
    arcs.push({ t, b, place, amount: g.index.count, beginning, endOf });
  };
  const ay = (cx, cy, rx, ry, a0, a1, z, og = 0) => (u) => { const a = a0 + (a1 - a0) * u;
    return V(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z + Math.cos(a) * og); };
  arc((u) => V(Math.cos(u * 6.2832) * 1.62, .035, Math.sin(u * 6.2832) * .80),
    { closed: true, n: 180, mark: 84, uz: .10, m: V(0, .035, 0), endOf: .55 });
  arc(ay(.02, .52 + D, .80, .80, Math.PI * 1.04, -.30, .62), { mark: 40, m: V(.02, .52 + D, .62), beginning: .1, endOf: .65 });
  arc(ay(-.08, .98 + D, 1.02, 1.02, Math.PI * .98, Math.PI * .47, .50), { mark: 20, m: V(-.08, .98 + D, .5), beginning: .2, endOf: .7 });
  arc((u) => { const a = -.35 + u * 3.7; return V(-.62 - .10 * Math.sin(a), .10 + D + Math.sin(a) * .58, Math.cos(a) * .66); },
    { beginning: .3, endOf: .75 });
  arc((u) => { const a = -.4 + u * 3.7; return V(-.22 - .10 * Math.sin(a), .16 + D + Math.sin(a) * .80, Math.cos(a) * .64); },
    { beginning: .35, endOf: .8, mark: 16, uz: .05, m: V(-.22, .22 + D, 0) });
  arc((u) => { const a = -1.9 + u * 2.6; return V(1.02 + Math.cos(a) * .66, .42 + D + Math.sin(a) * .34, .42 * Math.cos(a) + .1); },
    { mark: 16, uz: .06, m: V(1.02, .42 + D, .1), beginning: .4, endOf: .85 });
  arc(ay(-1.15, .14 + D, .46, .46, Math.PI * .95, Math.PI * .45, .30), { mark: 9, uz: .05, m: V(-1.15, .14 + D, .3), beginning: .4, endOf: .85 });
  arc((u) => V(-.08, .04 + u * (2.02 + D), .62), { n: 4, r: .007, beginning: .05, endOf: .5 });
  const beads = new THREE.InstancedMesh(colorize(new THREE.SphereGeometry(.036, 18, 12), COLOR), gold, 7),
    MJ = [[-.08, .04, .62, .1], [-.08, .24, .62, .15], [-.08, 1.32 + D, .62, .4], [-.08, 2.0 + D, .62, .5], [-1.10, 1.04 + D, .50, .6],
      [-1.60, .21 + D, .30, .7], [.785, .28 + D, .62, .55]];
  beads.frustumCulled = false;
  G.add(beads);
  const M = new THREE.Matrix4(), S = V(1, 1, 1), I = new THREE.Quaternion();
  // ruler: two ends and a center line
  const ruler = () => { const g = new THREE.Group(), y = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.15, .42), fog: false }), gapM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .62, .10), fog: false }),
    a = new THREE.Mesh(new THREE.BoxGeometry(1, .022, .022), y), b = new THREE.Mesh(new THREE.BoxGeometry(.022, .15, .022), y), c = b.clone(),
      d = new THREE.Mesh(new THREE.BoxGeometry(1, .062, .03), gapM), e = new THREE.Mesh(new THREE.BoxGeometry(.018, .24, .03), gapM);
    g.add(a, b, c, d, e);
    // difference: the part longer than the shorter foot, marked with a reddish piece on three sides
    g.update = (uz, k, power, difference = 0) => { d.visible = e.visible = difference > .004; d.scale.x = Math.max(.001, difference); d.position.x = -uz * k / 2 + difference / 2; e.position.x = -uz * k / 2 + difference;
      g.visible = k > .002; const l = Math.max(.001, uz * k); a.scale.x = l; b.position.x = -l / 2;
      c.position.x = l / 2; b.scale.y = c.scale.y = ease(0, .3, k); y.color.setRGB(1.0 + .9 * power, .54 + .50 * power, .10 + .08 * power); };
    return g; };
  return {
    G, ruler, gold,
    update(k) {
      G.visible = k > .001;
      for (const y of arcs) { const f = clip((k - y.beginning) / (y.endOf - y.beginning)); y.t.geometry.setDrawRange(0, Math.floor(y.amount * f / 36) * 36);
        y.place.forEach((j, i) => { S.set(1, Math.max(1e-4, j.l * ease(i / y.place.length, i / y.place.length + .12, f * 1.12)), 1);
          y.b.setMatrixAt(i, M.compose(j.p, j.q, S)); });
        if (y.b) y.b.instanceMatrix.needsUpdate = true; }
      MJ.forEach(([x, y, z, b], i) => { const s = Math.max(1e-4, ease(b, b + .2, k));
        beads.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), I, S.set(s, s, s))); });
      beads.instanceMatrix.needsUpdate = true;
    },
  };
}
