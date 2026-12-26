// The lake: clear water, a front of ice, cracked shiny ice, with the path of light and the fern frost on it
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { FAST_NOISE, LOOP_NOISE } from './noise.js';

// center line of the path; d: distance from the camera
export const PATH = /* glsl */`
  float pathX(float d){ float l=log(d); return d*(.105*sin(l*3.55-5.1)*smoothstep(5.2,2.2,l)*(.6+.4*smoothstep(1.,2.,l))); }`;

export function buildLake({ Q }) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 0 });
  const U = {
    uMirror: { value: rt.texture }, uTM: { value: new THREE.Matrix4() }, uIce: { value: 0 }, uMelt: { value: 0 }, uA: { value: new THREE.Vector4() }, uPath: { value: new THREE.Vector4(10, 10, 0, 0) },
    uDawn: { value: 0 }, uRing: { value: new THREE.Vector4(0, 0, 0, 0) }, uB: { value: 1 }, uEye: { value: new THREE.Vector3() }, uHouse: { value: new THREE.Vector4(0, 0, 1, 1) },
  };
  const MASK = /* glsl */`
    float kv(float x){ return x*x; }
    uniform float uIce,uMelt;
    float spread(vec2 p){ return length((p-vec2(-1.5,8.2))*vec2(1.,.92)); }
    float iceMask(vec2 p,out float edge){ float d=spread(p), n=fb3(vec3(p*.9,1.))*.55+fb3(vec3(p*3.7,4.))*.22; float l=log(1.+d)*(1.+.0)+n*.62-.3; float f=uIce*6.4; float a=smoothstep(f,f-.12,l);
      float e=fb3(vec3(p*.55,9.))*.72+fb3(vec3(p*2.6,2.))*.28; float b=smoothstep(uMelt*1.25-.22,uMelt*1.25-.12,e+.02); edge=exp(-kv((l-f+.05)/.10))*step(.02,uIce)*step(uIce,.985)+exp(-kv((e-uMelt*1.25+.16)/.05))*step(.02,uMelt)*step(uMelt,.98)*.6; return a*b; }`;
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: 'varying vec3 vW; varying vec4 vR; uniform mat4 uTM; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=uTM*w; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: LOOP_NOISE + PATH + MASK + /* glsl */`
      varying vec3 vW; varying vec4 vR; uniform sampler2D uMirror; uniform vec4 uA,uPath,uRing,uHouse; uniform float uDawn; uniform vec3 uEye;   // uB=1: the loops are not unrolled and the shader compiles fast
      vec2 vor(vec2 p){ vec2 n=floor(p),f=fract(p),mg,mr; float md=8.; for(int j=-uB;j<=uB;j++)for(int i=-uB;i<=uB;i++){ vec2 g=vec2(i,j),o=vec2(h12(n+g),h12(n+g+37.7)); vec2 r=g+o-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=g;} }
        float id=h12(n+mg+5.); md=8.; for(int j=-2*uB;j<=2*uB;j++)for(int i=-2*uB;i<=2*uB;i++){ vec2 g=mg+vec2(i,j),o=vec2(h12(n+g),h12(n+g+37.7)); vec2 r=g+o-f; if(dot(mr-r,mr-r)>.00001) md=min(md,dot(.5*(mr+r),normalize(r-mr))); } return vec2(md,id); }
      vec2 warp(vec2 p){ return p+vec2(n3(vec3(p*1.3,2.)),n3(vec3(p*1.3,8.)))*.20+vec2(n3(vec3(p*6.,3.)),n3(vec3(p*6.,6.)))*.045; }
      void main(){ vec2 p=vW.xz; vec3 V=normalize(uEye-vW); float d=length(uEye.xz-p), close=exp(-d*.045), edge; vec2 uv=vR.xy/vR.w;
        float fr=.02+.98*pow(1.-max(V.y,0.),5.), M=iceMask(p,edge);
        // water: small waves
        vec2 wave=vec2(n3(vec3(p*vec2(1.1,2.4),0.)+vec3(cos(uA.y),sin(uA.y),cos(uA.x))*1.1),n3(vec3(p*vec2(.9,3.1)+7.,0.)+vec3(sin(uA.y),cos(uA.y),sin(uA.x))*1.1))-.5;
        vec2 wave2=vec2(n3(vec3(p*vec2(3.,7.),0.)+vec3(cos(uA.z),sin(uA.z),2.)*1.2),n3(vec3(p*vec2(3.,7.)+5.,3.)+vec3(sin(uA.z),cos(uA.z),2.)*1.2))-.5;
        vec2 shift=(wave*.030+wave2*.012)*(.25+close);
        vec3 water=vec3(0.); for(int i=0;i<4;i++){ float k=float(i)-1.5; water+=textureLod(uMirror,uv+vec2(shift.x*.5,shift.y+k*.006*(1.+close)),1.).rgb; } water*=.25*(.66+.34*fr); water+=vec3(.001,.006,.011);
        // ice: cracks in several layers
        vec2 v0=vec2(0.); vec2 par=V.xz/max(V.y,.14); float nearK=exp(-d*.09);
        float thin=.0012+.0004*d, deep=0., mx=0.;
        for(int i=0;i<6*uB;i++){ float h=float(i); vec2 vi=vor(warp(i<5?(p-par*h*.042)*.42:p*1.35)+(i<5?0.:3.7)); if(i==0) v0=vi; else if(i<5) deep+=smoothstep(thin*(2.+h*1.2),0.,vi.x)*(1.-h*.19); else mx=vi.x; }
        float c0=smoothstep(thin*1.7,thin*.25,v0.x)*(.35+.9*n3(vec3(p*1.1,33.))); deep*=.27*exp(-d*.16);
        float my=smoothstep(thin*2.6,thin*.52,mx)*smoothstep(.50,.68,fb3(vec3(p*.6075,13.)))*.55*nearK;
        float plate=v0.y-.5, cloudy=smoothstep(.56,.80,fb3(vec3(p*.55,5.))), frost=smoothstep(.44,.72,fb3(vec3(p*1.7,3.)))*(.35+.65*fb3(vec3(p*24.,8.)));
        float rough=.45+.75*cloudy; vec2 nm=vec2(n3(vec3(p*1.7,21.)),n3(vec3(p*1.7,31.)))-.5+plate*vec2(.5,.35)+(vec2(n3(vec3(p*19.,1.)),n3(vec3(p*19.,5.)))-.5)*.22;
        nm*=.020*(.3+close); vec3 refl=vec3(0.); float lod=1.2+1.9*rough; for(int i=0;i<6;i++){ float k=(float(i)-2.5)/2.5; refl+=textureLod(uMirror,uv+vec2(nm.x,nm.y+k*.030*rough),lod).rgb*(1.15-.35*abs(k)); } refl/=5.7; refl/=1.+.75*max(refl.r,max(refl.g,refl.b));
        vec3 around=textureLod(uMirror,vec2(uv.x*.5+.25,.45),6.).rgb;
        vec3 inner=vec3(.002,.034,.046)+around*vec3(.05,.21,.17); inner*=.45+.9*plate*.6+1.1*smoothstep(.3,.75,fb3(vec3((p-par*.12)*.8,7.)));
        vec3 ice=refl*(.40+.55*fr)+inner*.62;
        vec3 white=vec3(.10,.30,.34)+around*vec3(.35,.75,.62)+vec3(.55,.26,.09)*uDawn*.55;
        ice=mix(ice,white*.50,frost*.26*(.35+nearK)); ice+=white*(c0*(.18+.95*nearK)+my*.8+deep*vec3(.40,1.05,.95)*1.2);
        vec2 uq=(p-uHouse.xy)*vec2(1.,.62); ice+=vec3(1.,.40,.09)*uHouse.z*exp(-dot(uq,uq)*uHouse.w)*(.16+.35*frost+c0*.8+deep*.8+.12*plate);
        // the path of the aurora
        float cx=pathX(d), e=.05*d, slope=(pathX(d+.05)-pathX(d-.05))/.1, off=abs((p.x)-cx)/sqrt(1.+slope*slope), w=.20+.014*d;
        float on=smoothstep(uPath.x,uPath.x*1.10,d)*smoothstep(uPath.y,uPath.y*.90,d)*uPath.z, ld=log(d);
        float grow=max(uPath.w,.001), o1=1./grow-1.; grow*=exp(-kv((ld-2.287)*14.)*o1-off*2./w*o1);   // at the click the streak grows from a point: length and brightness from zero
        float fiber=.65+.6*n3(vec3((p.x-cx)*5./w*.2,ld*9.,1.)+vec3(cos(uA.y),sin(uA.y),0.)*.9); float flow=.5+.5*sin(ld*12.-uA.z*2.);
        float core=exp(-kv(off/(w*.42))), ch=exp(-kv((off-w*.80)/(w*.16))), halo=exp(-off/(w*1.5));
        vec3 neon=vec3(.02,1.,.16), tone=mix(neon,vec3(.55,1.,.30),uDawn*.35);
        vec3 path=tone*(core*.42*fiber+ch*.60+halo*.17*(.8+.4*flow))+vec3(.35,1.,.4)*core*core*.16*fiber*(.6+.7*flow); path+=neon*(c0*.9+my*.6+deep*2.0)*exp(-off/(w*3.2))*.95;
        vec3 front=vec3(.04,.45,.12)*exp(-kv((ld-log(uPath.x*1.05))*9.))*exp(-off*2./w)*smoothstep(3.1,5.3,uPath.x)*2.+vec3(.35,1.,.5)*exp(-kv((ld-log(uPath.y*.95))*9.))*exp(-off*2./w)*step(uPath.y,170.)*2.; front*=uPath.z*grow; on*=grow;
        float hr=length((p-uRing.xy)); vec3 ring=neon*uRing.w*(exp(-kv((hr-uRing.z)*2.6))*(.35+c0*3.+my*2.)+exp(-hr*1.1)*.35);
        ice+=(path*on+front+ring);
        vec3 c=mix(water,ice,M); c+=vec3(.45,.95,1.)*edge*smoothstep(3.,7.,d)*(.10+.45*n3(vec3(p*9.,2.)))*(.30+nearK);
        // glints
        vec2 ug=fract(p*46.)-.5; float spark=pow(h12(floor(p*46.)),42.)*smoothstep(.30,.05,length(ug*vec2(1.,.8)))*1.6*smoothstep(12.,3.,d)*M*(.5+.5*sin(h12(floor(p*46.)+3.)*6.28+uA.z*2.)); c+=vec3(.7,1.,1.)*spark*1.6;
        vec3 far=textureLod(uMirror,vec2(uv.x,uv.y),3.).rgb; c=mix(c,far*.92,smoothstep(45.,260.,d));
        gl_FragColor=vec4(c,1.); }` });
  const g = new THREE.PlaneGeometry(700, 420); g.rotateX(-Math.PI / 2); g.translate(0, 0, -196);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -5;

  // the mirror camera
  const mirrorCam = new THREE.PerspectiveCamera(), dir = new THREE.Vector3(), target = new THREE.Vector3(), plane = new THREE.Plane(), tv = new THREE.Vector4(), qv = new THREE.Vector4(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  function drawMirror(renderer, scene, camera, hidden = []) {
    camera.updateMatrixWorld(); const wp = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld); dir.set(0, 0, -1).transformDirection(camera.matrixWorld); target.copy(wp).add(dir);
    mirrorCam.position.set(wp.x, -wp.y, wp.z); mirrorCam.up.set(0, 1, 0); mirrorCam.lookAt(target.x, -target.y, target.z);
    mirrorCam.near = camera.near; mirrorCam.far = camera.far; mirrorCam.updateMatrixWorld(); mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
    U.uTM.value.copy(bias).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse); U.uEye.value.copy(wp);
    plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, .0, 0)).applyMatrix4(mirrorCam.matrixWorldInverse); tv.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const pm = mirrorCam.projectionMatrix, e = pm.elements; qv.set((Math.sign(tv.x) + e[8]) / e[0], (Math.sign(tv.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); tv.multiplyScalar(2 / tv.dot(qv)); e[2] = tv.x; e[6] = tv.y; e[10] = tv.z + 1; e[14] = tv.w; mirrorCam.projectionMatrixInverse.copy(pm).invert();
    m.visible = false; const shown = hidden.map((o) => o.visible); hidden.forEach((o) => { o.visible = false; });
    const before = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate, ac = renderer.autoClear, tm = renderer.toneMapping; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(rt); renderer.render(scene, mirrorCam); renderer.setRenderTarget(before);
    renderer.shadowMap.autoUpdate = sh; renderer.autoClear = ac; renderer.toneMapping = tm; m.visible = true; hidden.forEach((o, i) => { o.visible = shown[i]; });
  }

  // fern frost: thin strips that grow like a fern
  const R = mulberry32(77), pz = [], at = [], ux = [], nn = [], id = [];
  const strip = (x, z, a, L, w, t0, t1, bend) => { const n = L > .3 ? 6 : 2, b = pz.length / 3; for (let i = 0; i <= n; i++) { const f = i / n, an = a + bend * f, px = x + Math.cos(a + bend * f * .5) * L * f, pzz = z + Math.sin(a + bend * f * .5) * L * f, ww = w * (1 - f * .85); for (const s of [-1, 1]) { pz.push(px - Math.sin(an) * ww * s, .006, pzz + Math.cos(an) * ww * s); at.push(t0 + (t1 - t0) * f); ux.push(s); nn.push(-Math.sin(an), Math.cos(an), ww); } if (i < n) { const k = b + i * 2; id.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } };
  // thorns: short uneven needles close along the branch; branch: a stem with sparse side branches
  const pointOn = (x, z, a, L, bend, f) => [x + Math.cos(a + bend * f * .5) * L * f, z + Math.sin(a + bend * f * .5) * L * f];
  const thorns = (x, z, a, L, w, t0, bend) => { for (let f = .06; f < .97; f += (.045 + .05 * R()) / L) for (const s of [-1, 1]) { if (R() < .22) continue; const [bx, shift] = pointOn(x, z, a, L, bend, f), l = Math.min(.17, L * .26) * Math.pow(1 - f, .45) * (.35 + .95 * R()), y = a + bend * f + s * (.72 + .3 * R()); strip(bx, shift, y, l, Math.max(w * .42, .0032), t0 + L * .30 * f, t0 + L * .30 * f + .05, -s * .2); if (l > .10 && R() < .6) strip(bx + Math.cos(y) * l * .5, shift + Math.sin(y) * l * .5, y + s * .8, l * .45, .003, t0 + L * .3 * f + .03, t0 + L * .3 * f + .07, 0); } };
  const branch = (x, z, a, L, w, t0, depth, bend) => {
    const T = L * .30; strip(x, z, a, L, w, t0, t0 + T, bend); thorns(x, z, a, L, w, t0, bend);
    if (depth) for (let f = .12, s = R() < .5 ? -1 : 1; f < .9; f += (.13 + .15 * R()) / L, s = R() < .8 ? -s : s) { const [bx, shift] = pointOn(x, z, a, L, bend, f), l = L * .44 * Math.pow(1 - f, .75) * (.45 + .75 * R()); if (l > .12) branch(bx, shift, a + bend * f + s * (.62 + .3 * R()), l, w * .62, t0 + T * f, depth - 1, -s * .35 * R()); }
  };
  const SEEDS = [[2.6, 5.3, -2.5, 2.3], [1.9, 7.3, -.55, 1.5], [-2.7, 4.6, -.35, 2.2], [-1.25, 7.5, 3.9, 1.3], [3.3, 1.6, -2.3, 2.6], [-3.6, 1.4, -.8, 2.6]];
  for (const [x, z, a, L] of SEEDS) { branch(x, z, a, L, .007 + .0016 * L, Math.log(1 + Math.hypot(x + 1.5, (z - 8.2) * .92)), z > 3 && !Q.lite ? 2 : 1, (R() - .5) * .7); if (!Q.lite || z > 5) branch(x, z, a + 2.2 + R(), L * .5, .005, Math.log(1 + Math.hypot(x + 1.5, (z - 8.2) * .92)), 1, (R() - .5) * .8); }
  const qg = new THREE.BufferGeometry(); qg.setAttribute('position', new THREE.Float32BufferAttribute(pz, 3)); qg.setAttribute('aT', new THREE.Float32BufferAttribute(at, 1)); qg.setAttribute('aX', new THREE.Float32BufferAttribute(ux, 1)); qg.setAttribute('aN', new THREE.Float32BufferAttribute(nn, 3)); qg.setIndex(id);
  const qm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uIce: U.uIce, uMelt: U.uMelt, uDawn: U.uDawn, uA: U.uA, uH: { value: 960 }, uGreen: { value: new THREE.Vector3(.2, 1, .7) } },
    vertexShader: 'attribute float aT,aX; attribute vec3 aN; uniform float uH; varying float vT,vX,vD,vQ; varying vec3 vW; void main(){ vT=aT; vX=aX; vec4 v=viewMatrix*vec4(position,1.); float px=1.7*-v.z/(projectionMatrix[1][1]*uH), k=max(aN.z,px); vQ=aN.z/k; vec3 q=position+vec3(aN.x,0.,aN.y)*aX*(k-aN.z); vW=q; v=viewMatrix*vec4(q,1.); vD=-v.z; vec4 c=projectionMatrix*v, c2=projectionMatrix*vec4(v.xyz*.97,1.); gl_Position=vec4(c.xy,c2.z/c2.w*c.w,c.w); }',
    fragmentShader: FAST_NOISE + /* glsl */`varying float vT,vX,vD,vQ; varying vec3 vW; uniform float uIce,uMelt,uDawn; uniform vec4 uA; uniform vec3 uGreen;
      void main(){ float f=uIce*6.4*1.02+uIce*.9, a, tip=exp(-(f-vT)*9.)*step(vT,f)*step(uIce,.98);
        float e=fb3(vec3(vW.xz*.55,9.))*.72+fb3(vec3(vW.xz*2.6,2.))*.28; a=step(vT,f)*smoothstep(uMelt*1.25-.10,uMelt*1.25,e+.06);
        float q=1.-min(vX*vX,1.)*.75, shimmer=.55+.75*n3(vec3(vW.xz*11.,4.)); vec3 c=mix(vec3(.55,.74,1.10),uGreen,.14)+vec3(.55,.25,.05)*uDawn;
        gl_FragColor=vec4(c*q*shimmer*(1.25+tip*1.5)*vQ*a*smoothstep(12.,3.5,vD),1.); }` });
  const frost = new THREE.Mesh(qg, qm); frost.frustumCulled = false; frost.renderOrder = -4;
  return { m, frost, U, rt, drawMirror, resize(w, h) { const k = Q.mirror; rt.setSize(Math.max(64, w * k | 0), Math.max(64, h * k | 0)); qm.uniforms.uH.value = h; } };
}
