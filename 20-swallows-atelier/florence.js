// Florence behind the window: the dome of Santa Maria del Fiore, the bell tower, roofs and far hills
import * as THREE from 'three';
import { pattern, swap, mulberry32, ease } from '../shared/utils.js';

const M = (r, name, code, x = {}) => {
  const m = new THREE.MeshLambertMaterial({ color: r, ...x });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vP; varying vec2 vQ; varying vec3 vNo;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vQ=uv; vNo=normal;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <common>',
      '#include <common>\nvarying vec3 vP; varying vec2 vQ; varying vec3 vNo; float hh(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>\n{ ${code} }`);
  };
  m.customProgramCacheKey = () => 'fl20' + name;
  return m;
};

function dome() {
  const g = new THREE.Group(),
    roof = M(0xb4502c, 'roof', 'float k=floor(vP.y*16.); diffuseColor.rgb*=.80+.28*hh(vec2(k,floor((vP.x+vP.z)*9.)))-.10*step(.8,fract(vP.y*16.));'),
    white = M(0xe9e0cf, 'white', 'diffuseColor.rgb*=.9+.12*hh(floor(vP.xy*9.));');
  const R = 2.05, pr = (h) => {
    const c = 1.0, r = 1.62;
    return Math.max(.27, (Math.sqrt(Math.max(0, r * r - Math.pow(h * 1.05, 2))) - (r - c)) * R);
  }, H = 1.46;   // tall pointed arch
  const pt = [], n = 22;
  for (let i = 0; i <= n; i++) {
    const h = i / n * H;
    pt.push(new THREE.Vector2(pr(h), h * R * .87));
  }
  const d = new THREE.Mesh(new THREE.LatheGeometry(pt, 8, Math.PI / 8), roof);
  d.geometry = d.geometry.toNonIndexed();
  d.geometry.computeVertexNormals();
  g.add(d);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + i * Math.PI / 4,
      c = new THREE.CatmullRomCurve3(pt.map((p) => new THREE.Vector3(Math.sin(a) * p.x * 1.005, p.y, Math.cos(a) * p.x * 1.005)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 22, .075, 5), white));
  }
  // the lantern is more than half as high as the dome, so it is stretched in a group of its own
  const lantern = new THREE.Group();
  lantern.position.y = pt[n].y;
  lantern.scale.set(1.12, 1.24, 1.12);
  g.add(lantern);
  const top = 0, cyl = (r1, r2, h, y, m, s = 8, parent = g) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, s), m);
    o.position.y = y;
    parent.add(o);
    return o;
  };
  cyl(.42, .46, .10, top + .02, white, 8, lantern);
  cyl(.25, .27, .62, top + .36,
    M(0xe9e0cf, 'lantern', 'float a=atan(vP.x,vP.z)*1.2732; diffuseColor.rgb*=mix(.28,1.,smoothstep(.20,.26,abs(fract(a)-.5)));'), 8, lantern);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, o = new THREE.Mesh(new THREE.BoxGeometry(.05, .5, .17), white);
    o.position.set(Math.sin(a) * .33, top + .3, Math.cos(a) * .33);
    o.rotation.y = a;
    lantern.add(o);
  }
  cyl(.31, .30, .07, top + .70, white, 8, lantern);
  cyl(.02, .27, .52, top + .98, white, 8, lantern);
  const s = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 8), new THREE.MeshLambertMaterial({ color: 0xffc95a, emissive: 0x6a4410 }));
  s.position.y = top + 1.3;
  lantern.add(s);
  // drum: round windows, green and white marble
  const drum = M(0xd9c9ae, 'drum',
    `float a=fract(atan(vP.x,vP.z)/.785398+.5)-.5; float d=length(vec2(a*1.5,(vP.y)*1.)); float o=smoothstep(.27,.25,d); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.90,.83),smoothstep(.36,.34,d)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.08,.08),o); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.38,.32),step(.46,abs(a))*.6+step(.42,abs(vP.y))*.6);`);
  cyl(2.14, 2.14, 1.0, -.5, drum);
  cyl(2.26, 2.2, .14, .03, white);
  cyl(2.3, 2.3, .10, -1.05, white);
  cyl(2.35, 2.45, 1.6, -1.9, drum);
  for (const [a, r] of [[.0, 1.02], [1.57, 1.02], [-1.57, 1.02]]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), roof);
    o.scale.y = .86;   // apses under the drum, much lower than it
    o.position.set(Math.sin(a) * 2.35, -2.15, Math.cos(a) * 2.35);
    g.add(o);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2, 10), drum);
    p.position.set(o.position.x, -3.1, o.position.z);
    g.add(p);
  }
  return g;
}
function tower() {   // Giotto's bell tower
  const m = M(0xe2d3bb, 'tower',
    `float y=vP.y+3.4; float x=(abs(vNo.x)>.5?vP.z:vP.x); vec3 c=mix(vec3(.88,.82,.72),vec3(.80,.56,.46),step(.40,abs(x))); c=mix(c,vec3(.36,.45,.38),step(.93,fract(y*.72))); float t=smoothstep(2.7,2.8,y); vec2 q=vec2(abs(x)-(y>5.556?0.:.18),fract(y*.72)-.5); float d=y>5.556?step(abs(x),.24)*step(abs(q.y),.36):step(abs(q.x),.085)*step(abs(q.y),.30); c=mix(c,vec3(.10,.09,.09),d*t); diffuseColor.rgb=c;`),
    g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.15, 6.8, 1.15), m);
  g.add(b);
  const k = new THREE.Mesh(new THREE.BoxGeometry(1.42, .22, 1.42), M(0xd9cbb4, 'white2', ''));
  k.position.y = 3.5;
  g.add(k);
  return g;
}
export function buildFlorence(Q) {
  const g = new THREE.Group(), r = mulberry32(66);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(130, 60), new THREE.ShaderMaterial({
    depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ float y=smoothstep(.40,.74,v.y); vec3 c=mix(vec3(1.0,.80,.55),vec3(.40,.55,.82),y); vec2 p=v*vec2(26.,22.); float b=n(p)*.5+n(p*2.1)*.25+n(p*4.3)*.125; c=mix(c,vec3(1.05,.92,.76),smoothstep(.42,.72,b)*.7); gl_FragColor=vec4(c*1.05,1.); }` }));
  sky.position.set(-10, 8, -62);
  g.add(sky);
  const d = dome();
  d.position.set(-9.6, 4.15, -42);
  d.rotation.y = .12;
  d.scale.setScalar(1.12);
  g.add(d);
  const m = tower();
  m.position.set(-14.4, 3.1, -41);
  m.rotation.y = .2;
  g.add(m);
  // roof of the nave
  const nef = new THREE.Mesh(new THREE.CylinderGeometry(.01, 2.2, 1.0, 4, 1), M(0xa9552f, 'nef', 'diffuseColor.rgb*=.85+.2*hh(floor(vP.xz*8.));'));
  nef.scale.set(2.2, 1, .9);
  nef.rotation.y = Math.PI / 4;
  nef.position.set(-13.6, 1.9, -44);
  g.add(nef);
  // houses: walls and a sloping roof
  const houseCount = 210,
    dv = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
      M(0xffffff, 'houseWalls',
        'vec2 q=vec2((abs(vNo.x)>.5?vP.z:vP.x)*4.,vP.y*4.); vec2 f=abs(fract(q)-.5); diffuseColor.rgb*=mix(1.,.42,step(f.x,.17)*step(f.y,.27)*step(abs(vNo.y),.5));'),
      houseCount),
    roofGeo = new THREE.CylinderGeometry(.001, .7072, 1, 4, 1);
  roofGeo.rotateY(Math.PI / 4);
  const tm = new THREE.InstancedMesh(roofGeo, M(0xffffff, 'houseTops', 'diffuseColor.rgb*=.8+.3*hh(floor(vP.xz*22.));'), houseCount), A = new THREE.Matrix4(),
    c = new THREE.Color();
  for (let i = 0; i < houseCount; i++) {
    const q = i / houseCount, z = -56 + q * 24, x = -24 + r() * 30, w = 1.2 + r() * 1.6, h = 1.2 + r() * 1.9, y = -1.6 + (1 - q) * 2.6 + r() * .5,
      dp = 1.2 + r();
    A.makeScale(w, h, dp).setPosition(x, y, z);
    dv.setMatrixAt(i, A);
    dv.setColorAt(i, c.setHSL(.075 + r() * .035, .35 + r() * .2, .56 + r() * .16));
    A.makeScale(w * 1.12, .42 + r() * .2, dp * 1.12).setPosition(x, y + h / 2 + .2, z);
    tm.setMatrixAt(i, A);
    tm.setColorAt(i, c.setHSL(.035 + r() * .02, .5, .36 + r() * .12));
  }
  g.add(dv, tm);
  const hills = new THREE.Mesh(new THREE.PlaneGeometry(90, 9, 60, 1), new THREE.MeshBasicMaterial({ color: 0x9aa79a }));
  const tp = hills.geometry.attributes.position;
  for (let i = 0; i <= 60; i++) tp.setY(i, 3 + 1.3 * Math.sin(i * .33) + .7 * Math.sin(i * .81 + 1));
  hills.position.set(-12, 1.2, -58);
  g.add(hills);
  // layers of haze
  for (const [z, k] of [[-50, .26], [-38, .05], [-31, .06]]) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(90, 24),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { k: { value: k } },
        vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'varying vec2 v; uniform float k; void main(){ gl_FragColor=vec4(1.05,.86,.62,k*smoothstep(1.,.35,v.y)); }'
      }));
    t.position.set(-10, 5, z);
    g.add(t);
  }
  g.traverse((o) => {
    o.castShadow = o.receiveShadow = false;
    if (o.isMesh) o.frustumCulled = false;
  });
  return g;
}
