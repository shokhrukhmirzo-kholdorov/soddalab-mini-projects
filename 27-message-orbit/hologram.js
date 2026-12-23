// Models of light that rise from a capsule: broken antenna, temperature sensor, photos of the Earth
import * as THREE from 'three';
import { mulberry32, ease } from '../shared/utils.js';

const V = THREE.Vector3;
// segments -> thin four-sided wires
function wires(S, r = .0017) {
  const P = [], N = [], d = new V(), a = new V(), b = new V(), n = new V();
  for (const [p, q, k = 1] of S) {
    d.subVectors(q, p);
    if (d.lengthSq() < 1e-9) continue;
    d.normalize();
    a.set(0, 1, 0);
    if (Math.abs(d.y) > .9) a.set(1, 0, 0);
    a.cross(d).normalize();
    b.crossVectors(d, a);
    const c = [];
    for (let i = 0; i < 4; i++) c.push(
      a.clone().multiplyScalar(Math.cos(i * Math.PI / 2)).addScaledVector(b, Math.sin(i * Math.PI / 2)).multiplyScalar(r * k)
    );
    for (let i = 0; i < 4; i++) {
      const e = c[i], f = c[(i + 1) % 4], A = p.clone().add(e), B = p.clone().add(f), C = q.clone().add(f),
        D = q.clone().add(e);
      n.copy(e).add(f).normalize();
      for (const v of [A, B, C, A, C, D]) { P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}
const rayMat = (u, surface) => new THREE.ShaderMaterial({
  uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 vW; varying vec3 vN; varying vec3 vE; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vW=position; vN=normalMatrix*normal; vE=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
  fragmentShader: `varying vec3 vW; varying vec3 vN; varying vec3 vE; uniform vec3 uR; uniform float uK,uT; void main(){ float s=.78+.22*sin(vW.y*420.-uT*9.); float m=smoothstep(.06,0.,abs(fract(vW.y*1.6-uT*.35)-.5)); float f=max(1.-abs(dot(normalize(vN),normalize(vE))),0.);
    ${surface ? 'vec3 c=uR*(.07+.30*pow(f,1.6))*s+uR*m*.14;' : 'vec3 c=mix(uR,vec3(1.),.16)*(.80*s+m*.55);'} gl_FragColor=vec4(c*uK,1.); }`,
});
const ring = (r, y, n = 40, z = 0) => Array.from(
  { length: n },
    (_, i) => [
      new V(Math.cos(i / n * 6.2832) * r, y, Math.sin(i / n * 6.2832) * r + z),
        new V(Math.cos((i + 1) / n * 6.2832) * r, y, Math.sin((i + 1) / n * 6.2832) * r + z)
    ]
);
const boxS = (w, h, d, y) => {
  const p = [];
  for (const x of [-w, w]) for (const z of [-d, d]) p.push(new V(x, y, z), new V(x, y + h, z));
  const s = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [2, 6], [6, 4], [4, 0], [1, 3], [3, 7], [7, 5], [5, 1]];
  return s.map(([a, b]) => [p[a], p[b]]);
};

function antenna(u) {
  const G = new THREE.Group(), head = new THREE.Group(), fragment = new THREE.Group(), R = .205, F = 1.55, A = [],
    B = [], ya = [], yb = [], r = mulberry32(3);
  const pt = (q, a) => { const x = q * R; return new V(Math.cos(a) * x, Math.sin(a) * x, x * x * F * 1.9); },
    NA = 72, NQ = 18;
  // the piece to the right of the crack is torn off
  const zig = (y) => .035 + .030 * Math.sign(Math.sin(y * 62)) * Math.abs(Math.sin(y * 62)) ** .4 + .10 * y,
    right = (v) => v.x > zig(v.y) && v.y > -.055;
  for (let j = 1; j <= NQ; j++) for (let i = 0; i < NA; i++) {
    const a0 = i / NA * 6.2832, a1 = (i + 1) / NA * 6.2832, q0 = (j - 1) / NQ, q1 = j / NQ,
      m = pt((q0 + q1) / 2, (a0 + a1) / 2), o = right(m), L = o ? B : A, T = o ? yb : ya;
    if (j % 3 === 0) L.push([pt(q1, a0), pt(q1, a1), j === NQ ? 2 : 1]);
    if (i % 3 === 0) L.push([pt(q0, a0), pt(q1, a0)]);
    T.push(pt(q0, a0), pt(q1, a0), pt(q1, a1), pt(q0, a0), pt(q1, a1), pt(q0, a1));
    if (right(pt((q0 + q1) / 2, a0 - .04)) !== right(pt((q0 + q1) / 2, a0 + .05))) {
      A.push([pt(q0, a0), pt(q1, a0), 1.6]); B.push([pt(q0, a0), pt(q1, a0), 1.6]);
    }
  }
  for (let i = 0; i < 3; i++) A.push([pt(.85, i * 2.0944 + 2.4), new V(0, 0, .19), 1.2]);
  const facing = (T) => {
    const g = new THREE.BufferGeometry().setFromPoints(T); g.computeVertexNormals(); return new THREE.Mesh(g, my);
  },
    ms = rayMat(u, false), my = rayMat(u, true);
  head.add(new THREE.Mesh(wires(A), ms), facing(ya));
  fragment.add(new THREE.Mesh(wires(B), ms), facing(yb));
  head.add(fragment);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(.014, 10, 8).translate(0, 0, .195), ms));
  const C = [];
  for (let i = 0; i < 26; i++) {
    const q = .3 + r() * .6, y = -.05 + r() * .2, x = zig(y) + (r() - .3) * .05,
      v = new V(x, y, (x * x + y * y) * F * 1.9 / 1), w = .003 + r() * .008;
    C.push([v, v.clone().add(new V((r() - .5) * w * 2, (r() - .5) * w * 2, (r() - .5) * w)), 1.5]);
  }
  const dust = new THREE.Mesh(wires(C), ms); head.add(dust);
  head.position.set(0, .115, 0); head.rotation.set(-.42, -.62, 0); G.add(head);
  // support
  const S = [...boxS(.062, .016, .05, -.160), ...ring(.044, -.02, 24), ...ring(.044, -.034, 24)],
    c4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]], low = c4.map(([x, z]) => new V(x * .054, -.144, z * .042)),
    over = c4.map(([x, z]) => new V(x * .028, -.034, z * .026));
  for (let i = 0; i < 4; i++) { S.push([low[i], over[i], 1.5], [low[i], over[(i + 1) % 4]], [low[(i + 1) % 4], over[i]]); } S.push(
    [new V(-.02, -.02, 0), new V(-.012, .085, -.02), 2.2], [new V(.02, -.02, 0), new V(.012, .085, -.02), 2.2]
  );
  G.add(new THREE.Mesh(wires(S), ms));
  return {
    G,
    update(resolved, phase) {
      const u1 = 1 - ease(0, 1, resolved);
      fragment.position.set(.040 * u1, (.020 + .003 * Math.sin(phase * 2)) * u1, .014 * u1);
      fragment.rotation.set(.05 * u1, .22 * u1, -.20 * u1);
      dust.scale.setScalar(Math.max(.001, u1));
      dust.position.x = .012 * u1;
    }
  };
}
function sensor(u) {
  const G = new THREE.Group(), S = [], ms = rayMat(u, false), my = rayMat(u, true);
  for (
    const [r, y] of [
      [.026, .19], [.034, .16], [.034, .0], [.034, -.04], [.052, -.085], [.062, -.11], [.052, -.145], [.034, -.165]
    ]
  ) S.push(...ring(r, y, 28));
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
    S.push(
      [new V(c * .034, -.04, s * .034), new V(c * .034, .16, s * .034)],
        [new V(c * .034, .16, s * .034), new V(c * .026, .19, s * .026)]
    );
  }
  for (let i = 0; i < 9; i++) S.push(
    [new V(.040, -.02 + i * .02, 0), new V(i % 4 ? .056 : .070, -.02 + i * .02, 0), 1.3]
  );
  for (let j = 0; j < 3; j++) for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
    const q = .10 + j * .035, a = s * (-.6 + i * .12), b = s * (-.6 + (i + 1) * .12),
      f = (t) => new V(Math.cos(t) * q * s, .07 + Math.sin(t) * q, 0);
    S.push([f(a), f(b), 1.4]);
  }
  G.add(new THREE.Mesh(wires(S), ms));
  const over = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 18).translate(0, .5, 0), my),
    t = new THREE.Mesh(new THREE.SphereGeometry(.044, 20, 14).translate(0, -.115, 0), my),
    inside = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, 1, 14).translate(0, .5, 0), ms);
  G.add(over, t, inside);
  return {
    G,
    update(_, phase) {
      const h = .155 + .02 * Math.sin(phase * 2); over.position.y = inside.position.y = -.09; over.scale.y = inside.scale.y = h;
    }
  };
}
function photo(u) {
  const G = new THREE.Group(), ms = rayMat(u, false), my = rayMat(u, true), K = [], W = .17, H = .115;
  for (let j = 0; j < 3; j++) {
    const S = [], c = [[-W, -H], [W, -H], [W, H], [-W, H]].map(([x, y]) => new V(x, y, 0));
    for (let i = 0; i < 4; i++) S.push([c[i], c[(i + 1) % 4], 2]);
    if (j === 0) {   // arc of the Earth, cloud tracks, coast and stars
      for (let i = 0; i < 24; i++) {
        const f = (t) => { const x = -W + .008 + (2 * W - .016) * t; return new V(x, .030 - x * x * 1.9, .002); };
        S.push([f(i / 24), f((i + 1) / 24), 1.8]);
      }
      const r = mulberry32(12);
      for (let k = 0; k < 6; k++) {
        let x = -.13 + r() * .16, y = -.03 - k * .013;
        for (let i = 0; i < 5; i++) {
          const x2 = x + .018 + r() * .02, y2 = y + (r() - .5) * .012;
          if (x2 < W - .01) S.push([new V(x, y, .002), new V(x2, y2, .002), 1]);
          x = x2;
          y = y2;
        }
      }
      for (let i = 0; i < 14; i++) {
        const x = (r() - .5) * .3, y = .05 + r() * .055;
        S.push([new V(x - .002, y, .002), new V(x + .002, y, .002), 1.6]);
      }
    }
    const g = new THREE.Group();
    g.add(new THREE.Mesh(wires(S), ms), new THREE.Mesh(new THREE.PlaneGeometry(W * 2, H * 2), my));
    K.push(g);
    G.add(g);
  }
  return {
    G,
    update(_, phase) {
      K.forEach(
        (g, i) => { g.position.set(i * .024 - .02, .02 + i * .022, -i * .055 + .02 + .004 * Math.sin(phase * 2 + i)); }
      );
      G.scale.setScalar(1);
    }
  };
}

