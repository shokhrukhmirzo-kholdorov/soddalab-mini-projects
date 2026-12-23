// Shapes and materials: cell, closed bay, cardboard box, stairs, address tag
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pattern, swap, mulberry32 } from '../shared/utils.js';
import { address } from './model.js';

export const WALL = .072, DEPTH = .86, NEST = { w: .68, h: .5, d: .58 };   // the size of the box
const kv = (a) => { const s = new THREE.Shape(); s.moveTo(-a, -a); s.lineTo(a, -a); s.lineTo(a, a); s.lineTo(-a, a); s.closePath(); return s; };

// Open cell: the front lip is at z=0, the inside faces -z
export function cellGeo() {
  const s = kv(.488), t = kv(.5 - WALL + .01); s.holes.push(new THREE.Path(t.getPoints().reverse()));
  const h = new THREE.ExtrudeGeometry(s, { depth: DEPTH - .024, bevelEnabled: true, bevelThickness: .012, bevelSize: .011, bevelSegments: 2, steps: 1 }); h.translate(0, 0, -DEPTH + .012);
  const b = new THREE.BoxGeometry(.98, .98, .05).toNonIndexed(); b.translate(0, 0, -DEPTH + .024);
  return mergeGeometries([h, b]);
}
export const closedGeo = () => { const g = new RoundedBoxGeometry(.998, .998, DEPTH, 2, .022); g.translate(0, 0, -DEPTH / 2); return g; };
export function plaqueGeo() {   // a half-round shelf
  const s = new THREE.Shape(); s.absarc(0, 0, .86, 0, Math.PI, false); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelThickness: .018, bevelSize: .018, bevelSegments: 3, curveSegments: 28 }); g.rotateX(Math.PI / 2); g.translate(0, .05, 0); return g;
}
export function stairsGeo(n = 9) {   // stairs in side view, with a sloped underside
  const s = new THREE.Shape(), q = .2; s.moveTo(0, 0); for (let i = 0; i < n; i++) { s.lineTo(i * q, (i + 1) * q); s.lineTo((i + 1) * q, (i + 1) * q); } s.lineTo(n * q, n * q - .34); s.lineTo(.34, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .82, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 1 }); g.translate(-n * q / 2, -n * q / 2, -.41); return g;
}

// Cardboard: rounded edges, slightly dented faces, tape folded over the top. aT: 0 cardboard, 1 tape
export function boxGeo(quality = 1, seed = 1) {
  const { w, h, d } = NEST, g = new RoundedBoxGeometry(w, h, d, quality > 1 ? 3 : 1, quality > 1 ? .016 : .014), r = mulberry32(seed);
  const parts = [g];
  // tape: from the front face over the top to the back
  const o = .0035, e = .013, H = h / 2 + o, Z = d / 2 + o, uz = .30 * h, path = [[H - uz, Z], [H - e, Z], [H - e * .3, Z - e * .3], [H, Z - e], [H, 0], [H, -Z + e], [H - e * .3, -Z + e * .3], [H - e, -Z], [H - uz * .8, -Z]], M = 12, W = .135, x0 = .02 * w, P = [], I = [], N = [];
  const nr = [[0, 1], [0, 1], [.7, .7], [1, 0], [1, 0], [1, 0], [.7, -.7], [0, -1], [0, -1]];
  path.forEach(([y, z], i) => { for (let j = 0; j <= M; j++) { const detail = i === 0 || i === path.length - 1, a = detail ? (j % 2 ? .012 : -.002) + r() * .006 : 0; P.push(x0 + (j / M - .5) * W, y - a, z); N.push(0, nr[i][0], nr[i][1]); } });
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  let l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); l.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); l.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap((_, i) => (i % 3 ? [] : [(P[i] - x0) / W + .5, i / 3 / P.length])), 2)); l.setIndex(I); l = l.toNonIndexed(); parts.push(l);
  parts.forEach((p, i) => p.setAttribute('aT', new THREE.Float32BufferAttribute(new Float32Array(p.attributes.position.count).fill(i), 1)));
  return mergeGeometries(parts);
}

