// The racing car: paint/carbon/glass zones on the body, wings, wheels, lights
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { swap, NOISE } from '../shared/utils.js';
import { carBodyGeo, topOf, WHEEL_R, AXLE, HALF_TRACK } from './car-body.js';

const V2 = THREE.Vector2, S = (q) => new THREE.Shape(q.map((p) => new V2(...p)));
// carbon weave: laid along the plane nearest to the surface, turns into its average far away
const WEAVE = `
float weave(vec3 p, vec3 n, float k, out float h){
  vec3 a=abs(n); vec2 u=(a.y>a.x&&a.y>a.z?p.xz:a.z>a.x?p.xy:p.zy)*k; float w=length(fwidth(u));
  vec2 c=floor(u), f=fract(u); float t=mod(c.x+c.y*1.0,4.); float over=step(t,1.5);
  float x=over>.5?f.x:f.y, y=over>.5?f.y:f.x; h=sin(y*3.14159)*.7+.3; float q=mix(.35,1.,over)*mix(.75,1.,h);
  float s=smoothstep(.35,1.1,w); h=mix(h,.75,s); return mix(q,.62,s); }`;
const PATCH = (mat, itemName, code, u, vs = '') => {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vNo; attribute float aInside; varying float vInside;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>\nvP=position; vNo=normal; vInside=aInside; ${vs}`);
    let f = sh.fragmentShader;
    f = swap(f, '#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vNo; varying float vInside; uniform vec3 uColor; uniform float uLights,uTail,uHeat;\n${NOISE}\n${WEAVE}
      float segment(vec2 p, vec2 a, vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>\nfloat slR=1., slM=0., slC=1.; vec3 slE=vec3(0.);\n{ ${code} }`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(slR,.03,1.);');
    f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=slM;');
    f = swap(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=slE;');
    f = swap(f, '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=slC;');
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => itemName; return mat;
};
const BODY = `
  vec3 p=vP, n=normalize(vNo); float az=abs(p.z), h; float t=weave(p,n,62.,h);
  vec3 carbon=vec3(.004,.0045,.005)+vec3(.026,.028,.032)*t; float kr=.50-.14*t;
  vec3 bo=uColor*(.88+.24*n3(p*420.)*(1.-smoothstep(.002,.01,length(fwidth(p)))));
  // paint zones
  float aa=length(fwidth(p.xy))+.0015, m=0.;
  float side=smoothstep(.55,.62,az);
  float door=smoothstep(-aa,aa,p.x+.98-(p.y-.3)*.9)*smoothstep(-aa,aa,.44+(p.y-.3)*.55-p.x)*smoothstep(-aa,aa,p.y-.255)*smoothstep(-aa,aa,.545+(p.x+.3)*.05-p.y)*side;
  float segment1=smoothstep(-aa,aa,.035-abs(p.y-.44-(p.x+.3)*.16))*smoothstep(-.35,.25,p.x); m=max(m,door*(1.-segment1));
  float turn=smoothstep(-aa,aa,.040-.010*(2.3-p.x)-abs(az-.075-(2.3-p.x)*.185))*smoothstep(1.02,1.06,p.x)*smoothstep(.3,.55,n.y)*(1.-smoothstep(.40,.44,az)); m=max(m,turn);
  float behind=smoothstep(-aa,aa,-1.86-(p.y-.6)*.7-p.x)*smoothstep(.45,.5,az)*smoothstep(-aa,aa,p.y-.50); m=max(m,behind);
  float topStripe=smoothstep(-aa,aa,.028-abs(az-.60-(p.x+.6)*-.05))*step(p.x,-.55)*step(-2.0,p.x)*smoothstep(.5,.8,n.y); m=max(m,topStripe);
  float front=smoothstep(-aa,aa,p.x-2.02+(p.y-.2)*.55)*smoothstep(.72,.74,az)*smoothstep(-aa,aa,.36-p.y); m=max(m,front);
  float roof=smoothstep(-aa,aa,.018-abs(az-.225-.03*p.x))*step(-1.2,p.x)*step(p.x,.18)*step(.9,p.y); m=max(m,roof);
  vec3 c=mix(carbon,bo,m); slR=mix(kr,.34,m); slM=mix(.0,.35,m);
  // glass: front and side, with pillars
  float sill=.725+.03*smoothstep(1.,-.6,p.x), glass=smoothstep(-aa,aa,p.y-sill)*smoothstep(-aa,aa,p.x+.62-(p.y-.75)*.5)*(1.-step(1.09,p.x));
  glass*=1.-smoothstep(-aa,aa,p.y-(.985+.05*smoothstep(.45,.2,az)))*step(p.x,.40); glass*=1.-smoothstep(-aa,aa,.21-p.x)*smoothstep(-aa,aa,p.y-.985);
  float over=segment(p.xy,vec2(.70,.70),vec2(.20,1.02)); glass*=mix(1.,smoothstep(.016,.016+aa,over),smoothstep(.27,.31,az));
  glass*=smoothstep(.010,.010+aa,abs(p.x+.13+(p.y-.8)*.25)+step(az,.3)); glass*=step(az,.52)*(1.-step(1.085,p.y));
  c=mix(c,vec3(.004,.005,.007),glass); slR=mix(slR,.05,glass); slM=mix(slM,0.,glass);
  // seams
  float ch=9.; ch=min(ch,abs(p.x-.56+(p.y-.4)*.12)+step(az,.55)); ch=min(ch,abs(p.x+.66-(p.y-.4)*.25)+step(az,.50)); ch=min(ch,abs(p.x-1.74-az*.10)+step(p.y,.2)+step(.98,az)); ch=min(ch,abs(p.x+.98)+step(p.y,.55)); ch=min(ch,abs(az-.515)+step(p.x,1.05)+step(1.72,p.x));
  float cl=1.-smoothstep(.0022,.0022+max(aa,.002),ch); c*=1.-.85*cl*(1.-glass); slR=mix(slR,.8,cl*(1.-glass));
  // air slots above the front fender
  float tq=step(1.18,p.x)*step(p.x,1.66)*step(.665,az)*step(az,.86)*smoothstep(.75,.85,n.y); float ty=abs(fract((p.x+az*.25)*12.)-.5); float tf=tq*smoothstep(.20-aa*12.,.20+aa*12.,ty); c=mix(c,vec3(.003),tf); slC*=1.-tf; slR=mix(slR,.9,tf);
  // headlights: a slanted line in a black socket
  float fd=segment(vec2(p.x,az),vec2(1.86,.915),vec2(2.235,.625)); float fu=step(.26,p.y)*step(1.75,p.x); float socket=(1.-smoothstep(.036,.036+aa,fd))*fu; c=mix(c,vec3(.004),socket); slR=mix(slR,.12,socket);
  float yo=(1.-smoothstep(.011,.011+aa,fd))*fu; slE+=vec3(.92,.97,1.)*yo*uLights; c=mix(c,vec3(.55),yo);
  // rear lights
  float oc=smoothstep(-.4,-.7,n.x)*step(p.x,-1.95)*smoothstep(-aa,aa,.013-abs(p.y-.662+.05*smoothstep(.55,.9,az)))*step(.16,az); slE+=vec3(1.,.03,.02)*oc*uTail; c=mix(c,vec3(.25,0.,0.),oc);
  // side air intake: a black slot slanted backward
  float qy=p.y-.415, qx=p.x-.44-qy*.9; float yk=smoothstep(-aa,aa,.070*smoothstep(-.20,.02,qx)-abs(qy))*smoothstep(-aa,aa,.13-qx)*smoothstep(-aa,aa,qx+.20)*step(.55,az); c=mix(c,vec3(.003),yk); slR=mix(slR,.95,yk); slC*=1.-yk; slM*=1.-yk;
  // inside the hollows
  float ic=smoothstep(.35,.65,vInside); { float ux=length(vec2(abs(p.x)-1.42,p.y-.345)); float socket=(1.-smoothstep(.392,.392+aa,ux))*step(.55,az); ic=max(ic*(step(.44,ux)+step(az,.55)>0.?1.:0.),socket); } c=mix(c,vec3(.006),ic); slR=mix(slR,.92,ic); slM*=1.-ic; slC*=1.-ic; slE*=1.-ic;
  float g2=ic*step(1.7,p.x)*step(az,.62); if(g2>.5){ vec2 q=abs(fract(p.zy*vec2(34.,34.)+vec2(0.,.5))-.5); c+=vec3(.05)*smoothstep(.36,.44,max(q.x,q.y)); }
  float hv=(1.-smoothstep(1.,1.+aa*20.,length(vec2(az/.075,(p.y-1.105)/.026))))*step(0.02,p.x)*step(p.x,.3); c=mix(c,vec3(.002),hv); slC*=1.-hv; slR=mix(slR,.95,hv);
  // the surface darkens toward the bottom (contact shadow)
  c*=mix(.45,1.,smoothstep(.08,.34,p.y)); diffuseColor.rgb=c;`;
const PLAIN = `vec3 n=normalize(vNo); float h, t=weave(vP,n,62.,h); diffuseColor.rgb=vec3(.004,.0045,.005)+vec3(.024,.026,.030)*t; slR=.44-.12*t;`;

const slab = (q, thick, bevel = .004) => { const g = new THREE.ExtrudeGeometry(S(q), { depth: thick - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -(thick / 2 - bevel)); return g; };
const vertical = (q, thick, z) => slab(q, thick).translate(0, 0, z);                                  // in the xy plane, thick along z
const flat = (q, thick, y) => slab(q, thick).rotateX(Math.PI / 2).translate(0, y, 0);            // in the xz plane
const box = (a, b, c, x, y, z) => new THREE.BoxGeometry(a, b, c).translate(x, y, z);
const two = (f) => [f(1), f(-1)];
const merge = (q) => { const g = mergeGeometries(q.map((x) => { const y = x.index ? x.toNonIndexed() : x; for (const n of Object.keys(y.attributes)) if (!['position', 'normal', 'uv'].includes(n)) y.deleteAttribute(n); return y; })); g.setAttribute('aInside', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };
// wing section: chord length c, thickness q, bent downward
const airfoil = (c, q, b) => { const u = [], l = [], N = 14; for (let i = 0; i <= N; i++) { const x = (1 - Math.cos(i / N * Math.PI)) / 2, y = 5 * q * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4), e = -b * Math.sin(Math.PI * x); u.push([-x * c, (e + y) * c]); if (i && i < N) l.unshift([-x * c, (e - y) * c]); } return [...u, ...l]; };
const span = (q, w) => { const g = new THREE.ExtrudeGeometry(S(q), { depth: w, bevelEnabled: false }); return g.translate(0, 0, -w / 2); };

function buildParts() {
  const carbon = [], accent = [], black = [];
  // front blade (splitter)
  const sp = (k) => { const q = [[1.55, 0], [1.55, 1.0 + k], [2.02, 1.0 + k], [2.24, .955 + k], [2.36 + k, .80], [2.41 + k, .5], [2.43 + k, .2], [2.435 + k, 0]]; return [...q, ...q.slice(1, -1).reverse().map(([x, z]) => [x, -z])]; };
  carbon.push(flat(sp(0), .022, .098)); accent.push(flat(sp(.010), .012, .083));
  black.push(box(.9, .19, 1.30, 1.72, .195, 0));
  two((s) => { accent.push(vertical([[2.05, .1], [2.35, .1], [2.24, .22], [2.10, .25]], .010, s * .36)); carbon.push(vertical([[1.86, .10], [2.24, .10], [2.10, .30], [1.90, .30]], .012, s * .985)); });
  // floor, side skirts, rear diffuser
  carbon.push(box(3.0, .02, 1.84, .1, .098, 0));
  two((s) => { carbon.push(flat([[.98, s * .90], [.98, s * .985], [-.98, s * 1.0], [-.98, s * .9]], .02, .10)); accent.push(box(1.9, .008, .012, 0, .10, s * .998)); carbon.push(vertical([[.98, .1], [.70, .21], [-.4, .15], [-.98, .1]], .010, s * .985)); });
  for (const z of [-.62, -.40, -.18, .18, .40, .62]) carbon.push(vertical([[-1.75, .10], [-2.36, .17], [-2.38, .32], [-1.75, .30]], .010, z));
  carbon.push(new THREE.BoxGeometry(.66, .014, 1.36).rotateZ(-.30).translate(-2.07, .245, 0)); black.push(box(.03, .20, 1.1, -2.20, .40, 0));
  // rear wing
  carbon.push(span(airfoil(.36, .13, .05), 1.80).rotateZ(-.10).translate(-1.98, 1.035, 0));
  accent.push(span(airfoil(.15, .13, .05), 1.80).rotateZ(-.42).translate(-2.325, 1.085, 0));
  const ch = [[-1.86, .90], [-1.93, 1.09], [-2.10, 1.17], [-2.50, 1.19], [-2.50, .98], [-2.40, .80], [-2.12, .76]];
  two((s) => { carbon.push(vertical(ch, .016, s * .905)); accent.push(vertical([[-2.30, 1.0], [-2.27, 1.186], [-2.505, 1.196], [-2.505, .98]], .020, s * .906)); carbon.push(vertical([[-1.42, .70], [-1.60, .70], [-1.82, .98], [-2.0, 1.075], [-2.16, 1.04], [-2.18, 1.075], [-2.02, 1.13], [-1.78, 1.06]], .018, s * .30)); });
  // rear fin (shark fin)
  carbon.push(vertical([[-.72, 1.0], [-1.0, 1.09], [-1.65, 1.03], [-2.02, .93], [-2.12, .68], [-1.3, .7]], .012, 0));
  // mirrors, side winglets, antenna, exhaust pipes
  two((s) => {
    carbon.push(new THREE.SphereGeometry(1, 18, 12).scale(.105, .048, .085).rotateY(s * .18).translate(.70, .915, s * .70));
    const a = new THREE.Vector3(.64, topOf(.64, .52) - .03, s * .52), b = new THREE.Vector3(.70, .90, s * .69), y = b.clone().sub(a);       // a flat strut grows out of the body
    carbon.push(new THREE.CylinderGeometry(.011, .020, y.length(), 10).scale(1.9, 1, .7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), y.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2));
    black.push(new THREE.SphereGeometry(1, 14, 10).scale(.012, .038, .072).translate(.602, .915, s * .70));
    carbon.push(new THREE.BoxGeometry(.24, .008, .10).rotateZ(-.32).translate(2.03, .43, s * .985));
    black.push(new THREE.CylinderGeometry(.045, .045, .12, 20, 1, true).rotateZ(Math.PI / 2).translate(-2.28, .52, s * .16));
  });
  carbon.push(new THREE.CylinderGeometry(.003, .004, .20, 5).translate(-.55, 1.2, .16));
  black.push(new THREE.BoxGeometry(.52, .008, .014).rotateZ(-.62).rotateY(.12).translate(.72, .845, .03));
  return { carbon: merge(carbon), accent: merge(accent), black: merge(black) };
}

function buildWheel() {
  const w = .155, profile = [[.262, -w + .012], [.285, -w - .002], [.318, -w], [.336, -w + .014], [WHEEL_R, -w + .04], [WHEEL_R, w - .04], [.336, w - .014], [.318, w], [.285, w + .002], [.262, w - .012]];
  const lat = (q, n = 56) => new THREE.LatheGeometry(q.map(([r, z]) => new V2(r, z)), n).rotateX(Math.PI / 2);
  const tyre = lat(profile); tyre.computeVertexNormals();
  const ring = lat([[.272, w - .002], [.262, w + .004], [.250, w - .006], [.244, w - .05], [.240, -w + .02], [.262, -w]]), sp = [ring];
  for (let i = 0; i < 14; i++) { const a = (Math.floor(i / 2) + (i % 2 ? .15 : -.15)) / 7 * Math.PI * 2; sp.push(new THREE.BoxGeometry(.205, .017, .026).translate(.145, 0, 0).rotateY(.10).rotateZ(a + (i % 2 ? -.10 : .10)).translate(0, 0, w - .035)); }
  sp.push(new THREE.CylinderGeometry(.056, .062, .05, 24).rotateX(Math.PI / 2).translate(0, 0, w - .035));
  const nut = new THREE.CylinderGeometry(.026, .030, .04, 6).rotateX(Math.PI / 2).translate(0, 0, w - .004);
  const disk = new THREE.RingGeometry(.075, .225, 64, 6).translate(0, 0, w - .085), innermost = lat([[.242, -.10], [.238, .07]]);
  const caliper = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.absarc(0, 0, .238, 1.0, 2.0, false); s.absarc(0, 0, .150, 2.0, 1.0, true); return s; })(), { depth: .06, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, w - .118);
  return { tyre, ring: merge(sp), nut: merge([nut]), disk, innermost, sup: caliper };
}

