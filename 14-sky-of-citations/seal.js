// A golden seal that grows from the tip of a quill
import * as THREE from 'three';
import { pattern, ease, lerp } from '../shared/utils.js';

export const SEAL_R = .33;   // seal radius
export const SEAL_COLOR = { revising: 0xdc9a30, published: 0x2f9a62, inReview: 0xc8623a, draft: 0xa9b0b8 };
const A = 84, B = 30, edge = (a) => 1 + .026 * Math.sin(9 * a + .6) + .014 * Math.sin(4 * a + 2) + .012 * Math.sin(14 * a + 1) + .010 * Math.sin(2 * a);

// section: between a liquid drop (q -> 1) and a pressed seal (b -> 1)
function height(r, b, a) {
  const roof = .062 * Math.sqrt(Math.max(0, 1 - r * r)) * (1 + .12 * Math.sin(a * 2 + 1) * r);
  const ring = Math.exp(-(((r - .865) / .115) ** 2)) * .046, plate = r < .8 ? .020 + .006 * ease(.735, .75, r) * (1 - ease(.77, .785, r)) : .020 * Math.sqrt(Math.max(0, 1 - ((r - .8) / .2) ** 2));
  return lerp(roof, plate + ring, b);
}
export function sealGeo() {
  const g = new THREE.BufferGeometry(), V = (A + 1) * (B + 1), ix = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(V * 2), 2));
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const p = i * (B + 1) + j, q = p + B + 1; ix.push(p, p + 1, q, q, p + 1, q + 1); }
  g.setIndex(ix); shape(g, 1, 1); return g;
}
function shape(g, q, b) {
  const p = g.attributes.position, uv = g.attributes.uv, k = Math.max(.001, q);
  for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
    const a = i / A * Math.PI * 2, r = (j / B) ** .8, R = SEAL_R * k * lerp(1, edge(a), r ** 4 * lerp(.4, 1, b)), v = i * (B + 1) + j;
    p.setXYZ(v, Math.cos(a) * r * R, Math.sin(a) * r * R, Math.max(.0005, height(r, b, a) * Math.sqrt(k)) * (r === 1 ? 0 : 1));
    uv.setXY(v, Math.cos(a) * r / .735 * .5 + .5, Math.sin(a) * r / .735 * .5 + .5);
  }
  p.needsUpdate = uv.needsUpdate = true; g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let j = 0; j <= B; j++) { const a = j, c = A * (B + 1) + j; const x = n.getX(a) + n.getX(c), y = n.getY(a) + n.getY(c), z = n.getZ(a) + n.getZ(c), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(c, x / l, y / l, z / l); }
}
export function sealMat(map) {
  const u = { uMap: { value: map }, uXt: { value: 1 }, uB: { value: 1 }, uIs: { value: 0 } };
  const m = new THREE.MeshPhysicalMaterial({ color: SEAL_COLOR.revising, metalness: 1, roughness: .27, envMapIntensity: 1.25, clearcoat: .3, clearcoatRoughness: .2 });
  pattern(m, 'seal', `
    float d=length(vQ-.5)*2., inside=(1.-smoothstep(.93,.99,d))*uB, g=fb3(vP*46.), g2=n3(vP*150.);
    diffuseColor.rgb*=mix(1.,.50+.55*g,inside)*(.9+.2*g2); slR=mix(1.15,1.5+.5*g2,inside); slH=g*.0022*inside+fb3(vP*7.)*.005;
    vec4 k=texture2D(uMap,(vQ-.5)*1.02+.5); float o=k.g/max(k.r,.02), a=k.r*smoothstep(o-.03,o+.03,uXt*1.06)*inside*step(d,1.);
    slH+=a*.012; totalEmissiveRadiance=vec3(1.,.66,.24)*a*2.4+vec3(1.,.55,.14)*k.b*inside*uXt*uXt*.7+vec3(1.,.36,.06)*uIs*(.35+.65*g);`, { uniforms: u, relief: 1, head: 'uniform sampler2D uMap; uniform float uXt,uB,uIs;' });
  m.userData.u = u; return m;
}
export class Seal extends THREE.Mesh {
  constructor(map) { super(sealGeo(), sealMat(map)); this.castShadow = this.receiveShadow = true; this.old = ''; }
  setPose(q, b, xt, hot) {
    this.visible = q > .002; const k = q.toFixed(4) + b.toFixed(4);
    if (this.visible && k !== this.old) { this.old = k; shape(this.geometry, q, b); }
    const u = this.material.userData.u; u.uXt.value = xt; u.uB.value = b; u.uIs.value = hot;
  }
}

