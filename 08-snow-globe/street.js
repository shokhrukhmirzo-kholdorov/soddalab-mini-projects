// Village street (unit of the group: meter, 1 m = 4 scene units): stone road, houses, spruce, lamps, the viaduct far away
import * as THREE from 'three';
import { mulberry32, ease } from './utils.js';
import { spruce, glowSprite, snowfall } from './nature.js';
import { Kit, cushion, T, houseMaterial, relief2 } from './kit.js';
import { house, GEO } from './house.js';
import { world } from './world.js';
import { train, Puff } from './train.js';
import { shop, wreath, GROUND, OY } from './shop.js';

const K = 4, Z1 = 3.75, Z2 = 10.6;
export const STREET = [[12.7, 62, 25, 29, -40, 1, 27], [14.6, 44, 10.5, 30, -30, -.5, 26], [16.6, 25, 1.9, 32.5, -22, 2.2, 20], [17.6, 10, 1.8, 35.5, -5, 2.4, 12], [18.4, 2.2, 2, 36.5, -.5, 2.8, 12], [19.2, .7, 2, 36.6, 0, 2.9, 12], [20, .2, 1.7, 35.6, 0, 2.5, 11.5], [20.8, 0, 1.2, 26, 0, .9, 10.5], [21.45, 0, .9, 18.6, 0, .5, 10.5]];
const CH = [[1.9 + 3.2, 4.75], [-5.2, 9.6], [-10.6, 4.75], [-16.5, 9.6], [-22, 4.75]]; // street lamps