let G = null;
export class Car extends THREE.Group {
  constructor(color, Q) {
    super(); G ??= { carBody: carBodyGeo(Q.low ? .034 : .0235), ...buildParts(), g: buildWheel() };
    const u = this.u = { uColor: { value: new THREE.Color(color) }, uLights: { value: 6 }, uTail: { value: .6 }, uHeat: { value: 0 } };
    const P = (o) => new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .62, ...o });
    const paint = PATCH(P(), 'gp-car-body', BODY, u), carbon = PATCH(P({ side: THREE.DoubleSide, clearcoat: .3, clearcoatRoughness: .3, envMapIntensity: .4 }), 'gp-carbon', PLAIN, u), accent = new THREE.MeshPhysicalMaterial({ color, roughness: .34, metalness: .35, clearcoat: 1, clearcoatRoughness: .06 }), black = new THREE.MeshStandardMaterial({ color: 0x060708, roughness: .5, metalness: .4, side: THREE.DoubleSide });
    const add = (g, m, s = true) => { const o = new THREE.Mesh(g, m); o.castShadow = s; o.receiveShadow = true; return o; };
    this.add(add(G.carBody, paint), add(G.carbon, carbon), add(G.accent, accent, false), add(G.black, black, false));
    const shM = new THREE.MeshStandardMaterial({ color: 0x101113, roughness: .82 }), haM = new THREE.MeshPhysicalMaterial({ color: 0x191b1f, roughness: .3, metalness: .85, clearcoat: .6 }), gaM = new THREE.MeshStandardMaterial({ color, roughness: .3, metalness: .7 }), suM = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(.7), roughness: .4, metalness: .3 });
    const diM = new THREE.ShaderMaterial({ uniforms: { uHeat: u.uHeat }, side: THREE.DoubleSide, vertexShader: 'varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `
      uniform float uHeat; varying vec2 vQ; void main(){ float r=length(vQ), a=atan(vQ.y,vQ.x); float w=fwidth(r)*1.2+.0006; float halo=9.;
        for(int i=0;i<3;i++){ float R=.115+float(i)*.036, n=22.; float q=(fract(a/6.2831853*n+float(i)*.33)-.5)*6.2831853/n; halo=min(halo,length(vec2(r*cos(q)-R,r*sin(q)))); }
        float t=smoothstep(.0065-w,.0065+w,halo), metal=.10+.05*sin(r*900.)*(1.-smoothstep(.0005,.002,w)); vec3 c=vec3(metal)*vec3(.95,1.,1.08);
        float is=uHeat*smoothstep(.07,.15,r)*(1.-.45*smoothstep(.17,.225,r))*(.78+.22*sin(a*9.+r*30.)); vec3 fireLight=mix(vec3(.45,.02,.0),vec3(2.4,.50,.05),is*is)*is; c=(c+fireLight)*mix(.10,1.,t); gl_FragColor=vec4(c,1.); }` });
    this.wheels = [];
    for (const [x, z] of [[AXLE, HALF_TRACK], [AXLE, -HALF_TRACK], [-AXLE, HALF_TRACK], [-AXLE, -HALF_TRACK]]) {
      const b = new THREE.Group(), a = new THREE.Group(); b.position.set(x, WHEEL_R, z); if (z < 0) { a.scale.z = -1; }
      const g = G.g, ay = new THREE.Group();
      ay.add(add(g.tyre, shM), add(g.ring, haM, false), add(g.nut, gaM, false), add(g.disk, diM, false));
      const ic = add(g.innermost, black, false); a.add(ay, add(g.sup, suM, false), ic); b.add(a); this.add(b);
      this.wheels.push({ b, ay, sign: 1 });
    }
  }
  setPose({ path = 0, steer = 0, heat = 0, brake = .5, lampK = 6 }) {
    this.wheels.forEach((g, i) => { g.ay.rotation.z = -path / WHEEL_R; g.b.rotation.y = i < 2 ? steer : 0; });
    this.u.uHeat.value = heat; this.u.uTail.value = brake; this.u.uLights.value = lampK;
  }
}
