// Far plan: city buildings, the other shore, trees with lights and an arched bridge
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, pattern, mulberry32, ease, lerp } from './utils.js';
import { rod } from './tower.js';

const BRIDGE_X = 9.6; // middle of the bridge
const V = (x, y, z) => new THREE.Vector3(x, y, z), paint = (g, r, a, b) => { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([r, a, b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const merge = (l) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)));

// bare snowy tree made of recursive branches. Returns { geo, tips }
export function bareTree({ seed = 1, height = 3, levels = 5, sides = 4, thick = .05, spread = .55, lean = 0 } = {}) {
  const r = mulberry32(seed), l = [], tips = [], o = V(0, 0, 0);
  const branch = (p, d, len, q, n) => {
    const B = n > 2 ? 3 : 2; let a = p.clone(), y = d.clone();
    for (let i = 0; i < B; i++) { const t = a.clone().addScaledVector(y, len / B); l.push(rod(a, t, q * (1 - .3 * i / B), q * (1 - .3 * (i + 1) / B), n > 2 ? sides + 2 : sides)); a = t; y.add(V((r() - .5) * .34, (r() - .35) * .2, (r() - .5) * .34)).normalize(); tips.push({ p: a.clone(), n }); if (n < levels && n > 1 && i < B - 1) branch(a, aside(y), len * .52, q * .5, n - 2); }
    if (n > 1) { const k = r() < .55 ? 3 : 2; for (let i = 0; i < k; i++) branch(a, aside(y), len * (.62 + r() * .22), q * .66, n - 1); }
  };
  const aside = (y) => { const a = r() * 6.283, v = V(Math.cos(a), .15 + r() * .3, Math.sin(a)).multiplyScalar(spread + r() * .4); return v.add(y).normalize(); };
  branch(o, V(lean, 1, 0).normalize(), height * .3, thick * height / 3, levels); return { geo: merge(l), tips };
}
// snow on top of the branches, dark below; warm light from the ground
export const bareTreeMaterial = (warm = 1, name = 'mistM-bareTree') => pattern(new THREE.MeshStandardMaterial({ color: 0x4a3b3c, roughness: .95 }), name, `
  float q=smoothstep(-.35,.25,normalize(vNo).y+.35*(n3(vP*14.)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb*.8,vec3(.86,.91,1.),q);
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.56,.24)*${warm.toFixed(3)}*exp(-max(vP.y,0.)*.75);`);

