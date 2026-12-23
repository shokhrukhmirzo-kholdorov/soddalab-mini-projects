// Rocks: cliffs and floating islands come from one generator and one shader (slabs, cracks, moss, golden tracks)
import * as THREE from 'three';
import { swap, mulberry32, lerp } from '../shared/utils.js';
import { NOISE, uSh, TRACK } from './materials.js';

const hh = (x, y, z) => {
  let a = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return a - Math.floor(a);
};
// the point of a cell and its random number are computed once
const MEMORY = new Map();
function point(p, q, r) {
  const keys = ((p + 512) * 1024 + q + 512) * 1024 + r + 512;
  let n = MEMORY.get(keys);
  if (!n) MEMORY.set(keys, (n = [p + hh(p, q, r), q + hh(p + 9, q, r + 3), r + hh(p, q + 5, r + 7), hh(p + 3, q + 1, r + 2)]));
  return n;
}
// the nearest cell: [random number, distance to the second one]
function cell(x, y, z) {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z);
  let a = 9,
    b = 9,
    k = 0;
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++)
      for (let l = -1; l < 2; l++) {
        const n = point(X + i, Y + j, Z + l),
          d = Math.sqrt((n[0] - x) ** 2 + (n[1] - y) ** 2 + (n[2] - z) ** 2);
        if (d < a) {
          b = a;
          a = d;
          k = n[3];
        } else if (d < b) b = d;
      }
  return [k, b - a];
}
const nn = (x, y, z) => {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z),
    f = x - X,
    g = y - Y,
    h = z - Z,
    s = (t) => t * t * (3 - 2 * t),
    q = (i, j) => lerp(hh(X, Y + i, Z + j), hh(X + 1, Y + i, Z + j), s(f));
  return lerp(lerp(q(0, 0), q(1, 0), s(g)), lerp(q(0, 1), q(1, 1), s(g)), s(h));
};

export class Stones {
  constructor() {
    this.p = [];
    this.i = [];
  }
  // center, half axes, depth; the side profile; weight of the flat area at (x,z)
  add({ m, ax, az, deep, narrow, kv = 2.4, nA = 120, nT = 16, nY = 34, block = 0.5, dense = 1.1, flat = () => 0, over = 0.05 }) {
    const b = this.p.length / 3,
      total = nT + nY;
    for (let j = 0; j <= total; j++)
      for (let i = 0; i < nA; i++) {
        const a = (i / nA) * Math.PI * 2,
          c = Math.cos(a),
          s = Math.sin(a),
          R = (Math.abs(c / ax) ** kv + Math.abs(s / az) ** kv) ** (-1 / kv),
          edge = 1 + (nn(c * 2.2 + m.x, 1.5, s * 2.2 + m.z) - 0.5) * 0.2;
        let x, y, z;
        if (j <= nT) {
          const k = (j / nT) ** 0.8;
          x = m.x + c * R * edge * k;
          z = m.z + s * R * edge * k;
          const [r, f] = cell(x * 1.25, 3.3, z * 1.25),
            t = flat(x, z),
            yq = Math.min(1, f * 7);
          y = m.y + (1 - t * 0.75) * ((r - 0.5) * over * 2 - (1 - yq) * 0.035) + (1 - t) * (nn(x * 0.6, 0, z * 0.6) - 0.5) * over * 2.2 - (k > 0.93 ? (k - 0.93) * 1.1 : 0);
        } else {
          const t = (j - nT) / nY,
            Y = -deep * t ** 1.25,
            k = narrow(t) * edge;
          x = m.x + c * R * k;
          z = m.z + s * R * k;
          y = m.y + Y - 0.05;
          const [r, f] = cell(x * dense, y * dense * 0.62, z * dense),
            [r2, f2] = cell(x * dense * 2.7, y * dense * 1.9, z * dense * 2.7),
            o = Math.min(1, t * 9),
            d = ((r - 0.52) * block - Math.exp(-f * 9) * block * 0.34 + (r2 - 0.5) * block * 0.3 - Math.exp(-f2 * 9) * block * 0.12) * o * Math.min(1, k * 2.2);
          x += c * d;
          z += s * d;
          y += (r2 - 0.5) * block * 0.18 * o;
        }
        this.p.push(x, y, z);
      }
    for (let j = 0; j < total; j++)
      for (let i = 0; i < nA; i++) {
        const a = b + j * nA + i,
          c = b + j * nA + ((i + 1) % nA),
          d = a + nA,
          e = c + nA;
        if (j) this.i.push(a, c, d);
        this.i.push(c, e, d);
      }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setIndex(this.i);
    g.computeVertexNormals();
    const o = new THREE.Mesh(g, mat);
    o.castShadow = o.receiveShadow = true;
    return o;
  }
}
export const whiteDrop = (t) => Math.max(0.015, (1 - t) ** 0.72 * (1 - 0.12 * t) * (1 + 0.05 * Math.sin(t * 9))); // a floating island gets narrower towards the bottom
export const column = (t) => 1 - 0.1 * t - 0.16 * t * t; // a cliff whose foot stays in the clouds

