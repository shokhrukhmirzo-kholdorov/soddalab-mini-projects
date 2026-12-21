// The snowy night behind the curtain: sky, hills, trees, snow and fireworks. It has its own light (stage lights do not affect it)
import * as THREE from 'three';
import { mulberry32, NOISE, ease } from './utils.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const FIREWORKS = [
  // time, x, y, z, colour
  [13.7, 3.4, 13.6, -40, [3.6, 1.5, .45]], [14.5, -4.3, 15.2, -44, [.6, 1.7, 4.2]], [15.3, 4.9, 15.6, -46, [3.8, .55, 1.0]],
  [16.1, -.6, 14.4, -42, [3.4, 2.5, 1.3]], [16.9, -5.0, 13.0, -40, [.5, 3.0, 1.5]], [17.3, 3.6, 14.4, -42, [2.6, .9, 3.6]],
];
const groundY = (x, z) => {
  const u = Math.max(-z - 3.6, 0);
  return -.12 + 2.5 * ease(3, 46, u) + .32 * Math.sin(x * .42 + z * .23) * ease(1, 9, u) + .5 * Math.sin(x * .17 - z * .13 + 2) * ease(6, 24, u);
};
const LIT = /* glsl */`
uniform vec3 uFlash; uniform vec3 uTree; uniform float uSway;
vec3 nightLight(vec3 N, vec3 P){
  vec3 moon=normalize(vec3(.5,.62,-.35)); float d=max(dot(N,moon)*.6+.4,0.);
  vec3 c=vec3(.10,.19,.42)*(.5+.5*N.y)+vec3(.34,.52,.95)*d*d*.75;
  vec3 l=uTree-P; float r2=dot(l,l); c+=vec3(1.5,.72,.26)*uSway*(.35+.65*max(dot(N,normalize(l)),0.))/(1.+r2*.32);
  return c+uFlash*(.35+.65*max(dot(N,normalize(vec3(0.,.8,-.5))),0.)); }
vec3 haze(vec3 c, float z){ return mix(c,vec3(.05,.11,.25)+uFlash*.08,1.-exp(-max(z-24.,0.)*.021)); }`;