export function city({ Q, lite }) {
  const G = new THREE.Group(), r = mulberry32(27), H = [], edges = [];
  // ---- buildings ----
  const addBox = (x, z, w, h, d, shadeN, kind = r()) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, h / 2, z); paint(g, shadeN, kind, h); H.push(g); return g; };
  const outline = (x, y, z, w, d, q = .07) => { for (const [a, b, c, e] of [[0, d / 2, w, q], [0, -d / 2, w, q], [w / 2, 0, q, d], [-w / 2, 0, q, d]]) { const g = new THREE.BoxGeometry(c + q, q, e + q); g.translate(x + a, y, z + b); edges.push(g); } };
  for (let i = 0; i < 150; i++) {
    const x = (r() - .5) * 190, z = -16 - r() * 62, center = Math.exp(-(((x - 14) / 30) ** 2)), w = 1.6 + r() * 2.6, h = 1.4 + r() * 2.4 + r() * r() * 6.5 * (.4 + center) * (z < -26 ? 1.2 : .6), d = 1.6 + r() * 2;
    if (Math.abs(x) < 7 && z > -24) continue; addBox(x, z, w, h, d, r()); if (r() < .5) outline(x, h + .02, z, w, d); if (r() < .3) { addBox(x, z, w * .5, h + .7, d * .5, r()); outline(x, h + .72, z, w * .5, d * .5, .05); }
  }
  // stepped twin tower
  for (const s of [-1, 1]) { addBox(9.3 + s * 1.15, -15 + s * .5, 2.1, 9.6 + s * .55, 2.2, .3 + s * .1, .9); outline(9.3 + s * 1.15, 9.62 + s * .55, -15 + s * .5, 2.1, 2.2, .1); addBox(9.3 + s * 1.15, -15 + s * .5, 1.2, 10.3 + s * .55, 1.3, .5, .9); outline(9.3 + s * 1.15, 10.32 + s * .55, -15 + s * .5, 1.2, 1.3, .08); }
  addBox(9.3, -14, 5.6, 1.5, 3.4, .2, .9); outline(9.3, 1.52, -14, 5.6, 3.4, .08);
  const buildingM = pattern(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .35 }), 'mistM-building', `
    vec3 bc=vColor; vec3 n=normalize(vNo); diffuseColor.rgb=mix(vec3(.045,.06,.12),vec3(.13,.13,.18),bc.x);
    float side=1.-step(.5,abs(n.y)); vec2 p=vec2(abs(n.x)>.5?vP.z:vP.x,vP.y)+bc.x*7.3; float far=smoothstep(-14.,-70.,vP.z); vec2 cell=mix(vec2(.30,.26),vec2(.17,.22),step(.5,bc.y)); vec2 id=floor(p/cell), f=fract(p/cell);
    float d=fwidth(p.x/cell.x)+fwidth(p.y/cell.y); float pane=smoothstep(.04,.34,f.x)*smoothstep(.98,.68,f.x)*smoothstep(.06,.38,f.y)*smoothstep(.96,.64,f.y);
    float house=floor(bc.x*97.)+bc.z*3., h=h13(vec3(floor(id.x/3.),id.y,house))*.62+h13(vec3(id,house+7.))*.38, isLit=smoothstep(.56,.66,h+.10*bc.y+.10*sin(id.y*.9+house)); pane=mix(pane,.42,smoothstep(.5,1.6,d)); isLit=mix(isLit,.42,smoothstep(.6,2.,d));
    vec3 c=mix(vec3(1.,.60,.24),vec3(.55,.78,1.),step(.93,h13(vec3(floor(id.x/3.),id.y,3.)+bc.x*50.)))*(.12+1.75*pow(h12(id+bc.xy*31.),2.6));
    totalEmissiveRadiance+=c*pane*isLit*side*1.05*mix(1.,.5,far); totalEmissiveRadiance+=vec3(1.,.5,.18)*side*exp(-vP.y*.55)*.75;
    totalEmissiveRadiance+=vec3(.05,.08,.17)*side*(.4+.6*vP.y/max(bc.z,1.));
    totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(.075,.070,.150)+vec3(.20,.09,.06)*exp(-vP.y*.4),(.22+.5*far)*side); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.98),step(.5,n.y)); slR=mix(1.,.35,pane);`);
  G.add(new THREE.Mesh(merge(H), buildingM));
  const goldM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.02, .38) }); G.add(new THREE.Mesh(merge(edges), goldM));

  // sail-shaped glass tower: curved front, slanted roof
  { const sh = new THREE.Shape(); sh.moveTo(-1.75, 0); sh.lineTo(1.75, 0); sh.quadraticCurveTo(2.15, 7, 1.7, 13.9); sh.quadraticCurveTo(-.2, 13.4, -1.45, 11.5); sh.quadraticCurveTo(-2.15, 6, -1.75, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 3, curveSegments: 30 }), m = pattern(new THREE.MeshPhysicalMaterial({ color: 0x123a5e, roughness: .12, metalness: .55, clearcoat: 1 }), 'mistM-sail', `
      vec2 k=vec2(.25,.3), p=vec2(vP.x+vP.z*.8,vP.y)/k, f=fract(p); float r=max(smoothstep(.42,.5,abs(f.x-.5)),smoothstep(.40,.5,abs(f.y-.5))); float h=h12(floor(p)); float d=smoothstep(.5,1.5,fwidth(p.y)); r=mix(r,.25,d);
      totalEmissiveRadiance+=(mix(vec3(.03,.24,.42),vec3(.08,.50,.66),smoothstep(0.,14.,vP.y))*(.35+.6*h)+vec3(1.,.72,.36)*step(.86,h)*.8)*(1.-r)*.8;`);
    const b = new THREE.Mesh(g, m); b.position.set(14.9, 0, -18); b.rotation.y = -.35; G.add(b);
    const profile = sh.getPoints(30), T = []; for (let i = 0; i < profile.length - 1; i++) if (profile[i].y + profile[i + 1].y > .3) for (const z of [-.14, 2.74]) T.push(rod(V(profile[i].x, profile[i].y, z), V(profile[i + 1].x, profile[i + 1].y, z), .055, .055, 5));
    const e = new THREE.Mesh(merge(T), new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 1.5, 2.1) })); e.position.copy(b.position); e.rotation.copy(b.rotation); G.add(e); }

  // ---- the other shore ----
  const farShore = new THREE.PlaneGeometry(420, 120, 210, 60); farShore.rotateX(-Math.PI / 2); farShore.translate(0, 0, -50.5); { const p = farShore.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = 9 + Math.sin(x * .21) * .7 + Math.sin(x * .53 + 1) * .35 - Math.exp(-(((x - BRIDGE_X) / 4) ** 2)) * 3; p.setY(i, lerp(.34, -.6, ease(q - 1.3, q + .5, z)) + .1 * Math.sin(x * .9) * Math.sin(z * .7)); } farShore.computeVertexNormals(); }
  const snow = pattern(new THREE.MeshStandardMaterial({ color: 0xb2cfe0, roughness: .92 }), 'mistM-snow2', `float g=fb3(vP*1.4), k=smoothstep(.5,.75,n3(vec3(vP.x*.75,1.,vP.z*.5))); diffuseColor.rgb*=.66+.5*g; slH=g*.16;
    float tracks=0.; for(int j=0;j<3;j++){ float o=float(j), x=vP.x-(o-1.)*2.3-sin(vP.z*.33+o*2.)*.8, z=vP.z+o*1.7, id=floor(z/.46), s=mod(id,2.)*2.-1.; vec2 q=vec2(x-s*.13,(fract(z/.46)-.5)*.46)/vec2(.085,.17); tracks=max(tracks,smoothstep(1.2,.6,length(q))); diffuseColor.rgb*=1.-.13*exp(-x*x*7.); } // path and footprints
    diffuseColor.rgb*=1.-tracks*.5; slH-=tracks*.06;
    totalEmissiveRadiance+=vec3(1.,.50,.18)*(.05+.42*k)*smoothstep(-22.,2.,vP.z)*smoothstep(-.1,.3,vP.y);`); G.add(new THREE.Mesh(farShore, snow));

  // ---- trees with lights ----
  const M4 = new THREE.Matrix4(), Qt = new THREE.Quaternion(), e = new THREE.Euler(), points = [], KINDS = 4, treeCount = lite ? 90 : 170, spots = [];
  for (let i = 0; i < treeCount; i++) { const front = i < treeCount * .62, x = front ? lerp(-46, 46, (i + r() * .7) / (treeCount * .62)) : (r() - .5) * 120, z = front ? 6.7 + r() * 1.1 : -13 + r() * 16; if (Math.abs(x - BRIDGE_X) < 4.2 && z > 4) continue; if (Math.hypot(x, z) < 7.2) continue; spots.push([x, z, .72 + r() * .75, r() * 6.28]); }
  for (let t = 0; t < KINDS; t++) {
    const D = bareTree({ seed: 31 + t * 7, height: 1.9, levels: lite ? 4 : 5, sides: 3, thick: .085, spread: .62 }), J = spots.filter((_, i) => i % KINDS === t), I = new THREE.InstancedMesh(D.geo, bareTreeMaterial(2.9), J.length); I.frustumCulled = false;
    J.forEach(([x, z, s, a], i) => { I.setMatrixAt(i, M4.compose(V(x, .22, z), Qt.setFromEuler(e.set(0, a, 0)), V(s, s, s)));
      if (z > -3) for (let k = 0; k < (lite ? 16 : 34); k++) { const p = D.tips[Math.floor(r() * D.tips.length)].p.clone().applyMatrix4(M4); points.push([p.x, p.y, p.z, (.09 + r() ** 3 * .13), r()]); } }); G.add(I);
  }
  // snowy spruces along the shore: flat hanging branches, snow and warm lights
  { const g = []; const TIERS = lite ? 10 : 15, p = [], tipPoints = [], w = mulberry32(61); g.push(rod(V(0, 0, 0), V(0, 2.2, 0), .05, .01, 5)); for (let k = 0; k < TIERS; k++) { const f = k / TIERS, y = .22 + f * 1.95, R = .72 * (1 - f) ** .85 + .05, m = Math.round(13 - f * 6); for (let i = 0; i < m; i++) { const a = (i + w() * .7) / m * 6.283 + k, l = R * (.75 + w() * .35), c = Math.cos(a), z = Math.sin(a), en = .055 + l * .17, t = y - l * .42, o = y + .1, P = (d, h, q) => [c * d - z * q, h, z * d + c * q], b = P(0, o, 0), u = P(l, t, 0), e1 = P(l * .55, y - l * .24, en), e2 = P(l * .55, y - l * .24, -en), q = P(l * .6, y - l * .12, 0); p.push(...b, ...e1, ...q, ...e1, ...u, ...q, ...u, ...e2, ...q, ...e2, ...b, ...q); if (w() < .3) tipPoints.push(V(...u)); } }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); bg.computeVertexNormals(); g[0] = g[0].index ? g[0].toNonIndexed() : g[0]; g[0].deleteAttribute('uv'); g.push(bg);
    const A = merge(g), n = lite ? 44 : 76, I = new THREE.InstancedMesh(A, pattern(new THREE.MeshStandardMaterial({ color: 0x24463f, roughness: 1, side: 2 }), 'mistM-cone', 'float q=smoothstep(.40,.62,n3(vP*11.)*.7+length(vP.xz-floor(vP.xz))*.05+.22); diffuseColor.rgb=mix(diffuseColor.rgb*(.6+fb3(vP*12.)),vec3(.80,.87,1.),q*.85); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.5,.2)*exp(-vP.y*.9)*1.5;'), n); for (let i = 0; i < n; i++) { let x = (r() - .5) * 90, z = Math.abs(x) < 8 ? 7 : 1 + r() * 6, s = .55 + r() * .75; if (i > n - 17) { const a = (i - n + 16) / 15 * 5.2 + 1.96, R = 6.1 + r() * 1.5; x = Math.cos(a) * R; z = Math.sin(a) * R; s = .4 + r() * .45; } if (Math.abs(x - BRIDGE_X) < 4 && z > 5) z = 3.5; I.setMatrixAt(i, M4.compose(V(x, .15, z), Qt.setFromEuler(e.set(0, r() * 6, 0)), V(s, s * 1.15, s))); if (z > -4) tipPoints.forEach((c, j) => { if ((j + i) % (lite ? 4 : 2)) return; const h = c.clone().applyMatrix4(M4); points.push([h.x, h.y, h.z, .05 + r() * .05, r()]); }); } I.frustumCulled = false; G.add(I); }
  // shore lamps: bright, with long trails on the water
  for (let i = 0; i < 70; i++) { const x = lerp(-60, 60, (i + .5) / 70); if (Math.abs(x - BRIDGE_X) < 4.2) continue; points.push([x, .85, 8.05 + Math.sin(x * .21) * .5, .30, r()]); }

  // ---- arched bridge ----
  { const L = [], N = 26, bx = BRIDGE_X, bz = 9, K = 4.1, y = (f) => .35 + 1.65 * (1 - f * f), bright = [], stone = [];
    for (let i = 0; i < N; i++) { const a = i / N * 2 - 1, b = (i + 1) / N * 2 - 1; for (const z of [-.45, .45]) { bright.push(rod(V(bx + a * K, y(a) + .30, bz + z), V(bx + b * K, y(b) + .30, bz + z), .05, .05, 5)); stone.push(rod(V(bx + a * K, y(a) + .02, bz + z), V(bx + a * K, y(a) + .3, bz + z), .022, .022, 4)); const g = new THREE.BoxGeometry(K * 2 / N + .03, .16, .16); g.rotateZ(Math.atan2(y(b) - y(a), K * 2 / N)); g.translate(bx + (a + b) / 2 * K, (y(a) + y(b)) / 2, bz + z); stone.push(g); }
      const d = new THREE.BoxGeometry(K * 2 / N + .03, .08, .9); d.rotateZ(Math.atan2(y(b) - y(a), K * 2 / N)); d.translate(bx + (a + b) / 2 * K, (y(a) + y(b)) / 2 + .05, bz); stone.push(d);
      if (i % 2) points.push([bx + a * K, y(a) + .36, bz + .45, .26, r()]); }
    for (let i = 0; i < 20; i++) { const a = Math.PI * i / 20, b = Math.PI * (i + 1) / 20; for (const z of [-.42, .42]) bright.push(rod(V(bx + Math.cos(a) * 2.75, Math.sin(a) * 1.6 - .08, bz + z), V(bx + Math.cos(b) * 2.75, Math.sin(b) * 1.6 - .08, bz + z), .045, .045, 5)); }
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(.7, 1, 1.15); g.translate(bx + s * 3.7, .1, bz); stone.push(g); }
    G.add(new THREE.Mesh(merge(bright), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 1.4, .5) })), new THREE.Mesh(merge(stone), new THREE.MeshStandardMaterial({ color: 0xc8c6cf, roughness: .8, emissive: 0xffa040, emissiveIntensity: .34 }))); }

  // golden haze over the shore: joins the lamp light in the snowy mist
  { const mistM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: 2, vertexShader: 'varying vec3 vL; void main(){ vL=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `${NOISE} varying vec3 vL; void main(){ float y=vL.y+1.5, n=n3(vec3(vL.x*.42,1.,1.))*.75+n3(vec3(vL.x*1.7,4.,1.))*.45; gl_FragColor=vec4(vec3(1.,.46,.14)*exp(-y*1.25)*smoothstep(0.,.18,y)*n*n*.85*smoothstep(75.,40.,abs(vL.x)),1.); }` });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(150, 3), mistM); p.position.set(0, 1.65, 8.1); p.renderOrder = 3; G.add(p); }
  const N = lightPoints(points); G.add(N); return { group: G, lamps: N, goldM };
}

