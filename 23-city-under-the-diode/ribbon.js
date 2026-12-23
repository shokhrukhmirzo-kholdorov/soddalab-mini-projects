// Red satin ribbon = a bookmark. In the city it wraps the dome of the diode and its end stretches to a far street,
// on the desk it is tied in a knot to the legs of the diode (or to a capacitor).
import * as THREE from 'three';
import { pattern, ease, lerp } from '../shared/utils.js';
import { U, DIODE } from './materials.js';
import { CAPACITORS } from './board.js';

const N = 220, W = 1.8, PI2 = Math.PI * 2;
const P = (x, y, z) => new THREE.Vector3(x, y, z);
// the part the ribbon is tied to depends on the lesson time: the diode or the capacitor in view at that moment
export function anchor(t) {
  if (t >= 80 && t < 180 || t >= 240) return { diode: true, x: DIODE.x, z: DIODE.z, r: 2.5, h: 15.4 };
  const [x, z, r, h] = CAPACITORS[t < 80 ? 1 : 7];
  return { diode: false, x, z, r, h, tail: t < 80 ? [-13, 7] : [-5, 21] };   // tail: the side where the loose end lies
}
export function satinMat() {
  return pattern(new THREE.MeshPhysicalMaterial({ color: 0xc4000f, emissive: 0x4a0208, emissiveIntensity: .8, roughness: .46, specularIntensity: .4, sheen: .35, sheenRoughness: .35, sheenColor: new THREE.Color(0xff1c20), specularColor: new THREE.Color(0xff3030), side: THREE.DoubleSide, envMapIntensity: .9 }), 'city23-satin', `
    float c=abs(vQ.y), l=vQ.x; if(l<(1.-c)*1.5&&l>-90.) discard; float uz=fwidth(l)*4.8, yq=1.-smoothstep(.12,.45,uz); float thread=mix(.5,sin(l*30.+vQ.y*9.)*.5+.5,yq), fine=mix(.5,n3(vec3(l*9.,vQ.y*22.,2.)),yq);
    float edge=smoothstep(.80,.84,c), stitch=1.-smoothstep(0.,.035,abs(c-.80));
    diffuseColor.rgb*=.66+.30*thread+.22*fine; diffuseColor.rgb*=1.-.42*stitch; diffuseColor.rgb*=1.+.18*edge; slH=(thread*.022+fine*.008)*yq-stitch*.03; slH*=uKo; slR=.85+.35*fine+.2*edge;`,
  { uniforms: U, head: 'uniform float uM,uKo;' });
}
// the way to the far street
const FAR_PATH = new THREE.CatmullRomCurve3([P(33, 12, -5.6), P(28.5, 12.8, -4.6), P(21, 12.2, -8.5), P(12, 11.6, -13), P(3, 11.8, -13), P(-3, 12.4, -7), P(-4, 12.6, 1), P(-9, 12.6, 9), P(-17.5, 13.2, 13.5), P(-25, 14.2, 19), P(-31.5, 15.4, 26), P(-36, 15.8, 34), P(-40, 16, 44)], false, 'centripetal');
const DESK_PATH = new THREE.CatmullRomCurve3([P(-1, 4.3, 1.05), P(-3, 4.0, 1.5), P(-6.4, 2.9, 2.2), P(-10, 2.7, 3), P(-14.5, 4, 3.4), P(-19.5, 5.2, 4.4), P(-25, 4.4, 7), P(-30, 2.5, 10), P(-34, 1.4, 13)], false, 'centripetal');
FAR_PATH.arcLengthDivisions = DESK_PATH.arcLengthDivisions = 400;
const v1 = P(0, 0, 0), v2 = P(0, 0, 0), v3 = P(0, 0, 0);

