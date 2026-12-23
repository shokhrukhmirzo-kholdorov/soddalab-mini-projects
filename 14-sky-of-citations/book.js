// A leather-bound book: back and front covers, a round spine, gilded page edges, a ribbon
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pattern, swap } from '../shared/utils.js';
import { coverPatternOf } from './drawing.js';

export const BOOK_W = 2.3, BOOK_H = 3.0, COVER_T = .075, PAGES_T = .56;   // width, height, cover thickness, thickness of the pages

function leather(title, extra = '', uniforms = {}, head = '') {
  const m = new THREE.MeshPhysicalMaterial({ color: 0x123a2a, roughness: .5, metalness: 0, clearcoat: .22, clearcoatRoughness: .45, side: THREE.DoubleSide });
  pattern(m, 'leather-' + title, `
    float d=crack(vP*17.), g=fb3(vP*7.), t=n3(vP*44.); float c=smoothstep(.0,.28,d);
    diffuseColor.rgb*=(.62+.46*c)*(.72+.6*g); slH=(c*.006+t*.001)/(1.+60.*fwidth(vP.y))+g*.004; slR=1.12-.25*c+.2*t; ${extra}`, { uniforms, head: 'float gM=0.;' + head });
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => { old(sh); sh.fragmentShader = swap(sh.fragmentShader, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,1.,gM);'); };
  return m;
}
const GILDED = (m) => `float z=${m}; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.55,.18)*(.72+.6*g),z); gM=z; slR=mix(slR,.62,z); slH+=-z*.004;`;

export class Book extends THREE.Group {
  constructor(map) {
    super(); this.u = { uNq: { value: coverPatternOf() }, uMap: { value: map }, uXt: { value: 1 }, uSide: { value: 1 } };
    const place = (parent, geo, mat, ...j) => { const m = new THREE.Mesh(geo, mat); m.position.set(...j); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
    const cover = new RoundedBoxGeometry(BOOK_W, BOOK_H, COVER_T, 3, .03);
    place(this, cover, leather('back'), 0, 0, COVER_T / 2);
    // front cover: turns at the edge of the spine
    this.front = new THREE.Group(); this.add(this.front);
    place(this.front, cover, leather('front', `
      if(vNo.z>.5){ vec2 u=vec2(vP.x/${BOOK_W.toFixed(3)}+.5,vP.y/${BOOK_H.toFixed(3)}+.5); ${GILDED('texture2D(uNq,u).r')}
        vec4 k=texture2D(uMap,vec2(vP.x,vP.y)/${(BOOK_W * .82).toFixed(3)}+.5); vec2 q=abs(vP.xy)/${(BOOK_W * .82).toFixed(3)}; float ic=step(max(q.x,q.y),.498), o=k.g/max(k.r,.02), a=k.r*ic*smoothstep(o-.04,o+.04,uXt*1.08);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.26),a); gM=max(gM,a);
        totalEmissiveRadiance=(vec3(1.,.60,.20)*a*2.5+vec3(1.,.50,.13)*k.b*ic*uXt*uXt*1.25)*uSide+vec3(.9,.5,.14)*z*.10*uSide; }`, this.u, 'uniform sampler2D uNq,uMap; uniform float uXt,uSide;'), BOOK_W / 2, 0, COVER_T / 2);
    // pages
    const pages = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .38, metalness: 0 });
    pattern(pages, 'pages', `
      float surface=step(.5,abs(vNo.z)), l=n3(vec3(vP.z*150.,vP.x*1.1,vP.y*1.1)), l2=n3(vec3(vP.z*420.,vP.x*.7+4.,vP.y*.7));
      vec3 gilt=vec3(.80,.50,.17)*(.42+.62*l+.40*l2); diffuseColor.rgb=mix(gilt,vec3(.86,.77,.60),surface); gM=(1.-surface)*.82; slH=(l*.006+l2*.003)*(1.-surface); slR=mix(1.,2.2,surface);`, { head: 'float gM=0.;' });
    const old = pages.onBeforeCompile;
    pages.onBeforeCompile = (sh) => { old(sh); sh.fragmentShader = swap(sh.fragmentShader, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=gM;'); };
    this.pages = place(this, new THREE.BoxGeometry(BOOK_W - .12, BOOK_H - .16, 1), pages, .0, 0, 0);
    // spine: half an ellipse, one unit long along z
    const U = 26, V = 10, p = [], uv = [], ix = [];
    for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) { const a = i / U * Math.PI; p.push(-(Math.sin(a) ** .8) * .17, (j / V - .5) * BOOK_H, .5 - Math.cos(a) * .5); uv.push(i / U, j / V); if (i < U && j < V) { const v = i * (V + 1) + j; ix.push(v, v + 1, v + V + 1, v + V + 1, v + 1, v + V + 2); } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(ix); sg.computeVertexNormals();
    this.spine = place(this, sg, leather('spine', GILDED('smoothstep(.006,.003,abs(abs(fract(vQ.y*6.)-.5)-.44)*.5)')), -BOOK_W / 2 + .02, 0, 0);
    this.bands = [];   // five gilded bands on the spine
    const brass = new THREE.MeshPhysicalMaterial({ color: 0xc88f3a, metalness: 1, roughness: .32 });
    const bendK = new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI; return new THREE.Vector3(-(Math.sin(a) ** .8) * .185, 0, .5 - Math.cos(a) * .5); }));
    for (let i = 0; i < 5; i++) { const b = place(this.spine, new THREE.TubeGeometry(bendK, 24, .022, 8), brass, 0, (i - 2) * BOOK_H / 6, 0); b.scale.y = 1.7; }
    // ribbon
    const lg = new THREE.PlaneGeometry(.17, .95, 2, 18);
    { const q = lg.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), s = (.475 - y) / .95; q.setZ(i, .05 * Math.sin(s * 5) * s); if (y < -.47 && Math.abs(q.getX(i)) < .01) q.setY(i, y + .1); } lg.computeVertexNormals(); }
    const lm = new THREE.MeshPhysicalMaterial({ color: 0x1b5a40, roughness: .42, sheen: 1, sheenColor: 0x6fd0a0, sheenRoughness: .4, side: THREE.DoubleSide });
    pattern(lm, 'ribbon', 'float c=smoothstep(.012,.0,abs(abs(vP.x)-.066)); diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.4*n3(vP*vec3(300.,40.,1.))),vec3(.75,.48,.16),c); slH=n3(vP*vec3(300.,40.,1.))*.0012;');
    this.ribbon = place(this, lg, lm, -.42, -BOOK_H / 2 - .24, .3);
    this.setPose(0, PAGES_T, 1, 1);
  }
  // opened: angle of the front cover (0 closed), T: thickness of the pages
  setPose(opened, T, xt, side) {
    this.T = T; this.pages.scale.z = T; this.pages.position.z = COVER_T + T / 2; this.spine.scale.z = T + COVER_T * 2;
    this.front.position.set(-BOOK_W / 2, 0, COVER_T + T); this.front.rotation.y = -opened;
    this.ribbon.position.z = COVER_T + T * .55; this.u.uXt.value = xt; this.u.uSide.value = side;
  }
}
