// The shape of the tree: 8 bands rise from the pattern and twist into a trunk, then branches, leaves, flowers. The seed and proportions come from the record
import * as THREE from 'three';
import { mulberry32, lerp, ease } from '../shared/utils.js';
import { Tube, V, curve } from './tubes.js';
import { RINGS, HM, SURFACE, bandAngle } from './sizes.js';

const UP = V(0, 1, 0);
export const center = (t, o = V()) => o.set(-.27 * Math.sin(t * 5.0 + .15) * (1 - .30 * t) + .02, SURFACE + t * 1.56, .09 * Math.sin(t * 4.1));
export function makeTree({ seed, wide, tall, leaf, tint, flower, twist }) {
  const r = mulberry32(seed), gold = new Tube(), core = new Tube(), B = [], C = [];
  const trunk = (t) => t * .30 + .13;   // height on the trunk -> birth time
  // trunk: every strand follows its own ring and turns upward in the center
  for (let k = 0; k < RINGS; k++) {
    const f = bandAngle(k), P = [], e = k % 2 ? 1 : -1;
    for (const b of [1.75, 1.35, 1, .68, .42]) { const a = f + Math.PI + b * e; P.push(V((Math.cos(f) + Math.cos(a)) * HM, SURFACE + .004 + .03 * (1 - b / 1.75), (Math.sin(f) + Math.sin(a)) * HM)); }
    const f0 = Math.atan2(P[4].z, P[4].x);
    for (let i = 1; i <= 9; i++) { const t = i / 9 * .98, c = center(t), q = f0 + twist * t * Math.PI * .8, rr = lerp(.36, .15, ease(0, .6, t)) * (1 + .1 * Math.sin(k * 2.3)); P.push(V(c.x + Math.cos(q) * rr, c.y - .05 * (1 - t), c.z + Math.sin(q) * rr)); }
    const yo = .050 + .016 * r(); gold.add(curve(P, 86), (u) => u < .3 ? lerp(.014, yo * 1.25, ease(0, .3, u)) : lerp(yo * 1.25, yo * .72, ease(.35, 1, u)), (u) => u < .3 ? u / .3 * .13 : trunk((u - .3) / .7), 8);
  }
  core.add(Array.from({ length: 40 }, (_, i) => center(-.03 + i / 39 * 1.02)), (u) => lerp(.335, .135, ease(0, .55, u)) * (1 + .5 * Math.exp(-u * 14)), (u) => trunk(u) + .01, 14);

  const leaves = (p, dir, s0, k) => {   // leaves in pairs along a twig
    const side = V().crossVectors(dir, V(r() - .5, .35, 1.1)).normalize();
    const e = k % 2 ? 1 : -1, d = dir.clone().multiplyScalar(.62 + r() * .25).addScaledVector(side, e * (.75 + r() * .3)).addScaledVector(UP, .10); d.normalize();
    const n = V((r() - .5) * .9, .35 + r() * .35, 1).addScaledVector(d, 0); n.addScaledVector(d, -n.dot(d)).normalize();
    B.push({ p: p.clone(), d, n, k: (.30 + r() * .14) * leaf, s: s0, phaseShift: r() * 6.28, tint: tint + (r() - .5) * .14 });
  };
  const twig = (p, dir, uz, rad, s0, level, bent) => {
    const n = 12, P = [p.clone()], d = dir.clone().normalize(), side = V().crossVectors(d, V(0, 0, 1)).normalize();
    for (let i = 0; i < n; i++) { const t = i / n; d.addScaledVector(side, bent * .115).addScaledVector(UP, .055 - .05 * t).addScaledVector(V(r() - .5, r() - .5, r() - .5), .10).normalize(); P.push(P[i].clone().addScaledVector(d, uz / n)); }
    const s1 = Math.min(.86, s0 + uz * .17), E = curve(P, level ? 18 : 30), S = (u) => lerp(s0, s1, u);
    const w = (u) => Math.max(.0085, lerp(rad, rad * (level > 1 ? .28 : .42), u));
    if (level) gold.add(E, w, S, level > 1 ? 5 : 7);
    else {   // thick branch: three strands wound together with teal light between them
      for (let k = 0; k < 3; k++) gold.add(E.map((c, i) => { const u = i / (E.length - 1), a = k * 2.094 + u * twist * 2.6, q = w(u) * .72, t = V().subVectors(E[Math.min(i + 1, E.length - 1)], E[Math.max(i - 1, 0)]).normalize(), x = V().crossVectors(t, V(0, .2, 1)).normalize(), y = V().crossVectors(t, x); return c.clone().addScaledVector(x, Math.cos(a) * q).addScaledVector(y, Math.sin(a) * q); }), (u) => w(u) * .62, S, 6);
      core.add(E, (u) => w(u) * .74, (u) => S(u) + .01, 6);
    }
    const pt = (u) => E[Math.round(u * (E.length - 1))], yo = (u) => { const i = Math.round(u * (E.length - 1)); return V().subVectors(E[Math.min(i + 1, E.length - 1)], E[Math.max(i - 1, 0)]).normalize(); };
    if (level < 2) {
      const m = level ? 2 : 4;
      for (let i = 0; i < m; i++) {
        const u = lerp(level ? .34 : .36, .94, i / (m - 1)), t = yo(u), e = (i % 2 ? 1 : -1), y2 = V().crossVectors(t, V((r() - .5) * .8, (r() - .5) * .8, 1)).normalize();
        twig(pt(u), t.clone().multiplyScalar(.75).addScaledVector(y2, e * (.72 + r() * .3)).addScaledVector(V(0, 0, 1), (r() - .5) * .9), uz * (level ? .46 : .50) * (.8 + r() * .4), w(u) * .66, S(u), level + 1, -e * (.5 + r() * .7));
      }
    }
    const nb = level === 1 ? 2 : 1 + (level === 0); for (let i = 0; i < nb; i++) { const u = nb > 1 ? lerp(level ? .36 : .5, .90, i / (nb - 1)) : .55; leaves(pt(u), yo(u), S(u) + .03, i); }
    const t = yo(1); if (level) C.push({ p: E[E.length - 1].clone(), d: t, s: s1 }); B.push({ p: E[E.length - 1].clone(), d: t.clone(), n: V((r() - .5) * .7, .3, 1).addScaledVector(t, 0).normalize(), k: (.33 + r() * .12) * leaf, s: s1, phaseShift: r() * 6.28, tint: tint + (r() - .5) * .1 });
  };
  // main branches: [place on the trunk, direction x y z, length, bend]
  for (const [t, x, y, z, uz, eg] of [[.70, -1, .42, .12, 1.78, -.62], [.76, 1, .30, .16, 1.8, .62], [.88, -.95, .72, -.2, 1.78, -.62], [.92, .95, .80, .1, 1.8, .62], [.97, .18, 1.2, -.08, 1.62, .30], [.86, -.35, .55, .85, .95, -.4], [.88, .3, .8, -.85, 1.2, .3]])
    twig(center(t), V(x * wide, y * tall, z).normalize(), uz * (.94 + r() * .12) * (Math.abs(x) > .5 ? wide : tall), .072, trunk(t) - .02, 0, eg);
  // flowers: on front and upper tips, far from each other
  const flowers = []; C.sort((a, b) => (b.p.z * .5 + r() * .8) - (a.p.z * .5 + r() * .8));
  for (const c of C) { if (flowers.length >= flower) break; if (c.p.y < 1.5 || flowers.some((g) => g.p.distanceTo(c.p) < .5)) continue; flowers.push({ p: c.p, d: V(c.d.x * .5, .75, .75).normalize(), s: Math.min(.93, c.s + .07), k: .20 + r() * .06, phaseShift: r() * 6.28 }); }
  return { gold: gold.geo(), core: core.geo(), leaves: B, flowers };
}