// every shape: (u, p, n), a point and the normal of the ribbon surface
function onDome(u, p, n, a, q) {
  const uw = .46, t = Math.min(1, u / uw), k = Math.max(0, (u - uw) / (1 - uw)), b = 2.5 + q * 2.1 - t * 1.42 * PI2 - k * 1.05 * PI2;
  const suspended = Math.max(0, 1 - u / .09) ** 2, r = 3.28 + suspended * 1.3 + 13 * k ** 1.5, c = Math.cos(b), s = Math.sin(b);
  p.set(a.x + c * r, 7 + .75 + q * 1.1 + 4.2 * t - suspended * 1.7 + k * 9 + 9 * k * k + Math.sin(k * 7) * 1.4 * k, a.z + s * r);
  n.set(c, -.28 * (1 - k) + .9 * k, s);
}
function farAway(u, p, n, a, q) {
  const uw = .16;
  if (u < uw) {
    const t = u / uw, b = 1.57 + q * .4 + (1 - t) * 1.25 * PI2;
    p.set(a.x + Math.cos(b) * 3.3, 10.6 + 1.4 * t + q * .9, a.z + Math.sin(b) * 3.3);
    n.set(Math.cos(b), 0, Math.sin(b));
  } else {
    const k = (u - uw) / (1 - uw);
    FAR_PATH.getPointAt(k, p);
    p.y += q * 1.6;
    n.set(-.5 * ease(0, .1, k), .8 * ease(0, .12, k), 1 - .45 * ease(0, .1, k)).add(v2.set(Math.sin(k * 11) * .22, 0, Math.cos(k * 9) * .2).multiplyScalar(ease(.04, .2, k)));
  }
}
function onLegs(u, p, n, a, q) {
  const uw = .24, y = (q ? (q % 2 ? 1.55 : -1.7) : 0);
  if (u < uw) {
    const t = u / uw, b = Math.PI * .72 + (1 - t) * 2.2 * PI2, c = Math.cos(b), s = Math.sin(b), q2 = 1 + .1 * (1 - t);
    p.set(a.x + c * 1.86 / q2, 4.3 + y + Math.sin(b * .5) * .16, a.z + s * .72 / q2);
    n.set(c * .5, 0, s).normalize();
  } else {
    const k = (u - uw) / (1 - uw);
    DESK_PATH.getPointAt(k, p);
    p.x += a.x;
    p.y += y * (1 - ease(0, .5, k)) + (q ? q * .5 * ease(.2, .6, k) : 0);
    p.z += a.z + q * 2.4 * k;
    n.set(0, .28 + .5 * ease(.1, .7, k), 1);
  }
}
function onCapacitor(u, p, n, a, q, ky) {
  const uw = .52, y = (a.h * (.72 - .17 * (q % 4))) * ky;
  const t = Math.min(1, u / uw), k = Math.max(0, (u - uw) / (1 - uw)), b = 1.25 + (1 - t) * 1.35 * PI2, c = Math.cos(b), s = Math.sin(b), r = a.r + .14 + .12 * t;
  p.set(a.x + c * r, y + (t - .5) * 1.5, a.z + s * r);
  n.set(c, 0, s);
  if (k > 0) {   // the end falls to the side and lies on the board
    const f = 1 - (1 - k) ** 2, ground = 1.7 + Math.sin(k * 8) * .5;
    p.x += a.tail[0] * k + Math.sin(k * 5) * 1.2;
    p.z += a.tail[1] * k * (1 - .4 * k) + .8 * ease(0, .1, k);
    p.y = lerp(y + .75, ground, ease(0, 1, f));
    n.set(c * (1 - k), .9 * k, s);
  }
}

// the shapes blend around the axis of the diode (angle, radius, height): the wrap unwinds and never passes through the dome
const SHAPES = [onDome, farAway, onLegs].map((f) => ({ f, w: 0, raw: 0, b: 0 }));
const END_ANGLE = 2.77;   // the angle of the end on the desk: every shape starts from the turn closest to it
const nearestTurn = (b) => b - PI2 * Math.round(b / PI2);
const lift = (w) => ease(0, .2, w) * (1 - ease(.8, 1, w));   // passes above the towers while it turns
function blend(u, first, x, m, a, q, building, liftNow) {
  let b = 0, r = 0, y = 0, nr = 0, nt = 0, ny = 0;
  for (const S of SHAPES) {
    S.f(u, v1, v3, a, q);
    const dx = v1.x - a.x, dz = v1.z - a.z, raw = Math.atan2(dz, dx), c = Math.cos(raw), s = Math.sin(raw);
    S.b = first ? END_ANGLE + nearestTurn(raw - END_ANGLE) : S.b + nearestTurn(raw - S.raw);
    S.raw = raw;
    b += S.w * S.b;
    r += S.w * Math.hypot(dx, dz);
    y += S.w * v1.y;
    nr += S.w * (v3.x * c + v3.z * s);
    nt += S.w * (v3.z * c - v3.x * s);
    ny += S.w * v3.y;
  }
  const dome = 3.25 * ease(4.6, 5.8, y) * (1 - ease(14.4, 17, y)), wall = 4.1 * (1 - ease(building + .2, building + .9, y)) * ease(.5, 2, building);
  r = Math.max(r, dome, wall);
  y += liftNow * ease(4, 14, r);
  const c = Math.cos(b), s = Math.sin(b);
  x.set(a.x + c * r, y, a.z + s * r);
  m.set(nr * c - nt * s, ny, nr * s + nt * c);
}

