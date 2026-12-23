// The desk: a wooden top, a huge pencil, an inkwell, a compass and a brass box
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pattern, swap } from '../shared/utils.js';
import { U, DECL, LATTICE } from './glsl.js';

export const TABLE_Y = -.22;
const brassMat = () => pattern(new THREE.MeshStandardMaterial({ color: 0xc89038, metalness: 1, roughness: .27 }), 'brass11', `
  float a=fb3(vP*.9), b=n3(vP*vec3(9.,1.2,9.)); diffuseColor.rgb*=mix(.62,1.1,smoothstep(.2,.65,a)); slR=mix(1.7,.8,smoothstep(.25,.6,a))+.25*b; slH=b*.006;`);

function buildPencil() {
  // where a hexagonal body meets a cone: the wave along the edge of the paint comes from this
  const L = 34, R = 2.35, k = .30, nz = 90, na = 96, P = [], B = [], I = [], hex = (a) => { const m = ((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6; return Math.min(R, R * .905 / Math.cos(m)); };
  const S = []; for (let i = 0; i <= nz; i++) { const u = i / nz; S.push(u < .75 ? u / .75 * 9.5 : 9.5 + (u - .75) / .25 * (L - 9.5)); }
  for (const s of S) for (let j = 0; j <= na; j++) { const a = j / na * Math.PI * 2, h = hex(a), c = .1 + s * k, r = Math.min(h, c); P.push(s, Math.cos(a) * r, Math.sin(a) * r); B.push(s, c - h); }
  for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = pattern(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .5, clearcoat: .5, clearcoatRoughness: .25, side: THREE.DoubleSide }), 'pencil11', `
    float s=vQ.x, b=vQ.y; float wavy=n3(vec3(s*1.3,vP.yz*9.)), m=n3(vec3(s*4.,vP.yz*22.));
    vec3 wood=mix(vec3(.55,.30,.13),vec3(.86,.58,.32),wavy*.7+m*.4); vec3 paint=vec3(.86,.50,.10)*(.86+.2*fb3(vP*.8)); vec3 blue=vec3(.012,.03,.42)*(.7+.6*n3(vP*7.));
    vec3 k=mix(wood,paint,smoothstep(-.03,.03,b)); k*=1.-.35*smoothstep(.10,.0,abs(b)); k=mix(blue,k,smoothstep(3.0,3.12,s+.25*m)); diffuseColor.rgb=k; slR=mix(1.4,.6,smoothstep(0.,.05,b)); slH=m*.02*step(b,0.);`);
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
function buildInkwell(brass) {
  const G = new THREE.Group(), sh = new THREE.Mesh(new RoundedBoxGeometry(8, 7, 5.6, 6, .75), new THREE.MeshPhysicalMaterial({ color: 0x0b1546, roughness: .16, transparent: true, opacity: .20, specularIntensity: .5, envMapIntensity: 1.5, depthWrite: false })); sh.position.y = 3.5; sh.renderOrder = 3;
  const si = new THREE.Mesh(new RoundedBoxGeometry(7.3, 5.5, 4.9, 6, .62), pattern(new THREE.MeshPhysicalMaterial({ color: 0x01030f, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .9 }), 'ink11', 'diffuseColor.rgb*=1.;', { uniforms: U, head: DECL })); si.position.y = 3.45; si.scale.y = 1.13; si.castShadow = true;
  // light passes through the ink and glows deep blue at the lower and back edges; a thin arc at the top
  const nq = si.material.onBeforeCompile; si.material.onBeforeCompile = (s) => { nq(s); s.fragmentShader = swap(s.fragmentShader, '#include <emissivemap_fragment>', `
    { vec3 Vv=normalize(vViewPosition); float nv=abs(dot(normal,Vv)), axis=fb3(vP*.55+vec3(0.,uClock*.05,0.)), low=smoothstep(1.6,-2.9,vP.y), edge=pow(max(abs(vP.x)/3.65,abs(vP.z)/2.45),7.), arc=smoothstep(2.05,2.6,vP.y);
      totalEmissiveRadiance+=vec3(.0008,.002,.012)+vec3(.003,.016,.13)*(low*low*(.1+1.2*axis)+.5*edge*(1.-arc))+vec3(.02,.08,.30)*arc*.4+vec3(.01,.04,.2)*pow(1.-nv,3.)*.5; }`); };
  const lp = [[0, 0], [2.3, 0], [2.36, .1], [2.36, 2.3], [2.2, 2.5], [0, 2.52]].map((p) => new THREE.Vector2(...p));
  sh.material.onBeforeCompile = (s) => { s.fragmentShader = swap(s.fragmentShader, '#include <opaque_fragment>', '#include <opaque_fragment>\n{ float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2); gl_FragColor=vec4(gl_FragColor.rgb+vec3(.50,.58,.78)*f*.8,clamp(.07+.75*f+dot(outgoingLight,vec3(.25)),0.,.95)); }'); };
  const q = new THREE.Mesh(new THREE.LatheGeometry(lp, 80), pattern(new THREE.MeshStandardMaterial({ color: 0xc99440, metalness: 1, roughness: .28 }), 'lid11', 'float a=atan(vP.z,vP.x); float r=smoothstep(-.2,.6,sin(a*46.))*step(.35,vP.y)*step(vP.y,2.1); diffuseColor.rgb*=.75+.35*r; slH=r*.05;')); q.position.y = 7.3; q.castShadow = true;
  const b = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.1, .7, 48), sh.material); b.position.y = 7.1;
  // brass neck: the cap rests on the glass, so from the side it does not float
  const tall = new THREE.Mesh(new THREE.LatheGeometry([[1.95, 0], [2.3, 0], [2.34, .08], [2.34, .2], [2.12, .26], [2.12, .56]].map((p) => new THREE.Vector2(...p)), 64), brass); tall.position.y = 6.86; tall.castShadow = true;
  G.add(si, sh, b, tall, q); return G;
}
function buildCompass(brass, L = 22, open = .3) {
  const G = new THREE.Group(), head = new THREE.Group(), q = (g, x, y, z, rz = 0, rx = 0) => { const m = new THREE.Mesh(g, brass); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(), a = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.10, 0], [.16, 1.4], [.34, 2], [.52, 2.6], [.60, L * .55], [.74, L * .56], [.74, L * .6], [.62, L * .61], [.8, L * .93], [.6, L], [0, L]].map((p) => new THREE.Vector2(...p)), 10), brass);
    a.position.y = -L; a.castShadow = a.receiveShadow = true; leg.add(a); leg.rotation.z = s * open; leg.position.x = s * .35; head.add(leg);
  }
  const d = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.5, 40).rotateX(Math.PI / 2), brass), t = new THREE.Mesh(new THREE.CylinderGeometry(.42, .55, 2.6, 24), brass), v = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, 9, 12).rotateZ(Math.PI / 2), brass), g = new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, .5, 28).rotateZ(Math.PI / 2), brass);
  t.position.y = 2.4; v.position.y = g.position.y = -L * .42; g.position.x = .3; for (const m of [d, t, v, g]) { m.castShadow = true; head.add(m); } head.rotation.x = -Math.PI / 2; G.add(head); G.children[0].position.y = .82; return G;
}
function buildBox(brass) {
  const p = [[0, 3], [3.0, 3], [3.15, 3.12], [3.5, 3.12], [3.7, 2.95], [3.7, 2.1], [3.52, 2.0], [3.52, 1.75], [3.75, 1.65], [3.75, .2], [3.6, 0], [0, 0]].reverse().map((a) => new THREE.Vector2(...a)), m = new THREE.Mesh(new THREE.LatheGeometry(p, 72), brass); m.castShadow = m.receiveShadow = true; return m;
}
export function buildTable() {
  const G = new THREE.Group(), brass = brassMat(); brass.side = THREE.DoubleSide;
  const mat = pattern(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .46, clearcoat: .35, clearcoatRoughness: .4 }), 'table11', `
    vec2 q=vP.xz; float tx=floor((q.y+2.)/11.), si=h12(vec2(tx,3.)); vec3 p=vec3(q.x*.05+si*9.,q.y*.42,si*5.); float e=fb3(p*1.2), r=sin((q.y*.5+e*7.+q.x*.03)*3.4)*.5+.5;
    float m=n3(vec3(q.x*.35,q.y*7.,si)), n=n3(vec3(q.x*1.2,q.y*22.,4.)); float g=r*.45+m*.4+n*.25; diffuseColor.rgb=mix(vec3(.050,.022,.011),vec3(.235,.108,.050),g)*(.7+.6*e);
    float j=1.-smoothstep(.03,.12,abs(fract((q.y+2.)/11.+.5)-.5)*11.); diffuseColor.rgb*=1.-.6*j; slH=-(1.-n)*.02-j*.05; slR=1.25-.5*g; diffuseColor.rgb*=lattice(vP+vec3(0.,0.,5.));`, { uniforms: U, head: DECL + LATTICE });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(300, 200).rotateX(-Math.PI / 2), mat); s.position.set(0, TABLE_Y, 5); s.receiveShadow = true;
  const pencil = buildPencil(); pencil.scale.setScalar(1.2); pencil.position.set(-13.5, TABLE_Y + 2.45, -44); pencil.rotation.set(.52, -.08, 0);
  const grain = buildInkwell(brass); grain.scale.setScalar(1.25); grain.position.set(6.7, TABLE_Y, -38.5); grain.rotation.y = -.28;
  const s1 = buildCompass(brass); s1.position.set(-24, TABLE_Y, -42); s1.rotation.y = .55; const s2 = buildCompass(brass, 13, .2); s2.position.set(-12, TABLE_Y, -36); s2.rotation.y = 1.18;
  const qt = buildBox(brass); qt.position.set(-38, TABLE_Y, -30); qt.scale.setScalar(1.6);
  G.add(s, pencil, grain, s1, s2, qt); return G;
}
