// Mandarin peel: one long strip. Ball -> spring -> tree, all in the vertex shader.
import * as THREE from 'three';
import { pattern, swap, mulberry32, ease, lerp } from './utils.js';

export const SPLIT = 5, TREE_H = 3.3, TUR = 4.25, TAIL = .9;          // turns of the strip; height of the tree
const STRIP = /* glsl */`
uniform float uP,uT,uL,uW,uShow,uD;                    // peeling, tree, lift, swing, width of the tree
const float TURNS=6.2831853, PII=3.14159265, BW=PII/4., TURN=5.;
void strip(float s,float v,float h,out vec3 P,out vec3 N,out vec3 W,out float fr){
  float tm=(s*TURN-.5)*BW, a=(uP-s)*TURN, k=smoothstep(0.,.55,a); fr=max(k,uT);
  float edge=1.+fr*(.03*sin(s*113.+v*5.)+.015*sin(s*297.+v*3.+1.));
  float l=mix(clamp(tm+BW*v*edge,0.,PII)-tm,BW*v*edge*sqrt(clamp(min(s*30.,(1.-s)*16.),0.,1.)),fr);
  float g=.05+.95*sin(1.47*min(s/.9,1.))/sin(1.47), dm=max(0.,(s-.9)/.1);          // dm: the tail on the table
  l*=mix(mix(1.,mix(.64,.46,smoothstep(.5,4.,max(a,0.))),k),mix(.44,.62,g)*(1.+.12*dm)*uShow,uT);
  // ball
  float az0=TURNS*TURN*s, r0=sin(clamp(tm,-.6,3.7)), y0=.88+.88*cos(tm), b0=PII*.5-tm;
  // spring
  float tp=(uP*TURN-.5)*BW, yt=.88+.88*cos(clamp(tp,0.,PII)), J=2.02-yt, ap=max(a,0.);
  float r1=mix(1.25,.72,smoothstep(.4,4.2,ap))*mix(.4,1.,smoothstep(0.,.10,s))+.035*sin(ap*3.1-uW*2.)*k;
  float y1=yt+J*smoothstep(0.,1.05,ap)+mix(.80,.50,uP)*ap+uL+.045*sin(ap*2.3+uW*3.)*k, b1=.3+.16*sin(ap*1.7+uW);
  float az1=az0+TURNS*.42*ap*ap/(ap+.6)+.10*ap*sin(uW)*k;
  // tree
  float dq=dm*dm*uD, az2=TURNS*${TUR.toFixed(3)}*g+.40*dm+1.25*dq, r2=1.17*g+.62*dq, y2=.20+${TREE_H}*(1.-g)-.10*dm*dm+.42*dq*dm*dm*dm, b2=.34+.10*sin(s*31.)*(1.-dm)+.22*dm*uD-.20*uD*dm*dm*dm*dm;
  float r=mix(mix(r0,r1,k),r2,uT), y=mix(mix(y0,y1,k),y2,uT), az=mix(mix(az0,az1,k),az2,uT);
  float b=mix(mix(b0,b1,k),b2,uT), kp=mix(mix(1.,1.7,k),1.25,uT);
  vec3 o=vec3(cos(az),0.,sin(az)), T=vec3(-sin(az),0.,cos(az)); vec3 Y=vec3(0.,1.,0.);
  vec3 W0=o*sin(b)-Y*cos(b), N0=o*cos(b)+Y*sin(b);
  float cl=cos(kp*l), sl=sin(kp*l), yq=mix(.88,1.,fr);
  // dimple and creases of the whole fruit
  float th=clamp(tm+l,0.,PII), e1=exp(-th*th*14.), e2=exp(-th*th*5.), az9=az+uW*0.;
  float d=(-.085*e1+.022*e2*cos(az9*9.+1.3*sin(az9*2.)))*(1.-fr), dd=(.085*28.*th*e1-.22*th*e2*cos(az9*9.+1.3*sin(az9*2.)))*(1.-fr);
  N=N0*cl+W0*sl; W=W0*cl-N0*sl;
  float round2=(1.-smoothstep(.36,.5,abs(v))*.35*fr);   // rounded edges
  vec3 q=W0*sl/kp-N0*(1.-cl)/kp+N*(h*round2+d); N-=W*dd;
  P=o*r+Y*y+vec3(q.x,q.y*yq,q.z);
  vec3 Ts=normalize(T*max(r,.2)+Y*mix(0.,mix(-.07,-.35,uT),fr));   // slant of the strip
  N.y/=yq; N=normalize(N); N=normalize(N-Ts*dot(N,Ts)*fr);
}`;

