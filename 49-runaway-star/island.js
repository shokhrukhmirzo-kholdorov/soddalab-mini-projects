// The floating island: rock, snow, icicles, small trees, and the main tree that is built out of code
import * as THREE from 'three';
import { mulberry32, pattern, lerp, ease, swap } from './utils.js';
import { spruce, snowMaterial, iceMaterial, hills, noise2 } from './nature.js';

export const TREE = { x: 0, y: .3, z: -1.7, h: 5.3, r: 1.95 };
const PI2 = Math.PI * 2;

// height of the top side (from the center of the island)
export function groundY(x, z) {
  const d = Math.hypot(x / 4.6, (z + 1.6) / 3.55), a = Math.exp(-(x * x + (z + 1.7) ** 2) * .32) * .34;
  return a + (hills(x * .7 + 5, z * .8 + 2, 3) - .42) * .62 * Math.min(1, d * 1.6) + .16 * ease(.45, .85, d) - .75 * Math.max(0, d - .86) * 3;
}
const rim = (a) => 1 + (hills(Math.cos(a) * 1.7 + 4, Math.sin(a) * 1.7 + 9, 4) - .46) * .55;

function buildRock(Q) {
  const na = Math.round(170 * Math.sqrt(Q.detail)), nt = Math.round(38 * Math.sqrt(Q.detail)), np = Math.round(70 * Math.sqrt(Q.detail)), p = [], uv = [], ix = [];
  for (let j = 0; j <= nt + np; j++) for (let i = 0; i <= na; i++) {
    const a = (i % na) / na * PI2, R = rim(a), c = Math.cos(a), s = Math.sin(a); let x, y, z;
    if (j <= nt) { const k = j / nt; x = c * 4.6 * R * k; z = s * 3.55 * R * k - 1.6; y = groundY(x, z); if (k > .9) y = lerp(y, groundY(c * 4.6 * R * .9, s * 3.55 * R * .9 - 1.6) - .16, ease(.9, 1, k)); }
    else { const k = (j - nt) / np, q = hills(c * 2.6 + k * 1.2 + 11, s * 2.6 + k * 3.4 + 7, 4) - .46, ridge = Math.abs(2 * noise2(a / PI2 * 26 % 26 + 3, k * 2.5) - 1);
      const f = Math.pow(1 - k, .62) * (1 + q * 1.15 * ease(0, .12, k) - .16 * ridge * ease(0, .1, k)) * (1 - .10 * ease(0, .06, k)), b = 4.4 * (1 + .55 * (hills(c * 1.4 + 3, s * 1.4 + 5, 3) - .45));
      const k0 = groundY(c * 4.6 * R * .9, s * 3.55 * R * .9 - 1.6) - .16; x = c * 4.6 * R * f; z = s * 3.55 * R * f - 1.6; y = k0 - .1 * ease(0, .04, k) - Math.pow(k, .85) * b + Math.floor(k * 9 + q * 3) % 2 * .05; y = lerp(y, -4.7, ease(.55, 1, k)); }
    p.push(x, y, z); uv.push(i / na, j / (nt + np));
  }
  const w = na + 1; for (let j = 0; j < nt + np; j++) for (let i = 0; i < na; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; ix.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= nt + np; j++) { const a = j * w, b = a + na; n.setXYZ(b, n.getX(a), n.getY(a), n.getZ(a)); }
  const m = pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85 }), 'runaway-island', `
    float a=fb3(vP*1.7), b=fb3(vP*vec3(5.,3.,5.)), y=smoothstep(.10,.0,crack(vP*vec3(1.6,.9,1.6)+a*.6)), t=n3(vP*42.), glint=smoothstep(.985,1.,h13(floor(vP*120.)));
    float q=max(smoothstep(-.42,-.12,vP.y+(a-.5)*.5)*smoothstep(-.1,.35,vNo.y),smoothstep(.34,.62,vNo.y+(b-.5)*.6));
    vec3 rock=mix(vec3(.050,.055,.085),vec3(.20,.19,.23),b)*(.7+.6*a); rock=mix(rock,vec3(.018,.02,.035),y*.8); rock=mix(rock,vec3(.30,.42,.60),smoothstep(.55,.8,a)*.35);
    diffuseColor.rgb=mix(rock,vec3(.50,.60,.82)*(.80+.3*a+.05*t),q); slH=mix(b*.12-y*.09,a*.05+t*.004,q); slR=mix(.75+.5*b,1.05-.7*glint,q);`);
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}

