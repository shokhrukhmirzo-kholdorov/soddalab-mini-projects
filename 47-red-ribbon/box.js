// The gift box: four walls fold up from the floor, the lid lands and springs open, the golden tree rises from inside
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pattern, ease, lerp } from './utils.js';
import { buildGoldTree } from './goldtree.js';
import { loopGeometry } from './ribbon.js';

const SIZE = 2.55, HEIGHT = 1.76, WALL = .07;   // width and height of the box, thickness of a wall
const overshoot = (x) => { x = Math.min(1, Math.max(0, x)); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

export function buildBox({ Q, satin, gold }) {
  const G = new THREE.Group();
  const leather = pattern(new THREE.MeshPhysicalMaterial({ color: 0xf3e6d3, roughness: .5, clearcoat: .25, clearcoatRoughness: .45, envMapIntensity: .85 }), 'box-leather', `
    float a=abs(n3(vP*34.)-.5), b=n3(vP*90.), c=n3(vP*3.); diffuseColor.rgb*=.93+.09*c; diffuseColor.rgb*=.94+.06*smoothstep(.0,.14,a); slH=smoothstep(.0,.16,a)*.0016+b*.0004; slR=.9+.25*b;`);
  const velvet = pattern(new THREE.MeshStandardMaterial({ color: 0x8d0a16, roughness: .75, envMapIntensity: .7, emissive: 0xff7a1a, emissiveIntensity: 0 }), 'box-velvet', `float a=n3(vP*60.); diffuseColor.rgb*=.75+.5*a; slH=a*.002;`);
  const block = (w, h, d, m, r = .02) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m); o.castShadow = o.receiveShadow = true; return o; };
  // one wall: its face looks to +z, its lower edge is at y=0
  const panel = (w, h) => {
    const g = new THREE.Group(), a = block(w, h, WALL, leather, .03); a.position.set(0, h / 2, -WALL / 2); const i = block(w - .14, h - .04, .015, velvet, .005); i.position.set(0, h / 2, -WALL - .004); g.add(a, i);
    const l = block(.46, h, .02, satin, .008); l.position.set(0, h / 2, .008); g.add(l); for (const s of [-1, 1]) { const z = block(.035, h, .034, gold, .014); z.position.set(s * .235, h / 2, .01); g.add(z); }
    for (const [x, y, ww, hh] of [[0, .035, w - .02, .03], [0, h - .15, w - .02, .018]]) { const z = block(ww, hh, .02, gold, .008); z.position.set(x, y, .004); g.add(z); }
    for (const s of [-1, 1]) for (const y of [.13, h - .27]) { const m = new THREE.Mesh(new THREE.SphereGeometry(.028, 14, 10), gold); m.scale.z = .6; m.position.set(s * (w / 2 - .11), y, .006); g.add(m); }
    return g;
  };
  const walls = [0, 1, 2, 3].map((i) => { const s = new THREE.Group(), o = new THREE.Group(), t = panel(SIZE - (i % 2 ? .02 : 0), HEIGHT); s.rotation.y = i * Math.PI / 2; o.position.z = SIZE / 2; o.add(t); s.add(o); G.add(s); return o; });
  const base = block(SIZE - .1, .06, SIZE - .1, leather); base.position.y = .035; G.add(base);

  // lid: deep sides, softly lit inside; it hangs tilted around its centre
  const LS = SIZE + .2, LD = .58, hinge = new THREE.Group(), lid = new THREE.Group(); hinge.add(lid); G.add(hinge);
  const lining = pattern(new THREE.MeshStandardMaterial({ color: 0x8a6448, roughness: .55, envMapIntensity: .5, emissive: 0x9a5a2a, emissiveIntensity: 0 }), 'lid-lining', `float a=n3(vP*40.), d=clamp(length(vP.xz)/1.9,0.,1.); diffuseColor.rgb*=(.94+.08*a)*mix(vec3(.7,.62,.56),vec3(1.,.8,.62),d); slH=a*.001;`);
  const top = block(LS, .1, LS, leather, .04); top.position.y = .07; lid.add(top); const under = block(LS - .2, .02, LS - .2, lining, .005); under.position.y = .012; lid.add(under);
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(), yy = .1 - LD / 2; g.rotation.y = i * Math.PI / 2; const y = block(LS, LD, .085, leather, .03); y.position.set(0, yy, LS / 2 - .043); const n = block(LS - .18, LD - .1, .012, lining, .004); n.position.set(0, yy - .01, LS / 2 - .092); const l = block(.5, LD, .016, satin, .006); l.position.set(0, yy, LS / 2 + .006); g.add(y, n, l);
    for (const s of [-1, 1]) { const z = block(.035, LD + .01, .03, gold, .013); z.position.set(s * .255, yy, LS / 2 + .006); g.add(z); } const h = block(LS + .01, .03, .095, gold, .012); h.position.set(0, .1 - LD, LS / 2 - .043); g.add(h); lid.add(g);
  }
  for (const r of [0, Math.PI / 2]) { const l = block(.5, .018, LS + .02, satin, .008); l.rotation.y = r; l.position.y = .125 + r * .003; lid.add(l); for (const s of [-1, 1]) { const z = block(.035, .032, LS + .02, gold, .013); z.rotation.y = r; z.position.y = .127; if (r) z.position.z = s * .255; else z.position.x = s * .255; lid.add(z); } }
  const bowSpot = new THREE.Group(); bowSpot.position.y = .52; lid.add(bowSpot);
  // extra loops under the bow: they spread when the bow lands
  const satin2 = satin.clone(); satin2.side = THREE.DoubleSide; satin2.onBeforeCompile = satin.onBeforeCompile; satin2.customProgramCacheKey = satin.customProgramCacheKey;
  const rosette = new THREE.Group(), loopG = loopGeometry(1.0, .4); rosette.position.y = .16; lid.add(rosette);
  [[.35, .5], [1.35, .75], [2.5, .55], [3.6, .45], [4.7, .8], [5.7, .5]].forEach(([a, k], i) => { const s = new THREE.Group(), m = new THREE.Mesh(loopG, satin2); s.rotation.y = a; m.rotation.z = k; m.scale.setScalar(.88 + .1 * (i % 2)); m.castShadow = true; s.add(m); rosette.add(s); });

  const { group: A, star, glow } = buildGoldTree({ Q, gold }); G.add(A);
  const light = new THREE.PointLight(0xffa844, 0, 9, 1.4);   // kept outside the group that gets hidden: otherwise the shaders would be compiled again

  // contact shadow on the floor, and warm light spilling over the edge
  const image = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const shadowM = new THREE.MeshBasicMaterial({ map: image(128, 128, (g) => { g.filter = 'blur(11px)'; g.fillStyle = '#3a1408'; g.fillRect(30, 30, 68, 68); }), transparent: true, depthWrite: false, opacity: 0 }), shadow = new THREE.Mesh(new THREE.PlaneGeometry(SIZE * 1.88, SIZE * 1.88), shadowM); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .012; shadow.renderOrder = 1; G.add(shadow);
  const spillM = new THREE.MeshBasicMaterial({ map: image(8, 128, (g) => { const k = g.createLinearGradient(0, 0, 0, 128); k.addColorStop(0, 'rgba(255,190,90,1)'); k.addColorStop(.25, 'rgba(255,170,70,.5)'); k.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = k; g.fillRect(0, 0, 8, 128); }), transparent: true, depthWrite: false, opacity: 0 });
  spillM.color.setRGB(1.5, 1.25, 1); walls.forEach((o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(SIZE - .05, .8), spillM); m.position.set(0, HEIGHT - .4, .032); m.renderOrder = 2; o.add(m); });
  const lipM = new THREE.MeshStandardMaterial({ color: 0xffd28a, roughness: .5, emissive: 0xff9a30, emissiveIntensity: 0 }); walls.forEach((o) => { const m = block(SIZE - .06, .02, WALL * .8, lipM, .008); m.castShadow = false; m.position.set(0, HEIGHT + .004, -WALL / 2); o.add(m); });
  const Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();

  // fold: 0..1 the walls, lidY and lidScale: the lid coming down, open: 0..1, grow: the tree, small: 0 when the box is gone, loops: 0..1 the rosette
  const update = ({ wide = 0, fold, lidY, lidScale, open, grow, small, turn, tremble, clock, loops }) => {
    G.visible = fold > .001 && small > .004; if (!G.visible) { light.intensity = 0; return; }
    light.position.set(0, 2.3 * small, .5).add(G.position); G.scale.setScalar(small); G.rotation.y = -.5 + turn;
    walls.forEach((o, i) => { const k = overshoot((fold * 1.45 - i * .13) / 1.0); o.rotation.x = (1 - k) * Math.PI / 2 * .985; o.visible = fold > .01; o.scale.setScalar(ease(0, .16, fold)); o.position.y = .012 + (1 - Math.min(1, k)) * WALL; });
    base.scale.setScalar(ease(.02, .2, fold) + .001);
    hinge.visible = lidScale > .01; hinge.position.set(0, HEIGHT + lidY, 0); lid.scale.setScalar(lidScale + .001); rosette.scale.setScalar(loops + .001);
    velvet.emissiveIntensity = 2.6 * Math.max(0, open) * (.9 + .1 * Math.sin(clock * 2.2));
    // the lid flies up and floats tilted: above the tree, or beside it on a wide screen
    const u = Math.max(0, open), sway = Math.sin(clock * 1.178); lining.emissiveIntensity = .14 * u; lipM.emissiveIntensity = 2.2 * u; spillM.opacity = .62 * Math.min(1, u); shadowM.opacity = .62 * ease(.3, 1, fold);
    v.set((wide ? 2.25 : .62) * u, ((wide ? 2.95 : 3.95) + .05 * sway) * u, (wide ? .5 : -1.15) * u).applyAxisAngle(Y, -G.rotation.y); hinge.position.add(v);
    hinge.quaternion.setFromAxisAngle(v.set(-.1, 0, -.62).normalize().applyAxisAngle(Y, -G.rotation.y), (.58 + .03 * sway) * u - tremble);   // right side low, the inside towards the camera
    A.visible = grow > .004; const e = grow * lerp(.55, 1, grow); A.position.y = .1 + .8 * grow; A.scale.set(e, grow, e); A.rotation.y = (1 - grow) * -4 + .06 * Math.sin(clock * .7);
    star.rotation.y = Math.sin(clock * .9) * .5 + (1 - grow) * 6 + .5; light.intensity = 8 * Math.max(open * .8, grow); glow.value = 1 + .22 * Math.sin(clock * 2.4);
  };
  return { group: G, light, update, bowSpot, star };
}
