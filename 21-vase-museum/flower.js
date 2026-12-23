// A flower that comes off the ceramic and opens: nine petals, stamens, golden specks. b = 0 flat pattern, 1 fully open
import * as THREE from 'three';
import { ease, lerp, mulberry32 } from '../shared/utils.js';
import { TAU, crackleTex, tex, finish } from './draw.js';
import { drawPetal } from './patterns.js';
import { glazeMat, U, backToYard } from './materials.js';
import { DEPARTMENTS } from './data.js';

const NU = 14, NT = 26, LEAF = [];
for (let i = 0; i < 5; i++) LEAF.push({ a: i * TAU / 5 + .32, inside: 0, L: 1, W: .36, f: i * .8 });
for (let i = 0; i < 4; i++) LEAF.push({ a: i * TAU / 4 + .95, inside: 1, L: .93, W: .36, f: i * 1.3 + 2 });
const VN = (NU + 1) * (NT + 1);

// writes the points of one petal into P. o: { psi0, psi1, L, W, h, r0, bowl, wave }
function shape(o, P) {
  let rho = o.r0, y = o.h;
  const d = o.L / NT;
  for (let j = 0; j <= NT; j++) {
    const t = j / NT, ps = o.psi0 + (o.psi1 - o.psi0) * Math.pow(t, 1.35) + o.bowl * t, s = Math.sin(ps), c = Math.cos(ps);
    if (j) {
      rho += s * d;
      y += c * d;
    }
    // a sharp tip: the exponent grows towards the tip
    const w0 = o.W * (Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(t, .86))), .82 + .75 * t * t * t) * (1 - .18 * t) + .085 * (1 - t) * (1 - t));
    // stays out of the next petal: the width never exceeds its share of the circle at this height (the curled edge included)
    const lim = o.share ? .004 + .97 * o.share * Math.max(rho, 0) / (1 + o.share * Math.max(c, 0) * .52 * o.curl) : 9, w = w0 / Math.pow(1 + Math.pow(w0 / lim, 6), 1 / 6);
    for (let i = 0; i <= NU; i++) {
      const u = i / NU * 2 - 1, x = u * w * Math.cos(u * u * .55 * o.curl), q = (o.curl * .52 * u * u * w + o.willow * Math.sin(t * 9 + u * 2.2 + o.f) * .035 * t * Math.abs(u) * Math.min(1, w / o.W * 2.5));
      const k = (j * (NU + 1) + i) * 3;                      // q: the edges rise towards the axis
      P[k] = x;
      P[k + 1] = y + s * q;
      P[k + 2] = rho - c * q;
    }
  }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), Pz = new Float32Array(VN * 3);
