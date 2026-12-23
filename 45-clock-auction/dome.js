// Glass dome: comes down together with its brass ring and seal
import * as THREE from 'three';
import { Assemble, KIND, slab, lathe, place, arcProfile, circle } from './geo.js';
import { GOLDEN, BRASS } from './gears.js';

export function buildDome(mat) {
  const G = new THREE.Group(), R = 1.58, H = 1.12, q = .035, D2 = Math.PI * 2;
  const arc = (r) => arcProfile(r, H, 28, 0, Math.PI / 2, .80);
  const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .035, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 1.5 });
  glass.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float fr=1.-abs(dot(normalize(normal),normalize(vViewPosition))); vec3 ak=reflectedLight.directSpecular+reflectedLight.indirectSpecular; ak=min(ak,vec3(3.)); float y=max(ak.r,max(ak.g,ak.b));
      outgoingLight=ak*1.6+vec3(.95,.62,.34)*(.012+.30*pow(fr,3.5))+vec3(1.,.86,.66)*smoothstep(.80,.93,fr)*smoothstep(1.,.95,fr)*.55; diffuseColor.a=clamp(.03+.45*pow(fr,3.)+y*.85,0.,.92);
      #include <opaque_fragment>`);
  };
  glass.customProgramCacheKey = () => 'dome45';
  const outer = new THREE.Mesh(lathe([[R + .02, .0], [R + .02, .05], [R, .09], ...arc(R)], 96), glass), back = glass.clone(); back.onBeforeCompile = glass.onBeforeCompile; back.customProgramCacheKey = glass.customProgramCacheKey; back.side = THREE.BackSide;
  const inside = new THREE.Mesh(lathe([[R - q, .02], ...arc(R - q)], 96), back); inside.renderOrder = 2; outer.renderOrder = 3; G.add(inside, outer);
  const Y = new Assemble(), over = H + R * .80;
  // brass ring and handle
  Y.add(lathe([[1.80, 0], [1.82, .02], [1.82, .05], [1.78, .07], [1.75, .08], [1.745, .20], [1.77, .215], [1.78, .24], [1.75, .265], [1.68, .275], [1.61, .27], [1.60, .22], [1.54, .21], [1.54, 0]], 128), GOLDEN, KIND.brass);
  Y.add(lathe([[.24, over - .035], [.25, over - .01], [.20, over + .03], [.10, over + .05], [.075, over + .10], [.09, over + .13], [.06, over + .15], ...arcProfile(.125, over + .26, 20, -1.1), [0, over + .385], [.03, over + .385], [.03, over + .42], [0, over + .44]], 40), GOLDEN, KIND.brass);
  // leaf ornament on the ring
  const leaf = [[0, 0], [.03, .017], [.07, .02], [.115, 0], [.07, -.02], [.03, -.017]];
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (const t of [-1, 1]) { const a = s * (.30 + i * .062), m = place(1.75 * Math.sin(a), .14, 1.75 * Math.cos(a), 0, a, (s < 0 ? Math.PI : 0) + t * .55); Y.add(slab(leaf, [], .018, .006), BRASS, KIND.brass, m); }
  // wax seal and ribbon
  const z = 1.80, my = .08, edge = Array.from({ length: 56 }, (_, i) => { const a = i / 56 * D2, r = .235 + .010 * Math.sin(a * 5 + 1) + .007 * Math.sin(a * 9); return [r * Math.cos(a), r * Math.sin(a)]; });
  for (const [x, a] of [[-.09, -.22], [.09, .2]]) Y.add(slab([[-.075, 0], [.075, 0], [.08, -.42], [0, -.35], [-.08, -.42]], [], .012, .003), 0x7c0f1a, KIND.velvet, place(x, my - .10, z + .02, .06, 0, a));
  Y.add(slab(edge, [], .05, .018), 0x8c1220, KIND.wax, place(0, my, z + .055)); Y.add(slab(circle(.180, 48), [circle(.165, 48)], .02, .006), 0x9a1626, KIND.wax, place(0, my, z + .085));
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -1.25 + i * .42, r = .108; for (const t of [-.5, .6]) Y.add(slab(leaf.map(([p, k]) => [p * .55, k * .7]), [], .018, .004), 0xa81c2c, KIND.wax, place(s * r * Math.cos(a), my + r * Math.sin(a), z + .083, 0, 0, s > 0 ? a + Math.PI / 2 + t : Math.PI / 2 - a - t)); }
  const j = new THREE.Mesh(Y.ready(), mat); j.castShadow = j.receiveShadow = true; G.add(j);
  return { G };
}
