// The hall inside the vase: a round wall of shelves, a ribbed dome, an oculus, a ray and a floor with a rosette. Sizes are in hall meters.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../shared/utils.js';
import { tex, TAU, crackleTex } from './draw.js';
import { drawDome, drawRosette, archPoint } from './patterns.js';
import { backToYard, edgeWall, U, ARCH_GL } from './materials.js';
import { LEVELS, PER_SIDE, PLACES } from './data.js';

export const R = 11.2, MZ = -R, TABLE_R = 1.42, TABLE_H = 1.0;
const N = 22, AB = TAU / N, EN = 2 * R * Math.tan(AB / 2), BO = 2.15;
export const SHELF_TOP = .13;                                    // top of the shelf

// place of exhibit i: level (0 lowest), side (-1 left, 1 right), k (0 near the door)
export function spotOf(i) {
  const q = Math.floor(i / (PER_SIDE * 2)), m = i % (PER_SIDE * 2), s = m < PER_SIDE ? -1 : 1, k = m % PER_SIDE, a = s * (PER_SIDE - k + .5) * AB;
  return { q, s, k, a, x: Math.sin(a) * (R + .40), y: q * BO + SHELF_TOP, z: MZ - Math.cos(a) * (R + .40), turn: -a };
}
const RV = { w: 1.27, ys: 1.02, rise: .94, y0: SHELF_TOP };
const clean = (g) => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const n of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(n)) o.deleteAttribute(n);
  return o;
};