export function buildNight(scene, Q) {
  const g = new THREE.Group(); scene.add(g);
  const AX = -1.25, AZ = -9.2, AH = 5.6, ay = groundY(AX, AZ) - .1;
  const U = { uFlash: { value: V3() }, uTree: { value: V3(AX, ay + 2.3, AZ + 1.4) }, uSway: { value: 1 }, uS: { value: 0 }, uF: { value: 0 }, uT: { value: 0 }, uPx: { value: 1000 } };

  // ---- sky ----
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.ShaderMaterial({ uniforms: U, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `varying vec3 vP; uniform vec3 uFlash; uniform float uS; ${NOISE}
      float qr(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*(1.-abs(2.*n3(vec3(p,3.))-1.)); p=p*2.03+7.3; a*=.5; } return s; }
      float hill(float x,float s,float a,float b){ return b+a*(fb3(vec3(x*s,s*7.,1.))*1.5+.22*abs(sin(x*s*2.3+a))-.2); }
      void main(){ float y=(vP.y-4.6)/20.; vec3 c=mix(vec3(.052,.125,.29),vec3(.006,.016,.062),smoothstep(-.02,.75,y));
        c+=vec3(.075,.07,.11)*exp(-max(y,0.)*9.);
        float nb=fb3(vec3(vP.xy*.11,2.)); c+=vec3(.03,.05,.13)*smoothstep(.45,.8,nb)*smoothstep(.1,.5,y);
        for(int k=0;k<2;k++){ float q=k==0?.9:.42; vec2 e=vP.xy/q; vec2 i=floor(e),f=fract(e)-.5; float h=h12(i+float(k)*31.); vec2 o=(vec2(h12(i+5.),h12(i+9.))-.5)*.7;
          float s=smoothstep(k==0?.10:.12,.0,length(f-o))*step(k==0?.80:.86,h); c+=vec3(.8,.9,1.2)*s*(.5+.5*sin(uS*floor(6.+h*20.)+h*90.))*smoothstep(.04,.3,y)*(k==0?1.6:.7); }
        vec2 m=vP.xy-vec2(6.8,16.2); float r=length(m); c+=vec3(.28,.4,.72)*(.5*exp(-r*.35)); float moon=smoothstep(1.06,.98,r); c=mix(c,vec3(1.12,1.12,1.1)*(.66+.4*fb3(vec3(m*1.5,4.))),moon);
        float t1=hill(vP.x,.07,7.,3.6), t2=hill(vP.x+20.,.12,4.6,3.2);
        for(int k=0;k<2;k++){ float t=k==0?t1:t2; float a=smoothstep(t+.05,t-.05,vP.y); float d=t-vP.y;
          vec2 w=vec2(vP.x*.30+vP.y*.16,vP.y*.24)+float(k)*5.; float shade=clamp(.42+(qr(w)-qr(w+vec2(.11,.07)))*2.6,0.,1.);
          vec3 mc=mix(vec3(.025,.055,.14),vec3(.20,.30,.54),shade); mc=mix(mc,vec3(.055,.12,.27),k==0?.5:.25); mc=mix(mc,vec3(.06,.125,.27),smoothstep(1.,7.,d)*.85);
          c=mix(c,mc+uFlash*.10,a); }
        gl_FragColor=vec4(c+uFlash*.05,1.); }` }));
  sky.position.set(0, 10, -62); g.add(sky);

  // ---- snowy ground ----
  const yg = new THREE.PlaneGeometry(64, 56, 200, 200); yg.rotateX(-Math.PI / 2); yg.translate(0, 0, -31.4); {
    const p = yg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i))); yg.computeVertexNormals(); }
  g.add(new THREE.Mesh(yg, new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: 'varying vec3 vP,vN; varying float vZ; void main(){ vP=position; vN=normal; vec4 m=modelViewMatrix*vec4(position,1.); vZ=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 vP,vN; varying float vZ; ${NOISE}${LIT}
      void main(){ float e=.12; vec3 q=vP*vec3(1.1,1.,1.8); float a=fb3(q),b=fb3(q+vec3(e,0,0)),c2=fb3(q+vec3(0,0,e)); vec3 N=normalize(vN+vec3(a-b,0.,a-c2)*1.1);
        vec3 c=nightLight(N,vP)*vec3(.86,.93,1.05)*(.42+.3*a); float s=h12(floor(vP.xz*38.)); c+=vec3(.7,.85,1.2)*step(.992,s)*(.5+.5*sin(uSway*9.+s*900.))*exp(-vZ*.03);
        float d=length((vP-vec3(uTree.x,vP.y,uTree.z-1.4)).xz); c*=.45+.55*smoothstep(.3,2.1,d); gl_FragColor=vec4(haze(c,vZ),1.); }` })));

  // ---- trees: clusters of needles ----
  const needle = (n, len, R) => { const P = [], N = [], T = [], a = V3(), b = V3(), c = V3(), d = V3(), nn = V3();
    for (let i = 0; i < n; i++) { const s = i / n, w = R() * 6.283, l = len * (.34 - .12 * s) * (.8 + .4 * R()); a.set(s * len, 0, 0); d.set(.75, Math.cos(w) * .62, Math.sin(w)).normalize(); b.copy(a).addScaledVector(d, l);
      c.crossVectors(d, V3(R() - .5, R() - .5, R() - .5)).normalize().multiplyScalar(len * .021); nn.set(.2, Math.cos(w), Math.sin(w)).normalize();
      for (const [q, k, t] of [[a, 1, 0], [a, -1, 0], [b, 0, 1]]) { P.push(q.x + c.x * k, q.y + c.y * k, q.z + c.z * k); N.push(nn.x, nn.y, nn.z); T.push(t); } }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1)); return o; };
  const needleMat = (snow) => new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
    vertexShader: `attribute float aT; attribute vec4 aI; varying vec3 vP,vN; varying float vZ,vT; varying vec4 vI; void main(){ vT=aT; vI=aI; vec4 w=instanceMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(instanceMatrix)*normal); vec4 m=viewMatrix*w; vZ=-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec3 vP,vN; varying float vZ,vT; varying vec4 vI; ${NOISE}${LIT}
      void main(){ float q=smoothstep(.25,.75,vN.y*.75+n3(vP*3.2)*.75-${(1 - snow).toFixed(2)}+.25*vI.x); vec3 al=mix(mix(vec3(.035,.12,.075),vec3(.09,.25,.13),vT)*(.6+.8*vI.y),vec3(.85,.92,1.05),q);
        vec3 c=nightLight(normalize(vN+vec3(vI.z,0.,vI.w)*.8),vP)*al*mix(.28,1.15,vI.x); c+=vec3(1.,.5,.16)*uSway*.0; gl_FragColor=vec4(haze(c,vZ),1.); }` });
  const core = [], D = new THREE.Object3D(), ex = V3(1, 0, 0), dirN = V3();
  const tree = (ox, moon, oz, H, dense, ol, R, bulb) => {
    core.push([ox, moon, oz, H]); const layers = Math.round(H * 3.1 * dense + 5);
    for (let k = 0; k < layers; k++) { const h = (k + .5) / layers, y0 = moon + H * (.09 + .9 * h), layerH = .9 * H / layers, rr = H * .33 * Math.pow(1 - h, .85) + .05 * H * .2, n = Math.round((7 + 17 * (1 - h)) * dense + 3), f0 = R() * 6.28;
      for (let j = 0; j < n; j++) { const y = y0 + (R() - .5) * layerH * 1.1, a = f0 + j / n * 6.283 + (R() - .5) * .5, r1 = rr * (.82 + .3 * R()), ca = Math.cos(a), sa = Math.sin(a), eg = -.42 + .75 * h * h;
        const m = Math.max(1, Math.round(r1 / (H * .062)));
        for (let i = 0; i < m; i++) { const s = (i + .55) / m, r = r1 * s, L = H * .105 * (1.15 - .35 * s) * (.85 + .3 * R());
          D.position.set(ox + ca * r, y + eg * r * .8 + .16 * r * s, oz + sa * r); dirN.set(ca, eg * .55 + .1 * s + (R() - .5) * .25, sa).normalize(); D.quaternion.setFromUnitVectors(ex, dirN); D.scale.setScalar(L); D.rotateX(R() * 6.28); D.updateMatrix(); ol.push([D.matrix.clone(), s, R(), ca, sa]); }
        if (bulb && R() < .52) bulb.push([ox + ca * r1 * 1.03, y + eg * r1 * .8 + .1 * r1 + .03, oz + sa * r1 * 1.03, R()]);
      } }
  };
  const inst = (geo, mat, ol) => { const m = new THREE.InstancedMesh(geo, mat, ol.length), A = new Float32Array(ol.length * 4); ol.forEach((o, i) => { m.setMatrixAt(i, o[0]); A.set(o.slice(1), i * 4); }); geo.setAttribute('aI', new THREE.InstancedBufferAttribute(A, 4)); m.frustumCulled = false; g.add(m); return m; };
  const R = mulberry32(77), big = [], small = [], bulbs = [];
  tree(AX, ay, AZ, AH, 1.35, big, R, bulbs); inst(needle(46, 1, R), needleMat(.52), big);
  for (let i = 0; i < 34; i++) { const z = -14 - 30 * Math.pow(R(), .8), side = R() < .5 ? -1 : 1, x = side * (1.6 + R() * (3.5 - z * .22)); tree(x, groundY(x, z) - .1, z, 2.6 + R() * 3.2, .62, small, R); }
  inst(needle(16, 1.6, R), needleMat(.72), small);
  // dark inner core so nothing shows through the tree
  { const o = [], m4 = new THREE.Matrix4(); for (const [x, y, z, H] of core) o.push(m4.clone().compose(V3(x, y + H * .52, z), new THREE.Quaternion(), V3(H * .2, H * .86, H * .2)));
    const kg = new THREE.ConeGeometry(1, 1, 28, 24); { const p = kg.attributes.position; for (let i = 0; i < p.count; i++) { const k = .8 + .4 * R(); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
    const om = new THREE.InstancedMesh(kg, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; varying float vZ; void main(){ vec4 w=instanceMatrix*vec4(position,1.); vP=w.xyz; vec4 m=viewMatrix*w; vZ=-m.z; gl_Position=projectionMatrix*m; }',
      fragmentShader: `varying vec3 vP; varying float vZ; ${NOISE}${LIT} void main(){ float k=n3(vP*vec3(9.,14.,9.)); gl_FragColor=vec4(haze(mix(vec3(.004,.012,.012),vec3(.016,.04,.035),k)*(1.+uSway),vZ),1.); }` }), o.length); o.forEach((m, i) => om.setMatrixAt(i, m)); om.frustumCulled = false; g.add(om); }
  const tm = new THREE.Mesh(new THREE.CylinderGeometry(.05, .17, AH * .95, 12), new THREE.MeshBasicMaterial({ color: 0x0b0705 })); tm.position.set(AX, ay + AH * .475, AZ); g.add(tm);

  // fairy lights: bright dot + halo
  const shade = (n) => ({ p: new Float32Array(n * 3), a: new Float32Array(n * 4) });
  const COLORS = [[2.6, 1.35, .42], [2.6, 1.35, .42], [2.6, .32, .18], [.45, 1.0, 2.6], [.4, 2.0, .7]];
  const cl = shade(bulbs.length + 1); bulbs.forEach((c, i) => { cl.p.set(c.slice(0, 3), i * 3); cl.a.set([...COLORS[Math.floor(c[3] * 5)], c[3]], i * 4); });
  const yy = ay + AH + .12; cl.p.set([AX, yy, AZ + .12], bulbs.length * 3); cl.a.set([1.1, .66, .22, 2], bulbs.length * 4);
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cl.p, 3)); cg.setAttribute('aR', new THREE.BufferAttribute(cl.a, 4));
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  g.add(new THREE.Points(cg, new THREE.ShaderMaterial({ uniforms: U, ...add,
    vertexShader: 'attribute vec4 aR; uniform float uPx,uS; varying vec3 vC; void main(){ float y=step(1.5,aR.w); vC=aR.rgb*(y>0.?1.1:.55+.45*sin(uS*floor(9.+aR.w*17.)+aR.w*60.)); vec4 m=viewMatrix*vec4(position,1.); m.z+=.1; gl_Position=projectionMatrix*m; gl_PointSize=mix(.42,1.9,y)*uPx/-m.z; }',
    fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; float s=smoothstep(.17,.10,d)*3.2+exp(-d*d*9.)*.55*(1.-d); gl_FragColor=vec4(vC*s,1.); }' })));
  { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? .13 : .31; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .05, bevelSize: .03, bevelThickness: .05, bevelSegments: 2 }), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.25, .36) })); m.position.set(AX, yy, AZ - .03); g.add(m); }

  // ---- snow ----
  const N = Q.snow, sp = new Float32Array(N * 3), sr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const z = -3.7 - 26 * Math.pow(R(), 1.3); sp.set([(R() - .5) * (9 - z * .55), R() * 14, z], i * 3); sr.set([R(), R(), R()], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aR', new THREE.BufferAttribute(sr, 3));
  const snow = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 aR; uniform float uF,uPx,uS; uniform vec3 uFlash; varying vec4 vC; void main(){ vec3 p=position; p.y=mod(p.y-uF*14.*floor(1.+aR.x*2.),14.)-.2; float a=uS*floor(3.+aR.y*4.)+aR.z*6.28; p.x+=.35*sin(a); p.z+=.25*cos(a);
      vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=max((.035+.05*aR.z*aR.z)*uPx/-m.z,1.5); vC=vec4(vec3(.62,.76,1.05)+uFlash*.6,.5+.5*aR.y); }`,
    fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC.rgb,vC.a*smoothstep(1.,.25,d)); }' })); snow.frustumCulled = false; g.add(snow);

  // ---- fireworks ----
  const NB = FIREWORKS.length, NR = 150, NT = Q.puffs, fp = [], fr = [];
  for (let b = 0; b < NB; b++) {
    for (let i = 0; i < NR; i++) { const y = 1 - 2 * (i + .5) / NR, r = Math.sqrt(1 - y * y), a = i * 2.39996, v = .8 + .25 * R(); for (let k = 0; k < NT; k++) { fp.push(Math.cos(a) * r * v, y * v, Math.sin(a) * r * v); fr.push(b, k / NT, R(), 0); } }
    for (let k = 0; k < 40; k++) { fp.push((R() - .5), R(), 0); fr.push(b, k / 40, R(), 1); }
  }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('aR', new THREE.Float32BufferAttribute(fr, 4));
  U.uB = { value: FIREWORKS.map((m) => new THREE.Vector4(m[1], m[2], m[3], m[0])) }; U.uBurst = { value: FIREWORKS.map((m) => V3(...m[4])) };
  const fist = new THREE.Points(fg, new THREE.ShaderMaterial({ uniforms: U, ...add, defines: { NB },
    vertexShader: `attribute vec4 aR; uniform vec4 uB[NB]; uniform vec3 uBurst[NB]; uniform float uT,uPx; varying vec3 vC;
      void main(){ int b=int(aR.x+.5); vec4 B=uB[b]; float a=uT-B.w; vec3 p; float s=0., o=.1;
        if(aR.w>.5){ float q=a+.95-aR.y*.42; p=vec3(B.x+(1.-q/.95)*1.2*(mod(aR.x,2.)*2.-1.)+position.x*.16*aR.y,mix(3.,B.y,1.-pow(1.-clamp(q/.95,0.,1.),2.))-aR.y*.3*position.y,B.z); s=(q>0.&&a<.05)?(1.-aR.y)*.8:0.; vC=vec3(2.2,1.2,.5); o=.17; }
        else { float q=a-aR.y*.5; float e=(1.-exp(-2.1*q))/2.1; p=B.xyz+position*8.6*e; p.y-=.62*q*q; float k=clamp(q/2.3,0.,1.); s=(a>0.&&q>0.)?pow(1.-aR.y,1.6)*(1.-k)*(1.-k*k)*(k>.55?.45+.55*sin(uT*46.+aR.z*50.):1.):0.;
          vC=mix(uBurst[b],vec3(3.2,2.2,1.1),smoothstep(.2,0.,q)); vC=mix(vC,vec3(1.4,.55,.18),smoothstep(.55,1.,k)); o=.15; }
        vC*=s*(a<.05?1.2:1.15/(1.+3.5*exp(-a*5.))); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=s>0.?max(o*1.35*uPx/-m.z,1.5):0.; if(s<=0.) gl_Position=vec4(9.); }`,
    fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*(exp(-d*d*10.)+.16*exp(-d*d*2.5)*(1.-d)),1.); }' })); fist.frustumCulled = false; g.add(fist);

  // blue light from behind to separate the puppet's edge
  const moon = new THREE.DirectionalLight(0x7fa8ff, 0); moon.position.set(-4, 9, -12); moon.target.position.set(.3, 1, 0); scene.add(moon, moon.target);
  // moonlight enters only through the opening: walls and curtains block it
  moon.castShadow = true; { const s = moon.shadow, c = s.camera; s.mapSize.set(Q.shadow / 2, Q.shadow / 2); c.left = -15; c.right = 15; c.top = 12; c.bottom = -12; c.near = 1; c.far = 34; s.bias = -.0006; s.normalBias = .03; s.radius = 3; s.autoUpdate = false; s.needsUpdate = true; }
  const _o = new THREE.Color(), _k = new THREE.Color(0x7fa8ff);
  function update(open, t, clock, TOTAL, uPx) {
    g.visible = open > .001; const al = U.uFlash.value.set(0, 0, 0);
    for (const m of FIREWORKS) { const a = t - m[0]; if (a > 0 && a < 2.4) { const k = Math.exp(-a * 2.6) * Math.min(a * 30, 1) * .15; al.x += m[4][0] * k; al.y += m[4][1] * k; al.z += m[4][2] * k; } }
    U.uS.value = 2 * Math.PI * clock / TOTAL; U.uF.value = clock / TOTAL; U.uT.value = t; U.uPx.value = uPx; U.uSway.value = .92 + .08 * Math.sin(U.uS.value * 31);
    if (open > 0) moon.shadow.needsUpdate = true;
    moon.intensity = open * 2.6 + open * (al.x + al.y + al.z) * 2; moon.color.copy(_k).add(_o.setRGB(al.x, al.y, al.z)); return al;
  }
  return { update, g };
}