// a material that is built from the bottom up, with a glowing edge
export const builtU = { value: 0 }, flareU = { value: 0 };
export function buildable(mat, crumble = 0) {   // crumble: snow with a scattered edge
  if (mat.userData.built) return mat; mat.userData.built = 1; const o = mat.onBeforeCompile, k = mat.customProgramCacheKey;
  mat.onBeforeCompile = (balls, r) => {
    o.call(mat, balls, r); balls.uniforms.uBuilt = builtU; balls.uniforms.uFlare = flareU;
    balls.vertexShader = 'varying vec3 vWorld;\n' + swap(balls.vertexShader, '#include <project_vertex>', `#include <project_vertex>
      vec4 wp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nvWorld=(modelMatrix*wp).xyz;`);
    let f = 'varying vec3 vWorld; uniform float uBuilt,uFlare; float hash3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }\n' + balls.fragmentShader;
    f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat edge=uBuilt-vWorld.y+.22*sin(vWorld.x*3.1+vWorld.z*2.3)+.12*sin(vWorld.z*7.3-vWorld.x*5.1)-hash3(floor(vWorld*48.))*.3; if(edge<0.) discard;' + (crumble ? '\n{ float h1=hash3(floor(vWorld*70.)), h2=hash3(floor(vWorld*21.)); if(abs(dot(normalize(vNormal),normalize(vViewPosition)))<.10+.34*h1+.30*h2) discard; }' : ''));
    if (f.includes('#include <emissivemap_fragment>')) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.70,.32)*smoothstep(.14,0.,edge)*2.2+vec3(1.,.62,.22)*uFlare*diffuseColor.rgb;');
    balls.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => (k ? k.call(mat) : '') + '-built2' + crumble; return mat;
}