function stripGeometry(NS) {
  // section: outer 9, edge, inner 5, edge; each is [v, h, kind]
  const K = [[]], T = .058;
  for (let i = 0; i <= 8; i++) K[0].push([i / 8 - .5, 0, i / 8]);
  K.push([[.5, 0, 1.4], [.5, -T, 1.6]], [], [[-.5, -T, 1.6], [-.5, 0, 1.4]]);
  for (let i = 0; i <= 5; i++) K[2].push([.5 - i / 5, -T, 2]);
  const p = [], n = [], uv = [], a = [], ix = []; let b = 0;
  const M = K.reduce((s, x) => s + x.length, 0);
  for (let i = 0; i <= NS; i++) for (const [j, Q] of K.entries()) for (const [v, h, t] of Q) {
    const s = i / NS, th = Math.min(Math.PI, Math.max(0, ((s * 5 - .5) + v) * Math.PI / 4)), z = s * 10 * Math.PI, R = 1 + h;
    p.push(Math.sin(th) * Math.cos(z) * R, Math.cos(th) * R, Math.sin(th) * Math.sin(z) * R); n.push(0, 1, 0); uv.push(s, t); a.push(v, h, j === 2 ? -1 : j === 1 ? 2 : j === 3 ? -2 : 1);
  }
  for (const Q of K) { for (let i = 0; i < NS; i++) for (let j = 0; j < Q.length - 1; j++) { const x = i * M + b + j, y = x + M; ix.push(x, y, x + 1, x + 1, y, y + 1); } b += Q.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix); return g;
}

const CALC = 'vec3 tP,tN,tW; float tF; strip(uv.x,aK.x,aK.y,tP,tN,tW,tF); if(aK.z<-1.5)tN=-tW; else if(aK.z<0.)tN=-tN; else if(aK.z>1.5)tN=tW;';
function materials(U) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .5, clearcoat: .9, clearcoatRoughness: .085, envMapIntensity: .32, specularIntensity: .16 });
  pattern(m, 'mandarin-peel', `
    float innerM=smoothstep(1.55,1.65,vQ.y), edge=step(1.2,vQ.y)*(1.-innerM), n=fb3(vP*3.1), m1=n3(vP*13.);
    // pores: dimples on a jittered grid
    vec3 c=vP*27.+n*1.2, i0=floor(c), f0=fract(c); float d=9.;
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z), w=g+.5+.36*(vec3(h13(i0+g),h13(i0+g+17.3),h13(i0+g+41.7))*2.-1.)-f0; d=min(d,dot(w,w)); }
    float pf=1.-smoothstep(.25,.75,length(fwidth(vP))*24.), ao=mix(smoothstep(-1.05,-.30,vP.y),1.,max(uT,vOpen)), pores=(1.-smoothstep(.0,.34,d))*pf, thin=smoothstep(.93,1.,vP.y);
    vec3 po=mix(vec3(.62,.066,.0001),vec3(.88,.178,.0002),clamp(n*1.1+m1*.2-.15,0.,1.)); po*=1.-.20*pores; po*=mix(.16,1.,ao); po=mix(po,vec3(.62,.30,.02),thin*.35);
    float fibre1=n3(vec3(vQ.x*420.,vP.y*7.,vP.x*7.)), par=fb3(vP*7.);
    vec3 e0=vP*6.+.7*vec3(n3(vP*4.),n3(vP*4.+3.),n3(vP*4.+6.)); float tr=1.-smoothstep(.0,.10,abs(n3(e0*vec3(2.,.9,2.))-.5)), t2=1.-smoothstep(.0,.13,abs(n3(e0*4.3)-.5)), gv=n3(vP*42.);   // fibres of the white pith
    vec3 pi=mix(vec3(.80,.36,.07),vec3(.95,.60,.22),clamp(par*.75+fibre1*.25+.12,0.,1.)); pi=mix(pi,vec3(1.,.78,.44),clamp(tr*.7+t2*.3,0.,1.)); pi*=.94+.08*gv; pi=mix(pi,vec3(.86,.40,.10),.30*smoothstep(.55,.8,n3(vP*3.6))*(1.-tr));
    vec3 ch=mix(vec3(.86,.19,.01),vec3(.95,.55,.20),smoothstep(1.43,1.49,vQ.y+.05*(fibre1-.5)));
    diffuseColor.rgb=mix(mix(po,ch,edge),pi,innerM);
    slH=(1.-max(innerM,edge))*(-pores*.0034+n*.02)+innerM*(par*.04+tr*.012+t2*.004+gv*.001); slR=mix(.92,2.3,max(innerM,edge)); slT=max(innerM,(1.-ao)*.95);
    float nq=abs(dot(normalize(vNormal),normalize(vViewPosition)));   // reddish on the shaded side; on the tree, light from inside
    totalEmissiveRadiance+=mix(vec3(.034,.004,0.),vec3(.05,.016,.001),innerM)+uT*mix(vec3(.23,.046,0.),vec3(.26,.080,.006),innerM)*(.55+.75*pow(1.-nq,1.5))*(.8+.5*n);`, { uniforms: U, head: 'float slT=0.; uniform float uT; varying float vOpen;' });
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s, R) => { base(s, R); let v = s.vertexShader;
    v = swap(v, '#include <common>', '#include <common>\nattribute vec3 aK; varying float vOpen;' + STRIP);   // vOpen: the strip has left the table, so the shadow below it goes away
    v = swap(v, '#include <beginnormal_vertex>', CALC + 'vOpen=tF; vec3 objectNormal=tN;');
    v = swap(v, '#include <begin_vertex>', 'vec3 transformed=tP;'); s.vertexShader = v;
    s.fragmentShader = swap(s.fragmentShader, '#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\n clearcoatNormal=normalize(mix(nonPerturbedNormal,normal,.55));');
    s.fragmentShader = swap(s.fragmentShader, '#include <lights_fragment_begin>', 'material.clearcoat*=(1.-slT)*smoothstep(-.05,.25,dot(clearcoatNormal,normalize(vViewPosition)));\n#include <lights_fragment_begin>');
    s.fragmentShader = swap(s.fragmentShader, '#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular*=1.-.92*slT; reflectedLight.indirectSpecular*=1.-.92*slT;\n clearcoatSpecularDirect*=vec3(1.,.80,.50); clearcoatSpecularIndirect*=vec3(.85,.55,.22); reflectedLight.directSpecular*=vec3(1.,.55,.18); reflectedLight.indirectSpecular*=vec3(1.,.50,.12);'); };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  d.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = swap(swap(s.vertexShader, '#include <common>', '#include <common>\nattribute vec3 aK;' + STRIP), '#include <begin_vertex>', CALC + 'vec3 transformed=tP;'); };
  d.customProgramCacheKey = () => 'mandarin-shadow'; return [m, d];
}

