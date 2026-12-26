// Crystals: faceted shards, a giant six-pointed snowflake, blocks of ice, drops of water
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE } from './utils.js';
import { CAUSTICS, SURROUNDINGS } from './lake.js';

// Marks the real edges: aB is barycentric, lines inside a flat face are switched off
function markEdges(g0) {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = p.count, B = new Float32Array(n * 3), N = [], E = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), keyOf = (v) => `${Math.round(v.x * 2e3)},${Math.round(v.y * 2e3)},${Math.round(v.z * 2e3)}`;
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const k = [keyOf(a), keyOf(b), keyOf(c)]; N.push(b.sub(a).cross(c.sub(a)).normalize().clone()); for (let j = 0; j < 3; j++) { const q = [k[(j + 1) % 3], k[(j + 2) % 3]].sort().join('|'); (E.get(q) || E.set(q, []).get(q)).push(i / 3 * 4 + j); } }
  const flat = new Set(); for (const l of E.values()) if (l.length === 2 && N[l[0] >> 2].dot(N[l[1] >> 2]) > .995) l.forEach((x) => flat.add(x));
  const nn = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const f = i / 3 | 0; for (let j = 0; j < 3; j++) B[i * 3 + j] = j === i % 3 || flat.has(f * 4 + j) ? 1 : 0; N[f].toArray(nn, i * 3); }
  g.setAttribute('aB', new THREE.BufferAttribute(B, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.deleteAttribute('uv'); return g;
}

// kind: 'flake' (it grows), 'shard' (instanced, shows the village), 'ice' (block)
export function crystalMaterial(kind, cubeU, extra = {}) {
  const U = { ...cubeU, uTint: { value: new THREE.Color(1, 1, 1) }, uGrow: { value: 1 }, uGlow: { value: 0 }, tHouses: { value: null }, ...extra }, flake = kind === 'flake', shard = kind === 'shard', ice = kind === 'ice';
  return new THREE.ShaderMaterial({ uniforms: U, vertexShader: `attribute vec3 aB; ${flake ? 'attribute vec4 aO;' : ''} ${shard ? 'attribute vec4 aK;' : ''} uniform float uGrow; varying vec3 w,nw,b,lp,ln; varying vec4 vk; varying vec3 ko;
    void main(){ vec3 p=position; b=aB; lp=position; ln=normal; vk=vec4(0.); ${flake ? 'float o=smoothstep(aO.w,aO.w+.22,uGrow); p=aO.xyz+(p-aO.xyz)*o; vk.x=length(position.xy);' : ''} mat4 mm=modelMatrix; ${shard ? 'mm=modelMatrix*instanceMatrix; vk=aK;' : ''}
      vec4 q=mm*vec4(p,1.); w=q.xyz; nw=normalize(mat3(mm)*normal); ko=(cameraPosition-mm[3].xyz)*mat3(mm)/dot(mm[0].xyz,mm[0].xyz); gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: `varying vec3 w,nw,b,lp,ln,ko; varying vec4 vk; uniform vec3 uTint; uniform float uGlow; uniform sampler2D tHouses; ${NOISE} ${CAUSTICS} ${SURROUNDINGS}
    void main(){ vec3 d=normalize(w-cameraPosition), n=normalize(nw); if(dot(n,d)>0.) n=-n; vec3 n0=n;
      ${ice ? `if(w.y<${(-2.62).toFixed(2)}) discard; float a=fb3(lp*2.3)`+', yr=crack(lp*1.9+a); vec3 hv=vec3(n3(lp*9.),n3(lp*9.+7.),n3(lp*9.+13.))-.5; n=normalize(n+hv*.22+(vec3(n3(lp*3.),n3(lp*3.+5.),n3(lp*3.+11.))-.5)*.5);' : ''}
      float nv=max(dot(-d,n),0.), F=.035+.965*pow(1.-nv,4.5);
      // second facet inside: the refracted ray turns piece by piece
      vec3 d1=refract(d,n,1./1.45), cellPoint=lp${flake ? '*2.6' : shard ? '*1.5' : '*1.6'}; vec3 hc=floor(cellPoint+d1*.6); vec3 twist=vec3(h13(hc+1.),h13(hc+5.),h13(hc+9.))-.5; vec3 m=normalize(-n0*.55+twist*${flake ? '1.1' : shard ? '.5' : '1.3'}+d1*.6);
      vec3 rr=refract(d1,-m,1.40),rg=refract(d1,-m,1.45),rb=refract(d1,-m,1.51); if(dot(rr,rr)<.01||dot(rg,rg)<.01||dot(rb,rb)<.01) rr=rg=rb=reflect(d1,m);
      float lv=1.; vec3 c=vec3(surroundings(w,rr,lv).r,surroundings(w,rg,lv).g,surroundings(w,rb,lv).b);
      ${flake ? 'float mr=exp(-vk.x*.9); c=mix(c,c*vec3(.30,.62,1.15)+vec3(.0,.05,.24),.85); c+=vec3(.12,.40,1.1)*mr*.22; float il=pow(abs(sin(dot(lp,vec3(3.1,4.3,9.))+h13(hc)*6.)),14.); c+=vec3(.6,.85,1.2)*il*.13;' : ''}
      ${shard ? `// the village on the flat face, the sky on the bevels
        float face=smoothstep(.90,.97,abs(ln.z)); if(vk.w>.5){ vec3 v=normalize(ko-lp); vec2 u=(lp.xy*vec2(.98,.62)-v.xy/max(abs(v.z),.35)*.05)*.5+.5+vk.xy; u.x=vk.z>.5?1.-u.x:u.x; u=clamp(u,.005,.995); vec2 uo=vec2(u.x*.5+(vk.z>.5?.5:0.),u.y); vec2 e=(u-.5)*.006;
        vec3 q=1.18*vec3(texture2D(tHouses,uo-e).r,texture2D(tHouses,uo).g,texture2D(tHouses,uo+e).b); q=min(q,vec3(1.7)); q=pow(q,vec3(1.25)); { float warm=smoothstep(.10,.50,(q.r-q.b)/max(q.r,.02)), yq=dot(q,vec3(.3,.6,.1)); q=mix(q,vec3(1.22,.90,.46)*yq*1.12,warm*.62); } q*=mix(vec3(.62,.86,1.14),vec3(1.),smoothstep(.22,.60,(q.r-q.b)/max(q.r,.02))); c=mix(c,q,face*.95); vec2 u2=clamp(u+ln.xy*.22,.005,.995); c=mix(c,textureLod(tHouses,vec2(u2.x*.5+(vk.z>.5?.5:0.),u2.y),2.).rgb*1.1,(1.-face)*.5); }` : ''}
      ${ice ? 'float sq=smoothstep(.35,.8,n.y+a*.35); vec3 milk=mix(vec3(.05,.24,.58),vec3(.62,.84,1.05),clamp(a*1.0+.1,0.,1.)); c=mix(c*c*1.1+c*.12,milk,.20); c+=vec3(.75,.92,1.1)*smoothstep(.16,0.,yr)*.10; c*=vec3(.55,.80,1.12); float ln2=max(dot(n,uSun),0.); c+=vec3(1.,.95,.85)*ln2*.28; c=mix(c,vec3(.88,.94,1.04)*(.62+.5*ln2),sq*.16); c+=vec3(1.3)*(step(.994,h13(floor(lp*46.)))*2.2*pow(.5+.5*sin(uPhase*floor(5.+h13(floor(lp*46.)+3.)*8.)+h13(floor(lp*46.)+7.)*6.28),6.)+step(.988,h13(floor(lp*70.)))*.5);' : ''}
      vec3 R=reflect(d,n); c=mix(c,surroundings(w,R,${ice ? '.5' : '0.'}),F*${ice ? '.8' : shard ? '.45' : '.9'});
      // light on the edges
      vec3 fw=fwidth(b); vec3 e3=smoothstep(vec3(0.),fw*${ice ? '1.6' : '1.35'},b); float qr=1.-min(e3.x,min(e3.y,e3.z)); vec3 g3=smoothstep(vec3(0.),vec3(${flake ? '.16' : '.09'}),b); float gn=1.-min(g3.x,min(g3.y,g3.z)); c+=vec3(.88,.96,1.08)*(qr*${ice ? '.09' : flake ? '.40' : '1.05'}+gn*gn*${ice ? '.03' : flake ? '.05' : '.22'});
      float x=dot(n0,vec3(3.,5.,2.))+dot(lp,vec3(.8)); c+=clamp(.5+.5*cos(6.2831*(x+vec3(0.,.33,.67))),0.,1.)*pow(1.-nv,1.5)*${ice ? '.06' : flake ? '.13' : '.24'};
      vec3 H=normalize(uSun-d), h2=normalize(vec3(-.45,.75,.55)-d); c+=vec3(1.,.94,.84)*pow(max(dot(n,H),0.),${ice ? '160.)*2.6' : shard ? '400.)*2.' : '260.)*7.'}+vec3(.85,.94,1.)*pow(max(dot(n,h2),0.),120.)*${ice ? '.5' : shard ? '.25' : '2.4'};
      c*=1.+uGlow*${flake ? '(.45*exp(-vk.x*.8)+.05)' : '.2'}; c*=mix(vec3(1.),uTint,.3); gl_FragColor=vec4(c,1.); }` });
}

const tri = (P, a, b, c) => P.push(...a, ...b, ...c);
// double pyramid: outline at z=0, ridge at the front and at the back
function bipyramid(outline, ridge, h) { const P = [], n = outline.length; for (let i = 0; i < n; i++) { const a = [...outline[i], 0], b = [...outline[(i + 1) % n], 0]; tri(P, a, b, [...ridge, h]); tri(P, b, a, [...ridge, -h]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return g; }

// Snowflake: six arms, side branches, crystals at the tips. aO: xyz is where a piece grows from, w is its turn
export function snowflakeGeometry(R = 2.35) {
  const G = [];
  // l: length, w: half width at the widest point, k: where that point is
  const spike = (x, y, an, l, w, k, h, t, z = 0) => { const g = bipyramid([[0, 0], [l * k, -w], [l, 0], [l * k, w]], [l * k * .82, 0], h); g.rotateZ(an); g.translate(x, y, z); const q = markEdges(g), n = q.attributes.position.count, o = new Float32Array(n * 4); for (let i = 0; i < n; i++) o.set([x, y, z, t], i * 4); q.setAttribute('aO', new THREE.BufferAttribute(o, 4)); G.push(q); };
  for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), P = (f) => [c * R * f, s * R * f];
    spike(0, 0, a, R * .80, .115, .30, .13, 0); spike(...P(.62), a, R * .40, .225, .52, .15, .42);          // main arm and its end crystal
    spike(...P(.60), a + .30, R * .20, .055, .6, .07, .58, .02); spike(...P(.60), a - .30, R * .20, .055, .6, .07, .58, -.02);
    spike(0, 0, a + Math.PI / 6, R * .30, .10, .45, .12, .06);                                                  // star in the middle
    for (const [f, l, w, t] of [[.27, .20, .055, .18], [.40, .33, .075, .28], [.53, .37, .085, .38], [.655, .25, .065, .5]]) for (const y of [-1, 1]) { const an = a + y * Math.PI / 3, [px, py] = P(f), L = R * l; spike(px, py, an, L, w, .68, w * .95, t);
      for (const [q, m] of [[.38, .34], [.60, .30], [.80, .2]]) for (const v of [-1, 1]) { if (v * y > 0 && q > .7) continue; spike(px + Math.cos(an) * L * q, py + Math.sin(an) * L * q, an + v * .92, L * m, w * .42, .62, w * .5, t + .1 + q * .08, v * .012); } } }
  return mergeGeometries(G);
}
// Shard: flat front and back, and a bevel
export function shardGeometry() {
  const K = [[0, 1.25], [.62, .30], [.62, -.12], [0, -1.25], [-.62, -.30], [-.62, .12]], k = .80, z = .15, P = [], n = 6, I = K.map(([x, y]) => [x * k, y * k]);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = [...K[i], 0], b = [...K[j], 0], c = [...I[i], z], d = [...I[j], z], e = [...I[i], -z], f = [...I[j], -z]; tri(P, a, c, b); tri(P, b, c, d); tri(P, a, b, e); tri(P, b, f, e); tri(P, c, [0, 0, z], d); tri(P, e, f, [0, 0, -z]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return markEdges(g);
}
// Hewn block of ice: a ball cut by random planes
export function boulderGeometry(r, planes = 13, detail = 5) {
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, v = new THREE.Vector3(), T = Array.from({ length: planes }, () => ({ n: new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize(), d: .52 + r() * .30 }));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const t of T) { const q = v.dot(t.n) - t.d; if (q > 0) v.addScaledVector(t.n, -q); } p.setXYZ(i, v.x, v.y, v.z); } return markEdges(g);
}

// Drops: each one is a small lens, an instanced ball
export function buildDrops(count, cubeU, Q) {
  const U = { ...cubeU, uTint: { value: new THREE.Color(1, 1, 1) } }, g = new THREE.IcosahedronGeometry(1, Q.lite ? 4 : 6);
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w,n; void main(){ mat4 m=modelMatrix*instanceMatrix; vec4 q=m*vec4(position,1.); w=q.xyz; n=mat3(m)*(normal/vec3(dot(m[0].xyz,m[0].xyz),dot(m[1].xyz,m[1].xyz),dot(m[2].xyz,m[2].xyz))); gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: `varying vec3 w,n; uniform vec3 uTint; ${CAUSTICS} ${SURROUNDINGS}
    void main(){ vec3 d=normalize(w-cameraPosition),N=normalize(n); float nv=max(dot(-d,N),0.),k=1.-nv; vec3 a=refract(d,N,1./1.33); vec3 n2=normalize(N+a*2.*dot(-a,N)); vec3 r=refract(a,-n2,1.29),g=refract(a,-n2,1.33),b=refract(a,-n2,1.37); if(dot(r,r)<.01||dot(g,g)<.01||dot(b,b)<.01) r=g=b=reflect(a,-n2);
      vec3 c=vec3(surroundings(w,r,1.).r,surroundings(w,g,1.).g,surroundings(w,b,1.).b); c*=mix(1.,.55,smoothstep(.45,.75,k)); c=mix(c,surroundings(w,reflect(d,N),0.),.03+.97*pow(k,4.)); c+=vec3(.9,.97,1.05)*pow(k,3.)*.45;
      vec3 H=normalize(uSun-d),h2=normalize(vec3(-.45,.75,.55)-d); c+=vec3(1.,.95,.86)*pow(max(dot(N,H),0.),500.)*18.+vec3(.9,.96,1.)*pow(max(dot(N,h2),0.),160.)*2.5; float q=pow(max(dot(-N,normalize(uSun+vec3(0.,.0,-.9))),0.),9.); c+=vec3(1.,.97,.9)*q*.7; gl_FragColor=vec4(c*mix(vec3(1.),uTint,.3),1.); }` });
  const m = new THREE.InstancedMesh(g, mat, count); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return { m, U };
}