// brightness of the golden tracks, and the glow of each island (xyz center, w power)
export function stoneMat(islands) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0 });
  const u = (m.userData.u = { uSh, uLang: { value: 0.6 }, uO: { value: islands } });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = swap(
      swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vP,vNo;'),
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvP=position; vNo=normal;',
    );
    let f = sh.fragmentShader;
    f = swap(
      f,
      '#include <common>',
      `#include <common>\nvarying vec3 vP,vNo; uniform float uLang; uniform vec4 uO[${islands.length}];\n${NOISE}\n${TRACK}
      vec3 bumpNormal(vec3 N, vec3 q, float h){ vec3 dx=dFdx(q), dy=dFdy(q), r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1); return normalize(abs(d)*N-sign(d)*(dFdx(h)*r1+dFdy(h)*r2)); }`,
    );
    f = swap(
      f,
      '#include <color_fragment>',
      `#include <color_fragment>
      float slH=0.; vec3 ray=vec3(0.); {
        vec3 p=vP, n=normalize(vNo); float over=smoothstep(.55,.85,n.y), z=length(vViewPosition), approach=1.-smoothstep(16.,34.,z), yq2=1.-smoothstep(3.5,9.,z);
        float a=fb3(p*vec3(.9,.9,.9)), b=n3(p*vec3(2.4,9.,2.4)+a*3.), c=fb3(p*5.5);
        vec3 sideR=mix(vec3(.115,.095,.085),vec3(.36,.30,.255),smoothstep(.25,.75,a*.55+b*.45)); sideR=mix(sideR,vec3(.40,.26,.15),smoothstep(.55,.8,fb3(p*1.7+4.))*.45);
        vec3 overR=mix(vec3(.30,.265,.235),vec3(.52,.455,.385),smoothstep(.3,.7,c)); 
        float y1=1.; if(approach>.01){ y1=crack(mix(p*1.9,vec3(p.x*1.25,3.3,p.z*1.25),over)+(c-.5)*.16); float y2=crack(p*5.1+c*.3), w1=fwidth(y1), w2=fwidth(y2); float k1=(1.-smoothstep(.0,.05+w1,y1))*(1.-smoothstep(.05,.25,w1)), k2=(1.-smoothstep(.0,.05+w2,y2))*.42*(1.-smoothstep(.04,.16,w2)); float k=max(k1,k2)*approach; overR*=1.-.72*k; sideR*=1.-.62*k; slH-=k*.022; }
        slH+=c*.045+n3(p*22.)*.006*yq2; vec3 r=mix(sideR,overR,over);
        // moss and grass on the upper edges and ledges
        float mx=smoothstep(.12,.55,n.y)*smoothstep(.44,.62,fb3(p*vec3(1.1,.6,1.1)+11.)+.10*c); float receipt=smoothstep(.35,.75,n.y)*(1.-smoothstep(.8,.98,n.y)); mx=clamp(mx+receipt*smoothstep(.35,.6,c)*.9,0.,1.);
        vec3 mR=mix(vec3(.075,.125,.022),vec3(.30,.31,.055),smoothstep(.3,.75,fb3(p*9.))); r=mix(r,mR,mx*.92); slH+=mx*n3(p*34.)*.022*yq2+mx*.02;
        diffuseColor.rgb=r*(.72+.5*a);
        // electronic tracks in the cracks
        if(uLang>0.&&approach>.01){ vec3 q=abs(n); vec2 c2=q.y>.6?p.xz:(q.x>q.z?p.zy:p.xy); float t=track(c2*vec2(3.6,4.4)+vec2(5.,2.)); t*=smoothstep(.585,.63,fb3(p*.75+21.))*(1.-mx)*approach; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.42,.1),t); ray+=vec3(1.,.42,.07)*t*uLang; slH-=t*.012; }
        for(int i=0;i<${islands.length};i++){ vec3 d=p-uO[i].xyz; float l=length(d.xz); ray+=vec3(1.,.55,.14)*uO[i].w*(exp(-l*l*1.1)*.24*over+.05*exp(-l*l*.35))*(1.-smoothstep(.2,2.4,-d.y))*(diffuseColor.rgb*2.+.05); }
      }`,
    );
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpNormal(normal,-vViewPosition,slH);');
    f = swap(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=ray;');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'stone31';
  return m;
}
export { mulberry32, nn };
