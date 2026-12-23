// Vase: a surface of revolution, the band of pattern that peels off it and a carved stone pedestal
import * as THREE from 'three';
import { ease, lerp, pattern } from '../shared/utils.js';
import { tex, canvas, normalMap, TAU } from './draw.js';
import { drawVase, PT } from './patterns.js';
import { glazeMat, U, ARCH_GL } from './materials.js';

export const SHELF = 1, VASE_HEIGHT = 1.5;
const CUT = [[.235, 0], [.247, .018], [.25, .05], [.278, .13], [.36, .35], [.44, .57], [.49, .77], [.505, .90], [.492, 1.02], [.44, 1.13], [.345, 1.23], [.245, 1.305], [.203, 1.365], [.206, 1.415], [.245, 1.455], [.272, 1.472], [.279, 1.487], [.268, 1.5], [.245, 1.49], [.2, 1.44], [.185, 1.38]];
const CURVE = new THREE.CatmullRomCurve3(CUT.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal').getPoints(220), OUTER = CURVE.slice(0, 190);
export function vaseR(y) {
  let i = 1;
  while (i < OUTER.length - 1 && OUTER[i].y < y) i++;
  const a = OUTER[i - 1], b = OUTER[i];
  return lerp(a.x, b.x, Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y || 1))));
}
// the portal lies on the vase like this: scale PM, lower edge PY
export const PM = .85, PY = .48, RB = .46;

// band: starts high on the right and goes down across the front to the left
const T0 = 1.95, T1 = -2.55, TW = .088, bandY = (u) => .99 - .36 * u;

function vaseMat(map) {
  return glazeMat({
    title: 'vase', map, dense: [7.5, 7], uniforms: { uSheen: U.uSheen, uSettled: U.uSettled, uK: U.uK }, head: `uniform float uSheen,uSettled; ${ARCH_GL}`,
    code: `float ph=(fract((vQ.x-.5)*.5+.5)-.5)*6.28318, hy=vP.y;
      vec2 pp=vec2(ph*${(RB / PM).toFixed(5)},(hy-${PY})/${PM}); if(uSettled>.01){ vec2 pq=(pp-vec2(0.,.24))/uSettled+vec2(0.,.24); if(pq.y>.012&&rv(pq,.147,.3,.182)>0.) discard; }
      float tu=(ph-${T0})/(${(T1 - T0).toFixed(3)}), ty=abs(hy-(.99-.36*tu)); float trail=smoothstep(.088,.084,ty)*smoothstep(0.,.006,tu)*smoothstep(1.,.994,tu);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.70,.54),trail*uSheen); slH-=trail*uSheen*.004*uK; slR*=mix(1.,1.5,trail*uSheen);`,
  });
}

function buildBand(map, N) {
  // cross section: front face (2), lower edge (2), back face (2), upper edge (2)
  const K = 8, g = new THREE.BufferGeometry(), V = (N + 1) * K, p = new Float32Array(V * 3), uv = new Float32Array(V * 2), front = [], back = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) {
    const a = i * K + j * 2, b = a + 1, c = a + K, d = c + 1;
    (j ? back : front).push(a, c, b, c, d, b);
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex([...front, ...back]);
  g.addGroup(0, front.length, 0);
  g.addGroup(front.length, back.length, 1);
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = lerp(T0, T1, u), y = bandY(u);
    for (let j = 0; j < K; j++) {
      const o = i * K + j, s = [1, -1, -1, -1, -1, 1, 1, 1][j];
      uv[o * 2] = a / TAU * 2 + .5;
      uv[o * 2 + 1] = (y + s * TW) / VASE_HEIGHT;
    }
  }
  const m = new THREE.Mesh(g, [glazeMat({ title: 'band', map, dense: [7.5, 7] }), glazeMat({ title: 'back', color: 0xe6d6b8, dense: [7.5, 7], roughness: .6, clearcoat: .2 })]);
  Object.assign(m, { frustumCulled: false, castShadow: true, receiveShadow: true });
  const A = new THREE.Vector3(), O = new THREE.Vector3();
  m.update = (e, willow) => {
    m.visible = e > .002;
    if (!m.visible) return;
    for (let i = 0; i <= N; i++) {
      const u = i / N, a0 = lerp(T0, T1, u), y0 = bandY(u);
      // the ends open more, the lower end curls outwards
      const q = ease(0, 1, Math.min(1, Math.max(0, e * 1.7 - (1 - u) * .7))), qo = ease(0, 1, Math.min(1, Math.max(0, e * 1.7 - u * .7)));
      const travel = Math.pow(u, 2.2) * q, head = Math.pow(1 - u, 2.6) * qo, bulge = .075 * e * Math.sin(Math.PI * u);
      const a = a0 + travel * .28 - head * .25, y = y0 - travel * .13 + head * .20 + Math.sin(u * 5 + willow) * .012 * e;
      const r = vaseR(y0) + .004 + bulge + travel * .36 + head * .17, og = travel * .9 - head * .5;      // og: slope of the band
      O.set(Math.sin(a), 0, Math.cos(a));
      for (let j = 0; j < K; j++) {
        const s = [1, -1, -1, -1, -1, 1, 1, 1][j], inside = [0, 0, 0, 1, 1, 1, 1, 0][j], h = s * TW, dr = e < .02 ? (vaseR(y0 + h) - vaseR(y0)) : lerp(vaseR(y0 + h) - vaseR(y0), h * Math.sin(og) * -.8, Math.min(1, e * 1.4));
        A.copy(O).multiplyScalar(r + dr - inside * .013);
        A.y = y + h * (1 - .25 * Math.abs(og));
        A.toArray(p, (i * K + j) * 3);
      }
    }
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
  };
  return m;
}

