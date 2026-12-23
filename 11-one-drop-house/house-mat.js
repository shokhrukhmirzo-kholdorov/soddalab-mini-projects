// Materials of the house: it grows as paper, then a wave turns it into stone, brass and glass
import * as THREE from 'three';
import { swap } from '../shared/utils.js';
import { U, HEAD } from './glsl.js';

const VERT_HEAD = `
attribute vec3 aO; attribute vec3 aA; attribute float aT; attribute vec3 aL; attribute vec3 aY; attribute float aKind; attribute float aE;
uniform float uBuild,uDoor; varying vec3 vP,vNo,vL,vY; varying float vT;`;
const VERT_BODY = `
float g=smoothstep(aT,aT+.22,uBuild); g=g*(1.+.06*sin(g*3.1416));
transformed=g<.002?aO:mix(position,aO,aA*(1.-min(g,1.))); transformed.x+=aE*uDoor*1.24;
vP=position; vNo=normal; vL=aL; vY=aY; vT=aKind;`;
const BUMP = `
vec3 bumpNormal(vec3 N, vec3 vp, float h){ vec3 dx=dFdx(vp), dy=dFdy(vp); vec3 r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1);
  vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }`;

function upright(sh) {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\n' + VERT_HEAD);
  sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY);
}
export function houseMat() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 1, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    upright(sh); let f = sh.fragmentShader;
    f = swap(f, '#include <common>', `#include <common>\nvarying vec3 vP,vNo,vL,vY; varying float vT;\n${HEAD}${BUMP}\nfloat sR,sM,sH; vec3 sE; float sW;`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>
    { vec3 n=normalize(vNo); vec2 q=abs(n.y)>.5?vP.xz:abs(n.x)>.5?vP.zy+vec2(31.,0.):vP.xy+vec2(0.,40.); float h0=0.; vec3 kq=vec3(0.);
      float mf=matFront(vP,uMat), w=smoothstep(0.,1.1,mf); if(w<1.) kq=paper(q,h0); sW=w; sR=.93; sM=0.; sH=h0; sE=vec3(0.); vec3 k=kq; int t=int(vT+.5);
      if(w>0.){ vec3 c; float r=.6,mt=0.,h=0.;
        bool y=matFront(vP,uStoneWave)>.4; c=substance(t,vP,n,y?uA1:uA0,y?uB1:uB0,y?uP1:uP0,h,r,mt); if(t==6) sE=vec3(1.,.62,.26)*2.4*w*uInside;
        k=mix(k,c,w); sR=mix(.93,r,w); sM=mt*w; sH=mix(h0,h,w);
        sE+=vec3(1.,.72,.34)*.35*exp(-pow((mf-.5)*1.1,2.))*step(w,.999);
      }
      float ao=mix(.55,1.,smoothstep(0.,1.1,abs(vP.y-.8)+.25)); if(n.y<-.5) ao*=.8; diffuseColor.rgb=k*mix(1.,ao,.35); }`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(sR,.05,1.);');
    f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=sM;');
    f = swap(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { vec3 a=abs(vNo), n=normalize(vNo); if(vY.x>0.){ vec3 d=vY-abs(vL), s=sign(vL); float b=min(.035,min(vY.x,min(vY.y,vY.z))*.45); vec3 e=vec3(0.);
        if(a.x<.5) e.x=s.x*(1.-smoothstep(0.,b,d.x)); if(a.y<.5) e.y=s.y*(1.-smoothstep(0.,b,d.y)); if(a.z<.5) e.z=s.z*(1.-smoothstep(0.,b,d.z));
        n=normalize(n+e*.75); normal=normalize((viewMatrix*vec4(n,0.)).xyz)*(gl_FrontFacing?1.:-1.); }
      normal=bumpNormal(normal,-vViewPosition,sH); }`);
    f = swap(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=sE;');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'house11';
  return m;
}
export function paneMat() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 0, transparent: true, side: THREE.DoubleSide, envMapIntensity: 1.6 });
  m.onBeforeCompile = (sh) => {
    upright(sh); let f = sh.fragmentShader;
    f = swap(f, '#include <common>', `#include <common>\nvarying vec3 vP,vNo,vL,vY; varying float vT;\n${HEAD}\nfloat sR,sW,sK;`);
    f = swap(f, '#include <color_fragment>', `#include <color_fragment>
    { vec3 n=normalize(vNo); vec2 q=abs(n.x)>.5?vP.zy+vec2(31.,0.):vP.xy+vec2(0.,40.); float h0; vec3 kq=paper(q,h0); sW=smoothstep(0.,1.1,matFront(vP+vec3(0.,0.,0.),uMat*1.0-.05));
      float tf=smoothstep(0.,.8,matFront(vP,uGlassWave)); vec4 o=mix(uO0,uO1,tf); sK=o.a; diffuseColor.rgb=mix(kq,o.rgb*o.a,sW); sR=mix(.93,.045,sW); }`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=sR;');
    f = swap(f, '#include <opaque_fragment>', `#include <opaque_fragment>
    { float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.); float y=dot(outgoingLight,vec3(.33)); vec2 q=abs(vNo.x)>.5?vP.zy:vP.xy; float t=dot(q,vec2(.5,.86)), ch=smoothstep(.30,.42,fract(t*.21))*smoothstep(.80,.68,fract(t*.21))+.6*smoothstep(.84,.88,fract(t*.21))*smoothstep(.99,.95,fract(t*.21)); float ak=(.025+.12*ch)*(1.-.75*uSkyMix)+.4*fr;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(gl_FragColor.rgb,vec3(.60,.66,.70),ak/(ak+sK+.08)),sW); gl_FragColor.a=mix(1.,clamp(sK+.05+ak+min(y,.5)*.35,0.,.92),sW); }`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'pane11';
  return m;
}
export function houseDepth() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = upright; m.customProgramCacheKey = () => 'houseChange11';
  return m;
}

// ---------- collecting the parts into one geometry ----------
export class Assembly {
  constructor() { this.g = { position: [], normal: [], uv: [], aO: [], aA: [], aT: [], aL: [], aY: [], aKind: [], aE: [] }; }
  // geo: a geometry already in place; o: the point it grows from, a: the axis it grows along
  add(geo, { o, a = [0, 1, 0], t = 0, kind = 0, door = 0, box = null }) {
    const s = geo.index ? geo.toNonIndexed() : geo, P = s.attributes.position, N = s.attributes.normal, G = this.g;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      G.position.push(x, y, z); G.normal.push(N.getX(i), N.getY(i), N.getZ(i)); G.uv.push(0, 0); G.aO.push(...o); G.aA.push(...a); G.aT.push(t); G.aKind.push(kind); G.aE.push(door);
      if (box) { const [x0, x1, y0, y1, z0, z1] = box; G.aL.push(x - (x0 + x1) / 2, y - (y0 + y1) / 2, z - (z0 + z1) / 2); G.aY.push((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2); }
      else { G.aL.push(0, 0, 0); G.aY.push(0, 0, 0); }
    }
    return this;
  }
  box(d) {
    const [x0, x1, y0, y1, z0, z1] = d.b, g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return this.add(g, { o: d.o, a: [0, 1, 2].map((i) => +(i === d.uq)), t: d.t, kind: d.kind, door: d.door, box: d.b });
  }
  mesh(mat, shadow = true) {
    const g = new THREE.BufferGeometry(), E = { aT: 1, aKind: 1, aE: 1, uv: 2 };
    for (const n in this.g) g.setAttribute(n, new THREE.Float32BufferAttribute(this.g[n], E[n] || 3));
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.customDepthMaterial = houseDepth();
    return m;
  }
}
