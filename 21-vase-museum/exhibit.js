// Exhibits: pattern sheets, materials and shelf places of every craft. The chosen piece moves to the table.
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { Pencil, PAINT as B, canvas, tex, finish, TAU, crackleTex } from './draw.js';
import { SHAPE, detail } from './shapes.js';
import { backToYard, U } from './materials.js';
import { DEPARTMENTS, PLACES, VARIETY, patternOf, sizeOf } from './data.js';
import { spotOf, MZ, TABLE_H } from './hall.js';

// colors: background, a main pattern, b second, h border; m: { metalness, roughness, clearcoat, crackle, weave of the cloth }
const KO = { background: '#efe6d4', a: B.cobalt, b: B.turquoise, h: '#1b2f9c', reversed: { background: '#1d30a4', a: B.ivory, b: B.turquoise, h: '#efe4cc' }, m: { roughness: .26, clearcoat: .9, crackle: .4 } };
const STYLE = {
  bowl: KO, platter: { ...KO, background: '#e9e6da' }, smallJug: KO,
  ewer: { background: '#dc8a55', a: { ...B.copper, base: '#7c3a18', dark: '#48200c', light: '#b06a3c' }, b: { ...B.golden, base: '#e6b15c' }, h: '#5e2a10', m: { metalness: .68, roughness: .32 } },
  tray: { background: '#e09a62', a: { ...B.copper, base: '#7c3a18', dark: '#48200c', light: '#b06a3c' }, b: B.golden, h: '#5e2a10', m: { metalness: .68, roughness: .30 } },
  bracelet: { background: '#d5dbe2', a: B.turquoise, b: B.pomegranate, h: '#6c7988', m: { metalness: .6, roughness: .26 } },
  amulet: { background: '#ccd3db', a: B.turquoise, b: B.pomegranate, h: '#6c7988', m: { metalness: .6, roughness: .28 } },
  skullcap: { background: '#1c1a24', a: B.ivory, b: B.pomegranate, h: '#e9dcc0', m: { roughness: .86, weave: 1 } },
  suzani: { background: '#ecdfc6', a: B.pomegranate, b: B.turquoise, h: '#7c1220', m: { roughness: .8, weave: 1 } },
  carpet: { background: '#6e1420', a: B.cobalt, b: B.golden, h: '#1d2553', m: { roughness: .95, weave: 1 } },
  saddlebag: { background: '#7f1a22', a: B.ivory, b: B.cobalt, h: '#1d2553', m: { roughness: .95, weave: 1 } },
  book: { background: '#efe0bd', a: B.cobalt, b: B.golden, h: '#b98420', m: { roughness: .6 } },
  penCase: { background: '#12183f', a: B.golden, b: B.turquoise, h: '#c99a3c', m: { roughness: .22, clearcoat: 1 } },
  smallBox: { background: '#7a451d', a: { ...B.walnut, base: '#d9a25c', dark: '#8f5a26', light: '#f6d29a' }, b: { ...B.walnut, base: '#4f2609', dark: '#2a1204', light: '#8a5327' }, h: '#3c1c08', m: { roughness: .42, clearcoat: .5, oil: 1 } },
  bookStand: { background: '#84491f', a: { ...B.walnut, base: '#e0ad68', dark: '#8f5a26', light: '#f6d29a' }, b: { ...B.walnut, base: '#4f2609', dark: '#2a1204', light: '#8a5327' }, h: '#3c1c08', m: { roughness: .45, clearcoat: .4, oil: 1 } },
};

function almond(q, x, y, r, a, A, Bb) {            // an almond with a bent tip
  q.leaf(x - Math.cos(a) * r, y - Math.sin(a) * r, a, r * 2.1, r * .72, .9, A);
  q.leaf(x - Math.cos(a) * r * .6, y - Math.sin(a) * r * .6, a + .1, r * 1.3, r * .38, .7, Bb, { edge: r * .05 });
  q.point(x - Math.cos(a) * r * .1, y - Math.sin(a) * r * .1, r * .12, A);
}
const bloom = (q, x, y, r, a, n, u) => (n === 0 ? q.lotus(x, y + 0, r, a, u.a, { innermost: u.b }) : n === 1 ? q.rose(x, y, r * .82, 8, u.a, u.b, a) : almond(q, x, y, r * .72, a, u.a, u.b));

