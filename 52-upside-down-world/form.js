// The sign-in form: rims of gold and ice that draw themselves, crystals, a golden button
import * as THREE from 'three';
import { buildFields, frame, roundedRect } from './fields.js';
import { pattern, mulberry32, ease } from './utils.js';
import { snowflake } from './trails.js';
import { glowSprite } from './nature.js';

const WIDTH = 3.5, H = .92, R = .46;
const A = WIDTH / 2 - R, PI = Math.PI;

// a point on the outline: 0 is the top left corner, clockwise
export function outline(u, r = R) {
  const L = 4 * A + 2 * PI * r; let s = ((u % 1) + 1) % 1 * L;
  if (s < 2 * A) return [-A + s, r]; s -= 2 * A;
  if (s < PI * r) return [A + Math.sin(s / r) * r, Math.cos(s / r) * r]; s -= PI * r;
  if (s < 2 * A) return [A - s, -r]; s -= 2 * A;
  return [-A - Math.sin(s / r) * r, -Math.cos(s / r) * r];
}
const OUTLINE = `uniform float uP,uD,uHeat; float along(vec2 p,float a,float r,float o){ float s;
  if(abs(p.x)<=a) s=p.y>0.?p.x+a:2.*a+3.14159*r+(a-p.x); else if(p.x>a) s=2.*a+r*atan(p.x-a,p.y); else s=4.*a+3.14159*r+r*atan(-(p.x+a),-p.y);
  return fract(s/(4.*a+6.28318*r)+o); }`;
const CUT = (o) => `float ps=along(vP.xy,${A.toFixed(4)},${R.toFixed(4)},${o}); if(ps>uP) discard; float gone=n3(vP*7.)*.7+n3(vP*23.)*.3; if(gone<uD*1.1-.05) discard;
  float tip=smoothstep(.10,0.,uP-ps)*(1.-smoothstep(.86,1.,uP))+smoothstep(.10,0.,gone-uD*1.1+.05)*step(.001,uD);`;

function rim(kind, uniforms) {
  const g = new THREE.Group(), isGold = kind === 'gold', o = isGold ? '0.' : '.5';
  const outer = isGold
    ? pattern(new THREE.MeshStandardMaterial({ color: 0xe0a040, metalness: 1, roughness: .24, emissive: 0xff8a20, emissiveIntensity: .10 }), 'udGoldRim', `${CUT(o)}
        float a=fb3(vP*9.); diffuseColor.rgb*=mix(.6,1.15,smoothstep(.25,.62,a)); slR=mix(1.7,.8,smoothstep(.25,.6,a));
        float zz=abs(fract(ps*64.)-.5), notch=smoothstep(.16,.10,zz)*step(.5,vNo.z); slH=notch*.012+a*.004; diffuseColor.rgb*=1.-notch*.35;
        totalEmissiveRadiance=vec3(1.,.42,.10)*(.10+uHeat*.5)+vec3(5.,2.6,.8)*tip;`, { uniforms, head: OUTLINE })
    : pattern(new THREE.MeshStandardMaterial({ color: 0x8f7cf0, metalness: .25, roughness: .16, emissive: 0x5a30ff, emissiveIntensity: .2 }), 'udIceRim', `${CUT(o)}
        float a=fb3(vP*vec3(5.,5.,9.)), y=abs(n3(vP*11.)-.5); diffuseColor.rgb=mix(vec3(.16,.10,.52),vec3(.72,.66,1.),smoothstep(.3,.7,a)); slH=smoothstep(.10,0.,y)*.018+a*.01; slR=mix(.8,2.,a);
        totalEmissiveRadiance=vec3(.24,.12,.95)*(.22+uHeat*.5+smoothstep(.06,0.,y)*.5)+vec3(1.8,1.2,5.)*tip;`, { uniforms, head: OUTLINE });
  const t = new THREE.Mesh(frame(WIDTH, H, R, .062, .13), outer); t.castShadow = true; g.add(t);
  // bright inner line
  const rg = isGold ? 'vec3(2.3,1.15,.36)' : 'vec3(.95,.66,2.6)';
  const inner = pattern(new THREE.MeshStandardMaterial({ color: 0, roughness: 1 }), 'udInner' + kind, `${CUT(o)} totalEmissiveRadiance=${rg}*(.75+uHeat*1.2+.25*sin(ps*25.13))+${rg}*2.*tip;`, { uniforms, head: OUTLINE });
  const i = new THREE.Mesh(frame(WIDTH - .075, H - .075, R - .037, .011, .03), inner); i.position.z = .045; g.add(i);
  if (isGold) { const q = new THREE.Mesh(frame(WIDTH + .20, H + .20, R + .10, .012, .04), outer); g.add(q); }
  return g;
}