// ---------- carved octagonal pedestal ----------
function drawCarving(N) {
  const k = canvas(N, N), c = k.getContext('2d');
  c.fillStyle = '#888';
  c.fillRect(0, 0, N, N);
  c.translate(N / 2, N / 2);
  c.scale(N, N);
  const star = (x, y, R, n, w) => {
    c.beginPath();
    for (let i = 0; i <= n * 2; i++) {
      const a = i * Math.PI / n + Math.PI / n / 2 * 0, r = i % 2 ? R * .72 : R;
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.lineWidth = w;
    c.stroke();
  };
  c.fillStyle = '#3c3c3c';
  c.fillRect(-.43, -.42, .86, .84);
  c.save();
  c.beginPath();
  c.rect(-.43, -.42, .86, .84);
  c.clip();
  for (const [w, rg] of [[.040, '#8a8a8a'], [.026, '#c8c8c8'], [.010, '#ffffff']]) {
    c.strokeStyle = rg;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const x = i * .29, y = j * .29;
      star(x, y, .155, 8, w);
      star(x, y, .06, 4, w * .7);
      for (let q = 0; q < 8; q++) {
        const a = q * TAU / 8;
        c.beginPath();
        c.moveTo(x + Math.cos(a) * .06, y + Math.sin(a) * .06);
        c.lineTo(x + Math.cos(a) * .2, y + Math.sin(a) * .2);
        c.lineWidth = w * .8;
        c.stroke();
      }
    }
  }
  c.restore();
  for (const [w, rg] of [[.05, '#9a9a9a'], [.03, '#e8e8e8']]) {
    c.strokeStyle = rg;
    c.lineWidth = w;
    c.strokeRect(-.445, -.435, .89, .87);
  }
  return k;
}
export const STONE = `float f1=fb3(vP*7.), f2=n3(vP*55.); diffuseColor.rgb*=.72+.5*f1; diffuseColor.rgb*=.9+.2*f2; float ch=smoothstep(.62,.8,n3(vP*vec3(30.,34.,30.))*f1*2.); diffuseColor.rgb*=1.-.16*ch; slH=(f1*.006+f2*.0009-ch*.0014)*uK; slR=.9+.4*f2;`;
export function stoneMat(color, title, props = {}, add = '', un = {}) {
  return pattern(new THREE.MeshStandardMaterial({ color, roughness: .8, ...props }), 'stone21-' + title, STONE + add, { uniforms: { uK: U.uK, ...un }, head: 'uniform float uK; uniform sampler2D uCarved;' });
}
function buildShelf(Q) {
  const g = new THREE.Group(), R = .80, k = drawCarving(Q.low ? 384 : 640), nm = normalMap(k, 3.2, true);
  nm.repeat.set(8, 1);
  const rt = tex(k, { color: false, repeat: [1, 1] });
  const carving = stoneMat(0xd2b48a, 'carving', { normalMap: nm, normalScale: new THREE.Vector2(1, 1), flatShading: false }, 'float opening=texture2D(uCarved,vQ*vec2(8.,1.)).r; diffuseColor.rgb*=mix(.36,1.12,smoothstep(.2,.75,opening));', { uCarved: { value: rt } });
  const stone = stoneMat(0xcdb088, 'smooth', { flatShading: true });
  const add = (r0, r1, h, y, m) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 8, 1).toNonIndexed(), m);
    o.geometry.computeVertexNormals();
    o.rotation.y = Math.PI / 8;
    o.position.y = y;
    o.castShadow = o.receiveShadow = true;
    g.add(o);
  };
  add(R + .10, R + .10, .10, .05, stone);
  add(R + .10, R + .02, .05, .125, stone);
  add(R, R, .66, .48, carving);
  add(R + .01, R + .07, .05, .835, stone);
  add(R + .085, R + .085, .11, .915, stone);
  add(R + .085, R + .055, .03, .985, stone);
  return g;
}

export function buildVase(Q) {
  U.uSheen = { value: 0 };
  U.uSettled = { value: 0 };
  const g = new THREE.Group(), map = tex(drawVase(Q.low ? 2048 : 3072), { repeat: [1, 1], exact: 16 });
  const lg = new THREE.LatheGeometry(CURVE.map((p) => new THREE.Vector2(Math.max(p.x, .001), p.y)), Q.low ? 96 : 160), uv = lg.attributes.uv, P = lg.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 + .5, Math.min(.9995, P.getY(i) / VASE_HEIGHT));
  const m = new THREE.Mesh(lg, vaseMat(map)), band = buildBand(map, 90);
  m.castShadow = m.receiveShadow = true;
  const og = new THREE.Mesh(new THREE.CircleGeometry(.2, 32), new THREE.MeshBasicMaterial({ color: 0x0b0806 }));
  og.rotation.x = -Math.PI / 2;
  og.position.y = 1.385;
  const surface = new THREE.Group();
  surface.position.y = SHELF;
  surface.add(m, band, og);
  const tk = buildShelf(Q);
  g.add(surface, tk);
  // e: opening of the band, then: the portal has settled
  g.update = (e, settled, clock) => {
    U.uSheen.value = Math.min(1, e * 8);
    U.uSettled.value = settled;
    band.update(e, clock);
  };
  Object.assign(g, { surface, vessel: m, map, shelf: tk });
  return g;
}
export { PT };