// drops of water: they move together with the strip
function drops(U, count, r) {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.SphereGeometry(1, 10, 6, 0, 6.2832, 0, 1.5708); g.index = b.index; g.attributes.position = b.attributes.position;
  const a = new Float32Array(count * 4); for (let i = 0; i < count; i++) { const th = Math.acos(1 - 2 * (.05 + r() * .72)) / Math.PI * 4 + .5, s = i % 6 ? Math.min(.97, th / 5) : .84 + .14 * r(); a.set([s, (r() - .5) * .8, .011 + Math.pow(r(), 2.6) * .044, r()], i * 4); }
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = count;
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aS; varying vec3 vN2,vV; ${STRIP}
      void main(){ vec3 P,N,W; float f; strip(aS.x,aS.y,0.,P,N,W,f); vec3 T=cross(N,W); float z=aS.z; vec3 q=position;
        vec3 L=(T*q.x+W*q.z*(1.+.35*aS.w))*z+N*q.y*z*.62; vec4 w=modelMatrix*vec4(P+L+N*.001,1.); vN2=normalize(mat3(modelMatrix)*(T*q.x+W*q.z+N*(q.y+.15))); vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vN2,vV; void main(){ vec3 n=normalize(vN2), v=normalize(vV); float nv=max(dot(n,v),0.), f=pow(1.-nv,3.);
      vec3 L=normalize(vec3(-.55,.75,.5)), H=normalize(L+v), L2=normalize(vec3(.8,.3,-.35)); float s=pow(max(dot(n,H),0.),420.)*22., s2=pow(max(dot(n,normalize(L2+v)),0.),200.)*.5;
      float inner=pow(max(dot(n,-normalize(vec3(-.55,.55,.2))),0.),1.6);
      vec3 c=vec3(1.,.93,.82)*s+vec3(.7,.75,.8)*s2+vec3(1.,.27,.015)*inner*1.0+vec3(.30,.10,.02)*f*.35; gl_FragColor=vec4(c,.10+.42*f); }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 3; return M;
}

function leafGeo() {
  const N = 26, K = 14, p = [], uv = [], ix = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) { const u = i / N, v = j / K * 2 - 1, e = .46 * Math.pow(Math.sin(Math.PI * Math.pow(u, .82)), .85) * (1 - .25 * u);
    p.push(u * 1.62 - .16 * u * u * u, .16 * Math.sin(u * 2.4) - .92 * u * u + .11 * Math.abs(v) * Math.sin(u * 3.1) + .018 * Math.sin(u * 34 + v * 2) * v * v, v * e); uv.push(u, v); }
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * (K + 1) + j, b = a + K + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function leaf() {
  const G = new THREE.Group();
  const bm = pattern(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .34, clearcoat: .7, clearcoatRoughness: .22, side: THREE.DoubleSide }), 'mandarin-leaf', `
    float u=vQ.x, v=vQ.y, av=abs(v), o=exp(-av*av*900.*(.3+u)), q=u*11.-av*3.4, y=exp(-pow(abs(fract(q)-.5)*2.*(1.2+av),2.)*60.)*(1.-av*.7), t=1.-smoothstep(.0,.22,crack(vec3(u*26.,v*9.,1.)));
    vec3 c=mix(vec3(.018,.10,.012),vec3(.06,.23,.025),fb3(vP*5.)); c=mix(c,vec3(.22,.42,.07),o*.6+y*.22); c=mix(c,vec3(.20,.24,.04),smoothstep(.93,1.,av)*.5); diffuseColor.rgb=c;
    slH=-o*.012-y*.005-t*.0008; slR=1.+.3*y; totalEmissiveRadiance+=c*.05;`);
  const b = new THREE.Mesh(leafGeo(), bm); b.castShadow = true; b.position.set(.02, .1, 0); G.add(b);
  const e = new THREE.CatmullRomCurve3([[0, -.06, 0], [0, .06, 0], [-.02, .16, .01], [-.07, .27, .03]].map((x) => new THREE.Vector3(...x)));
  const bg = new THREE.TubeGeometry(e, 14, .042, 9), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const k = Math.floor(i / 10) / 14, c = e.getPoint(k), f = 1 + .5 * Math.pow(Math.abs(k - .45) * 2, 3); bp.setXYZ(i, lerp(c.x, bp.getX(i), f), lerp(c.y, bp.getY(i), f), lerp(c.z, bp.getZ(i), f)); }
  const ym = pattern(new THREE.MeshStandardMaterial({ color: 0x5d6a2a, roughness: .7 }), 'mandarin-band', 'float a=fb3(vP*vec3(40.,9.,40.)); diffuseColor.rgb*=.5+a; slH=a*.02;');
  const s = new THREE.Mesh(bg, ym); s.castShadow = true; G.add(s);
  const qp = new THREE.Mesh(new THREE.CircleGeometry(.042, 10), new THREE.MeshStandardMaterial({ color: 0xb9a368, roughness: .8 })); qp.position.set(-.073, .272, .031); qp.rotation.set(-1.3, -.35, 0); G.add(qp);
  const g2 = new THREE.Mesh(new THREE.CylinderGeometry(.05, .10, .03, 5), ym); g2.position.y = .0; G.add(g2);
  return G;
}

