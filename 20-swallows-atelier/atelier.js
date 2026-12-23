// The atelier room: wooden wall, arched window, shelves, tables, easel, columns of light
import * as THREE from 'three';
import { wood, gold, pattern, mulberry32, ease } from '../shared/utils.js';
import { clothMat } from './cloth-material.js';
import { buildSculpture, buildScissors, buildCushion, buildChandelier } from './props.js';

export const GROUND = -3.66, TABLE = -.30, SIDE_TABLE = -.30, DZ = -7;   // floor, left table, right table, wall with the window
const cube = (w, h, d, m, x, y, z, f = .03) => {
  const s = new THREE.Shape(), a = w / 2 - f, b = h / 2 - f;
  s.moveTo(-a, -b);
  s.lineTo(a, -b);
  s.lineTo(a, b);
  s.lineTo(-a, b);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - f * 2, bevelThickness: f, bevelSize: f, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -(d - f * 2) / 2);
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const soft = (a, n = 7) => new THREE.CatmullRomCurve3(a.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(a.length * n).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
export const lathe = (a, m, n = 28) => {
  const o = new THREE.Mesh(new THREE.LatheGeometry(soft(a), n), m);
  o.castShadow = o.receiveShadow = true;
  return o;
};

function wall(g, darkWood) {
  const X = -3.35, W = 1.62, P = -.05, S = 3.75,
    sh = new THREE.Shape([[-14, GROUND], [12, GROUND], [12, 10], [-14, 10]].map((p) => new THREE.Vector2(...p))), t = new THREE.Path();
  t.moveTo(X - W, P);
  t.lineTo(X + W, P);
  t.lineTo(X + W, S);
  t.absarc(X, S, W, 0, Math.PI, false);
  t.lineTo(X - W, P);
  sh.holes.push(t);
  const d = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: false, curveSegments: 40 }), darkWood);
  d.position.z = DZ - .5;
  d.receiveShadow = true;
  g.add(d);
  // window frame: a stepped arch
  const rom = wood(0x4a2a17, 'y', { density: .8, r: .38, lacquer: .6 }), rv = (r, q, z, c) => {
    const s = new THREE.Shape(), i = new THREE.Path();
    s.moveTo(-r, P - .1);
    s.lineTo(-r, S);
    s.absarc(0, S, r, Math.PI, 0, true);
    s.lineTo(r, P - .1);
    const k = r - q;
    i.moveTo(-k, P + .08);
    i.lineTo(k, P + .08);
    i.lineTo(k, S);
    i.absarc(0, S, k, 0, Math.PI, false);
    s.holes.push(i);
    const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: c, bevelThickness: .03, bevelSize: .03, bevelSegments: 2, curveSegments: 40 }), rom);
    o.position.set(X, 0, z);
    o.receiveShadow = true;
    g.add(o);
  };
  rv(W + .26, .24, DZ, .16);
  rv(W + .10, .14, DZ + .10, .13);
  rv(W + .02, .10, DZ - .35, .2);
  const tm = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: .5, metalness: .3 }), tk = (pts, r = .038) => {
    const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(X + p[0], p[1], DZ - .25))), 30, r, 6),
      tm);
    g.add(o);
  };
  tk([[0, P], [0, S + W * .5], [0, S + W]], .055);
  for (const y of [1.25, 2.4, 3.5]) tk([[-W, y], [0, y], [W, y]], .03);
  for (const s of [1, -1]) {
    tk([[s * W * .5, P], [s * W * .5, 2], [s * W * .5, 3.5]], .026);
    const a = [];
    for (let i = 0; i <= 14; i++) {
      const q = i / 14 * Math.PI;
      a.push([s * W * .5 + W * .5 * Math.cos(q), 3.5 + Math.sin(q) * W * .5]);
    }
    tk(a, .03);
  }
  {
    const a = [];
    for (let i = 0; i <= 24; i++) {
      const q = i / 24 * Math.PI * 2;
      a.push([W * .24 * Math.cos(q), S + W * .70 + W * .24 * Math.sin(q)]);
    }
    tk(a, .03);
  }
  g.add(cube(W * 2 + .75, .14, .55, rom, X, P - .12, DZ + .22));
  // columns and panels
  const panelWood = wood(0x3d2314, 'y', { density: .6, r: .45, lacquer: .45 });
  for (const x of [-6.6, -5.45, -1.25, .85, 2.9, 5.0, 7.1]) {
    g.add(cube(.46, 13, .30, panelWood, x, 2.6, DZ + .15));
    g.add(cube(.22, 12.6, .10, panelWood, x, 2.6, DZ + .33));
    g.add(cube(.62, .22, .42, panelWood, x, 4.35, DZ + .2));
    g.add(cube(.62, .7, .42, panelWood, x, GROUND + .35, DZ + .2));
  }
  g.add(cube(26, .20, .42, panelWood, 0, -.32, DZ + .2), cube(26, .34, .5, panelWood, 0, 5.95, DZ + .22), cube(26, .5, .3, panelWood, 0, GROUND + .25, DZ + .16));
  for (const [x, w] of [[-.2, 1.5], [1.88, 1.4], [3.95, 1.4], [6.05, 1.4]]) for (const [y, h] of [[2.15, 3.5], [-1.75, 2.2]]) {
    g.add(cube(w, h, .10, panelWood, x, y, DZ + .05, .04));
    g.add(cube(w - .34, h - .34, .10, darkWood, x, y, DZ + .10, .045));
  }
  return X;
}
// side walls: the room looks closed when the suit is turned
function sideWall(g, darkWood) {
  const panelWood = wood(0x3d2314, 'y', { density: .6, r: .45, lacquer: .45 });
  for (const s of [1, -1]) {
    const X = s * 9.5, inside = X - s * .16;
    g.add(cube(.2, 13, 15, darkWood, X, 2.6, -.5));
    for (const y of [-.32, 5.95, GROUND + .25]) g.add(cube(.42, .3, 15, panelWood, inside, y, -.5));
    for (const z of [-5.6, -3.2, -.8, 1.6, 4.0]) {
      g.add(cube(.30, 13, .46, panelWood, inside, 2.6, z), cube(.42, .22, .62, panelWood, inside, 4.35, z));
      for (const [y, h] of [[2.15, 3.5], [-1.75, 2.2]]) {
        g.add(cube(.10, h, 1.5, panelWood, X - s * .12, y, z - 1.2), cube(.10, h - .34, 1.16, darkWood, X - s * .17, y, z - 1.2));
      }
    }
  }
}
function buildRoll(m, l, r, innermost) {   // rolled cloth with a spiral end
  const g = new THREE.Group(), n = 90, c = new THREE.Shape();
  c.absarc(0, 0, r, 0, Math.PI * 2);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 36, 1, false), m), U = t.geometry.attributes.uv;
  for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * r * 6.28, U.getY(i) * l);
  t.rotation.z = Math.PI / 2;
  t.castShadow = t.receiveShadow = true;
  g.add(t);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 9, q = r * (1.0 - .72 * i / n);
    pts.push(new THREE.Vector3(0, Math.cos(a) * q, Math.sin(a) * q));
  }
  for (const s of [1, -1]) {
    const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, .012, 4), m);
    o.position.x = s * l / 2;
    g.add(o);
  }
  if (innermost) {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r * .2, r * .2, l + .08, 14), innermost);
    o.rotation.z = Math.PI / 2;
    g.add(o);
  }
  return g;
}
function picture() {   // drawing of the suit on the easel
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const x = c.getContext('2d'), r = mulberry32(8);
  x.fillStyle = '#e6d6b4';
  x.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = `rgba(120,80,30,${r() * .06})`;
    x.fillRect(r() * 512, r() * 640, 2 + r() * 5, 1 + r() * 3);
  }
  x.strokeStyle = '#4b3a2a';
  x.lineCap = 'round';
  const L = (p, w = 2.4) => {
    for (let k = 0; k < 2; k++) {
      x.lineWidth = w * (k ? .5 : 1);
      x.beginPath();
      p.forEach((a, i) => {
        const q = [a[0] + (r() - .5) * 3, a[1] + (r() - .5) * 3];
        i ? x.lineTo(...q) : x.moveTo(...q);
      });
      x.stroke();
    }
  };
  for (const s of [1, -1]) {
    const X = (v) => 256 + s * v;
    L([[X(34), 96], [X(110), 128], [X(134), 200], [X(152), 380], [X(146), 470], [X(112), 474], [X(104), 330], [X(94), 240]], 3);
    L([[X(94), 240], [X(82), 330], [X(98), 500], [X(52), 520], [X(2), 420]], 3);
    L([[X(30), 98], [X(2), 290], [X(66), 190], [X(84), 150], [X(56), 148], [X(44), 118]], 2.6);
    L([[X(34), 372], [X(82), 368], [X(84), 396], [X(36), 402], [X(34), 372]]);
    L([[X(60), 230], [X(54), 360]], 1.2);
  }
  x.lineWidth = 1;
  x.setLineDash([6, 6]);
  for (const y of [96, 240, 330, 500]) {
    x.beginPath();
    x.moveTo(60, y);
    x.lineTo(452, y);
    x.stroke();
  }
  x.setLineDash([]);
  for (const y of [312, 352]) {
    x.beginPath();
    x.arc(258, y, 5, 0, 7);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export function tableFoot(g, x0, x1, z0, z1, y, m) {
  for (const x of [x0, x1]) for (const z of [z0, z1]) {
    const o = lathe([
      [.13, 0], [.13, .35], [.09, .42], [.13, .52], [.15, 1.2], [.10, 2.2], [.075, 2.6], [.11, 2.75], [.08, 3.0], [.06, y - GROUND - .16]
    ].map(([r, h]) => [r, h]),
      m, 20);
    o.scale.y = -1;
    o.position.set(x, y - .16, z);
    o.material = m;
    g.add(o);
  }
}

export function buildAtelier(Q) {
  const g = new THREE.Group(), darkWood = wood(0x33200f, 'y', { density: .5, r: .5, lacquer: .35 }),
    brownWood = wood(0x6b3a1b, 'x', { density: .7, r: .34, lacquer: .8 }), footM = wood(0x4e2a14, 'y', { density: .9, r: .36, lacquer: .7 }),
    brass = gold(0xc48a38, .28);
  wall(g, darkWood);
  // floor: wide boards
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 24), pattern(new THREE.MeshPhysicalMaterial({
    color: 0x5b341b, roughness: .42, clearcoat: .5, clearcoatRoughness: .3
  }), 'floor20', `
    vec2 q=vec2(vP.x*1.35,vP.y); float n=floor(q.x), y=q.y+h12(vec2(n,3.))*7.; float b=floor(y/3.2); float t=h12(vec2(n,b)); vec2 w=grain(vec3(vP.x+t*9.,vP.y*.8+t*17.,t*5.)); diffuseColor.rgb*=(.55+.55*t)*mix(.6,1.2,w.x*.4+w.y*.6);
    float e=min(abs(fract(q.x)-.5),.5), c=smoothstep(.482,.497,e)+smoothstep(.012,.0,abs(fract(y/3.2)-.5)*3.2-1.588); diffuseColor.rgb*=1.-.7*min(1.,c); slH=w.y*.004-c*.02; slR=1.2-.4*w.y;`));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, GROUND, 2);
  floor.receiveShadow = true;
  g.add(floor);
  // left shelf: stacks of cloth
  const colors = [0x1d2846, 0x232a3a, 0x59402a, 0x6d2f22, 0x24382f, 0x8a7452, 0x2c3350],
    cloths = colors.map((r) => pattern(new THREE.MeshPhysicalMaterial({
      color: r, roughness: .86, sheen: .8, sheenRoughness: .5, sheenColor: new THREE.Color(r).lerp(new THREE.Color(0xffffff), .35)
    }),
      'roll20', 'float a=n3(vec3(vQ*60.,1.)); diffuseColor.rgb*=.8+.35*a; slH=a*.004; diffuseColor.rgb*=.86+.2*fb3(vP*4.);')),
    R = mulberry32(5), tk = new THREE.Group();
  for (const x of [-1.5, 1.3]) for (const z of [-.45, .45]) tk.add(cube(.13, 7.0, .13, footM, x, -.15, z));
  [-2.4, -1.15, .05, 1.2, 2.3, 3.3].forEach((y, j) => {
    tk.add(cube(3.0, .09, 1.1, brownWood, -.1, y, 0));
    if (j < 5) {
      let x = 0;
      for (let i = 0; i < 3; i++) {
        const r = .17 + R() * .07;
        const t = buildRoll(cloths[Math.floor(R() * 7)], 2.45 + R() * .3, r, i === 1 ? brass : null);
        t.position.set(-.1 + R() * .12, y + .05 + r, -.32 + i * .34);
        t.rotation.x = R() * 6;
        tk.add(t);
        if (i < 2 && R() > .25) {
          const r2 = .16 + R() * .05, u = buildRoll(cloths[Math.floor(R() * 7)], 2.3 + R() * .3, r2, null);
          u.position.set(-.08, y + .05 + .36 + r2 * .75, -.16 + i * .33);
          tk.add(u);
        }
      }
    }
  });
  tk.position.set(-5.25, .1, -3.3);
  tk.rotation.y = .28;
  g.add(tk);
  // left table: a bolt of cloth, scissors
  const st = new THREE.Group();
  st.add(cube(4.6, .17, 1.9, brownWood, -4.05, TABLE - .085, 1.05, .04), cube(4.3, .5, .1, footM, -4.05, TABLE - .42, 1.85),
    cube(.1, .5, 1.5, footM, -1.95, TABLE - .42, 1.05));
  for (const x of [-4.55, -3.5, -2.45]) {
    const q = lathe([[0, 0], [.05, .005], [.055, .03], [.03, .05], [.02, .09], [0, .09]], brass, 14);
    q.rotation.x = Math.PI / 2;
    q.scale.setScalar(1);
    q.position.set(x, TABLE - .44, 1.90);
    st.add(q);
  }
  tableFoot(st, -6.1, -1.98, .3, 1.8, TABLE, footM);
  const qa = buildScissors(brass);
  qa.position.set(-2.28, TABLE + .025, 1.42);
  qa.rotation.y = 2.5;
  qa.scale.setScalar(.82);
  st.add(qa);
  const kn = cube(.9, .10, .62, cloths[3], -5.0, TABLE + .05, 1.35, .02);
  st.add(kn);
  g.add(st);
  // right table: pincushion, tray of buttons
  const os = new THREE.Group();
  os.add(cube(2.3, .16, 1.5, brownWood, 3.0, SIDE_TABLE - .08, 1.05, .04), cube(2.1, .42, .1, footM, 3.0, SIDE_TABLE - .38, 1.68),
    cube(.1, .42, 1.2, footM, 2.0, SIDE_TABLE - .38, 1.05));
  tableFoot(os, 2.0, 4.0, .45, 1.65, SIDE_TABLE, footM);
  const yo = buildCushion(brass);
  yo.position.set(3.0, SIDE_TABLE, .95);
  os.add(yo);
  const lg = lathe([[0, .02], [.24, .02], [.30, .05], [.33, .10], [.345, .105], [.33, .06], [.28, .0], [0, 0]], brass, 40);
  lg.position.set(2.42, SIDE_TABLE, .72);
  os.add(lg);
  g.add(os);
  // right shelf and bust
  const jv = new THREE.Group();
  jv.add(cube(3.4, .14, 1.2, brownWood, 0, 0, 0, .04), cube(3.1, 3.3, 1.0, footM, 0, -1.75, 0, .05));
  for (const x of [-.76, .76]) for (const y of [-.75, -2.2]) {
    jv.add(cube(1.3, 1.2, .06, brownWood, x, y, .52, .04));
    const q = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 10), brass);
    q.position.set(x * .25, y, .58);
    jv.add(q);
  }
  const by = buildSculpture(Q);
  by.position.set(.25, .07, 0);
  by.rotation.y = -.55;
  by.scale.setScalar(1.32);
  jv.add(by);
  const books = [cloths[3], cloths[5], cloths[2]];
  books.forEach((m, i) => jv.add(cube(.72 - i * .05, .12, .5, m, -1.15, .14 + i * .125, .1, .015)));
  const dv = lathe([[0, 0], [.13, 0], [.14, .03], [.05, .07], [.04, .2], [.12, .28], [.13, .42], [.07, .50], [.075, .55], [0, .56]], brass, 24);
  dv.position.set(-1.15, .51, .1);
  jv.add(dv);
  jv.position.set(3.35, .22, -4.3);
  g.add(jv);
  // easel
  const mb = new THREE.Group(), pr = wood(0x7a4a25, 'y', { density: 1, r: .45, lacquer: .4 }),
    qg = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.56), new THREE.MeshStandardMaterial({ map: picture(), roughness: .9 }));
  mb.add(cube(1.34, 1.66, .05, pr, 0, 0, 0, .01));
  qg.position.z = .03;
  mb.add(qg);
  qg.receiveShadow = true;
  for (const [x, s] of [[-.5, .10], [.5, -.10]]) {
    const o = cube(.08, 4.9, .07, pr, x, -1.35, -.06, .01);
    o.rotation.z = s;
    mb.add(o);
  }
  const og = cube(.08, 4.6, .07, pr, 0, -1.35, -.8, .01);
  og.rotation.x = .30;
  mb.add(og, cube(1.5, .08, .2, pr, 0, -.87, .06, .01), cube(.09, .5, .08, pr, 0, 1.0, -.03, .01));
  mb.position.set(2.62, .30, -2.35);
  mb.rotation.set(-.13, -.32, 0, 'YXZ');
  g.add(mb);
  const qd = buildChandelier(brass);
  qd.position.set(2.7, 4.55, -3.4);
  g.add(qd);
  sideWall(g, darkWood);
  // ceiling
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), darkWood);
  sh.rotation.x = Math.PI / 2;
  sh.position.set(0, 9.6, 2);
  g.add(sh);
  for (const x of [-6.6, -1.42, 2.9, 7.1]) g.add(cube(.5, .5, 14, darkWood, x, 9.2, 0));
  return g;
}
// columns of light from the window, and dust
export function buildRay(Q) {
  const g = new THREE.Group(), u = { uT: { value: 0 }, uK: { value: 1 } }, m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v=uv; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 v; varying vec3 w; uniform float uT,uK; void main(){ float a=smoothstep(0.,.28,v.x)*smoothstep(1.,.72,v.x)*smoothstep(1.,.86,v.y)*smoothstep(.0,.75,v.y); a*=.62+.38*sin(v.x*17.+sin(uT+v.y*2.)*.6)*sin(v.x*7.3+1.); gl_FragColor=vec4(vec3(1.,.66,.30)*a*.105*uK,1.); }'
  });
  for (const [x, w, z] of [[-3.9, .9, -6.6], [-3.1, .8, -6.4], [-2.4, .7, -6.2], [-3.4, 1.3, -6.0]]) {
    const o = new THREE.Mesh(new THREE.BufferGeometry(), m), a = [x - w / 2, 4.6, z], b = [x + w / 2, 4.6, z], d = [6.6, -8.4, 7.2];
    o.geometry.setAttribute('position',
      new THREE.Float32BufferAttribute([...a, ...b, a[0] + d[0] - .5, a[1] + d[1], a[2] + d[2], b[0] + d[0] + .5, b[1] + d[1], b[2] + d[2]], 3));
    o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    o.geometry.setIndex([0, 2, 1, 1, 2, 3]);
    o.renderOrder = 6;
    o.frustumCulled = false;
    g.add(o);
  }
  const N = Q.amount(420), r = mulberry32(3), p = new Float32Array(N * 3), s = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    p.set([-6 + r() * 12, -2.5 + r() * 7.5, -5.5 + r() * 9.5], i * 3);
    s[i] = r();
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(p, 3));
  pg.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const pu = { uT: u.uT, uPx: { value: 1 } };
  const ch = new THREE.Points(pg,
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: pu,
      vertexShader: 'attribute float aS; uniform float uT,uPx; varying float k; void main(){ vec3 p=position; float a=aS*40.; p+=vec3(sin(uT+a),sin(uT*1.+a*1.7),cos(uT+a*2.3))*.28; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(uPx*(.010+.016*aS)/-m.z,1.,9.); k=(.35+.65*sin(uT*3.+a*5.)*sin(uT*3.+a*5.))*(.4+.6*aS)*smoothstep(1.2,3.,-m.z); }',
      fragmentShader: 'varying float k; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.74,.42)*k*smoothstep(.5,.0,d)*.55,1.); }'
    }));
  ch.frustumCulled = false;
  g.add(ch);
  g.update = (s) => {
    u.uT.value = s.clock / 38 * Math.PI * 2 * 4;
    pu.uPx.value = s.px;
  };
  return g;
}
