// Ice: pieces on the rim, icicles, mounds of snow, shards of the burst, drops, large snowflakes, front crystals
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, pattern, ease } from './utils.js';
import { snowMaterial } from './nature.js';
import { TAU, WAIT, STRIKE, RETURN, TOTAL } from './timeline.js';
import { chunk, clearIce } from './crystal.js';

export function iceGlass({ tint = 0xa9dcff, a0 = .34, a1 = .95, glow = .05, name = 'mv-ice', uWarm }) {
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: .1, metalness: 0, transparent: true, clearcoat: 1, clearcoatRoughness: .04, specularIntensity: 1, ior: 1.5, envMapIntensity: .7, emissive: 0xffffff, emissiveIntensity: 1 });
  pattern(m, name, `
    vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))), vv=normalize(vViewPosition); fn*=sign(dot(fn,vv)+1e-5); float fr=pow(1.-abs(dot(fn,vv)),1.7);
    vec3 rr=refract(-vv,fn,.70); float ic=fb3(rr*3.1+vP*1.4+7.), inner=smoothstep(.44,.66,ic), y=smoothstep(.07,.0,crack(vP*2.4+ic*.6)); float b=clamp(fr*.95+inner*.62+y*.30,0.,1.);
    float s1=sin((rr.x*3.1+rr.y*5.3)*3.2+ic*4.5)*.5+.5, s2=sin((rr.x*4.7-rr.y*2.9)*2.7+ic*6.+2.)*.5+.5; vec3 sin_=mix(vec3(.004,.020,.070),vec3(.07,.20,.46),smoothstep(-.45,.75,rr.y+(ic-.5)*.9))+vec3(.50,.74,1.)*pow(s1,9.)*.75+vec3(1.,.58,.20)*pow(s2,14.)*(.22+.55*uWarm);
    diffuseColor.rgb=mix(vec3(.010,.045,.13),vec3(.26,.38,.54),b*b); diffuseColor.a=mix(${a0.toFixed(2)},${a1.toFixed(2)},clamp(fr*1.3+inner*.6+y*.4,0.,1.));
    gShine=vec3(.80,.92,1.)*(pow(max(dot(fn,normalize(vec3(.42,.66,.62))),0.),22.)*1.5+pow(max(dot(fn,normalize(vec3(-.66,.30,.69))),0.),34.)*1.1)+vec3(1.,.62,.22)*uWarm*(pow(max(dot(rr,normalize(vec3(.10,.25,-1.))),0.),30.)*.9+inner*.14)+sin_*(1.-fr*.55)*.62+vec3(.62,.82,1.)*pow(fr,3.)*.35; slH=ic*.012; slR=.8+inner*.5;`, { uniforms: { uWarm }, head: 'uniform float uWarm; vec3 gShine;' });
  const older = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { older(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance=diffuseColor.rgb*vec3(.45,.72,1.)*${glow.toFixed(3)}+gShine*.85;`); };
  return m;
}
// crystal: six sides and a sharp tip. base at y=0, height 1
const spear = (r = .16, u = .74) => { const g = new THREE.CylinderGeometry(r, r * .92, u, 6, 1).toNonIndexed(); g.translate(0, u / 2, 0); const c = new THREE.ConeGeometry(r, 1 - u, 6, 1).toNonIndexed(); c.translate(0, u + (1 - u) / 2, 0); const m = mergeGeometries([g, c]); m.computeVertexNormals(); return m; };
// smooth long icicle: wide at the root, a needle at the tip
const icicleGeo = () => { const P = [], n = 16; for (let i = 0; i <= n; i++) { const u = i / n; P.push(new THREE.Vector2(i === n ? .0004 : .062 * Math.pow(1 - u, .78) * (1 + .75 * Math.exp(-u * 11) + .05 * Math.sin(u * 13 + 1) * (1 - u)), -u)); } return new THREE.LatheGeometry(P.reverse(), 10); };

// one smooth body of ice around the rim: a ring that swells unevenly from the center of its section
function shell({ uWarm }) {
  const N = 420, K = 22, P = [], C = [], I = [], r = mulberry32(21), f = Array.from({ length: 12 }, () => r() * TAU);
  const wave = (a, L) => L.reduce((s, [n, k, i]) => s + Math.sin(a * n + f[i]) * k, 0);
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, dip = -Math.sin(a), thickAt = .20 + .075 * dip + wave(a, [[5, .022, 0], [11, .022, 1], [23, .02, 2], [41, .010, 3]]);
    for (let j = 0; j <= K; j++) { const b = j / K * TAU, old = Math.cos(b), outer = Math.sin(b), z = wave(a, [[17, .5, 4], [31, .35, 5]]) * Math.sin(b * 2 + f[6]) + wave(a, [[53, .3, 7], [9, .4, 8]]) * Math.sin(b * 3 + f[9]);
      const q = thickAt * (1 + z * .16) , R0 = 2.17 + .05 * dip, R = R0 + outer * q * (outer > 0 ? 1.12 : .82), x = Math.cos(a), y = Math.sin(a), hang = outer > 0 && dip > 0 ? dip * outer * Math.max(0, wave(a, [[37, .06, 10], [61, .05, 11]])) : 0;
      P.push(x * R, y * R - hang,   .10 + old * q * 1.45); C.push(x * 2.03, y * 2.03, .05); if (i < N && j < K) { const v = i * (K + 1) + j, w = v + K + 1; I.push(v, w, v + 1, w, w + 1, v + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .08, transparent: true, clearcoat: 1, clearcoatRoughness: .03, ior: 1.4, envMapIntensity: 1.5, emissive: 0xffffff }), uO = { value: 1 };
  pattern(m, 'mv-shell', `float fr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.5); float a=fb3(vP*4.2), y=smoothstep(.05,.0,crack(vP*3.1+a*.5)), h=smoothstep(.55,.8,fb3(vP*9.+5.));
    diffuseColor.rgb=mix(vec3(.018,.12,.36),vec3(.56,.84,1.),clamp(fr*.75+y*.25+h*.14,0.,1.)); diffuseColor.a=clamp(.20+fr*.95+y*.25+h*.3+smoothstep(.45,.75,a)*.2,0.,.96); slH=a*.035; slR=1.+h*.8;`, { uniforms: { uWarm }, head: 'uniform float uWarm;' });
  const older = m.onBeforeCompile; m.onBeforeCompile = (sh, q) => { older(sh, q); sh.uniforms.uO = uO; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; uniform float uO;').replace('#include <project_vertex>', 'transformed=mix(aC,transformed,uO);\n#include <project_vertex>'); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=diffuseColor.rgb*(vec3(.42,.74,1.)*.26+vec3(1.,.72,.40)*uWarm*.05);'); };
  const o = new THREE.Mesh(g, m); o.castShadow = false; o.receiveShadow = true; o.renderOrder = 0; return { o, uO };
}

export function ice({ Q, G, CY, uWarm }) {
  const uYo = { value: 0 }, r = mulberry32(77), mat = clearIce({ uYo, uWarm, a0: .40, edge: 1, gold: .28, density: .8, power: .85 }), icicleMat = clearIce({ uYo, uWarm, a0: .42, edge: 0, gold: .5, density: 1.4, power: 1.7 }), d = new THREE.Object3D(), E = [], BACK = new THREE.Vector3();
  // every clump: { mesh, i, seat, turn, size, direction, speed }
  const clump = (g, n, make, m = mat, shadow = true) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = true; G.add(o); for (let i = 0; i < n; i++) E.push({ o, i, ...make(i) }); return o; };
  const flight = (x, y, z) => { const a = Math.atan2(y, x) + (r() - .5) * .9, b = r() < .33 ? .8 + r() * 1.5 : (r() - .35) * .9; return { yo: new THREE.Vector3(Math.cos(a), Math.sin(a) + .15, b).multiplyScalar(2.2 + r() * 4.6), ay: new THREE.Vector3((r() - .5) * 14, (r() - .5) * 14, (r() - .5) * 9), um: 3.1 + r() * 1.9, k0: r() }; };
  const N1 = Q.amount(84);
  for (let k = 0; k < 3; k++) clump(chunk(5 + k * 7, Q.lite ? 3 : 4, 7, 16, [1, .8, .7]), N1 / 3 | 0, () => {
    // dense at the bottom and the sides, sparse at the top
    let a; do { a = r() * TAU; } while (r() > .22 + .78 * ease(.75, -.45, Math.sin(a))); const R = 2.17 + (r() - .3) * .30, x = Math.cos(a) * R, y = Math.sin(a) * R, z = -.05 + r() * .36, s = (.09 + r() * r() * .19) * (1 - .35 * Math.sin(a));
    return { p: new THREE.Vector3(x, y, z), b: new THREE.Euler(r() * 6, r() * 6, r() * 6), s: new THREE.Vector3(s * (1 + r() * .7), s * (.8 + r() * .5), s), ...flight(x, y, z) };
  });
  const tips = [];
  clump(icicleGeo(), Q.amount(58), () => {
    const a = -Math.PI / 2 + (r() + r() - 1) * 1.85, R = 2.10 + (r() - .5) * .22, x = Math.cos(a) * R, y = Math.sin(a) * R - .02, z = -.10 + r() * .40, l = (.34 + Math.pow(r(), 1.5) * 1.35) * (.5 + .75 * Math.max(0, -Math.sin(a)));
    tips.push([x, y, z, l]); return { sum: 1, p: new THREE.Vector3(x, y, z), b: new THREE.Euler(0, r() * 6, (r() - .5) * .03), s: new THREE.Vector3(.62 + l * .62, l, .62 + l * .62), ...flight(x, y, z) };
  }, icicleMat);
  // crystals that grew from the rim
  clump(chunk(41, Q.lite ? 3 : 4, 6, 18, [.34, 1, .30]), Q.amount(34), () => {
    const q = r() < .5 ? 0 : Math.PI, a = q + (r() - .62) * 1.5 * (q ? -1 : 1), R = 2.0, x = Math.cos(a) * R * 1.05, y = Math.sin(a) * R * 1.05, z = -.08 + r() * .30, s = .22 + r() * r() * .34;
    return { p: new THREE.Vector3(x, y, z), b: new THREE.Euler((r() - .5) * .9, 0, a - Math.PI / 2 + (r() - .5) * .9), s: new THREE.Vector3(s * .85, s, s * .85), ...flight(x, y, z) };
  });
  // large shards thrown from the dial by the burst (not visible at other times)
  const splash = clump(chunk(63, 2, 5, 22, [.30, 1, .24]).scale(.5, .5, .5), Q.amount(260), () => {
    const a = r() * TAU, R = r() < .4 ? .3 + r() * 1.5 : 1.9 + r() * .3, x = Math.cos(a) * R, y = Math.sin(a) * R; return { fresh: 1, p: new THREE.Vector3(x, y, .35), b: new THREE.Euler(r() * 6, r() * 6, r() * 6), s: new THREE.Vector3(1, 1.7 + r() * 1.5, .7).multiplyScalar(.15 + r() * r() * .62), ...flight(x, y, 0) };
  }, clearIce({ uYo, uWarm, a0: .30, edge: 1, gold: 1, power: 3.6 }));
  void splash;
  // mounds of snow on top of the rim
  const qg = new THREE.IcosahedronGeometry(1, 3), qp = qg.attributes.position; for (let i = 0; i < qp.count; i++) { const v = BACK.fromBufferAttribute(qp, i), k = 1 + .16 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.z * 3.7) + .06 * Math.sin(v.x * 9 + v.z * 7); qp.setXYZ(i, v.x * k, (v.y < 0 ? v.y * .45 : v.y) * k, v.z * k); } qg.computeVertexNormals();
  clump(qg, Q.amount(34), (i) => { const a = Math.PI / 2 + (i / Q.amount(34) - .5) * 2.5 + (r() - .5) * .06, R = 2.07, x = Math.cos(a) * R, y = Math.sin(a) * R + .015, k = Math.max(.15, Math.sin(a)); return { p: new THREE.Vector3(x, y, .02), b: new THREE.Euler(0, 0, (a - Math.PI / 2) * .9), s: new THREE.Vector3(.17 + r() * .08, .05 + .085 * k * (.6 + r() * .6), .17), ...flight(x, y, 0), um: .10 + r() * .12 }; }, snowMaterial({}));

  const QB = shell({ uWarm }); G.add(QB.o);

  // drops
  const NT = Q.amount(46), dripping = new THREE.InstancedMesh(new THREE.SphereGeometry(.02, 10, 8), iceGlass({ uWarm, a0: .75, a1: 1, glow: .5, name: 'mv-drop' }), NT); dripping.frustumCulled = false; G.add(dripping);
  const TM = Array.from({ length: NT }, () => ({ u: tips[(r() * tips.length) | 0], n: 5 + (r() * 4 | 0), f: r() }));

  function update({ t, s }) {
    const melt = ease(WAIT + .1, STRIKE, t) * (1 - ease(STRIKE, STRIKE + 1, t)), q = t - STRIKE, flown = q > 0 && t <= RETURN - .6; uYo.value = ease(0, .12, q) * (1 - ease(RETURN + .7, TOTAL - .5, t));
    for (const e of E) {
      let k;
      // return: the shards fly back along the same path and stick to the rim
      const qa = RETURN - .45 + e.k0 * 1.0, w = ease(qa, qa + 1.75, t), returning = t > RETURN - .6;
      if (flown || (returning && w < 1)) {
        const v = returning ? 2.3 * Math.pow(1 - w, 1.4) : q, m = (1 - Math.exp(-v * 1.55)) / 1.25 + v * .10; d.position.copy(e.p).addScaledVector(e.yo, m); d.position.y -= .30 * v * v;
        const g = (1 - Math.exp(-v * 1.1)); d.rotation.set(e.b.x + e.ay.x * g * .6, e.b.y + e.ay.y * g * .6, e.b.z + e.ay.z * g * .6);
        k = returning ? ease(.0, .16, w) * (e.fresh ? 1 - ease(.8, .98, w) : 1) : 1 - ease(e.um * .62, e.um, q); if (d.position.y < -CY + .03) k = 0;
      } else { d.position.copy(e.p); d.rotation.copy(e.b); k = e.fresh ? 0 : 1; }
      d.scale.copy(e.s).multiplyScalar(Math.max(k, 1e-4)); if (e.sum && !flown) d.scale.y *= 1 - melt * .32;
      d.updateMatrix(); e.o.setMatrixAt(e.i, d.matrix); e.o.instanceMatrix.needsUpdate = true;
    }
    const qk = q < .06 ? 1 : ease(RETURN + .7, TOTAL - .45, t); QB.o.visible = qk > .01; QB.uO.value = qk;
    const ko = ease(WAIT - .6, WAIT, t) * (1 - ease(STRIKE, STRIKE + .3, t)); dripping.visible = ko > .01;
    if (dripping.visible) { TM.forEach((e, i) => { const f = ((s.clock / TOTAL * e.n + e.f) % 1 + 1) % 1, [x, y, z, l] = e.u, os = Math.min(1, f / .55), fall = Math.max(0, f - .55) * TOTAL / e.n; const Y = y - l * (1 - melt * .32) - .012 - 2.6 * fall * fall; d.position.set(x, Y, z); d.rotation.set(0, 0, 0); d.scale.set(1, 1 + Math.min(1.3, fall * 3), 1).multiplyScalar(ko * os * (Y < -CY ? 0 : 1) + 1e-4); d.updateMatrix(); dripping.setMatrixAt(i, d.matrix); }); dripping.instanceMatrix.needsUpdate = true; }
  }
  return { update, mat };
}

// ---------- large snowflakes (six-armed stars) ----------
function flakeGeo(kind) {
  const L = [], q = (l, w, x, y, a) => { const g = new THREE.BoxGeometry(w, l, .035); g.translate(0, l / 2, 0); g.rotateZ(a); g.translate(x, y, 0); L.push(g); };
  for (let k = 0; k < 6; k++) { const S = L.length; q(1, .06, 0, 0, 0); const Y = kind ? [[.34, .26], [.56, .34], [.78, .2]] : [[.28, .2], [.48, .3], [.66, .24], [.82, .14]]; for (const [y, l] of Y) for (const z of [-1, 1]) q(l, .042, 0, y, z * 1.02); if (kind) q(.12, .12, 0, .92, 0); for (let i = S; i < L.length; i++) L[i].rotateZ(k / 6 * TAU); }
  const h = new THREE.TorusGeometry(.2, .03, 4, 6).toNonIndexed(); return mergeGeometries([...L.map((g) => g.toNonIndexed()), h]);
}
export function shards({ Q, scene, uWarm }) {
  const r = mulberry32(404), O = [], m = iceGlass({ tint: 0xdff2ff, a0: .8, a1: 1, glow: .30, name: 'mv-flake', uWarm }), d = new THREE.Object3D(), H = 9;
  for (let k = 0; k < 2; k++) { const n = Q.amount(48), o = new THREE.InstancedMesh(flakeGeo(k), m, n); o.frustumCulled = false; scene.add(o);
    O.push({ o, L: Array.from({ length: n }, () => { const z = -3 + r() * 12.5, w = 1.2 + (12.5 - z) * .33; let x; do { x = (r() - .5) * 2 * w; } while (z > -.6 && z < 9 && Math.abs(x) < w * .42); return { x, y: r() * H, z, s: (.045 + r() * r() * .11) * (z > 8 ? .6 : 1), n: 1 + (r() < .4 ? 1 : 0), a: [r() * 6, r() * 6, r() * 6], b: [Math.round((r() - .5) * 6), Math.round((r() - .5) * 6), Math.round((r() - .5) * 4)], f: r() * 6 }; }) }); }
  return { update({ d: D }) { for (const { o, L } of O) { L.forEach((e, i) => { let y = (e.y - D * e.n * H) % H; if (y < 0) y += H; const c = Math.min(y, H - y); d.position.set(e.x + (Math.sin(D * TAU * 2 + e.f) - Math.sin(e.f)) * .25, y + .05, e.z); d.rotation.set(e.a[0] + e.b[0] * D * TAU, e.a[1] + e.b[1] * D * TAU, e.a[2] + e.b[2] * D * TAU); d.scale.setScalar(e.s * ease(0, .4, c) + 1e-4); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.instanceMatrix.needsUpdate = true; } } };
}
