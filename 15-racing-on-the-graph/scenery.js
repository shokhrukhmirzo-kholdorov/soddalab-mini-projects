// Scenery: a ring of snowy mountains, fog, a layer of clouds and mirror-like ice
import * as THREE from 'three';
import { mulberry32, pattern, swap, NOISE, ease } from '../shared/utils.js';

export const FOG = new THREE.Color().setRGB(.50, .555, .635);
export const SUN = new THREE.Vector3(.30, .52, .80).normalize();
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
const mountainNoise = (x, z) => {                                 // ridged noise in several layers
  const wx = x + 90 * n2(x * .005, z * .005), wz = z + 90 * n2(x * .005 + 9, z * .005 + 4); let a = 1, f = .0040, s = 0, w = 1;
  for (let i = 0; i < 7; i++) { let r = 1 - Math.abs(2 * n2(wx * f + i * 7.3, wz * f + i * 3.1) - 1); r = Math.pow(r, i ? 1.5 : 1.25) * w; w = Math.min(1, .25 + r * 1.1); s += r * a; a *= .46; f *= 2.13; }
  return s;
};

export function mountains(Q) {
  const nt = Q.low ? 480 : 860, nr = Q.low ? 40 : 66, R0 = 360, R1 = 900, p = [], ix = [];
  for (let i = 0; i <= nt; i++) for (let j = 0; j <= nr; j++) {
    const a = i / nt * Math.PI * 2, r = R0 + (R1 - R0) * j / nr, ax = (i === nt ? 0 : a), x = Math.cos(ax) * r, z = Math.sin(ax) * r, e = ease(R0, 590, r) * (1 - .55 * ease(650, R1, r));
    p.push(x, -14 + e * (mountainNoise(x, z) * 158 - 50) * (.96 + .22 * Math.sin(ax * 3 + 1.2) * Math.sin(ax * 2 + .4)), z);
  }
  for (let i = 0; i < nt; i++) for (let j = 0; j < nr; j++) { const a = i * (nr + 1) + j, b = a + nr + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: FOG }, uQ: { value: SUN }, uPower: { value: 1 } }, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP,vN; varying float vD; void main(){ vP=position; vN=normal; vec4 q=modelViewMatrix*vec4(position,1.); vD=length(q.xyz); gl_Position=projectionMatrix*q; }',
    fragmentShader: `uniform vec3 uT,uQ; varying vec3 vP,vN; varying float vD; ${NOISE}
      void main(){ vec3 n=normalize(vN); if(n.y<0.) n=-n; float f=fb3(vP*.055), f2=fb3(vP*.19+4.); vec3 d=vec3(n3(vP*.11)-.5,0.,n3(vP*.11+31.)-.5)+.6*vec3(n3(vP*.31)-.5,0.,n3(vP*.31+17.)-.5); n=normalize(n+d*.75);
       float vertical=1.-n.y; float stone=smoothstep(.30,.46,vertical+(f-.5)*.6+(f2-.5)*.45); vec3 snow=vec3(.80,.86,.96), t=mix(vec3(.055,.07,.10),vec3(.17,.19,.24),f2);
       float l=max(dot(n,normalize(uQ+vec3(0.,.1,0.))),0.); vec3 c=mix(snow,t,stone)*(vec3(.20,.25,.35)+vec3(1.02,.94,.84)*l*.92);
       float hz=1.-exp(-vD*.00050), q=exp(-max(vP.y-8.,0.)*.034-.5*(f-.5)); float k=clamp(1.-(1.-hz)*(1.-q*.96),0.,1.); gl_FragColor=vec4(mix(c,uT,k),1.); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
export function sky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uT: { value: FOG } }, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 uT; varying vec3 vD; ${NOISE} void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); float b=fb3(vec3(d.xz/(d.y+.22)*1.3,2.)); vec3 yu=vec3(.30,.37,.48); vec3 c=mix(uT,yu,smoothstep(.10,.62,y)); c=mix(c,vec3(.56,.61,.68),smoothstep(.45,.75,b)*smoothstep(.12,.4,y)*.55); gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(980, 40, 24), m); o.renderOrder = -5; o.frustumCulled = false; return o;
}

// ---------- pieces of cloud: four shapes in one texture; r = density, g = light ----------
let cloudT = null;
export function cloudTexture() {
  if (cloudT) return cloudT; const n = 128, W = n * 2, d = new Uint8Array(W * W * 4), H = new Float32Array(n * n);
  const fb = (x, y) => { let a = .5, s = 0; for (let i = 0; i < 6; i++) { s += a * n2(x, y); x = x * 2.03 + 5.1; y = y * 2.03 + 1.7; a *= .52; } return s; };
  for (let c = 0; c < 4; c++) {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / n * 2 - 1, y = j / n * 2 - 1, r = Math.hypot(x, y * 1.05), w = fb(x * 1.6 + c * 13, y * 1.6 + 7), q = fb(x * 2.2 + w * 1.6 + c * 31, y * 2.2 + w * 1.6); H[j * n + i] = Math.max(0, Math.min(1, (q * 1.75 - .30 - r * r * .95) * 1.7)) * ease(1, .72, r); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let s = 0; for (let k = 1; k < 9; k++) { const a = Math.max(0, i - k), b = Math.min(n - 1, j + k); s += H[b * n + a]; }   // light falling from the upper left
      const o = (((c >> 1) * n + j) * W + (c & 1) * n + i) * 4; d[o] = H[j * n + i] * 255; d[o + 1] = Math.exp(-s * .22) * 255; d[o + 3] = 255;
    }
  }
  cloudT = new THREE.DataTexture(d, W, W); cloudT.magFilter = THREE.LinearFilter; cloudT.minFilter = THREE.LinearMipmapLinearFilter;
  cloudT.generateMipmaps = true; cloudT.needsUpdate = true; return cloudT;
}
// q: [{x,y,z,o (size),a (density)}]
export class Clouds extends THREE.Mesh {
  constructor(n, { fog = 1, ground = true, stretch = 1 } = {}) {
    const g = new THREE.InstancedBufferGeometry(), a = new THREE.PlaneGeometry(1, 1); g.index = a.index;
    g.setAttribute('position', a.attributes.position); g.setAttribute('uv', a.attributes.uv); g.instanceCount = n;
    g.setAttribute('aJ', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.setAttribute('aX', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    const u = { uB: { value: cloudTexture() }, uT: { value: FOG }, uZ: { value: fog }, uStretch: { value: stretch }, uGround: { value: ground ? 1 : 0 }, uColor: { value: new THREE.Vector4(1, .2, .1, 0) }, openU: { value: new THREE.Color(.92, .94, .98) }, uShadow: { value: new THREE.Color(.42, .48, .58) } };
    super(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
      vertexShader: `uniform float uStretch; attribute vec4 aJ; attribute vec3 aX; varying vec2 vU; varying float vA,vY,vD; varying vec2 vC;
        void main(){ vec4 c=viewMatrix*vec4(aJ.xyz,1.); float r=aX.y, co=cos(r), si=sin(r); vec2 p=mat2(co,si,-si,co)*position.xy*vec2(uStretch,1.)*aJ.w; c.xy+=p; vec4 w=inverse(viewMatrix)*c; vY=w.y; vD=length(c.xyz); vU=uv; vA=aX.x*smoothstep(1.5,9.,vD/max(.35,aJ.w*.12)); vC=vec2(mod(aX.z,2.),floor(aX.z/2.))*.5; gl_Position=projectionMatrix*c; }`,
      fragmentShader: `uniform sampler2D uB; uniform vec3 uT,openU,uShadow; uniform float uZ,uGround; uniform vec4 uColor; varying vec2 vU,vC; varying float vA,vY,vD;
        void main(){ vec4 t=texture2D(uB,clamp(vU,.01,.99)*.5+vC); float a=t.r*vA*mix(1.,smoothstep(.0,7.,vY),uGround); if(a<.004) discard; vec3 c=mix(uShadow,openU,t.g); c=mix(c,uT,(1.-exp(-vD*.0042))*uZ); c+=uColor.rgb*uColor.a*(1.-t.g*.5); gl_FragColor=vec4(c,a); }` }));
    this.frustumCulled = false; this.n = n; this.u = u; this.renderOrder = 3;
  }
  place(i, x, y, z, o, a, turn = 0, kind = i % 4) { const J = this.geometry.attributes.aJ, E = this.geometry.attributes.aX; J.setXYZW(i, x, y, z, o); E.setXYZ(i, a, turn, kind); }
  dispatch() { this.geometry.attributes.aJ.needsUpdate = this.geometry.attributes.aX.needsUpdate = true; }
}

// ---------- ice: cracks, snowy patches and a stretched mirror reflection ----------
export class Mirror {
  constructor(hide) { this.hide = hide; this.rt = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.m = new THREE.Matrix4(); }
  resize(w, h, k) { this.rt.setSize(Math.max(32, Math.round(w * k)), Math.max(32, Math.round(h * k))); }
  draw(r, camera, scene) {
    const c = this.cam, A = new THREE.Matrix4().makeScale(1, -1, 1), B = new THREE.Matrix4().makeScale(-1, 1, 1);
    c.projectionMatrix.copy(camera.projectionMatrix); c.matrixWorld.copy(A).multiply(camera.matrixWorld).multiply(B);
    c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.elements[8] *= -1;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.m.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const e = this.hide.map((o) => o.visible); for (const o of this.hide) o.visible = false;
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(null); this.hide.forEach((o, i) => { o.visible = e[i]; });
  }
}
export function iceGround(mirror) {
  const u = { uMirror: { value: mirror.rt.texture }, uMirrorM: { value: mirror.m }, uIz: { value: new THREE.Vector4(0, 0, 0, 0) }, uIzR: { value: new THREE.Color(1, .05, .06) }, uGold: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const m = pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, metalness: 0, envMapIntensity: .22 }), 'gp-ice', `
    vec3 q=vec3(vW.xz,0.); float uz=length(vW-cameraPosition); float ya=1.-smoothstep(30.,130.,uz);
    vec3 bq=q*.16; bq.xy+=.10*vec2(n3(q*1.1),n3(q*1.1+9.))+.035*vec2(n3(q*4.),n3(q*4.+9.)); float y1=crack(vec3(bq.xy,.5)), a1=length(fwidth(bq.xy))+.004; float k1=1.-smoothstep(.006,.022+a1*.8,y1);
    vec3 cq=q*.62; cq.xy+=.14*vec2(n3(q*2.2),n3(q*2.2+5.)); float y2=crack(vec3(cq.xy,.5)), a2=length(fwidth(cq.xy))+.004; float k2=(1.-smoothstep(.004,.02+a2,y2))*smoothstep(.45,.65,n3(q*.12+3.));
    float d1=fb3(q*.05), d2=fb3(q*.45), d3=n3(q*9.); d3=mix(d3,.5,smoothstep(.02,.12,length(fwidth(q.xy)))); float snow=smoothstep(.40,.62,d1*.6+d2*.5);
    vec3 c=mix(vec3(.30,.36,.45),vec3(.60,.64,.70),snow); c*=.90+.12*d2+.10*(d3-.5); float yo=max(k1*.75,k2*.42)*mix(.45,1.,ya); c=mix(c,vec3(.86,.89,.94),smoothstep(.02,.10,y1)*(1.-smoothstep(.10,.22,y1))*.35*ya); c*=1.-.48*yo;
    diffuseColor.rgb=c; slR=mix(.55,1.35,snow)+.2*d3; slH=(d2*.02+d3*.003-yo*.02)*ya; iceQ=snow;`,
    { uniforms: u, relief: 1, head: 'uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform vec4 uIz,uGold; uniform vec3 uIzR; varying vec3 vW; float iceQ=0.;' });
  const single = m.onBeforeCompile; m.onBeforeCompile = (sh) => {
    single(sh); sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vW;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec4 q=uMirrorM*vec4(vW,1.); vec2 k=q.xy/q.w; vec3 vd=normalize(cameraPosition-vW); float fr=.07+.36*pow(1.-max(vd.y,0.),3.); vec2 px=1./vec2(textureSize(uMirror,0)); vec3 a=vec3(0.); float sw=0., hh=h12(gl_FragCoord.xy)-.5;
        float ti=n3(vec3(vW.xz*vec2(.9,.22),1.))-.5; for(int i=0;i<9;i++){ float f=float(i)-4.+hh; float w=exp(-f*f*.09); a+=min(textureLod(uMirror,k+vec2(ti*7.,f*6.)*px,2.4).rgb,vec3(4.))*w; sw+=w; } a/=sw;
        float kk=fr*mix(1.,.45,iceQ); totalEmissiveRadiance+=a*kk; diffuseColor.rgb*=1.-kk*.75;
        float dz=abs(vW.z-uIz.x), ic=smoothstep(uIz.y-.6,uIz.y,vW.x)*(1.-smoothstep(uIz.z-2.,uIz.z,vW.x)); totalEmissiveRadiance+=uIzR*uIz.w*ic*(exp(-dz*4.2)*.62+exp(-dz*1.1)*.16)*(.7+.5*iceQ);
        float r=length((vW.xz-uGold.xz)*vec2(1.,.6)); totalEmissiveRadiance+=vec3(1.,.68,.28)*uGold.w*(exp(-r*.55)*.8+exp(-r*.12)*.18); }`);
  };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1700, 1700).rotateX(-Math.PI / 2), m); o.receiveShadow = true; o.u = u; o.frustumCulled = false; return o;
}
// placement of the permanent cloud layer
export function cloudLayerOf(Q) {
  const r = mulberry32(61), n = Q.low ? 58 : 104, b = new Clouds(n, { stretch: 2.1 }), J = [];
  for (let i = 0; i < n; i++) {
    const t = i % 8; let x = -90 + r() * 640, y, z, o, a;
    if (t < 4) { z = -110 - r() * 200; o = 34 + r() * 46; y = -3 + r() * 13; a = .45 + r() * .35; }                     // back wall
    else if (t < 6) { z = -34 - r() * 60; o = 16 + r() * 22; y = -1 + r() * 5; a = .30 + r() * .25; }                 // behind the road, low
    else if (t < 6.5 && i % 16 === 6) { x = 440 + r() * 170; z = -90 + r() * 170; o = 30 + r() * 34; y = -2 + r() * 8; a = .5; }        // after the ring
    else { const side = r() < .62 ? -1 : 1; x = 352 + r() * 110; z = side * (13 + r() * 30) - 2; o = 13 + r() * 14; y = 1.5 + r() * 5; a = .8; }                         // before the finish
    J.push([x, y, z, o, a, r() * 6.28, r() * 6.28]);
  }
  J.sort((p, q) => p[2] - q[2]);
  b.update = (wave) => { J.forEach((j, i) => b.place(i, j[0] + wave(1, j[6]) * 5, j[1] + wave(1, j[5]) * .8, j[2], j[3], j[4], Math.sin(j[5]) * .12, i % 4)); b.dispatch(); };
  return b;
}