export function peel(Q) {
  const U = { uP: { value: 0 }, uT: { value: 0 }, uL: { value: 0 }, uW: { value: 0 }, uShow: { value: .84 }, uD: { value: 1 } }, geo = stripGeometry(Q.lite ? 620 : 1150), r = mulberry32(12);
  const [m, d] = materials(U), M = new THREE.Mesh(geo, m); M.customDepthMaterial = d; M.castShadow = M.receiveShadow = true; M.frustumCulled = false;
  M.add(drops(U, Q.amount(300), r)); M.U = U;
  M.makeNew = () => { const U2 = { uP: { value: 0 }, uT: { value: 0 }, uL: { value: 0 }, uW: { value: 0 }, uShow: { value: .84 }, uD: { value: 1 } }, [m2, d2] = materials(U2), K = new THREE.Mesh(geo, m2);
    K.customDepthMaterial = d2; K.castShadow = K.receiveShadow = true; K.frustumCulled = false; K.add(drops(U2, Q.amount(300), mulberry32(12))); return K; };
  return M;
}
// a point on the axis of the strip in the tree shape (the same as in the shader)
export function treePoint(s, o = new THREE.Vector3()) {
  const g = .05 + .95 * Math.sin(1.47 * Math.min(s / TAIL, 1)) / Math.sin(1.47), az = 2 * Math.PI * TUR * g, r = 1.17 * g; o.set(Math.cos(az) * r, .20 + TREE_H * (1 - g), Math.sin(az) * r); o.az = az; o.g = g; o.r = r; return o;
}
// the point where the peel splits (for juice and sparks)
export function crack(p, o = new THREE.Vector3()) { p = Math.min(p, 1); const th = Math.max(.05, (p * 5 - .5) * Math.PI / 4), az = 10 * Math.PI * p; return o.set(Math.sin(th) * Math.cos(az), .88 + .88 * Math.cos(th), Math.sin(th) * Math.sin(az)); }