export function buildRibbon(mat) {
  const g = new THREE.BufferGeometry(), V = (N + 1) * 2, ix = [];
  for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(V * k), k));
  for (let i = 0; i < N; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  g.setIndex(ix);
  const G = new THREE.Group(), o = new THREE.Mesh(g, mat);
  o.frustumCulled = false;
  o.castShadow = o.receiveShadow = true;
  o.renderOrder = 2;
  const knot = buildKnot(mat);
  G.add(o, knot);
  const pn = Array.from({ length: N + 1 }, () => P(0, 0, 0)), nn = Array.from({ length: N + 1 }, () => P(0, 0, 0)), p = P(0, 0, 0), n = P(0, 0, 0), T = P(0, 0, 0), B = P(0, 0, 0);
  G.coords = pn;
  // arrival 0..1: comes down from the sky in a turn; desk, long: the blend of the shapes
  G.update = ({ a, arrival, desk, long, q, ky, building = 0, wave }) => {
    G.visible = arrival > .001;
    if (!G.visible) return;
    const A = g.attributes.position, C = g.attributes.normal, D = g.attributes.uv;
    const st = ease(.2, .8, desk), uz = ease(.2, .8, long), liftNow = Math.max(12 * lift(long) * (1 - st), 18 * lift(desk)), ground = a.diode ? st : 0, aside = a.diode ? st : 1;
    SHAPES[0].w = (1 - st) * (1 - uz);
    SHAPES[1].w = (1 - st) * uz;
    SHAPES[2].w = st;
    for (let i = N; i >= 0; i--) {
      const u = i / N, x = pn[i], m = nn[i];
      if (a.diode) blend(u, i === N, x, m, a, q, building, liftNow);
      else onCapacitor(u, x, m, a, q, ky);
      const er = ease(.12, .5, u), am = er * lerp(.55, .16, desk) * (a.diode ? 1 : .35);
      x.y += am * (wave(9, -u * 15) * .6 + wave(14, -u * 26 + 1) * .25);
      x.z += am * wave(7, -u * 11 + 2) * .7;
      const e = ease(0, 1, arrival * 1.75 - u * .75), f = 1 - e;
      if (f > 1e-4) {
        // the ribbon on the desk first opens sideways from the legs, its end rises, then it twists
        const g1 = lerp(f, Math.max(0, f - .3) / .7, aside), g2 = lerp(f, Math.max(0, f - .14) / .86, ground), tipShare = ease(.24, .5, u);
        const dx = x.x - a.x, dz = x.z - a.z, b = g1 * 4.2, c = Math.cos(b), s = Math.sin(b), kr = 1 + f * 1.6 * (a.diode ? 1 : f) + ground * 3.4 * ease(0, .14, f) / Math.max(1, Math.hypot(dx, dz));
        x.set(a.x + (dx * c - dz * s) * kr + g1 * g1 * 12, x.y + 58 * g2 ** 1.5 + aside * tipShare * 20 * ease(0, .3, f), a.z + (dx * s + dz * c) * kr);
        const nx = m.x * c - m.z * s, nz = m.x * s + m.z * c;
        m.set(nx, m.y + f * .5, nz);
      }
    }
    let l = 0;
    for (let i = N; i >= 0; i--) {
      T.subVectors(pn[Math.min(N, i + 1)], pn[Math.max(0, i - 1)]).normalize();
      if (i < N) l += pn[i].distanceTo(pn[i + 1]);
      B.crossVectors(T, nn[i]).normalize();
      n.crossVectors(B, T).normalize();
      const u = i / N, narrow = a.diode ? lerp(1, .62, desk * (1 - ease(.24, .34, u))) : 1, w = W * .5 * narrow;
      for (let j = 0; j < 2; j++) {
        const s = j ? w : -w, k = i * 2 + j;
        A.setXYZ(k, pn[i].x + B.x * s, pn[i].y + B.y * s, pn[i].z + B.z * s);
        C.setXYZ(k, n.x, n.y, n.z);
        D.setXY(k, l, j ? 1 : -1);
      }
    }
    A.needsUpdate = C.needsUpdate = D.needsUpdate = true;
    knot.visible = a.diode && desk > .55 && arrival > .7;
    if (knot.visible) {
      const k = ease(.55, 1, desk) * ease(.7, 1, arrival);
      knot.position.set(a.x - .15, 4.3 + (q ? (q % 2 ? 1.55 : -1.7) : 0), a.z + .78);
      knot.scale.setScalar(Math.max(.001, k));
    }
  };
  return G;
}
// knot: a creased loop over the wrap and two side bows
function buildKnot(mat) {
  const G = new THREE.Group();
  const knotLoop = (rx, ry, rz, width, x, bz) => {
    const n = 40, m = 8, P0 = [], N0 = [], T0 = [], ix = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const a = i / n * PI2, w = j / m * 2 - 1, squeeze = 1 - .22 * w * w, fold = 1 + .09 * Math.sin(w * 9 + a * 2) + .05 * Math.sin(w * 17);
      const y = Math.cos(a) * ry * squeeze * fold, z = Math.sin(a) * rz * squeeze * fold;
      P0.push(x + w * width * (1 + .18 * Math.cos(a)) + bz * Math.cos(a), y, z);
      N0.push(w * .35, Math.cos(a), Math.sin(a));
      T0.push(-100 + a * 1.2, w * .97);
      if (i < n && j < m) {
        const k = i * (m + 1) + j;
        ix.push(k, k + 1, k + m + 1, k + m + 1, k + 1, k + m + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N0, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(T0, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const o = new THREE.Mesh(g, mat);
    o.castShadow = true;
    return o;
  };
  const a = knotLoop(1, .92, .52, .56, 0, .12), b = knotLoop(1, .8, .34, .5, .95, -.1), c = knotLoop(1, .74, .3, .42, -.9, .16);
  b.rotation.z = -.35;
  b.position.set(.12, .08, -.12);
  c.rotation.z = .3;
  c.position.set(-.05, -.04, -.12);
  G.add(a, b, c);
  return G;
}
