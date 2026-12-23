// Study: marble table, round window, vase. The table has a real reflection
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { om, std, islandUniforms, gold } from './materials.js';
import { Foliage, barkMat, KINDS } from './foliage.js';
import { tube, mergeParts } from './materials.js';
import { mulberry32 } from '../shared/utils.js';
import { buildStand, CUT_Y, STAND_H, MARBLE } from './globe.js';

export const ZG = 34, TABLE_Y = CUT_Y - STAND_H, WALL_Z = 21;   // place of the globe, level of the table, window wall
const V = THREE.Vector3;
export function buildRoom(Q, scene) {
  const g = new THREE.Group(), reflected = [];
  const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 0 }), mirrorMatrix = { value: new THREE.Matrix4() };
  const table = new THREE.Mesh(new THREE.PlaneGeometry(52, 46, 1, 1).rotateX(-Math.PI / 2), om(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .24, envMapIntensity: .75 }), 'table', { uniforms: { tMirror: { value: rt.texture }, uTM: mirrorMatrix }, bumpScale: 0, fb: 'uniform sampler2D tMirror; uniform mat4 uTM;',
    f: `const float MK=.42; ${MARBLE} diffuseColor.rgb*=.92; float ch=smoothstep(.022,.0,abs(vP.x+9.5))+smoothstep(.022,.0,abs(vP.x-13.)); diffuseColor.rgb*=1.-.5*min(ch,1.);
      { vec4 k=uTM*vec4(vW,1.); vec2 uv=k.xy/k.w; vec3 ak=vec3(0.); float w=0.; float uz=.0035+.010*slR*.6; for(int i=0;i<12;i++){ float a=float(i)*2.39996,q=sqrt((float(i)+.5)/12.); vec2 o=vec2(cos(a)*.8,sin(a)*2.2)*q*uz; float e=1.-.5*q; ak+=min(texture2D(tMirror,clamp(uv+o,.002,.998)).rgb,vec3(4.))*e; w+=e; }
      vec3 vv=normalize(cameraPosition-vW); float fr=.08+.92*pow(1.-max(vv.y,0.),4.); slE+=ak/w*min(fr*.9,.34); diffuseColor.rgb*=1.-min(fr*.6,.3); }` }));
  table.position.set(0, TABLE_Y, WALL_Z + 23); table.receiveShadow = true; g.add(table);
  const tableEdge = new THREE.Mesh(new RoundedBoxGeometry(52, .7, 1.2, 3, .1), std({ color: 0xcfc6ba, roughness: .5 })); tableEdge.position.set(0, TABLE_Y - .36, WALL_Z + 46); g.add(tableEdge);
  // wall and round window
  const S = new THREE.Shape(); S.moveTo(-34, -14); S.lineTo(38, -14); S.lineTo(38, 26); S.lineTo(-34, 26); S.closePath(); const t = new THREE.Path(); t.absarc(4.2, 3.0, 8.4, 0, Math.PI * 2, true); S.holes.push(t);
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(S, { depth: 1.0, bevelEnabled: false, curveSegments: 90 }), om(std({ roughness: .9, side: THREE.DoubleSide }), 'wall', { f: 'float a=fb3(vP*vec3(.55,.55,1.)),b=n3(vP*13.); diffuseColor.rgb=mix(vec3(.050,.215,.265),vec3(.10,.33,.385),a)*(.92+.14*b); slH=a*.05+b*.006;' })); wall.position.z = WALL_Z - 1; wall.castShadow = wall.receiveShadow = true; g.add(wall);
  const frame = new THREE.Mesh(new THREE.LatheGeometry([[8.36, -.75], [8.3, -.7], [8.28, 0], [8.3, .85], [8.4, 1.0], [8.75, 1.02], [8.98, .92], [9.02, .75], [9.02, .3]].map(([x, y]) => new THREE.Vector2(x, y)), 160).rotateX(Math.PI / 2), om(std({ roughness: .7, side: THREE.DoubleSide }), 'frame', { f: 'float a=fb3(vP*1.1),b=n3(vP*20.); diffuseColor.rgb=mix(vec3(.54,.50,.44),vec3(.76,.72,.65),a)*(.93+.1*b); slH=b*.004;' })); frame.position.set(4.2, 3.0, WALL_Z - .2); frame.castShadow = frame.receiveShadow = true; g.add(frame);
  const sill = new THREE.Mesh(new RoundedBoxGeometry(52, .5, 1.5, 4, .08), frame.material); sill.position.set(0, TABLE_Y + .25, WALL_Z + .5); sill.receiveShadow = sill.castShadow = true; g.add(sill);
  // stand of the globe
  const base = buildStand(); base.position.set(0, TABLE_Y + STAND_H, ZG); g.add(base);
  // vase and a flowering branch
  const gd = new THREE.Group(), profile = [[0, 0], [1.02, 0], [1.1, .06], [1.32, .5], [1.6, 1.3], [1.64, 2.0], [1.44, 2.75], [.98, 3.3], [.68, 3.55], [.6, 3.75], [.66, 4.0], [.76, 4.1], [.7, 4.12], [.56, 3.98]].map(([x, y]) => new THREE.Vector2(x, y)), curve = new THREE.SplineCurve(profile).getPoints(70).map((p) => new THREE.Vector2(Math.max(p.x, .001), p.y));
  const vaseBody = new THREE.Mesh(new THREE.LatheGeometry(curve, 96), om(std({ roughness: .5 }), 'vase', { f: 'float a=fb3(vP*3.),b=n3(vP*26.),c=smoothstep(.62,.75,n3(vP*9.)*.6+b*.4); diffuseColor.rgb=mix(vec3(.54,.51,.46),vec3(.76,.73,.67),a); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.22,.20),c*.75); slH=b*.008-c*.008;' })); vaseBody.castShadow = vaseBody.receiveShadow = true; gd.add(vaseBody);
  const goldMat = gold(); for (const [r, y, q] of [[1.08, .06, .06], [.6, 3.76, .05]]) { const h = new THREE.Mesh(new THREE.TorusGeometry(r, q, 10, 80).rotateX(Math.PI / 2), goldMat); h.position.y = y; h.castShadow = true; gd.add(h); }
  const U = islandUniforms(); U.uCh.value = 0; const F = new Foliage({ ...Q, amount: (n) => Q.amount(n * .8) }, 91), r = mulberry32(12), N = [], branch = (a, d, uz, q, level) => { const P = [], K = [], p = a.clone(), w = d.clone().normalize(), n = 10; for (let i = 0; i <= n; i++) { P.push(p.clone()); K.push(q * (1 - i / n * .75)); w.add(new V((r() - .5) * .3, (r() - .4) * .16, (r() - .5) * .3)).normalize(); p.addScaledVector(w, uz / n); if (level < 2 && i > 2 && i % 2) branch(p.clone(), w.clone().add(new V((r() - .5) * 1.7, r() * .5, (r() - .5) * 1.5)), uz * .42, q * .5, level + 1); if (level > 0 && i > 1) F.cluster(p, .15 + r() * .13, KINDS.fire, { k: 1.25, dense: .7, color: r() }); } N.push(tube(P, K, 7, .1, N.length)); };
  for (const d of [[-.35, 1, .1], [.32, 1, .15], [.72, .9, -.2], [.02, 1, -.3], [-.75, .8, .3]]) branch(new V(d[0] * .3, 3.6, d[2] * .3), new V(...d), 4.4, .075, 0);
  const twigs = new THREE.Mesh(mergeParts(N), barkMat(U)); twigs.castShadow = true; gd.add(twigs, F.finish(U)); gd.position.set(-6.7, TABLE_Y, ZG - 3.4); g.add(gd);
  g.traverse((o) => { if (o.isMesh && o !== table && o !== tableEdge) { o.layers.enable(2); reflected.push(o); } }); g.visible = false; scene.add(g);
  // reflection in the table
  const vc = new THREE.PerspectiveCamera(); vc.layers.set(2); const mirrorEye = new V(), ahead = new V(), up = new V();
  const mirror = (R, cam) => {
    if (!g.visible) return; cam.updateMatrixWorld(); const e = cam.matrixWorld.elements; mirrorEye.set(e[12], 2 * TABLE_Y - e[13], e[14]); ahead.set(-e[8], e[9], -e[10]); up.set(e[4], -e[5], e[6]);
    vc.position.copy(mirrorEye); vc.up.copy(up); vc.lookAt(mirrorEye.clone().add(ahead)); vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix); vc.projectionMatrix.elements[8] *= -1; vc.matrixWorldInverse.copy(vc.matrixWorld).invert();
    mirrorMatrix.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    const y = R.shadowMap.needsUpdate, es = R.getRenderTarget(); R.shadowMap.needsUpdate = false; table.visible = tableEdge.visible = false; R.setRenderTarget(rt); R.clear(); R.render(scene, vc); table.visible = tableEdge.visible = true; R.setRenderTarget(es); R.shadowMap.needsUpdate = y;
  };
  return { g, mirror, resize: (w, h) => rt.setSize(Math.max(8, w * .4 | 0), Math.max(8, h * .4 | 0)) };
}