// ---------- quill: its tip is at (0,0,0), its axis is +Y, the face of the nib is +Z ----------
export function buildQuill() {
  const G = new THREE.Group(), S = 40, K = 22, L = .66, breadth = (s) => (s < .62 ? .142 * (s / .62) ** .82 : .142 - .034 * ease(.62, .95, s)), ro = .155;
  const p = [], uv = [], ix = [];
  for (let i = 0; i <= S; i++) for (let j = 0; j <= K; j++) {
    const s = i / S, a = j / K * 2 - 1, x = a * Math.max(.0035, breadth(s)), z = ro * (Math.cos(Math.min(1.35, Math.abs(x) / ro)) - 1);
    p.push(ro * Math.sin(x / ro), s * L, z + .02 * s); uv.push(a, s);
    if (i < S && j < K) { const v = i * (K + 1) + j; ix.push(v, v + 1, v + K + 1, v + K + 1, v + 1, v + K + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const nib = new THREE.MeshPhysicalMaterial({ color: 0xf0bc62, metalness: 1, roughness: .3, emissive: 0x5a3208, side: THREE.DoubleSide, envMapIntensity: 1.4, clearcoat: .5, clearcoatRoughness: .1 });
  pattern(nib, 'nib', `
    float a=abs(vQ.x), s=vQ.y; float y=s*.66, x=abs(vP.x), px=max(fwidth(vP.x),fwidth(vP.y));   // px: size of one screen pixel
    float slit=(1.-smoothstep(.0022,.0042+px,x))*step(s,.60)*step(.03,s); float hole=1.-smoothstep(.017-px*.5,.020+px*.5,length(vec2(vP.x,y-.405)));
    float ch=smoothstep(.055,.0,abs(a-.80))*step(.16,s), br=0.;
    float barb=fract(y*17.-pow(x/.142,.75)*2.2+.2); br=(1.-smoothstep(.05,.13+px*22.,abs(barb-.5)))*smoothstep(.014,.018+px,x)*smoothstep(.30,.36,y)*(1.-smoothstep(.56,.60,y))*(1.-smoothstep(.62,.68,a));
    float yy=.0; for(int i=0;i<5;i++){ float f=float(i); vec2 q=vec2(x-(.018+.012*f),y-(.44+.030*f)); yy=max(yy,1.-smoothstep(.0,.004+px*1.6,abs(q.x*.8-q.y*.5)+max(0.,length(q)-.022))); }
    float engraving=max(max(br,yy),ch*.9)*.72*(1.-smoothstep(.91,.94,s)); diffuseColor.rgb*=mix(1.,.34,engraving); slH=-engraving*.004/(1.+900.*px); slR=1.+engraving;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.009,.006),max(slit,hole)); slR=mix(slR,3.,max(slit,hole));`);
  const nibMesh = new THREE.Mesh(g, nib); nibMesh.castShadow = true; G.add(nibMesh);
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0c0d0c, roughness: .32, clearcoat: .8 }), gold = new THREE.MeshPhysicalMaterial({ color: 0xd59a3a, metalness: 1, roughness: .2, envMapIntensity: 1.3 });
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(.085, .012, .5, 20, 1), black); feed.position.set(0, .41, -.085); feed.scale.z = .55; G.add(feed);
  const body = new THREE.MeshPhysicalMaterial({ color: 0x0f2a1f, roughness: .2, clearcoat: 1, clearcoatRoughness: .06 });
  pattern(body, 'marbleBody', `float a=fb3(vP*vec3(5.,3.2,5.)+fb3(vP*4.)*1.8), b=smoothstep(.42,.56,a); diffuseColor.rgb=mix(vec3(.004,.016,.011),vec3(.018,.085,.058),b)+vec3(.03,.09,.065)*smoothstep(.60,.68,a);`);
  const lat = (pr, mat) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), 48), mat); m.castShadow = true; G.add(m); return m; };
  lat([[0, .575], [.118, .575], [.150, .585], [.162, .605], [.156, .625], [.166, .635], [.178, .655], [.172, .68], [.160, .69]], gold);
  lat([[.158, .688], [.168, .75], [.182, .9], [.200, 1.08]], body);
  lat([[.198, 1.07], [.222, 1.08], [.232, 1.10], [.222, 1.12], [.215, 1.125], [.226, 1.135], [.232, 1.155], [.222, 1.175], [.212, 1.18]], gold);
  lat([[.214, 1.175], [.226, 1.35], [.238, 1.9], [.236, 2.6], [.216, 3.2], [.19, 3.42]], body);
  lat([[.19, 3.41], [.205, 3.43], [.205, 3.5], [.15, 3.56], [.05, 3.62], [0, 3.63]], gold);
  return G;
}