// a faceted crystal with a pointed end
function crystal(r, h, q = 6) { const g = new THREE.CylinderGeometry(r * .92, r * .62, h * .62, q, 1).toNonIndexed(), a = new THREE.ConeGeometry(r * .92, h * .38, q, 1).toNonIndexed(); a.translate(0, h * .5, 0); const p = new Float32Array(g.attributes.position.count * 3 + a.attributes.position.count * 3); p.set(g.attributes.position.array); p.set(a.attributes.position.array, g.attributes.position.count * 3); const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.BufferAttribute(p, 3)); n.translate(0, h * .31, 0); n.computeVertexNormals(); return n; }
function crystals() {
  const r = mulberry32(21), L = [];
  for (const y of [-1, 1]) for (let i = 0; i < 34; i++) { const a = (i / 33 - .5) * 2.9 + (r() - .5) * .10, k = 1 - Math.abs(i / 33 - .5) * 1.2; L.push([y, a, (.035 + Math.pow(r(), 2.6) * .17) * (.5 + k * .7), (r() - .5) * .12, .6 + r() * .9]); }
  const m = new THREE.MeshPhysicalMaterial({ color: 0x9a86ff, roughness: .08, metalness: .1, clearcoat: 1, clearcoatRoughness: .1, flatShading: true, emissive: 0x6a48ff, emissiveIntensity: .55, transparent: true, opacity: .9 });
  const o = new THREE.InstancedMesh(crystal(.017, 1), m, L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(); o.frustumCulled = false;
  o.castShadow = true;
  o.grow = (k) => { L.forEach(([y, a, h, z, w], i) => { const u = ease(i % 34 / 68, i % 34 / 68 + .5, k), an = y > 0 ? -PI / 2 + a : PI / 2 + a; e.set(z * 4, 0, an); q.setFromEuler(e); const dx = -Math.sin(an), dy = Math.cos(an); p.set(y * A + dx * (R + .03), dy * (R + .03), z); s.set(w * (.6 + h * 4), Math.max(.001, h * u), w * (.6 + h * 4)); o.setMatrixAt(i, M.compose(p, q, s)); }); o.instanceMatrix.needsUpdate = true; };
  o.grow(1); return o;
}

export async function buildForm({ scene, Q, lang, total }) {
  let show = 0;
  const F = await buildFields({ scene, Q, lang, total }, { width: WIDTH, corner: R, shade: 0x2a1206, density: .93, glow: 0xffb45a, text: '#fffaf0', textPower: 1.2, frame: false, buttonWidth: 1.9, buttonShade: 0x3a1c04, grow: false, shadow: true, welcomeShade: false, shown: () => show });
  F.group.traverse((q) => { if (q.isMesh && q.material.isMeshBasicMaterial && q.material.map && q.parent.parent !== F.welcome) q.renderOrder = 30; }); // the typed text is drawn after the sparks, so they never cover it
  // greeting: warm gold, with a wide soft glow behind it
  F.welcome.material.color.setRGB(1.75, 1.22, .66); const halo = glowSprite(0xff8a3c, 1, .5); halo.scale.set(4.6, 1.7, 1); halo.position.z = -.25; F.welcome.add(halo);
  const uO = { uP: { value: 0 }, uD: { value: 0 }, uHeat: { value: 0 } }, uM = { uP: { value: 0 }, uD: { value: 0 }, uHeat: { value: 0 } };
  const userIn = F.username.children[0], passIn = F.password.children[0], passGlass = passIn.children[0].material; passGlass.color.set(0x100634); passGlass.userData.u.uN.value.set(.75, .5, 1.9);
  const goldRim = rim('gold', uO), iceRim = rim('ice', uM); userIn.add(goldRim); passIn.add(iceRim);
  const gems = crystals(); passIn.add(gems);
  // thin divider
  const ax = .02 - (WIDTH - .2) / 2 + .374, divider = (c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.012, .5, .012), new THREE.MeshBasicMaterial({ color: c, transparent: true })); m.position.set(ax, 0, .05); return m; };
  const a1 = divider(new THREE.Color(.75, .42, .16)), a2 = divider(new THREE.Color(.40, .30, .85)); userIn.add(a1); passIn.add(a2);
  // snowflakes on the rims
  const flakes = [[userIn, 1.62, .42, .30, 0xffd08a], [userIn, 1.84, .13, .17, 0xffe0b0], [userIn, 1.32, .55, .13, 0xffd9a0], [passIn, -1.63, -.41, .30, 0xcfc4ff], [passIn, -1.33, -.55, .16, 0xe0dcff], [passIn, -1.84, -.08, .15, 0xe0dcff], [passIn, 1.66, -.38, .20, 0xcfc4ff]].map(([g, x, y, o, c]) => { const u = snowflake(c, c === 0xcfc4ff || c === 0xe0dcff ? .5 : .35); u.position.set(x, y, .13); u.scale.setScalar(o); g.add(u); return [u, o]; });
  // golden button
  const cap = F.buttonG.children[0], glass = cap.children[0], label = cap.children[1]; glass.visible = false;
  const g = new THREE.ExtrudeGeometry(roundedRect(1.84, .76, .38), { depth: .07, curveSegments: 20, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 6 }); g.translate(0, 0, -.11);
  const uB = { uHeat: uO.uHeat, uK: { value: 0 } }, DISSOLVE = `float gone=n3(vP*7.)*.7+n3(vP*23.)*.3-(1.-uK)*1.1+.05; if(gone<0.) discard; float tip=smoothstep(.10,0.,gone)*smoothstep(0.,.15,1.-uK);`, HEAD = 'uniform float uHeat,uK;'; // the button gathers and crumbles in grains, like the rims
  const goldM = pattern(new THREE.MeshStandardMaterial({ color: 0xf0ac40, metalness: .72, roughness: .30, emissive: 0xff8a1c }), 'udButton', `${DISSOLVE} float a=fb3(vP*vec3(3.,26.,5.)); diffuseColor.rgb*=mix(.78,1.1,a); slR=mix(1.3,.85,a); slH=a*.004; float y=clamp(vP.y/.42,-1.,1.); totalEmissiveRadiance=mix(vec3(.62,.20,.03),vec3(1.05,.55,.16),y*.5+.5)*(.42+min(uHeat,.2)*.5)+vec3(5.,2.6,.8)*tip;`, { uniforms: uB, head: HEAD });
  const plate = new THREE.Mesh(g, goldM); plate.castShadow = plate.receiveShadow = true; cap.add(plate);
  const edgeM = pattern(new THREE.MeshStandardMaterial({ color: 0xffc45c, metalness: 1, roughness: .2, emissive: 0xffa030, emissiveIntensity: .8 }), 'udButtonRim', `${DISSOLVE} totalEmissiveRadiance+=vec3(5.,2.6,.8)*tip;`, { uniforms: uB, head: HEAD }), edge = new THREE.Mesh(frame(1.90, .82, .41, .022, .07), edgeM);
  edge.position.z = -.02; cap.add(edge);
  label.material.color.set(0x2a0f02); label.material.emissive.set(0); label.material.roughness = .5; label.material.depthWrite = false;
  F.group.traverse((q) => { if (q.isMesh) q.receiveShadow = false; });
  // the rims start before the form and finish crumbling after it
  const base = F.update; F.update = (s) => { base(s); if (goldRim.visible) F.username.visible = true; if (iceRim.visible) F.password.visible = true; label.material.opacity = ease(.5, 1, show); };
  return {
    F, update(s, { drawn, drawnIce, shown, gone }) {   // drawn: how much of the rim is drawn, gone: how much of it has crumbled away
      show = shown; F.update(s); halo.material.opacity = .34 * F.welcome.material.opacity; const p = s.t - s.times.press, B = ease(-.02, .12, p) * (1 - ease(.35, 1, p));
      uO.uP.value = drawn; uM.uP.value = drawnIce; uO.uD.value = uM.uD.value = gone; uO.uHeat.value = B * 1.1 + s.hover * .15 + (s.typed.f === 0 ? .25 : 0); uM.uHeat.value = B * 1.1 + (s.typed.f === 1 ? .35 : 0);
      goldRim.visible = drawn > .001 && gone < .999; iceRim.visible = drawnIce > .001 && gone < .999;
      const k = shown; gems.visible = a1.visible = a2.visible = k > .003;
      if (gems.visible) gems.grow(k); a1.scale.y = a2.scale.y = k; flakes.forEach(([u, o], i) => { u.visible = k > .003; u.scale.setScalar(Math.max(.001, o * k)); u.rotation.z = s.wave(i % 2 ? 1 : -1, i); });
      uB.uK.value = k; plate.visible = edge.visible = k > .003; label.material.emissiveIntensity = 0; edgeM.emissiveIntensity = .7 + s.hover * .9 + B * 2.6; F.buttonG.scale.setScalar(.7 + .3 * k);
    } };
}