// drawn in parts: the work between two yields fits into one frame
function* drawSheet(craft, n, N) {
  const k = canvas(N, N), c = k.getContext('2d'), u = n === 1 && STYLE[craft].reversed ? { ...STYLE[craft], ...STYLE[craft].reversed } : STYLE[craft], q = new Pencil(c, { seed: 50 + n });
  c.fillStyle = u.background;
  c.fillRect(0, 0, N, N);
  // band: the upper half, repeated 6 times
  c.save();
  c.beginPath();
  c.rect(0, 0, N, N * .485);
  c.clip();
  c.scale(N, N);
  const ch = (y, h) => {
    c.fillStyle = u.h;
    c.fillRect(0, y, 1, h);
  };
  ch(.012, .022);
  ch(.043, .005);
  ch(.447, .010);
  ch(.462, .022);
  for (let i = -1; i <= 6; i++) {
    const x = (i + .5) / 6;
    q.leafy([[x - .0833, .40], [x - .035, .33], [x - .055, .20], [x, .12], [x + .055, .20], [x + .035, .33], [x + .0833, .40]], .0045, 10, .052, u.a, { breadth: .32 });
    bloom(q, x, n ? .27 : .31, .075, -Math.PI / 2, n, u);
    q.rose(x + .0833, .16, .032, 6, u.b, u.a);
    q.leaf(x + .0833, .40, -Math.PI / 2, .10, .016, 0, u.b);
    if (i % 3 === 1) yield;
  }
  c.restore();
  yield;
  // disc
  c.save();
  c.beginPath();
  c.rect(0, N * .5, N * .5, N * .5);
  c.clip();
  c.translate(N * .25, N * .75);
  c.scale(N * .245, N * .245);
  for (const [R, w] of [[.985, .05], [.925, .012], [.70, .010]]) {
    c.beginPath();
    c.arc(0, 0, R, 0, TAU);
    c.lineWidth = w;
    c.strokeStyle = u.h;
    c.stroke();
  }
  const M = [8, 9, 10][n];
  for (let i = 0; i < M; i++) {
    c.save();
    c.rotate(i * TAU / M);
    for (const s of [-1, 1]) {
      q.leaf(.80, s * .05, s * 1.35, .22, .05, s * .5, u.a);
      q.leaf(.76, s * .05, s * 1.9, .13, .035, -s * .5, u.b);
    }
    q.rose(.81, 0, .075, 6, u.b, u.a);
    q.leafy([[.10, 0], [.32, .07], [.50, .02], [.62, -.08]], .010, 5, .13, u.a, { breadth: .32 });
    if (n === 2) almond(q, .50, .16, .09, .4, u.a, u.b);
    c.restore();
  }
  if (n === 0) {
    for (let i = 0; i < 8; i++) q.leaf(0, 0, i * TAU / 8 + .2, .46, .105, 0, u.a, { edge: .012 });
    for (let i = 0; i < 8; i++) q.leaf(0, 0, (i + .5) * TAU / 8 + .2, .30, .07, 0, u.a, { edge: .012 });
    q.rose(0, 0, .12, 8, u.b, u.a);
  } else q.rose(0, 0, n === 1 ? .42 : .30, n === 1 ? 10 : 8, u.a, u.b);
  c.restore();
  yield;
  // face: a rectangle with a border and a medallion in the middle
  c.save();
  c.translate(N * .75, N * .75);
  c.scale(N * .245, N * .245);
  c.beginPath();
  c.rect(-1, -1, 2, 2);
  c.clip();
  for (const [r, w] of [[.96, .06], [.88, .014], [.66, .014]]) {
    c.strokeStyle = u.h;
    c.lineWidth = w;
    c.strokeRect(-r, -r, 2 * r, 2 * r);
  }
  for (let e = 0; e < 4; e++) {
    c.save();
    c.rotate(e * Math.PI / 2);
    for (let i = -2; i <= 2; i++) {
      bloom(q, i * .31, -.755, .085, -Math.PI / 2, n, { a: i % 2 ? u.b : u.a, b: i % 2 ? u.a : u.b });
      if (i < 2) q.leafy([[i * .31 + .06, -.74], [i * .31 + .155, -.82], [i * .31 + .25, -.74]], .008, 3, .06, u.a);
    }
    c.rotate(Math.PI / 4);
    q.lotus(0, -.78, .16, Math.PI / 2, u.a, { innermost: u.b, n: 3 });
    c.restore();
    c.save();
    c.scale(e % 2 ? 1 : -1, e > 1 ? 1 : -1);
    q.leafy([[.06, .30], [.24, .42], [.44, .32], [.42, .12], [.30, .10]], .011, 6, .11, u.a, { breadth: .32, leaf: u.b });
    c.restore();
  }
  for (let i = 0; i < 12; i++) q.leaf(0, 0, i * TAU / 12, .36, .07, 0, i % 2 ? u.b : u.a, { edge: .012 });
  n === 2 ? almond(q, 0, 0, .17, -1.2, u.a, u.b) : q.rose(0, 0, .2, 8, u.a, u.b);
  c.restore();
  // a place without a pattern: the edges of the boxes take their color here
  c.fillStyle = u.background;
  c.fillRect(0, N * .5, N * .03, N * .03);
  c.fillStyle = craft === 'skullcap' ? '#6a1426' : '#1c2458';   // velvet of the stand
  c.fillRect(N * .03, N * .5, N * .03, N * .03);
  return k;
}