function shelfGeo() {
  const w = EN / 2 + .004, sh = new THREE.Shape([[-w, 0], [w, 0], [w, BO], [-w, BO]].map((p) => new THREE.Vector2(...p))), P = archPoint(RV.w, RV.ys, RV.rise, RV.y0, 14);
  sh.holes.push(new THREE.Path([...P].map((p) => new THREE.Vector2(...p)).reverse()));
  const L = [new THREE.ShapeGeometry(sh)], D = 1.15, taper = (x, y, k) => [x * (1 - .10 * k * k), RV.y0 + (y - RV.y0) * (1 - .07 * k * k), -D * k];
  L.push(edgeWall([...P, P[0]], taper, 4, true));
  const bs = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(...taper(x, y, 1)))));
  L.push(bs.translate(0, 0, -D));
  const E = new THREE.CatmullRomCurve3(P.map(([x, y]) => new THREE.Vector3(x * 1.045, RV.y0 + (y - RV.y0) * 1.03, .0)), false, 'centripetal');
  L.push(new THREE.TubeGeometry(E, 44, .045, 7));
  const E2 = new THREE.CatmullRomCurve3(P.map(([x, y]) => new THREE.Vector3(x * 1.13, RV.y0 + (y - RV.y0) * 1.085, .0)), false, 'centripetal');
  L.push(new THREE.TubeGeometry(E2, 40, .018, 5));
  // edge of the shelf
  const kr = new THREE.Shape([[-.25, 0], [.10, 0], [.13, .02], [.15, .05], [.15, .10], [.13, .125], [.10, .13], [-.25, .13]].map((p) => new THREE.Vector2(...p)));
  L.push(new THREE.ExtrudeGeometry(kr, { depth: EN + .02, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(EN / 2 + .01, 0, 0));
  return mergeGeometries(L.map(clean));
}
const marble = 'float m1=fb3(vH*1.3+fb3(vH*3.)*1.2), wave=smoothstep(.05,.0,abs(m1-.48)); diffuseColor.rgb*=.86+.26*m1; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.76,.86),wave*.7); slR=.8+.5*m1;';

export function buildHall(Q) {
  const g = new THREE.Group();
  g.scale.setScalar(U.uS.value);
  const stone = (title, code = '', props = {}, z = {}) => backToYard(new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: .55, ...props }), title, { code: marble + code, ...z });
  // plain marble: one shader for all, they differ only in warmth and roughness
  const plain = (hot = [0, 0, 0], props = {}) => stone('plain', 'zHot=uHeat;', { side: THREE.DoubleSide, ...props }, { head: 'uniform vec3 uHeat;', uniforms: { uHeat: { value: new THREE.Vector3(...hot) } } });
  const add = (geo, m) => {
    const o = new THREE.Mesh(geo, m);
    o.frustumCulled = false;
    g.add(o);
    return o;
  };

  // ---------- shelves ----------
  const tk = new THREE.InstancedMesh(shelfGeo(), stone('shelf', `
    float inside=smoothstep(.0,-.18,vP.z); vec3 l1=vec3(0.,1.62,-.42)-vP, l2=vec3(vP.x>0.?.95:-.95,.22,-.12)-vP;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.58,.47)*(.9+.2*m1),inside*.85); zHot=vec3(1.,.64,.31)*inside*(3.6/(1.+dot(l1,l1)*3.)+3.4/(1.+dot(l2,l2)*10.)); zShadow=mix(1.,.45,inside)*mix(.55,1.,smoothstep(.0,.10,abs(vP.y-.02)+.02));
    zHot+=vec3(1.,.62,.29)*(1.-inside)*.35*smoothstep(.35,0.,abs(rv(vP.xy,1.27,1.02,.94)))*step(.1,vP.y);
    float gi=smoothstep(.02,.0,abs(abs(vP.x)-1.5)-.012); diffuseColor.rgb*=1.-.16*gi*(1.-inside); slH=gi*(1.-inside)*.012*uS*uK;`), PLACES), M = new THREE.Matrix4();
  for (let i = 0; i < PLACES; i++) {
    const j = spotOf(i);
    tk.setMatrixAt(i, M.makeRotationY(j.turn).setPosition(Math.sin(j.a) * R, j.q * BO, MZ - Math.cos(j.a) * R));
  }
  tk.frustumCulled = false;
  g.add(tk);
  // entrance side: flat plaster (the door from inside) and moldings
  const HD = LEVELS * BO, entrance = new THREE.CylinderGeometry(R, R, HD, 24, 1, true, Math.PI * 0 - AB * 2.0, AB * 4).translate(0, HD / 2, MZ);
  entrance.computeVertexNormals();
  add(entrance, plain([0, 0, 0], { side: THREE.BackSide }));       // invisible from outside: through the door one looks inwards
  const ring = (P) => new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(...p)), 96).translate(0, 0, MZ);
  const plainMarble = plain();
  add(ring([[R + .1, HD - .02], [R - .16, HD], [R - .22, HD + .07], [R - .22, HD + .16], [R - .12, HD + .22], [R - .04, HD + .34], [R + .1, HD + .36]]), plainMarble);
  add(ring([[3.7, 14.62], [3.45, 14.5], [3.22, 14.55], [3.1, 14.75], [3.1, 15.0]]), plainMarble);

  // ---------- dome ----------
  const GN = 16, profile = [[R - .05, HD + .3], [R - .02, HD + 1.0], [R - .35, HD + 2.4], [R - 1.25, HD + 4.1], [R - 2.8, HD + 5.8], [R - 4.9, HD + 7.15], [R - 6.6, HD + 7.85], [3.5, HD + 8.15]];
  const gg = new THREE.LatheGeometry(new THREE.SplineCurve(profile.map((p) => new THREE.Vector2(...p))).getPoints(56), GN * 14), gp = gg.attributes.position, gu = gg.attributes.uv;
  for (let i = 0; i < gp.count; i++) {
    const a = Math.atan2(gp.getX(i), gp.getZ(i)), r = Math.hypot(gp.getX(i), gp.getZ(i)), q = Math.abs(((a / TAU * GN + 100) % 1) - .5) * 2, k = 1 - .055 * Math.pow(q, 3) + .012;
    gp.setX(i, Math.sin(a) * r * k);
    gp.setZ(i, Math.cos(a) * r * k);
    gu.setX(i, gu.getX(i) * GN + .5);
  }
  gg.computeVertexNormals();
  gg.translate(0, 0, MZ);
  add(gg, backToYard(new THREE.MeshStandardMaterial({ map: tex(drawDome(Q.low ? 384 : 640, Q.low ? 1152 : 1920), { repeat: [1, 1], exact: 16 }), roughness: .42, side: THREE.BackSide }), 'dome', {
    code: 'vec4 dz=texture2D(uCrackle,vQ*vec2(1.,4.)); diffuseColor.rgb*=1.-.22*dz.r; float qv=abs(fract(vQ.x)-.5)*2.; zShadow=mix(1.,.62,pow(qv,6.)); zHot=vec3(.62,.80,1.)*(.22+.75*smoothstep(10.5,15.,vH.y))+vec3(1.,.68,.40)*.42*smoothstep(9.5,6.5,vH.y);',
    head: 'uniform sampler2D uCrackle;', uniforms: { uCrackle: { value: crackleTex() } }, mirror: .7,
  }));

  // ---------- oculus ----------
  const opening = new THREE.Mesh(new THREE.CircleGeometry(3.15, 64).rotateX(Math.PI / 2), backToYard(new THREE.MeshStandardMaterial({ map: tex(drawRosette(Q.low ? 512 : 1024, true)), roughness: 1 }), 'oculus', { code: 'totalEmissiveRadiance=diffuseColor.rgb*2.1+.05; diffuseColor.rgb=vec3(0.);', mirror: 0 }));
  opening.position.set(0, 14.95, MZ);
  opening.frustumCulled = false;
  g.add(opening);

  // ---------- floor ----------
  const pg = new THREE.CircleGeometry(R + .1, 72).rotateX(-Math.PI / 2).translate(0, 0, MZ);
  const flower = tex(drawRosette(Q.low ? 1024 : 1536), { exact: 16 });
  add(pg, backToYard(new THREE.MeshStandardMaterial({ color: 0xb9b4ae, roughness: .16 }), 'hallFloor', {
    code: `vec2 c=vH.xz-vec2(0.,-11.2); float r=length(c), a=atan(c.x,c.y); ${marble}
      vec2 b=r>4.6 ? vec2(a*3.8197,(r-4.6)/1.65) : c/1.2; vec2 f=fract(b), fw=fwidth(b); fw=min(fw,vec2(.2)); float t=h12(floor(b)+2.); vec2 e=smoothstep(vec2(0.),vec2(.012)+fw,min(f,1.-f)); diffuseColor.rgb*=(.85+.25*t)*mix(.6,1.,e.x*e.y); slR+=.1*t;
      if(r<4.35){ vec4 m=texture2D(uFlower,c*vec2(1.,-1.)/8.7+.5); diffuseColor.rgb=mix(diffuseColor.rgb,m.rgb*(.8+.3*m1),m.a); }
      float hs=smoothstep(4.32,4.38,r)*smoothstep(4.62,4.56,r); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.07,.34),hs*.8);
      zShadow=mix(1.,.30,smoothstep(1.55,1.40,r)*uTable)*mix(1.,.5,smoothstep(2.4,1.45,r)*uTable)*mix(1.,.6,smoothstep(10.2,11.2,r)); zHot=vec3(1.,.62,.30)*.9*smoothstep(8.2,11.,r);`,
    head: 'uniform sampler2D uFlower;', uniforms: { uFlower: { value: flower } },
  }));
  // threshold: from the door to the floor
  const os = new THREE.PlaneGeometry(2.3, 1.6).rotateX(-Math.PI / 2).translate(0, .004, -.3);
  add(os, plainMarble);

  // ---------- table: rises from the middle of the rosette ----------
  const table = new THREE.Group(), sp = [[0, 0], [TABLE_R - .03, 0], [TABLE_R, -.03], [TABLE_R, -.10], [TABLE_R - .05, -.14], [.62, -.2], [.44, -.34], [.40, -.6], [.5, -.86], [.8, -.96], [.84, -1.04], [.84, -1.3]];
  const sg = new THREE.LatheGeometry(sp.map((p) => new THREE.Vector2(...p)).reverse(), 72);
  const tableTop = new THREE.Mesh(sg, stone('table', `float sr=length(vP.xz); if(sr<1.36&&vP.y>-.01){ vec4 m=texture2D(uFlower,vP.xz*vec2(1.,-1.)/8.7+.5); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(.35+.65*m.rgb),mix(1.,.38,uTable)); }
    zShadow=mix(1.,.42,smoothstep(1.0,.35,sr)*step(-.01,vP.y)*uTable)*mix(.6,1.,smoothstep(-.3,-.02,vP.y));
    zHot=vec3(1.,.70,.40)*(.55+.5*smoothstep(-.02,.0,vP.y));`, { roughness: .4, color: 0xd2bfa2 }, { head: 'uniform sampler2D uFlower;', uniforms: { uFlower: { value: flower } } }));
  tableTop.frustumCulled = false;
  table.add(tableTop);
  table.position.set(0, 0, MZ);
  g.add(table);

  // ---------- the portal at the back and the lit aisle ----------
  const tw = 2 * R * Math.sin(AB) / 2 + .15, TZ = MZ - R * Math.cos(AB) - .02, fr = (w, ys, rise, W, H) => {
    const sh = new THREE.Shape([[-W, 0], [W, 0], [W, H], [-W, H]].map((p) => new THREE.Vector2(...p)));
    sh.holes.push(new THREE.Path(archPoint(w, ys, rise, 0, 14).map((p) => new THREE.Vector2(...p)).reverse()));
    return new THREE.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: false }).translate(0, 0, -.5);
  };
  const kk = tex(drawDome(256, 768), { repeat: [1, 1] });
  add(fr(1.75, 2.5, 2.35, tw, HD + .1).translate(0, 0, TZ), backToYard(new THREE.MeshStandardMaterial({ map: kk, roughness: .45 }), 'narrow', { code: 'diffuseColor.rgb=texture2D(map,vec2(vP.x/2.1+.5,vP.y/6.4)).rgb; float d=rv(vP.xy,1.75,2.5,2.35); if(d>-.26) diffuseColor.rgb=mix(vec3(.80,.72,.58),vec3(.02,.06,.36),smoothstep(-.10,-.12,d)*smoothstep(-.21,-.19,d)); zHot=vec3(.8,.85,1.)*.5;' }));
  for (let i = 0; i < 3; i++) add(fr(1.45 - i * .16, 2.2 - i * .1, 2.05 - i * .15, 2.4, 6).translate(0, 0, TZ - 1.4 - i * 1.5), plain([1, .8, .58].map((x) => x * (1.1 + i * .9))));
  add(new THREE.PlaneGeometry(4, 7).rotateX(-Math.PI / 2).translate(0, .003, TZ - 3), plain([1.6, 1.312, .992], { roughness: .25 }));
  add(new THREE.PlaneGeometry(4, 5.6).translate(0, 2.8, TZ - 5.9), backToYard(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), 'netLight', { code: `float d=rv(vP.xy,.95,1.6,1.5);
    vec2 q=abs(fract(vP.xy*2.6)-.5);
    float p=smoothstep(.06,.02,min(abs(q.x-q.y),min(q.x,q.y)));
    totalEmissiveRadiance=mix(vec3(.55,.40,.26),mix(vec3(2.6,2.1,1.5),vec3(.9,.6,.32),p),step(0.,d));
    diffuseColor.rgb=vec3(0.);`, mirror: 0 }));

  // ---------- shaft of light and specks ----------
  const CUT = `uniform vec3 uCam; uniform float uInside; varying vec3 vH; ${ARCH_GL}
    void cut(){ if(uInside<.5){ vec3 d=vH-uCam; vec2 q=uCam.xy-d.xy*uCam.z/d.z; if(d.z>=0.||q.y<0.||rv(q,.918,1.836,1.156)<0.) discard; } }`;
  const VSH = 'uniform float uK,uS; uniform vec3 uThreshold; varying vec3 vH; varying vec2 vQ; varying vec3 vNN;';
  const ray = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...U },
    vertexShader: `${VSH} void main(){ vQ=uv; vNN=normal; vec4 w=modelMatrix*vec4(position,1.); vH=(w.xyz/uK-uThreshold)/uS; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${CUT} varying vec2 vQ; varying vec3 vNN; uniform float uClock; float h(float n){ return fract(sin(n*127.1)*43758.5); } float ns(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h(mod(i,34.)),h(mod(i+1.,34.)),f); }
      void main(){ cut(); vec3 V=normalize(uCam-vH); float k=pow(abs(dot(normalize(vNN),V)),1.4); float s=pow(ns(vQ.x*34.+sin(uClock*.35)*.4),2.2)*1.3+.12; float y=vQ.y; gl_FragColor=vec4(vec3(.62,.80,1.)*k*s*smoothstep(0.,.30,y)*(.35+.65*y)*.21*smoothstep(1.5,8.,length(uCam-vH)),1.); }` });
  for (const [a, b] of [[2.7, 4.9], [1.7, 3.0], [.8, 1.4]]) {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, 14.8, 72, 1, true).translate(0, 7.4, MZ), ray);
    o.frustumCulled = false;
    o.renderOrder = 5;
    g.add(o);
  }
  const r = mulberry32(5), zn = Q.amount(520), zp = new Float32Array(zn * 3), zf = new Float32Array(zn);
  for (let i = 0; i < zn; i++) {
    const a = r() * TAU, q = Math.sqrt(r()) * 7.5;
    zp.set([Math.cos(a) * q, r() * 11, MZ + Math.sin(a) * q], i * 3);
    zf[i] = r();
  }
  const zg = new THREE.BufferGeometry();
  zg.setAttribute('position', new THREE.BufferAttribute(zp, 3));
  zg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(zn * 2), 2));
  zg.setAttribute('f', new THREE.BufferAttribute(zf, 1));
  const gilt = new THREE.Points(zg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uPx: { value: 800 } },
    vertexShader: `uniform float uK,uS,uClock,uPx; uniform vec3 uThreshold; attribute float f; varying vec3 vH; varying float vA; 
      void main(){
        vec3 p=position; p.x+=sin(uClock*.3+f*40.)*.35; p.y+=sin(uClock*.22+f*70.)*.5;
        vec4 w=modelMatrix*vec4(p,1.); vH=(w.xyz/uK-uThreshold)/uS; vec4 m=viewMatrix*w; gl_Position=projectionMatrix*m;
        float d=-m.z; gl_PointSize=clamp(uPx*.032*(.5+f)*uK*uS/d,1.,7.); vA=(.35+.65*sin(uClock*(1.+f)+f*50.))*smoothstep(.5,2.5,d/(uK*uS)); }`,
    fragmentShader: `${CUT} varying float vA; void main(){ cut(); float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.86,.62)*smoothstep(.5,.0,d)*max(vA,0.)*.55,1.); }` }));
  gilt.frustumCulled = false;
  g.add(gilt);
  // s: rise of the table
  g.update = (s, px) => {
    table.position.y = .003 + TABLE_H * s;
    U.uTable.value = s;
    table.visible = s > .001;
    gilt.material.uniforms.uPx.value = px;
  };
  g.shelves = tk;
  return g;
}
