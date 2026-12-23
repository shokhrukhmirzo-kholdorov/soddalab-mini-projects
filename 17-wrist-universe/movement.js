// Movement: the center train (64/8 and 60/8, which makes 60 times) with four orbit wheels and the side axles that drive them.
// In every pair the tooth modules are equal, the center distance is the sum of the radii, and the angles mesh tooth to tooth.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { metalMat, slabMat, rubyMat } from './materials.js';
import { buildPlanet } from './sky.js';

const D2 = Math.PI * 2;
export const CENTER = { N: 64, m: .0135 }, THIRD = { pin: 8, N: 60, m: .0125 }, FOURTH = { pin: 8, N: 50 };
export const ORBIT = [   // N teeth on the center wheel, L on the pinion of the side axle: N + L = 72
  { N: 24, L: 48, R: .86 }, { N: 32, L: 40, R: 1.28 }, { N: 40, L: 32, R: 1.78 }, { N: 48, L: 24, R: 2.36 }];
const OM = .0172, SIDE = OM * 36, YB = .7;   // distance and angle of the side axle

// the angle of wheel b that meshes with wheel a; al: the direction from a to b
export const meshAngle = (ta, Na, Nb, al) => al + Math.PI - Math.PI / Nb + (al - ta) * Na / Nb;

function toothed(N, m, { thick = .018, spoke = 5, hub = .05, hole = .014 } = {}) {
  const rp = N * m / 2, ra = rp + m * .92, rd = rp - m * 1.12, s = new THREE.Shape(), q = Math.PI / N;
  for (let i = 0; i < N; i++) {
    const a = i / N * D2, pt = [[rd, -.70], [rp, -.47], [ra - m * .12, -.27], [ra, -.15], [ra, .15], [ra - m * .12, .27], [rp, .47], [rd, .70]];
    pt.forEach(([r, k], j) => { const x = Math.cos(a + k * q) * r, y = Math.sin(a + k * q) * r; if (!i && !j) s.moveTo(x, y); else s.lineTo(x, y); });
  }
  s.closePath();
  const innermost = rd - Math.max(.022, m * 1.7);
  if (spoke && innermost > hub + .05) for (let i = 0; i < spoke; i++) {
    const y1 = .016 / innermost, y2 = .016 / hub, a = i / spoke * D2, b = a + D2 / spoke, h = new THREE.Path();
    h.absarc(0, 0, innermost, a + y1, b - y1, false); h.absarc(0, 0, hub + .012, b - y2, a + y2, true); h.closePath(); s.holes.push(h);
  }
  const t = new THREE.Path(); t.absarc(0, 0, hole, 0, D2, true); s.holes.push(t);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .0025, bevelThickness: .003, bevelSegments: 1, curveSegments: 14 });
  g.translate(0, 0, -thick / 2); return g;
}
function ringSlab(r0, r1, thick, hole) {
  const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, D2, false); const h = new THREE.Path(); h.absarc(0, 0, r0, 0, D2, true); s.holes.push(h);
  for (const [r, a, q] of hole) { const t = new THREE.Path(); t.absarc(Math.cos(a) * r, Math.sin(a) * r, q, 0, D2, true); s.holes.push(t); }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 72 }); g.translate(0, 0, -thick / 2); return g;
}