// ---------- materials ----------
export const FOLD = { uNarrow: { value: 0 } };   // 1: cells narrow inwards to suit the face of the cube
export const SHRINK = .55;   // the depth of cells shrinks this much on the cube
const NARROW = `{ transformed.z*=mix(1.,${SHRINK},uNarrow*aPanelAt.z); float tq=1.+uNarrow*aPanelAt.z*transformed.z*.5; transformed.xy=(aPanelAt.xy+position.xy)*tq-aPanelAt.xy; }`;
function instanced(mat, title, extra, narrow) {   // on top of pattern: every instance has its own piece, narrowing on the cube
  const old = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh) => { old(sh); if (narrow) sh.uniforms.uNarrow = FOLD.uNarrow;
    sh.vertexShader = swap(sh.vertexShader, 'varying vec3 vP;', `attribute vec4 aS;${narrow ? 'attribute vec3 aPanelAt; uniform float uNarrow;' : ''}${extra} varying vec4 vS; varying vec3 vP;`);
    sh.vertexShader = swap(sh.vertexShader, 'vP=position;', `vP=position; vS=aS;${narrow ? NARROW : ''}${extra ? 'vT=aT;' : ''}`);
    sh.fragmentShader = swap(sh.fragmentShader, 'varying vec3 vP;', `varying vec4 vS;${extra ? 'varying float vT;' : ''} varying vec3 vP;`); };
  mat.customProgramCacheKey = () => title; return mat;
}
// a painted, slightly rough surface: color stains, worn edges, shading inside the cell
const PLASTER = `vec3 q=vP+vS.xyz*7.; float a=fb3(q*5.), uz=1.-smoothstep(.004,.016,length(fwidth(vP))), b=mix(.5,n3(q*46.),uz), c=mix(.5,n3(q*120.),uz*uz); diffuseColor.rgb*=.90+.18*a; diffuseColor.rgb*=.965+.07*b;
  slH=a*.008+b*.0022+c*.0010; slR=.86+.34*b;`;