const SHELF_SIZE = 1.12;                              // size on the shelf
export function buildExhibit(Q, renderer) {
  const g = new THREE.Group(), STORE = {}, N = Q.low ? 768 : 1024;
  // all crafts use one shader: they differ in one uniform (x: glaze cracks, y: cloth weave, z: wood grain), so a new craft causes no pause
  const makeMat = (craft, map, uz) => {
    const { crackle = 0, weave = 0, oil = 0, ...x } = STYLE[craft].m;
    return backToYard(new THREE.MeshPhysicalMaterial({ map, side: THREE.DoubleSide, clearcoat: 1e-4, ...x }), 'exhibitMat', {
      code: `float ud=length(vQ-.25)*4.; if(vQ.x<.5&&vQ.y<.5) diffuseColor.rgb=mix(diffuseColor.rgb,uBackground,uUz*.62*smoothstep(.56,.44,ud));
        vec4 dz=texture2D(uCrackle,vQ*vec2(5.,2.6))*uKind.x; diffuseColor.rgb*=mix(vec3(1.),vec3(.5,.42,.34),dz.r*.45); slR=1.+dz.r;
        vec2 tq=vQ*420.; float tw=1.-smoothstep(.3,.9,max(fwidth(tq.x),fwidth(tq.y)));
        if(uKind.y>.5){ float ts=sin(tq.x*3.14)*sin(tq.y*3.14); diffuseColor.rgb*=1.+.22*ts*tw; slH=ts*.004*tw*uK*uS; diffuseColor.rgb*=.85+.3*n3(vec3(vQ*40.,1.)); }
        if(uKind.z>.5){ float yt=n3(vec3(vP.x*3.,vP.y*46.,vP.z*46.)); diffuseColor.rgb*=.72+.5*yt; slR=1.3-.4*yt; }
        if(vQ.x>.031&&vQ.x<.059&&vQ.y>.471&&vQ.y<.499){ zMetal=0.; slR=3.; }
        zHot=vec3(1.,.70,.40)*uIl; zShadow=uWhite;`,
      head: 'uniform sampler2D uCrackle; uniform float uUz,uIl,uWhite; uniform vec3 uBackground,uKind;', uniforms: { uCrackle: { value: crackleTex() }, uKind: { value: new THREE.Vector3(crackle ? 1 : 0, weave, oil) }, uUz: uz || { value: 0 }, uBackground: { value: new THREE.Color(STYLE[craft].background) }, uIl: { value: uz ? .55 : 1.25 }, uWhite: { value: uz ? 1 : .55 } },
    });
  };
  // a craft is made when it is first needed: in parts right after the choice, or at once when there is no time
  const JOB = {}, keyOf = (b, d) => DEPARTMENTS[b].craft[d].id;
  function* make(id) {
    detail(Q.low ? .7 : 1);
    const { geo, patternAt } = SHAPE[id]();
    yield;
    detail(Q.low ? .34 : .45);
    const far = SHAPE[id]().geo, uz = { value: 0 }, map = [];
    yield;
    for (let n = 0; n < VARIETY; n++) {
      map[n] = tex(yield* drawSheet(id, n, N));
      yield;
      renderer.initTexture(map[n]);
      yield;
    }
    const count = Array(VARIETY).fill(0), place = Array.from({ length: PLACES }, (_, i) => [patternOf(i), count[patternOf(i)]++]);
    const inst = map.map((m, n) => {
      const o = new THREE.InstancedMesh(far, makeMat(id, m), count[n]);
      o.frustumCulled = false;
      o.visible = false;
      g.add(o);
      return o;
    });
    const flying = map.map((m, n) => {
      const o = new THREE.Mesh(geo, makeMat(id, m, uz));
      o.frustumCulled = false;
      o.visible = false;
      g.add(o);
      return o;
    });
    return (STORE[id] = { id, geo, patternAt, uz, inst, flying, place, keyNow: '' });
  }
  const obtain = (b, d) => {
    const id = keyOf(b, d);
    return STORE[id] || finish(JOB[id] ||= make(id));
  };
  g.drawn = (b, d) => !!STORE[keyOf(b, d)];
  g.prepare = (b, d) => {
    const id = keyOf(b, d);
    return !!STORE[id] || (JOB[id] ||= make(id)).next().done;
  };
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), A = new THREE.Vector3(), Bp = new THREE.Vector3();
  const J = Array.from({ length: PLACES }, (_, i) => spotOf(i));
  // k: { a: [department, craft], b: new one, p: change }, then the exhibit, 0..1 to the table, the lit place, the turn on the table
  g.update = ({ k, chosen, travel, over, turn, uz, overPower }) => {
    // the shelves keep the old craft until the new one is drawn
    const An = k.p < 1 ? obtain(...k.a) : null, Bn = An && travel <= .001 && !g.drawn(...k.b) ? null : obtain(...k.b);
    for (const id in STORE) {
      const o = STORE[id], present = o === Bn || o === An;
      o.inst.forEach((x) => { x.visible = present; });
      o.flying.forEach((x) => { x.visible = false; });
      if (!present) continue;
      const fresh = o === Bn, key = [fresh, k.p >= 1 ? 1 : k.p.toFixed(4), travel > .001 ? chosen : -1, over, overPower.toFixed(3)].join();
      if (key !== o.keyNow) {
        o.keyNow = key;
        for (let i = 0; i < PLACES; i++) {
          const j = J[i], f = (j.k + j.q * .5) / 9, t = ease(f * .6, f * .6 + .4, k.p);
          let s = (An === Bn ? 1 : fresh ? t : 1 - t) * sizeOf(i);
          if (i === chosen && travel > .001 && fresh) s = 0;
          const n = i === over ? overPower : 0;
          q.setFromAxisAngle(Y, j.turn + (1 - Math.min(1, s)) * 2.5 + n * .35);
          M.compose(P.set(j.x - Math.sin(j.a) * n * .22, j.y + n * .06, j.z + Math.cos(j.a) * n * .22), q, S.setScalar(Math.max(1e-4, s * (1 + n * .06) * SHELF_SIZE)));
          const [v, e] = o.place[i];
          o.inst[v].setMatrixAt(e, M);
        }
        o.inst.forEach((x) => { x.instanceMatrix.needsUpdate = true; });
      }
    }
    if (travel > .001) {
      const j = J[chosen], o = Bn.flying[Bn.place[chosen][0]], e = ease(0, 1, travel);
      o.visible = true;
      Bn.uz.value = uz;
      A.set(j.x, j.y, j.z);
      Bp.set(0, TABLE_H + .006, MZ);
      // first out of the shelf, then along an arc to the table
      const out = ease(0, .22, travel), yo = ease(.12, 1, travel);
      A.x -= Math.sin(j.a) * 1.5 * out;
      A.z += Math.cos(j.a) * 1.5 * out;
      A.y += .25 * out;
      o.position.lerpVectors(A, Bp, yo);
      o.position.x = lerp(A.x, Bp.x, 1 - (1 - yo) ** 2.6);     // keeps it inside the frame on upright screens
      o.position.y += Math.sin(Math.PI * yo) * 1.15;
      let d = j.turn;
      o.rotation.set(0, lerp(d, turn, e), 0);
      o.scale.setScalar(sizeOf(chosen) * lerp(SHELF_SIZE, 1.12, e));
      g.patternAt = Bn.patternAt;
    }
  };
  g.obtain = obtain;
  g.patternAt = SHAPE.bowl().patternAt;
  return g;
}