export function roadMaterial(u) {
  return relief2(new THREE.MeshStandardMaterial({ color: '#6b6673', roughness: .6, envMapIntensity: .5 }), 'path', `
    vec2 p=vP.xz*vec2(3.6,4.6); float rw=floor(p.y); p.x+=mod(rw,2.)*.5+h12(vec2(rw,9.))*.3; vec2 c=floor(p), f=fract(p)-.5; f+=(vec2(h12(c),h12(c+7.))-.5)*.12; float t=h12(c+3.);
    float d=length(pow(abs(f)*vec2(1.02,1.0),vec2(2.6)))/.165; float stone=smoothstep(1.05,.55,d), g=n3(vP*31.);
    vec3 r=mix(vec3(.030,.036,.055),vec3(.085,.088,.115),t); r*=.7+.5*g; diffuseColor.rgb=mix(vec3(.035,.035,.05),r,stone);
    float m=fb3(vP*vec3(.55,1.,.9)+4.), edge=smoothstep(1.25,.35,min(vP.z-3.75,10.6-vP.z)+(m-.5)*1.3); float iz=smoothstep(.62,.35,m)*.0+smoothstep(.48,.70,fb3(vP*vec3(.35,1.,1.6)+11.))*.75;
    float q=clamp(edge+iz*(1.-stone*.55)+(1.-stone)*.35,0.,1.); vec3 qr=vec3(.42,.47,.62)*(.75+.35*g*m+.2*m); diffuseColor.rgb=mix(diffuseColor.rgb,qr,q);
    float wet=(1.-q)*smoothstep(.35,.6,fb3(vP*vec3(.8,1.,.8)+21.)+stone*.12); slR=mix(mix(1.2,.75,wet),1.6,q); slH=mix(stone*(1.-d*.35)*.028,.02+m*.05+g*.004,q);
    vec3 il=vec3(0.); for(int i=0;i<5;i++){ vec2 e=vP.xz-uCh[i]; il+=vec3(1.,.48,.16)*.9/(1.+dot(e,e)*1.6); } vec2 e=vec2(max(abs(vP.x)-.8,0.),vP.z-4.1); il+=vec3(1.,.55,.22)*.9/(1.+dot(e,e)*2.2); slE=diffuseColor.rgb*il*uCq;
    vec4 a=uTM*vec4(vP,1.); vec2 uv=a.xy/a.w; vec2 b=(vec2(n3(vP*2.3),n3(vP*2.3+7.))-.5)*vec2(.016,.03); vec3 ak=vec3(0.); for(int i=0;i<7;i++) ak+=min(texture2D(uMirror,uv+b+vec2(0.,(float(i)-3.)*.016)).rgb,vec3(1.1)); ak/=7.; ak*=mix(vec3(1.),vec3(1.75,.62,.15),smoothstep(.12,.5,max(ak.r,ak.g))); float nv=clamp(normalize(vViewPosition).y*0.+abs(dot(normalize(vViewPosition),normalize(vNormal))),0.,1.); slE+=ak*(.26+1.3*pow(1.-nv,3.))*wet*(.35+.65*stone)*uAk;`,
  { head: 'uniform sampler2D uMirror; uniform mat4 uTM; uniform vec2 uCh[5]; uniform float uAk,uCq;', uniforms: u });
}
export async function street(ctx, total) {
  const { scene, Q, lang } = ctx, g = new THREE.Group(), R = mulberry32(404), mat = houseMaterial(); g.scale.setScalar(K); scene.add(g); const back = new THREE.Group(); scene.add(back);
  const background = new THREE.Mesh(new THREE.SphereGeometry(420, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vD=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vD; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);} float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15+n(p*9.1)*.08;}
      void main(){ vec3 d=normalize(vD); float y=d.y; vec3 c=mix(vec3(.70,.34,.38),vec3(.15,.19,.38),smoothstep(-.02,.20,y)); c=mix(c,vec3(.028,.095,.205),smoothstep(.14,.50,y)); c=mix(c,vec3(.005,.032,.078),smoothstep(.42,.95,y)); vec2 p=vec2(atan(d.z,-d.x)*2.2,y*7.); float b=smoothstep(.50,.80,fb(p+vec2(0.,fb(p*1.7)*1.2))); c=mix(c,mix(vec3(.78,.38,.40),vec3(.12,.13,.27),smoothstep(.0,.42,y)),b*.4*smoothstep(.75,.2,y));
      c+=vec3(1.,.45,.25)*exp(-pow((y-.01)*9.,2.))*.35*smoothstep(-.2,-1.,d.x); vec2 q=vec2(atan(d.z,-d.x)*60.,y*70.); float s=h(floor(q)); c+=vec3(.8,.85,1.)*step(.985,s)*smoothstep(.22,.0,length(fract(q)-.5))*smoothstep(.25,.6,y)*(1.-b); gl_FragColor=vec4(c*.42,1.); }` })); background.renderOrder = -12; back.add(background);
  // ground
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 }), house1 = { uMirror: { value: rt.texture }, uTM: { value: new THREE.Matrix4() }, uAk: { value: 1 }, uCq: { value: 1 }, uCh: { value: CH.map(([x, z]) => new THREE.Vector2(x, z)) } };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(56, Z2 - Z1 + 1.4, 80, 12).rotateX(-Math.PI / 2).translate(-9, 0, (Z1 + Z2) / 2), roadMaterial(house1)); ground.position.y = GROUND; ground.receiveShadow = true; g.add(ground);
  const Do = await shop(mat, { lang }); g.add(Do.group);
  // two rows of houses
  const Y = new Kit(), as = Y.base.clone(), chimney = [], add = (x, z, turn, o) => { Y.base.makeRotationY(turn).setPosition(x, GROUND, z); const u = house(Y, o); chimney.push(u.chimney.applyMatrix4(Y.base)); Y.base.copy(as); };
  const o1 = [{ w: 6.4, h: 5.2, roof: 3.6, wall: '#b98f68', shutters: '#7a2a20', tiers: 2 }, { w: 6, h: 6.6, roof: 4.2, wall: '#a89a90', kind: T.STONE, tiers: 3, shutters: '#24473c', timbered: false }, { w: 6.6, h: 5, roof: 4, wall: '#d0b48c', tiers: 2, shutters: '#2f4a6a' }, { w: 6, h: 5.6, roof: 3.6, wall: '#9a5f42', tiers: 2, kind: T.WOOD, timbered: false, shutters: '#d8c7a8' }, { w: 6.4, h: 6.4, roof: 4, wall: '#c7a27c', tiers: 2 }];
  [[-7.4, 1, 0], [-14.2, 0, 1], [-21, 4, 2], [7.5, 2, 3]].forEach(([x, i, q]) => add(x, Z1 - .1 * (q % 2) - (q === 1 ? .5 : 0), 0, { ...o1[i], d: 6, seed: 31 + q * 7, side: true }));
  [[8.6, 0], [1.6, 3], [-5.4, 2], [-12.2, 4], [-19.2, 1]].forEach(([x, i], q) => add(x, Z2 + .1 * (q % 2), Math.PI, { ...o1[i], d: 6, seed: 61 + q * 5 }));
  // heaps of snow
  for (let i = 0; i < 34; i++) { const left = i % 2, x = 8 - i * 1.02 + R() * .6; if (!left && Math.abs(x) < 4) continue; const w = 1.8 + R() * 1.6, h = .27 + R() * .3; Y.add(cushion(w, h, .7 + R() * .5, { a: 16, b: 4, c: 8, r: .5, waves: .55, seed: i + 2 }), T.SNOW, '#ffffff', [x, GROUND + h * .28, left ? Z2 - .45 : Z1 + .5], [0, (R() - .5) * .3, 0]); }
  // street lamps
  const glows = []; for (const [x, z] of CH) { const s = z < 7 ? 1 : -1; Y.add(new THREE.LatheGeometry([[.17, 0], [.17, .1], [.12, .16], [.1, .5], [.055, .62], [.045, 1.6], [.06, 1.64], [.04, 1.7], [.035, 2.9], [.0, 2.95]].map(([a, b]) => new THREE.Vector2(a, b)), 14), T.COPPER, '#1d1c20', [x, GROUND, z]);
    const lx = x, lz = z + s * .42, ly = GROUND + 2.62; Y.box(.04, .04, .5, T.COPPER, '#1d1c20', [lx, GROUND + 2.85, z + s * .22], undefined, .5, 0); Y.add(new THREE.TorusGeometry(.16, .015, 6, 16, 3.2), T.COPPER, '#1d1c20', [lx, GROUND + 2.7, z + s * .18], [0, Math.PI / 2, 0]);
    Y.add(new THREE.CylinderGeometry(.13, .08, .3, 6, 1), T.GLOW, '#ff9a3c', [lx, ly, lz]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; Y.box(.018, .33, .018, T.COPPER, '#1d1c20', [lx + Math.sin(a) * .115, ly, lz + Math.cos(a) * .115], [Math.cos(a) * -.16, 0, Math.sin(a) * .16], .5, 0); }
    Y.add(new THREE.ConeGeometry(.2, .16, 6, 1), T.COPPER, '#1d1c20', [lx, ly + .24, lz]); Y.add(cushion(.36, .1, .36, { a: 6, b: 3, c: 6, seed: x + 40 }), T.SNOW, '#fff', [lx, ly + .32, lz]); Y.add(cushion(.7, .2, .6, { a: 8, b: 3, c: 8, seed: x + 50 }), T.SNOW, '#fff', [x, GROUND + .04, z]);
    const n = glowSprite('#ff9a48', 9, .55); n.position.set(lx * K, ly * K, lz * K); back.add(n); glows.push(n); }
  // strings of lights above the street
  for (const [x, y] of [[4.6, 3.1], [-3.4, 3.5], [-9.2, 3.2], [-15.4, 3.5]]) { let a = null; const n = 22; for (let i = 0; i <= n; i++) { const q = i / n, p = [x + (q - .5) * 1.6, y - Math.sin(q * Math.PI) * .75, Z1 + (Z2 - Z1) * q]; if (a) { const d = Math.hypot(p[1] - a[1], p[2] - a[2]); Y.box(.014, .014, d, T.COPPER, '#15141a', [(p[0] + a[0]) / 2, (p[1] + a[1]) / 2, (p[2] + a[2]) / 2], [-Math.atan2(p[1] - a[1], p[2] - a[2]), .22, 0], .5, 0); }
    if (i && i < n) { Y.add(GEO.globe, T.GLOW, ['#ffb04e', '#ff6a3c', '#ffd890', '#ff9a50'][i % 4], [p[0], p[1] - .07, p[2]], undefined, [.085, .12, .085]); Y.box(.035, .05, .035, T.COPPER, '#15141a', p, undefined, .5, 0); } a = p; } }
  // bench
  { const x = -2.6, z = 9.55; for (let i = 0; i < 4; i++) { Y.box(1.7, .05, .1, T.WOODX, '#5b3018', [x, GROUND + .45, z - .18 + i * .12], undefined, i * .2); if (i < 3) Y.box(1.7, .1, .045, T.WOODX, '#5b3018', [x, GROUND + .62 + i * .15, z + .26 + i * .03], undefined, i * .3); } for (const s of [-1, 1]) { Y.box(.06, .45, .5, T.COPPER, '#1d1c20', [x + s * .75, GROUND + .22, z], undefined, .5); Y.box(.05, .6, .05, T.COPPER, '#1d1c20', [x + s * .75, GROUND + .72, z + .28], [.2, 0, 0]); } Y.add(cushion(1.65, .14, .46, { a: 26, b: 3, c: 8, waves: .5, seed: 71 }), T.SNOW, '#fff', [x, GROUND + .53, z]); }
  // snowman
  { const x = -4.5, z = 5.0, q = '#ffffff'; for (const [y, r] of [[.36, .46], [.98, .34], [1.46, .23]]) Y.add(new THREE.SphereGeometry(r, 26, 18), T.SNOW, q, [x, GROUND + y, z], undefined, [1, .92, 1]); Y.add(new THREE.ConeGeometry(.045, .28, 8), T.PAINT, '#d8641c', [x + .30, GROUND + 1.46, z + .12], [0, -.4, -Math.PI / 2]); for (const [a, y] of [[.02, 1.54], [.62, 1.54]]) Y.add(GEO.globe, T.LACQUER, '#0c0b0d', [x + Math.cos(a) * .21, GROUND + y, z + Math.sin(a) * .21], undefined, .045);
    Y.add(new THREE.TorusGeometry(.24, .06, 8, 22), T.CLOTH, '#a81c1c', [x, GROUND + 1.27, z], [Math.PI / 2, 0, 0]); Y.box(.13, .5, .05, T.CLOTH, '#a81c1c', [x + .28, GROUND + 1.05, z + .16], [0, .9, .12]); Y.add(GEO.cylinder, T.CLOTH, '#1b1a20', [x, GROUND + 1.66, z], undefined, [.52, .03, .52]); Y.add(GEO.cylinder, T.CLOTH, '#1b1a20', [x, GROUND + 1.82, z], undefined, [.32, .32, .32]); for (const s of [-1, 1]) Y.box(.03, .6, .03, T.WOOD, '#3a2618', [x + .05, GROUND + 1.12, z + s * .55], [s * 1.1, 0, 0], .5, 0); }
  wreath(Y, [[-10.2, 1.45, Z1 + .2], [-8.8, 1.15, Z1 + .25], [-7.4, 1.4, Z1 + .2], [-6, 1.15, Z1 + .25], [-4.6, 1.45, Z1 + .2]], { density: 45, r: .12, seed: 21 });
  const M1 = new THREE.Mesh(Y.geo(), mat); M1.castShadow = M1.receiveShadow = true; g.add(M1);
  // festive spruce
  const A = spruce({ Q, height: 5.2, width: 1.75, tiers: 13, snow: .55, seed: 15, density: Q.lite ? .11 : .16 }); A.position.set(-7.6, GROUND + .1, 5.7); A.scale.setScalar(.86); g.add(A);
  { const B = new Kit(), sh = new THREE.SphereGeometry(.5, Q.lite ? 10 : 14, Q.lite ? 7 : 10), little = new THREE.IcosahedronGeometry(.5, Q.lite ? 0 : 1); A.tips.forEach(({ p }, i) => { if (i % 2 === 0) B.add(sh, T.LACQUER, ['#b8161b', '#d9a24a', '#b8161b', '#d7dde6'][i / 2 % 4], [p.x, p.y - .1, p.z], undefined, .19); else B.add(little, T.GLOW, '#ffbe6a', [p.x, p.y + .02, p.z], undefined, .075); });
    for (let i = 0; i < 260; i++) { const h = i / 260, a = h * 44, r = 1.68 * Math.pow(1 - h * .95, .92) * .93; B.add(little, T.GLOW, i % 3 ? '#ffb45c' : '#ff7a4a', [Math.cos(a) * r, 5.2 * (.1 + .86 * h) - .1, Math.sin(a) * r], undefined, .055); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; B.add(new THREE.ConeGeometry(.09, .34, 4, 1), T.GLOW, '#ffcf6a', [0, 5.42 + Math.cos(a) * .2, Math.sin(a) * .2], [a, 0, 0], [.6, 1, 1]); } const m = new THREE.Mesh(B.geo(), mat); m.position.copy(A.position); m.scale.copy(A.scale); m.castShadow = false; g.add(m); const n = glowSprite('#ffb765', 7, .8); n.position.set(-7.6 * K, (GROUND + 4.75) * K, 5.7 * K); back.add(n); }
  // distant view: the same village and train at a larger scale
  const uz = new THREE.Group(), D2 = world(Q, { shadow: false }), P2 = train(Q, total, { phase: .16, shadow: false, steam: 24 }); uz.add(D2.group, P2.group); uz.scale.setScalar(37); uz.rotation.y = Math.PI / 2; uz.position.set(-172, 33, 27); back.add(uz);
  // smoke
  const TU = 16, smoke = new Puff(chimney.length * TU, { tint: '#d8b9c4', shadeColor: '#4a3f63', power: .34 }); back.add(smoke.mesh);
  const snow = snowfall(Q.amount(1500), { box: [150, 30, 30], size: .17, speed: 7, sway: .5, tint: 0xf4e9f0, power: .9, seed: 12 }); snow.position.set(-8, 8, 28); back.add(snow); const snow2 = snowfall(Q.amount(260), { box: [70, 14, 22], size: .3, speed: 8, sway: .7, tint: 0xffffff, power: .8, seed: 19 }); snow2.position.set(28, 6, 28); back.add(snow2);
  // mirror for the wet stones
  const mk = new THREE.PerspectiveCamera(), level2 = new THREE.Plane(), v = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Vector4(), kl = new THREE.Vector4(), yY = GROUND * K; let isOn = false; const a1 = new THREE.Vector3(), a2 = new THREE.Vector3();
  const moved = new THREE.Vector2();
  return {
    drawMirror(r, c) {
      if (!isOn) return; r.getDrawingBufferSize(moved); const w = Math.max(64, Math.round(moved.x * Q.mirror)), h = Math.max(64, Math.round(moved.y * Q.mirror)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      c.updateMatrixWorld(); mk.position.copy(c.position); mk.position.y = 2 * yY - c.position.y; v.set(0, 0, -1).applyQuaternion(c.quaternion); v.y *= -1; v.add(mk.position); mk.up.set(0, 1, 0).applyQuaternion(c.quaternion); mk.up.y *= -1; mk.up.negate(); mk.lookAt(v); mk.updateMatrixWorld(); mk.projectionMatrix.copy(c.projectionMatrix); mk.projectionMatrixInverse.copy(c.projectionMatrixInverse);
      house1.uTM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mk.projectionMatrix).multiply(mk.matrixWorldInverse).multiply(ground.matrixWorld);
      // clip plane: nothing below the ground is reflected
      level2.set(v.set(0, 1, 0), -yY - .02).applyMatrix4(mk.matrixWorldInverse, new THREE.Matrix3().getNormalMatrix(mk.matrixWorldInverse)); kl.set(level2.normal.x, level2.normal.y, level2.normal.z, level2.constant); const e = mk.projectionMatrix.elements; q4.set((Math.sign(kl.x) + e[8]) / e[0], (Math.sign(kl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); kl.multiplyScalar(2 / kl.dot(q4)); e[2] = kl.x; e[6] = kl.y; e[10] = kl.z + 1; e[14] = kl.w;
      const prev = r.getRenderTarget(), av = r.shadowMap.autoUpdate, nd = r.shadowMap.needsUpdate; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; ground.visible = uz.visible = snow.visible = snow2.visible = false; r.setRenderTarget(rt); r.clear(); r.render(scene, mk); r.setRenderTarget(prev); ground.visible = uz.visible = snow.visible = snow2.visible = true; r.shadowMap.autoUpdate = av; r.shadowMap.needsUpdate = nd;
    },
    update(s, u, ko, k) {
      g.visible = back.visible = ko; isOn = ko; if (!ko) return; const t = s.t; Do.open(ease(17.2, 18.6, u)); house1.uCq.value = house1.uAk.value = 1; P2.update(t); snow.update(s); snow2.update(s);
      glows.forEach((n, i) => { n.scale.setScalar(9 * (1 + .05 * s.wave(17 + i * 4, i))); });
      const H = 6; chimney.forEach((m, j) => { for (let i = 0; i < TU; i++) { const f = (t / H + i / TU + j * .137) % 1; smoke.place(j * TU + i, (m.x + f * f * 2.2 + Math.sin(f * 7 + j) * .16 * f) * K, (m.y + f * 3.4) * K, (m.z + f * .5) * K, (.22 + f * .95) * K, ease(0, .08, f) * (1 - f) ** 1.4, (i * .37 + j * .21) % 1); } }); smoke.send();
    },
    lamps(u) { a1.set(0 + 12 * ease(18, 15.5, u), 5.2, 20.5); a2.set(-20, 5.5, 32); return [a1, a2]; },
  };
}