export function cellMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .74, envMapIntensity: 1 });
  pattern(m, 'x', `${PLASTER}
    float I=.5-${WALL}, lip=smoothstep(-.02,-.012,vP.z); vec3 white=vec3(.72,.70,.665); vec3 lr=mix(diffuseColor.rgb, white*(.92+.14*a), vS.w); diffuseColor.rgb=mix(diffuseColor.rgb,lr,lip);
    float inside=step(max(abs(vP.x),abs(vP.y)),I+.004)*(1.-lip); float dz=-vP.z, D=${DEPTH - .05};
    float ao=mix(1.,.50,smoothstep(0.,D,dz)); vec2 e=vec2(I)-abs(vP.xy); float turn=min(min(e.x+step(.7,abs(vNo.x))*9., e.y+step(.7,abs(vNo.y))*9.), (D-dz)+step(.7,abs(vNo.z))*9.); ao*=mix(.58,1.,smoothstep(0.,.17,turn));
    diffuseColor.rgb*=mix(1.,ao,inside);
    float qi=min(abs(max(abs(vP.x),abs(vP.y))-I),abs(max(abs(vP.x),abs(vP.y))-.497)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.25+.03,lip*smoothstep(.014,.0,qi)*smoothstep(.35,.75,n3(q*22.)));`, { relief: 1 });
  return instanced(m, 'cell18', '', true);
}
export function closedMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .78 });
  pattern(m, 'x', `${PLASTER} vec2 e=.5-abs(vP.xy); float qi=min(e.x,e.y); diffuseColor.rgb*=mix(.80,1.,smoothstep(.0,.03,qi)); float ek=max(fwidth(qi),.002), line=1.-smoothstep(.002,.002+ek*1.5,abs(qi-.075)); diffuseColor.rgb*=1.-.20*line*step(-.03,vP.z)*step(.7,vNo.z);`);
  return instanced(m, 'closed18', '', true);
}
export function stairsMat() { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8 }); pattern(m, 'x', `${PLASTER} diffuseColor.rgb*=.82+.18*smoothstep(-.9,.3,vNo.y);`); return instanced(m, 'stairs18', '', false); }
export function cardboardMat(duplicate = true) {
  const { w, h, d } = NEST, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .82, side: THREE.DoubleSide });
  pattern(m, 'x', `vec3 q=vP+vS.xyz*9.; float a=fb3(q*4.), uz=1.-smoothstep(.002,.009,length(fwidth(vP))), fiber=mix(.5,n3(q*vec3(120.,22.,120.)),uz), b=mix(.5,n3(q*70.),uz), wave=mix(.5,sin((abs(vNo.y)>.6?vP.x:vP.y)*150.)*.5+.5,uz);
    vec3 k=diffuseColor.rgb*(.84+.30*a)*(.93+.12*fiber)*(.965+.05*wave);
    vec3 e=vec3(${w / 2},${h / 2},${d / 2})-abs(vP); float e1=min(min(e.x+step(.7,abs(vNo.x))*9.,e.y+step(.7,abs(vNo.y))*9.),e.z+step(.7,abs(vNo.z))*9.);
    float wear=smoothstep(.022,.0,e1)*smoothstep(.38,.72,n3(q*30.)); k=mix(k,k*1.28+.03,wear*.55); k*=mix(.82,1.,smoothstep(.0,.028,e1+.012*b));
    float us=step(.7,abs(vNo.y)), seam=us*smoothstep(.0055,.0015,abs(vP.x-.013)); float side=step(.7,abs(vNo.z)), tape=side*smoothstep(.004,.001,abs(vP.y-${(h / 2 - .035).toFixed(4)})); float twist=smoothstep(.0045,.001,abs(vP.x-${(w * .33).toFixed(4)}-.01*n3(q*6.)))*us;
    k*=1.-.55*seam-.22*tape-.10*twist; slH=a*.010+fiber*.0011+b*.0012+wave*.0005-seam*.012-tape*.004; slR=.9+.25*a;
    vec3 lr=mix(vec3(.62,.47,.31),k,.28)*(.92+.16*n3(q*vec3(210.,8.,8.))); float rim=smoothstep(.5,.40,abs(vQ.x-.5)); lr*=.84+.18*rim; if(vT>.5){ k=lr; slR=.50; slH=n3(q*vec3(160.,9.,9.))*.0016+a*.006; }
    ${duplicate ? 'k*=mix(1.,mix(.55,1.,smoothstep(-.36,.30,vP.z)),vS.w); k*=mix(1.,.74+.26*smoothstep(-.25,-.12,vP.y),vS.w);' : ''}
    diffuseColor.rgb=k;`);
  if (duplicate) return instanced(m, 'cardboard18', 'attribute float aT; varying float vT;', false);
  const old = m.onBeforeCompile; m.onBeforeCompile = (sh) => { old(sh); sh.vertexShader = swap(sh.vertexShader, 'varying vec3 vP;', 'attribute float aT; varying float vT; varying vec4 vS; varying vec3 vP;'); sh.vertexShader = swap(sh.vertexShader, 'vP=position;', 'vP=position; vT=aT; vS=vec4(.31,.12,.77,0.);'); sh.fragmentShader = swap(sh.fragmentShader, 'varying vec3 vP;', 'varying float vT; varying vec4 vS; varying vec3 vP;'); };
  m.customProgramCacheKey = () => 'cardboard18-single'; return m;
}
export function shadowMat() {   // the shadow of cells that narrow on the cube narrows too
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (sh) => { sh.uniforms.uNarrow = FOLD.uNarrow; sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec3 aPanelAt; uniform float uNarrow;'), '#include <begin_vertex>', '#include <begin_vertex>\n' + NARROW); }; return m;
}

// ---------- address tags: 64 of them in one texture ----------
export function tagTex() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 66px Bahnschrift, "DIN Alternate", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';
  for (let i = 0; i < 64; i++) { const a = i % 8 * 256, b = Math.floor(i / 8) * 128; x.fillStyle = '#f6f3ea'; x.fillRect(a, b, 256, 128); x.fillStyle = '#12296b'; x.fillText(address(i), a + 128, b + 68, 236); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function tagMat() {
  const m = new THREE.MeshStandardMaterial({ map: tagTex(), roughness: .6 }); m.onBeforeCompile = (sh) => { sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aS;'), '#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=(uv*vec2(.96,.72)+vec2(.02,.14)+vec2(aS.x,7.-aS.y))/8.;'); }; m.customProgramCacheKey = () => 'tag18'; return m;
}