// short spark burst (button, cut strings)
export function buildSparks(scene, n, seed, { power = 2.4, life = .8, tint = [6, 3.2, 1] } = {}) {
  const R = mulberry32(seed), p = [], r = [];
  for (let i = 0; i < n; i++) { const a = R() * 6.283, e = R() * 1.6 - .5; for (let k = 0; k < 6; k++) { p.push(Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e) + .35, .3 + .6 * Math.sin(e)); r.push(.3 + .7 * R() * 0 + .7 * ((i * .618) % 1), k / 6, (i * .381) % 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 3));
  const U = { uA: { value: -1 }, uC: { value: V3() }, uPx: { value: 1000 }, uR: { value: V3(...tint) } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aR; uniform float uA,uPx; uniform vec3 uC; varying float vS; void main(){ float q=uA-aR.y*.07; float L=${life.toFixed(2)}*(.5+.5*aR.z); float e=(1.-exp(-3.5*q))/3.5; vec3 p=uC+position*aR.x*${(power * 2).toFixed(2)}*e; p.y-=2.6*q*q; vS=q>0.?(1.-aR.y)*pow(max(1.-q/L,0.),1.2):0.;
      vec4 v=viewMatrix*vec4(p,1.); gl_Position=vS>0.?projectionMatrix*v:vec4(9.); gl_PointSize=(.05+.05*aR.z)*uPx/-v.z; }`,
    fragmentShader: 'uniform vec3 uR; varying float vS; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(uR*vS*(exp(-d*d*9.)+.1*(1.-d)),1.); }' }));
  m.frustumCulled = false; scene.add(m);
  return { update(age, uPx) { m.visible = age > 0 && age < life + .5; U.uA.value = age; U.uPx.value = uPx; }, center: U.uC.value };
}