export function buildIsland({ scene, Q }) {
  const G = new THREE.Group(); scene.add(G); const r = mulberry32(8), M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  G.add(buildRock(Q));

  // icicles
  const cg = new THREE.ConeGeometry(.5, 1, 9, 10); cg.rotateX(Math.PI); cg.translate(0, -.5, 0); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const y = -p.getY(i), k = 1 + .22 * Math.sin(y * 21) * (1 - y); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } cg.computeVertexNormals(); }
  const sn = Q.amount(230), icicles = new THREE.InstancedMesh(cg, iceMaterial({ tint: 0xa9d8ff, clear: .3, fine: 1 }), sn);
  for (let i = 0; i < sn; i++) { const a = r() * PI2, R = rim(a), u = .955 + r() * .03, x = Math.cos(a) * 4.6 * R * u, z = Math.sin(a) * 3.55 * R * u - 1.6, L = .16 + r() * r() * 1.05 * (.4 + noise2(a * 5, 2)); M.compose(P.set(x, groundY(Math.cos(a) * 4.6 * R * .9, Math.sin(a) * 3.55 * R * .9 - 1.6) - .3, z), q.identity(), S.set(.05 + L * .11, L, .05 + L * .11)); icicles.setMatrixAt(i, M); }
  icicles.renderOrder = 1; G.add(icicles);

  // stones with snow on top, and floating pieces
  const tg = new THREE.IcosahedronGeometry(1, 4); { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i); const k = .72 + .55 * hills(P.x * 1.5 + P.z + 4, P.y * 1.5 + P.z * .7 + 9, 3); p.setXYZ(i, P.x * k, P.y * k * .8, P.z * k); } tg.computeVertexNormals(); }
  const tm = pattern(new THREE.MeshStandardMaterial({ roughness: .85 }), 'runaway-rock', `float a=fb3(vP*3.), b=n3(vP*22.), up=inverseTransformDirection(normalize(vNormal),viewMatrix).y, q=smoothstep(.30,.55,up+(a-.5)*.7); diffuseColor.rgb=mix(vec3(.10,.10,.14)*(.5+1.1*a+.3*b),vec3(.50,.60,.82),q); slH=a*.05+b*.008;`);
  const STONES = [[-3.1, .7, .42], [-2.55, 1.15, .24], [2.9, .85, .46], [3.45, .35, .28], [2.2, 1.25, .2], [-3.7, -.2, .3], [-1.55, 1.42, .16], [3.7, -2.2, .4], [-3.6, -2.6, .5]], FLOATING = 13;
  const ti = new THREE.InstancedMesh(tg, tm, STONES.length + FLOATING); STONES.forEach(([x, z, o], i) => ti.setMatrixAt(i, M.compose(P.set(x, groundY(x, z) + o * .12, z), q.setFromEuler(E.set(r(), r() * 6, r())), S.set(o * 1.25, o, o))));
  const floaters = Array.from({ length: FLOATING }, () => { const a = r() * PI2; return { x: Math.cos(a) * (3 + r() * 2.9), y: -1.5 - r() * 3.6, z: Math.sin(a) * 3 - 1.5, o: .09 + r() * r() * .34, f: r() * 6, e: [r() * 6, r() * 6, r() * 6] }; });
  ti.castShadow = ti.receiveShadow = true; ti.frustumCulled = false; G.add(ti);

  // small trees near the edge
  const kg = new THREE.ConeGeometry(1, 1, 14, 1), km = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  [[-3.25, -1.9, 2.5, 3], [-2.35, -3.6, 3.0, 5], [2.75, -3.1, 2.9, 9], [3.5, -1.25, 2.0, 12], [-3.75, -.55, 1.35, 15], [2.35, -4.0, 2.2, 21], [3.05, .1, 1.0, 26]].forEach(([x, z, h, seed]) => { const a = spruce({ Q, height: h, width: h * .34, tiers: 10, density: .16, snow: .6, seed, shadow: false }); a.position.set(x, groundY(x, z) - .06, z); G.add(a);
    const k = new THREE.Mesh(kg, km); k.scale.set(h * .25, h * .86, h * .25); k.position.set(x, groundY(x, z) + h * .55, z); k.castShadow = true; G.add(k); });   // cheap cones give the shadow

  // the main tree
  const A = new THREE.Group(); A.position.set(TREE.x, TREE.y, TREE.z); G.add(A);
  const ar = spruce({ Q, height: TREE.h, width: TREE.r, tiers: 19, density: .75, snow: .5, seed: 7 }); A.add(ar);
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  ar.traverse((m) => { if (m.isMesh) { buildable(m.material); m.customDepthMaterial = buildable(dm); } });
  // snow on the branches: small scattered heaps, the needles show between them
  const lg = new THREE.IcosahedronGeometry(1, Q.detail < 1 ? 1 : 2); { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i); const k = .78 + .44 * hills(P.x * 1.3 + P.z * 1.1 + 4, P.y * 1.3 + P.z * .7 + 9, 3); p.setXYZ(i, P.x * k, P.y * (P.y > 0 ? .85 : .35) * k, P.z * k); } lg.computeVertexNormals(); }
  const U = ar.tips, lm = buildable(snowMaterial({ tint: 0xb9cbec, fine: 1.3 }), 1), KN = 5, li = new THREE.InstancedMesh(lg, lm, U.length * KN); let ln = 0;
  U.forEach((c) => { const bare = r(); for (let j = 0; j < KN; j++) { if (r() < .22 + .5 * bare) continue; const k = .5 + .46 * (j + r()) / KN, o = lerp(.105, .046, c.h) * (.55 + r() * r() * 1.1), off = (r() - .5) * lerp(.26, .07, c.h), x = c.p.x * k, z = c.p.z * k, R = Math.hypot(x, z) || 1; P.set(x - z / R * off, c.p.y + lerp(.12, -.05, c.h) * (1 - k) * 2 + o * .25, z + x / R * off); M.compose(P, q.setFromEuler(E.set((r() - .5) * .3, -c.angle, (r() - .5) * .3 - .22)), S.set(o * 1.5, o * .9, o * (.8 + r() * .4))); li.setMatrixAt(ln++, M); } });
  li.count = ln; li.castShadow = li.receiveShadow = true; li.customDepthMaterial = dm; li.computeBoundingSphere(); A.add(li);

  // toys: gold, emerald and red balls with caps
  const sg = new THREE.SphereGeometry(1, 28, 20), qg = new THREE.CylinderGeometry(.24, .27, .26, 14), nt = U.filter((c, i) => i % 3 === 0 && c.h < .93), balls = new THREE.InstancedMesh(sg, buildable(new THREE.MeshPhysicalMaterial({ metalness: .72, roughness: .17, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.5 })), nt.length), caps = new THREE.InstancedMesh(qg, buildable(new THREE.MeshStandardMaterial({ color: 0xffd27a, metalness: 1, roughness: .3 })), nt.length);
  const COLORS = [0xffa92e, 0x0fae7c, 0xffb949, 0xd3203a, 0x12a7b0, 0xffc860];
  nt.forEach((c, i) => { const o = lerp(.135, .07, c.h) * (.85 + r() * .4); P.copy(c.p).multiply(S.set(1.0, 1, 1.0)); P.y -= o * 1.25 + .03; balls.setMatrixAt(i, M.compose(P, q.identity(), S.setScalar(o))); balls.setColorAt(i, C.setHex(COLORS[Math.floor(r() * COLORS.length)])); P.y += o * 1.05; caps.setMatrixAt(i, M.compose(P, q, S)); });
  [balls, caps].forEach((m) => { m.castShadow = true; m.customDepthMaterial = dm; m.computeBoundingSphere(); A.add(m); });

  // lights: a spiral garland, and dots at the branch tips
  const bulbs = []; const ns = Q.amount(300); for (let i = 0; i < ns; i++) { const h = i / ns, a = h * PI2 * 8.5, R = TREE.r * Math.pow(1 - h * .93, .85) * .93 + .03; bulbs.push([Math.cos(a) * R, TREE.h * (.1 + .83 * h) - .1 + .05 * Math.sin(i * 1.1), Math.sin(a) * R]); }
  U.forEach((c, i) => { if (i % 3 === 1) bulbs.push([c.p.x * .97, c.p.y - .02, c.p.z * .97]); });
  const cn = bulbs.length, gg = new THREE.PlaneGeometry(1, 1), aP = new Float32Array(cn * 4), aR = new Float32Array(cn * 3), BULB_COLORS = [0xffb34d, 0xffc772, 0xff9a35, 0x3df5cf, 0xffb34d, 0xff5f6a]; bulbs.forEach((c, i) => { aP.set([...c, r()], i * 4); C.setHex(BULB_COLORS[Math.floor(r() * r() * BULB_COLORS.length)]); aR.set([C.r, C.g, C.b], i * 3); });
  const bulbG = new THREE.InstancedBufferGeometry(); bulbG.setIndex(gg.index); bulbG.setAttribute('position', gg.attributes.position); bulbG.setAttribute('uv', gg.attributes.uv); bulbG.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); bulbG.setAttribute('aR', new THREE.InstancedBufferAttribute(aR, 3)); bulbG.instanceCount = cn;
  const cu = { uT: { value: 0 }, uK: { value: 0 }, uBuilt: builtU, uWave: { value: 9 }, uPx: { value: 1000 } }, ch = new THREE.Mesh(bulbG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: cu,
    vertexShader: `attribute vec4 aP; attribute vec3 aR; uniform float uT,uK,uBuilt,uWave,uPx; varying vec2 vQ; varying vec3 vC; void main(){ vQ=uv*2.-1.; vec4 w=modelMatrix*vec4(aP.xyz,1.); float k=smoothstep(0.,.8,uBuilt-w.y), t=.62+.38*sin(6.2832*(uT*floor(5.+aP.w*9.)+aP.w*7.)); float wave=exp(-pow((w.y-uWave)*1.5,2.)); vec4 m=viewMatrix*w; m.z+=.07; float d=max(-m.z,.5), o=max(.15*(1.+.8*wave),4.5*d/uPx); m.xy+=position.xy*o; vC=aR*k*(uK*t+wave*3.); gl_Position=projectionMatrix*m; }`,
    fragmentShader: 'varying vec2 vQ; varying vec3 vC; void main(){ float r=dot(vQ,vQ); if(r>1.) discard; gl_FragColor=vec4(vC*(exp(-r*5.)*.75*(1.-r)+smoothstep(.10,.03,r)*3.)+smoothstep(.06,.01,r)*vC.r*vec3(1.2),1.); }' })); ch.frustumCulled = false; ch.renderOrder = 4; A.add(ch);

  return { group: G, tree: A, update(s, { built, lights, wave, flare }) {
    builtU.value = built; flareU.value = flare; A.visible = built > .2; cu.uT.value = s.f; cu.uK.value = lights; cu.uWave.value = wave; cu.uPx.value = s.px;
    floaters.forEach((b, i) => { ti.setMatrixAt(STONES.length + i, M.compose(P.set(b.x, b.y + .12 * s.wave(2, b.f), b.z), q.setFromEuler(E.set(b.e[0] + .3 * s.wave(1, b.f), b.e[1], b.e[2] + .3 * s.wave(1, b.f + 1.5))), S.setScalar(b.o))); }); ti.instanceMatrix.needsUpdate = true; } };
}