// points of light: [x, y, z, size, random]
export function lightPoints(l, tint = [2.3, 1.18, .42], tint2 = [2.4, 1.6, .8]) {
  const g = new THREE.BufferGeometry(), u = { uF: { value: 0 }, uPx: { value: 1000 }, uK: { value: 1 }, uA: { value: new THREE.Vector3(...tint) }, uB: { value: new THREE.Vector3(...tint2) } };
  g.setAttribute('position', new THREE.Float32BufferAttribute(l.flatMap((a) => a.slice(0, 3)), 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(l.flatMap((a) => a.slice(3, 5)), 2));
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute vec2 aS; uniform float uF,uPx,uK; uniform vec3 uA,uB; varying vec4 vR; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); float px=aS.x*uPx*2.2/max(-mv.z,.3), e=max(2.2,uPx*.0026); gl_PointSize=clamp(px,e,140.);
      float n=1.+floor(aS.y*5.), blink=.72+.28*sin(6.2831853*(uF*n*3.+aS.y*17.)); vR=vec4(mix(uA,uB,fract(aS.y*7.)),blink*uK*min(1.,px*px/(e*e)+.15)); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: 'varying vec4 vR; void main(){ float l=length(gl_PointCoord-.5)*2.; if(l>1.) discard; float a=exp(-l*l*22.)*1.6+exp(-l*l*5.)*.36*(1.-l); gl_FragColor=vec4(vR.rgb*a*vR.a,1.); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; o.u = u; o.update = (s, k = 1) => { u.uF.value = s.f; u.uPx.value = s.px; u.uK.value = k; }; return o;
}