// shell: a front and a back surface that meet at the edges
function write(o, a, pos, nor, n0, thick) {
  shape(o, Pz);
  const ca = Math.cos(a), sa = Math.sin(a), I = (i, j) => (j * (NU + 1) + i) * 3;
  for (let j = 0; j <= NT; j++) for (let i = 0; i <= NU; i++) {
    const l = I(Math.max(0, i - 1), j), r = I(Math.min(NU, i + 1), j), p = I(i, Math.max(0, j - 1)), q = I(i, Math.min(NT, j + 1)), k = I(i, j);
    A.set(Pz[r] - Pz[l], Pz[r + 1] - Pz[l + 1], Pz[r + 2] - Pz[l + 2]);
    B.set(Pz[q] - Pz[p], Pz[q + 1] - Pz[p + 1], Pz[q + 2] - Pz[p + 2]);
    if (A.lengthSq() < 1e-10) A.set(1, 0, 0);
    A.cross(B).normalize();                                  // the side that faces the axis
    const u = i / NU * 2 - 1, h = thick * Math.sqrt(Math.max(0, 1 - u * u)) * Math.sqrt(1 - Math.pow(j / NT, 5)), edge = i === 0 || i === NU ? 1 : 0;
    if (edge) B.set(Pz[r] - Pz[l], Pz[r + 1] - Pz[l + 1], Pz[r + 2] - Pz[l + 2]).normalize().multiplyScalar(i ? 1.6 : -1.6);
    for (const s of [1, -1]) {
      const n = n0 + (s > 0 ? 0 : VN) * 3 + k, x = Pz[k] + A.x * h * s, y = Pz[k + 1] + A.y * h * s, z = Pz[k + 2] + A.z * h * s;
      pos[n] = x * ca + z * sa;
      pos[n + 1] = y;
      pos[n + 2] = -x * sa + z * ca;
      const X = A.x * s + (edge ? B.x : 0), Y = A.y * s + (edge ? B.y : 0), W = A.z * s + (edge ? B.z : 0), q1 = Math.hypot(X, Y, W) || 1;
      nor[n] = (X * ca + W * sa) / q1;
      nor[n + 1] = Y / q1;
      nor[n + 2] = (-X * sa + W * ca) / q1;
    }
  }
}
function emptyShell(n) {
  const g = new THREE.BufferGeometry(), V = n * VN * 2, uv = new Float32Array(V * 2), ix = [];
  for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(V * 3), 3));
  for (let b = 0; b < n; b++) for (let s = 0; s < 2; s++) for (let j = 0; j <= NT; j++) for (let i = 0; i <= NU; i++) {
    const o = b * VN * 2 + s * VN + j * (NU + 1) + i;
    uv[o * 2] = b % 2 ? 1 - i / NU : i / NU;
    uv[o * 2 + 1] = j / NT;
    if (i < NU && j < NT) s ? ix.push(o, o + NU + 1, o + 1, o + 1, o + NU + 1, o + NU + 2) : ix.push(o, o + 1, o + NU + 1, o + 1, o + NU + 2, o + NU + 1);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(ix);
  return g;
}
const textures = {};
export const flowerTex = (i) => (textures[i] ||= tex(finish(drawPetal(DEPARTMENTS[i].flower, 512, 1024)), { exact: 16 }));
// in advance, in parts
export function* prepareFlower(i, renderer) {
  if (textures[i]) return;
  const k = yield* drawPetal(DEPARTMENTS[i].flower, 512, 1024);
  yield;
  renderer.initTexture(textures[i] ||= tex(k, { exact: 16 }));
}
const RIM = 'float qr=smoothstep(.90,.95,max(abs(vQ.x-.5)*2.,vQ.y*1.0-.03)); diffuseColor.rgb=mix(diffuseColor.rgb,uRim,qr);';

// the petal left from the journey: it lies on the pedestal
export function buildPetalNote() {
  const g = emptyShell(1), uQ = { value: new THREE.Color() };
  write({ psi0: 1.75, psi1: .55, L: .235, W: .066, h: .034, r0: -.12, bowl: -.10, curl: 1.0, willow: .12, f: 1 }, 0, g.attributes.position.array, g.attributes.normal.array, 0, .0032);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, glazeMat({ title: 'petalNote', map: flowerTex(3), dense: [.9, 2.2], power: .5, side: THREE.DoubleSide, uniforms: { uRim: uQ }, head: 'uniform vec3 uRim;', code: RIM, roughness: .25 }));
  m.material.side = THREE.FrontSide;
  m.castShadow = m.receiveShadow = true;
  m.department = (i) => {
    const b = DEPARTMENTS[i].flower;
    if (m.material.map !== flowerTex(i)) m.material.map = flowerTex(i);
    uQ.value.set(b.rim);
    m.material.metalness = b.metal;
    m.material.roughness = b.r;
  };
  return m;
}