export function buildHologram(color) {
  const G = new THREE.Group(), u = { uR: { value: new THREE.Color(color) }, uK: { value: 1 }, uT: { value: 0 } },
    M = [antenna(u), sensor(u), photo(u)], model = new THREE.Group();
  for (const m of M) model.add(m.G);
  G.add(model);
  // column of light and measuring grid
  const cone = new THREE.Mesh(
    new THREE.CylinderGeometry(.20, .115, .20, 48, 1, true).translate(0, .10, 0),
      new THREE.ShaderMaterial(
        {
          uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
          vertexShader: 'varying vec2 vQ; void main(){ vQ=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: 'varying vec2 vQ; uniform vec3 uR; uniform float uK,uT; void main(){ float t=.65+.35*sin(vQ.x*150.)*sin(vQ.x*47.+uT); gl_FragColor=vec4(uR*pow(clamp(1.-vQ.y,0.,1.),1.7)*.42*t*uK,1.); }'
        }
      )
  );
  const T = [];
  for (const [y, r] of [[-.17, .22], [.175, .27], [.235, .22]]) { ring(r, y, 96).forEach((k, i) => { if (i % 3 !== 0) T.push([...k, .55]); }); } for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + .5;
    for (let j = 0; j < 22; j++) T.push(
      [
        new V(Math.cos(a) * .22, -.17 + j * .0185, Math.sin(a) * .22),
          new V(Math.cos(a) * .22, -.17 + j * .0185 + .008, Math.sin(a) * .22), .55
      ]
    );
  }
  const tr = { uR: u.uR, uT: u.uT, uK: { value: .4 } }, narrow = new THREE.Mesh(wires(T), rayMat(tr, false));
  G.add(cone, narrow);
  G.traverse((o) => { o.renderOrder = 7; o.frustumCulled = false; });
  cone.position.y = -.285;
  model.position.y = .02;
  return {
    G,
    update(n, k, resolved, phase, twisting, color2) {
      G.visible = k > .004;
      if (!G.visible) return;
      u.uR.value.copy(color2);
      u.uK.value = k;
      tr.uK.value = .26 * k;
      u.uT.value = Math.sin(phase) * 6;
      M.forEach((m, i) => { m.G.visible = i === n; });
      M[n].update(resolved, phase);
      const q = .35 + .65 * ease(0, 1, k);
      model.scale.setScalar(q * 1.12);
      model.position.y = .035 - .17 * (1 - q);
      model.rotation.y = twisting + .16 * Math.sin(phase);
      cone.scale.y = Math.max(.02, ease(0, .6, k));
      narrow.scale.set(1, Math.max(.02, ease(.2, 1, k)), 1);
    },
  };
}