export function buildMechanism(Q) {
  const G = new THREE.Group(), copper = metalMat(0xe0a040, .30), lightGold = metalMat(0xf2c680, .27), steel = metalMat(0xb9c4d2, .27), pl = slabMat(), ruby = rubyMat();
  const mesh = (g, m, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const group = (z) => { const g = new THREE.Group(); g.userData.z = z; G.add(g); return g; };
  const axle = (r, h, x, y, z, parent, m = steel) => { const g = new THREE.CylinderGeometry(r, r, h, 20); g.rotateX(Math.PI / 2); const o = mesh(g, m, parent); o.position.set(x, y, z); return o; };
  const stone = (x, y, z, r, parent) => { const c = mesh(new THREE.TorusGeometry(r * 1.25, r * .38, 8, 24), lightGold, parent); c.position.set(x, y, z); const g = new THREE.SphereGeometry(r, 18, 10); g.scale(1, 1, .5); const o = mesh(g, ruby, parent); o.position.set(x, y, z); };

  // main plate and middle ring
  const slab = group(-.345); const t1 = [], t2 = [];
  for (let i = 0; i < 18; i++) t1.push([.90, i / 18 * D2, i % 3 ? .017 : .030]);
  for (let i = 0; i < 24; i++) t2.push([.925, i / 24 * D2 + .1, i % 4 ? .012 : .022]);
  mesh(ringSlab(.80, .972, .028, t1), pl, slab);
  for (let i = 0; i < 3; i++) { const g = new THREE.BoxGeometry(1.64, .10, .022, 1, 1, 1); const o = mesh(g, pl, slab); o.rotation.z = i / 3 * Math.PI + .35; o.position.z = -.002; }
  mesh(new THREE.CylinderGeometry(.16, .16, .034, 48).rotateX(Math.PI / 2), pl, slab); stone(0, 0, .02, .034, slab);
  const mid = group(-.215); mesh(ringSlab(.875, .972, .024, t2), pl, mid);

  // center -> third -> fourth (seconds) wheel
  const uz = group(-.27), d1 = (CENTER.N + THIRD.pin) * CENTER.m / 2, d2 = (THIRD.N + FOURTH.pin) * THIRD.m / 2, a1 = 3.75;
  const P3 = [Math.cos(a1) * d1, Math.sin(a1) * d1], uz4 = .545, bb = Math.acos((d1 * d1 + uz4 * uz4 - d2 * d2) / (2 * d1 * uz4)), a4 = a1 + bb, P4 = [Math.cos(a4) * uz4, Math.sin(a4) * uz4], a2 = Math.atan2(P4[1] - P3[1], P4[0] - P3[0]);
  const g1 = mesh(toothed(CENTER.N, CENTER.m), copper, uz); g1.position.z = -.03;
  const g3 = new THREE.Group(); g3.position.set(...P3, 0); uz.add(g3); mesh(toothed(8, CENTER.m, { thick: .03, spoke: 0 }), steel, g3).position.z = -.03; mesh(toothed(THIRD.N, THIRD.m), lightGold, g3).position.z = .008; axle(.013, .10, 0, 0, 0, g3); stone(...P3, .05, .022, uz);
  const g4 = new THREE.Group(); g4.position.set(...P4, 0); uz.add(g4); mesh(toothed(8, THIRD.m, { thick: .024, spoke: 0 }), steel, g4).position.z = .008; mesh(toothed(FOURTH.N, .0118, { spoke: 4 }), copper, g4).position.z = .036; axle(.012, .10, 0, 0, .01, g4); stone(...P4, .062, .02, uz);

  // balance wheel and its spring
  const balance = group(-.205), ab = 2.15, bg = new THREE.Group(); bg.position.set(Math.cos(ab) * .60, Math.sin(ab) * .60, 0); balance.add(bg);
  mesh(new THREE.TorusGeometry(.225, .013, 10, 72), lightGold, bg); for (let i = 0; i < 2; i++) mesh(new THREE.BoxGeometry(.44, .02, .012), lightGold, bg).rotation.z = i * Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = i / 12 * D2; const o = axle(.012, .03, Math.cos(a) * .242, Math.sin(a) * .242, 0, bg, copper); o.rotation.set(Math.PI / 2, 0, 0); }
  const sp = new THREE.CatmullRomCurve3(Array.from({ length: 140 }, (_, i) => { const a = i / 139 * D2 * 5, r = .035 + .12 * i / 139; return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, .014); })); const spring = mesh(new THREE.TubeGeometry(sp, 420, .0028, 5), steel, bg); stone(bg.position.x, bg.position.y, .03, .022, balance);

  // orbits
  const orb = ORBIT.map((o, i) => {
    const g = group(-.17 + i * .03), mark = new THREE.Group(), side = new THREE.Group(); g.add(mark, side);
    mesh(toothed(o.N, OM, { thick: .015, spoke: i ? 5 : 3, hub: .045 }), i % 2 ? lightGold : copper, mark); mesh(toothed(o.L, OM, { thick: .015, spoke: 4, hub: .045 }), i % 2 ? copper : steel, side);
    const draw = new THREE.Mesh(new THREE.TorusGeometry(1, .0042, 6, 200), lightGold); mark.add(draw); return { ...o, g, mark, side, draw, planet: [] };
  });
  const planet = [[0, 1.0, .095, 'ash'], [0, 4.3, .078, 'sand'], [1, 2.6, .115, 'sand'], [1, 5.6, .075, 'ash'], [2, 3.7, .235, 'emerald'], [2, .55, .165, 'mars'], [2, 2.15, .085, 'moon'], [3, 2.62, .36, 'gas'], [3, .42, .27, 'ringed'], [3, 3.72, .185, 'ground'], [3, 5.35, .135, 'ice']].map(([o, a, r, kind]) => {
    const p = buildPlanet(kind, r, Q); p.userData = { o, a, r, kind }; orb[o].mark.add(p); orb[o].planet.push(p); return p;
  });
  const shaft = mesh(new THREE.CylinderGeometry(.017, .017, 1, 24).rotateX(Math.PI / 2).translate(0, 0, .5), lightGold, G);

  const METAL = [copper, lightGold, steel, pl]; METAL.forEach((m) => { m.userData.c = m.color.clone(); });
  // state: exit 0..1 rises out of the case, p 0..1 assembly
  const ARC = { slab: .5, uz: .95, mid: 1.36, balance: 1.36 }, fall = (p, i) => ease(i * .115, i * .115 + .42, p);
  return {
    group: G, orb, planet, d1, d2,
    update({ exit, p, lay, amount, clock, narrow }) {
      const put = (g, arc, i, late = 0) => { const c = ease(late, late + .7, exit), d = fall(p, i); g.position.z = g.userData.z + arc * c * (1 - d); g.scale.setScalar(Math.max(.001, ease(0, .8, c) * lerp(1.42, 1, ease(.1, .8, d)))); return d; };
      put(slab, ARC.slab, 0, 0); put(uz, ARC.uz, .5, .06); put(mid, ARC.mid, 1.2, .1); put(balance, ARC.balance, 1.6, .12);
      g4.rotation.z = amount; const t3 = meshAngle(amount, 8, THIRD.N, a2 + Math.PI); g3.rotation.z = t3; g1.rotation.z = meshAngle(t3, 8, CENTER.N, a1 + Math.PI);
      bg.rotation.z = Math.sin(clock * D2 * 1.5) * 1.5; spring.scale.setScalar(1 + .08 * Math.sin(clock * D2 * 1.5));
      const soft = 1 - .62 * ease(.7, 1, p); METAL.forEach((m) => { m.envMapIntensity = .95 * soft; m.color.copy(m.userData.c).multiplyScalar(.35 + .65 * soft); });
      let tipOf = 0;
      orb.forEach((o, i) => {
        const d = put(o.g, 1.86 + i * .17, 1.7 + i * 1.0, .1 + i * .05), k = narrow ? .70 : 1; tipOf = Math.max(tipOf, o.g.position.z);
        o.side.rotation.z = lay; o.mark.rotation.z = meshAngle(lay, o.L, o.N, YB + Math.PI);
        const r = SIDE + .55 * (1 - ease(.45, .95, d)) * ease(.2, .9, exit); o.side.position.set(Math.cos(YB) * r, Math.sin(YB) * r, 0);
        const layer = lerp(1.42, 1, ease(.1, .8, d)), R = lerp(o.R * k / layer, OM * o.N * .5 * .82, ease(.25, 1, d)) * ease(.1 + i * .06, .75 + i * .06, exit); o.d = d; o.draw.scale.set(R, R, 1 - .5 * d); o.draw.visible = R > .01; o.Rk = R;
        for (const s of o.planet) { const u = s.userData; s.position.set(Math.cos(u.a) * R, Math.sin(u.a) * R, 0); s.scale.setScalar(Math.max(.001, lerp(1, .016 / u.r, ease(.3, 1, d)) * ease(.15 + i * .06, .85, exit) * (narrow ? .82 : 1) / layer)); }
      });
      const uz2 = Math.max(.02, tipOf + .3 + .32 * (1 - ease(.3, .8, p)) - .26 * p); shaft.position.z = -.33; shaft.scale.set(1, 1, Math.max(.05, lerp(.25, uz2 + .33, ease(0, .6, exit)) * (1 - p) + .27 * p));
      return shaft.position.z + shaft.scale.z;   // the tip of the axle: the sun stands here
    },
  };
}