export function buildFlower(Q) {
  const g = new THREE.Group(), geo = emptyShell(LEAF.length), uQ = { value: new THREE.Color() };
  geo.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const mt = backToYard(new THREE.MeshPhysicalMaterial({ map: flowerTex(3), roughness: .24, clearcoat: .9, clearcoatRoughness: .08, side: THREE.FrontSide }), 'petal', {
    code: `${RIM} float tipOf=smoothstep(.97,.80,vQ.y); vec4 dz=texture2D(uCrackle,vQ*vec2(.85,1.9)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.40,.32,.26),dz.r*.42*tipOf); float trail=n3(vec3(vQ.x*70.,vQ.y*4.,3.)); slH=(trail*.006-dz.r*.004)*uS*uK*tipOf; slR=1.+(dz.r+trail*.4)*tipOf;
      zShadow=mix(.62,1.,smoothstep(0.,.45,vQ.y)); zHot=vec3(1.,.80,.56)*.85+vec3(.7,.84,1.)*.7*smoothstep(1.2,2.6,vH.y);`,
    head: 'uniform sampler2D uCrackle; uniform vec3 uRim;', uniforms: { uCrackle: { value: crackleTex() }, uRim: uQ },
  });
  const leaf = new THREE.Mesh(geo, mt);
  leaf.frustumCulled = false;
  g.leaf = leaf;
  g.add(leaf);
  // core: a drop of clay drawn out of the bottom of the cup
  const NZ = 22, NA = 14, og = new THREE.CylinderGeometry(1, 1, 1, NA, NZ, true), op = og.attributes.position, original = op.array.slice();
  const ivory = backToYard(new THREE.MeshPhysicalMaterial({ color: 0xefe4d0, roughness: .28, clearcoat: .8 }), 'core', { code: 'zHot=vec3(1.,.74,.46)*.6;' });
  const core = new THREE.Mesh(og, ivory);
  core.frustumCulled = false;
  g.add(core);
  // stamens
  const CN = 11, ch = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), backToYard(new THREE.MeshPhysicalMaterial({ color: 0xe9cf9c, roughness: .35, clearcoat: .6 }), 'dust', { code: 'zHot=vec3(1.,.74,.46)*.8;' }), CN), thread = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.3, 1, 7, 1), ivory, CN * 6);
  ch.frustumCulled = thread.frustumCulled = false;
  g.add(ch, thread);
  // specks
  const r = mulberry32(31), zn = Q.amount(150), zg = new THREE.BufferGeometry(), zs = Array.from({ length: zn }, () => [r() * TAU, .35 + r() * 1.05, r(), r()]), zp = new THREE.BufferAttribute(new Float32Array(zn * 3), 3), zo = new THREE.BufferAttribute(new Float32Array(zn), 1);
  zg.setAttribute('position', zp);
  zg.setAttribute('o', zo);
  const gilt = new THREE.Points(zg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 800 }, uK: U.uK, uS: U.uS },
    vertexShader: 'attribute float o; uniform float uPx,uK,uS; varying float vO; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(uPx*.024*(.4+o)*uK*uS/-m.z,1.5,9.); vO=o; }',
    fragmentShader: 'varying float vO; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.80,.46)*(smoothstep(.5,.05,d)*vO*1.5),1.); }' }));
  gilt.frustumCulled = false;
  g.add(gilt);
  const M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), a0 = new THREE.Vector3(), a1 = new THREE.Vector3(), pt = (t, i, H, k, b, O) => {
    const a = i * 2.4 + .4, e = (.16 + .26 * ((i * 7) % 5) / 5) * b, L = (.80 + .20 * ((i * 3) % 4) / 4) * k;
    return O.set(Math.cos(a) * (e * t * t + .012), H + L * t, Math.sin(a) * (e * t * t + .012));
  };
  let before = -1;
  // bowl: the curve of the surface under the pattern; o: size; then the department
  g.update = ({ b, clock, wave, bowl, size, dept, px }) => {
    g.visible = b > .001;
    if (!g.visible) return;
    if (dept !== before) {
      const x = DEPARTMENTS[dept].flower;
      mt.map = flowerTex(dept);
      uQ.value.set(x.rim);
      mt.metalness = x.metal;
      mt.roughness = x.r;
      mt.clearcoat = x.r > .55 ? .1 : .9;
      ivory.color.set(x.rim);
      ivory.metalness = x.metal;
      before = dept;
    }
    const out = ease(0, .12, b), lift = ease(.08, .5, b), open = ease(.34, 1, b), H = lerp(.012, .50, ease(.1, .85, b)), k = lerp(1, 1.0, open) * size;
    const G = geo.attributes, alive = open;
    LEAF.forEach((x, i) => {
      const delay = x.inside ? .10 : 0, kt = ease(delay, 1, lift), oc = ease(delay, 1, open), nf = wave(4, x.f) * .035 * alive;
      const yp = 1.50, p0 = lerp(yp, x.inside ? .17 : .30, kt), p1 = lerp(yp, x.inside ? lerp(-.12, 1.02, oc) : lerp(-.2, 1.95 + .16 * Math.sin(x.f * 5), oc), kt) + nf;
      write({ psi0: p0 + (x.inside ? .16 : .32) * oc, psi1: p1, L: k * x.L * lerp(.46 * out, 1.34, ease(0, 1, lift * .45 + open * .55)), W: k * x.W * lerp(.42 * out, x.inside ? 1.02 : 1.0, ease(0, 1, lift * .4 + open * .6)), h: H * size, r0: lerp(.03, .022, kt), bowl: -bowl * (1 - kt), curl: lerp(.05, lerp(1.25, .72, oc), kt), willow: oc, f: x.f, share: x.inside ? 1 : .7265 },
        x.a, G.position.array, G.normal.array, i * VN * 6, .010 * k * (.25 + .75 * lift));
    });
    G.position.needsUpdate = G.normal.needsUpdate = true;
    const oh = H * size;
    core.visible = lift > .01;
    for (let i = 0; i < op.count; i++) {
      const t = original[i * 3 + 1] + .5, w = (.020 + .085 * Math.pow(1 - t, 5) + .022 * Math.pow(t, 3.2)) * size * (.4 + .6 * lift);
      op.setXYZ(i, original[i * 3] * w, t * (oh + .02 * size * lift), original[i * 3 + 2] * w);
    }
    op.needsUpdate = true;
    og.computeVertexNormals();
    const ck = ease(.45, .95, b);
    ch.visible = thread.visible = ck > .01;
    if (ch.visible) for (let i = 0; i < CN; i++) {
      for (let j = 0; j < 6; j++) {
        pt(j / 6, i, oh, ck * size, ck, a0);
        pt((j + 1) / 6, i, oh, ck * size, ck, a1);
        S.subVectors(a1, a0);
        const L = S.length();
        q0.setFromUnitVectors(Y, S.normalize());
        thread.setMatrixAt(i * 6 + j, M.compose(a0.add(a1).multiplyScalar(.5), q0, S.set(.0062 * size, L * 1.04, .0062 * size)));
      }
      ch.setMatrixAt(i, M.compose(pt(1, i, oh, ck * size, ck, a1), q0.identity(), S.setScalar((.026 + .008 * ((i * 5) % 3)) * size * ck)));
    }
    ch.instanceMatrix.needsUpdate = thread.instanceMatrix.needsUpdate = true;
    gilt.visible = lift > .02;
    gilt.material.uniforms.uPx.value = px;
    zs.forEach(([a, R, f, w], i) => {
      const t = (f + clock * (.035 + w * .04)) % 1, y = lerp(.05, 1.75, t), e = a + clock * .16 + t * 1.6;
      zp.setXYZ(i, Math.cos(e) * R * (.55 + .5 * t), y * size, Math.sin(e) * R * (.55 + .5 * t));
      zo.setX(i, Math.sin(Math.PI * t) * lift * (.35 + .65 * w));
    });
    zp.needsUpdate = zo.needsUpdate = true;
  };
  return g;
}
