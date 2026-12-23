// Hard surfaces (leather, carved casing, metal, marble, glow) from one shader: only the kind uniform differs
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pattern } from '../shared/utils.js';

export const KIND = { plain: 0, leather: 1, carving: 2, marble: 3, ray: 4 };
export const MIRROR = { tMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uRay: { value: 1 } };

const CODE = `
  float fw=length(fwidth(vP));
  if(uKind==1){
    float a=crack(vP*17.), s=1.-smoothstep(.02,.12,fw); slH=(smoothstep(0.,.34,a)*.010+n3(vP*9.)*.012)*s; diffuseColor.rgb*=.62+.55*smoothstep(0.,.3,a); slR=1.15-.35*smoothstep(.1,.5,a);
  } else if(uKind==2){
    float f=vQ.x, i=floor(f), u=f-i, pw=max(fwidth(f),.0001);
    float edge=1.-smoothstep(.004,.020+pw,min(u,1.-u)); float kick=pow(u,1.6);
    slH=(kick*.075-edge*.02)*vQ.y+fb3(vP*14.)*.004; float dog=fb3(vP*5.+i*3.);
    diffuseColor.rgb*=.55+.9*kick*dog; slR=mix(1.25,.75,kick);
    float copper=edge*vQ.y*(.35+.65*smoothstep(.35,.62,fb3(vP*2.2+9.)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.36,.20),copper); slR=mix(slR,.6,copper); totalEmissiveRadiance+=vec3(1.0,.30,.16)*copper*.20*uRay;
  } else if(uKind==3){
    vec3 p=vP*.55; float w=fb3(p*1.3+3.); float a=abs(sin(dot(p,vec3(1.1,.9,-.7))*1.4+w*7.5)), b=abs(sin(dot(p,vec3(-1.9,2.3,1.6))+w*12.)), c=abs(sin(dot(p,vec3(3.1,1.2,-2.6))+fb3(p*3.)*9.));
    float roof=pow(1.-a,34.)*.8+pow(1.-b,46.)*.5+pow(1.-c,60.)*.45; roof*=.15+1.2*smoothstep(.38,.7,fb3(p*2.1+7.));
    diffuseColor.rgb=mix(diffuseColor.rgb*(.6+.8*w),vec3(.17,.13,.20),clamp(roof,0.,1.)*.7); slR=1.+roof*.8;
    if(vNo.y>.7){
      vec4 q=uMirrorM*vec4(vP,1.); vec2 s=q.xy/q.w; vec3 V=normalize(uCam-vP); float f=.07+.62*pow(1.-clamp(V.y,0.,1.),3.);
      s+=(vec2(n3(vP*3.),n3(vP*3.+9.))-.5)*.006; float o=h12(gl_FragCoord.xy); vec3 r=vec3(0.); float jw=0.;
      for(int i=0;i<7;i++){ float k=(float(i)+o)/7.; vec2 d=vec2((h12(vec2(float(i),o*7.))-.5)*.006,(k-.35)*.075*uArc); float g=1.-abs(k-.35); r+=min(textureLod(tMirror,s+d,1.5+k).rgb,vec3(4.))*g; jw+=g; }
      r/=jw; float yo=dot(r,vec3(.3,.5,.2)); r*=yo/(yo+.075);      // reflects bright objects instead of a dim haze
      totalEmissiveRadiance+=r*f*(1.-.35*clamp(roof,0.,1.))*vec3(1.,.93,1.02);
    }
  } else if(uKind==4){ totalEmissiveRadiance+=diffuseColor.rgb*(1.6+.5*sin(vP.y*3.))*uRay; }
`;

export function mat(kind, { r = .5, m = 0, env = 1 } = {}) {
  const o = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: r, metalness: m, envMapIntensity: env });
  return pattern(o, 'hard', CODE, { relief: 1, uniforms: { ...MIRROR, uKind: { value: KIND[kind] }, uArc: { value: 1 } }, head: 'uniform int uKind; uniform sampler2D tMirror; uniform mat4 uMirrorM; uniform vec3 uCam; uniform float uRay,uArc;' });
}
// gives the geometry a color and puts it in place
export function part(g, color, { p, r, m } = {}) {
  g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  if (r) g.rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]); if (p) g.translate(...p); if (m) g.applyMatrix4(m); return g;
}
export const unite = (q) => mergeGeometries(q);
export const lathe = (p, n = 64) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);

// sweeps a closed section along a path: path(u,o) is a point, the section is [[a,b],..] (a along the normal, b along z), scale(u) -> [ka,kb]
export function sweep(path, n, isCut, layer = () => [1, 1], uvF = null) {
  const m = isCut.length, P = [], N = [], U = [], ix = [], a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1), o = new THREE.Vector3(), no = new THREE.Vector3(), bi = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const u = i / n; path(u, o); path(Math.min(1, u + .002), a); path(Math.max(0, u - .002), b); t.subVectors(a, b).normalize(); no.crossVectors(z, t).normalize(); bi.crossVectors(t, no); const [ka, kb] = layer(u);
    for (let j = 0; j <= m; j++) { const [x, y] = isCut[j % m]; P.push(o.x + no.x * x * ka + bi.x * y * kb, o.y + no.y * x * ka + bi.y * y * kb, o.z + no.z * x * ka + bi.z * y * kb); N.push(0, 0, 0); U.push(...(uvF ? uvF(u, x, y, j / m) : [j / m * 4, u * 6])); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j, w = q + m + 1; ix.push(q, q + 1, w, w, q + 1, w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals();
  const G = g.attributes.normal; for (let i = 0; i <= n; i++) { const q = i * (m + 1), w = q + m; o.fromBufferAttribute(G, q).add(a.fromBufferAttribute(G, w)).normalize(); G.setXYZ(q, o.x, o.y, o.z); G.setXYZ(w, o.x, o.y, o.z); }
  return g;
}
// points of a section shaped like a rounded rectangle
export function isCutSoft(a, b, r, q = 5) { const o = []; for (const [sx, sy, h] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= q; i++) { const t = (h + i / q) * Math.PI / 2; o.push([sx * (a / 2 - r) + Math.cos(t) * r, sy * (b / 2 - r) + Math.sin(t) * r]); } return o; }
