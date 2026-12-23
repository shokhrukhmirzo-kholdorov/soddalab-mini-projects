// The ring road that flows out of the water: from the berth through the wall of the ball to the desk; at its end a gate of water and wet tracks
import * as THREE from 'three';
import { ROOM } from './base.js';
import { NOISE, mulberry32, ease, lerp } from '../shared/utils.js';
import { R, K, CENTER, MY, GROUND, SLOT_X, TRUCK_Z, YB, place } from './setting.js';
import { IZ_N } from './desk.js';

const V = THREE.Vector3, N = 520, UPPER = new V(0, 1, 0), GM = 3;     // GM: how many times the truck grows along the road
// relative to the center of the ball, in port units (100 = radius). Level of the desk: -MARKAZ[1]*K
const DROP = [[-50, 60, 84], [-8, 55, 108], [44, 48, 110], [92, 38, 92], [116, 26, 84], [112, 14, 104], [74, 4, 126], [22, -6, 134], [-30, -20, 136], [-58, -36, 146], [-46, -54, 164], [-6, -76, 172], [34, -100, 172], [72, -119, 176], [104, 0, 188], [134, 0, 204], [164, 0, 224], [200, 0, 246], [246, 0, 262], [320, 0, 276], [420, 0, 286]];
const DESK = -CENTER[1] * K, GATE_I = 15;

export function mono(v, p) {   // a smooth rising curve (stops: equal values in a row)
  const n = p.length; if (v <= p[0][0]) return p[0][1]; if (v >= p[n - 1][0]) return p[n - 1][1]; let i = 1; while (v > p[i][0]) i++;
  const q = (j) => (p[j][1] - p[j - 1][1]) / (p[j][0] - p[j - 1][0]), slanted = (j) => {
    if (j === 0 || j === n - 1) return 0;
    const a = q(j), b = q(j + 1);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  };
  const h = p[i][0] - p[i - 1][0], t = (v - p[i - 1][0]) / h, a = p[i - 1][1],
    b = p[i][1], m0 = slanted(i - 1) * h, m1 = slanted(i) * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b + (t3 - t2) * m1;
}

const TAPE_V = /* glsl */`
attribute vec3 aSide, aUpright, aNor; attribute vec4 aQ; uniform float uS0,uS1,uKe; uniform vec4 uT; varying vec3 vW,vN,vL; varying float vS,vG;
void main(){ float s=aQ.x, detail=smoothstep(uS1,uS1-.55*uKe,s)*smoothstep(uS0-.01*uKe,uS0+.25*uKe,s), k=sqrt(max(detail,0.)); vec3 y=normalize(aSide), t=normalize(aUpright); vec3 p=position+y*aQ.y*mix(.25,1.,k)*step(.0001,detail)+t*aQ.z*k; vW=(modelMatrix*vec4(p,1.)).xyz; vN=normalize(mat3(modelMatrix)*(y*aNor.x+t*aNor.y)); vL=vec3(aQ.y,aQ.z,0.); vS=s; vG=aQ.w; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const CUT = 'if(vS>uS1||vS<uS0) discard; float inside=length(vW-uC)-uR; if(inside*uRoof<0.) discard;';

export function buildPath({ deskS, portS, Q }) {
  const U = { uS0: { value: 0 }, uS1: { value: 0 }, uKe: { value: 1 }, uF: { value: 0 }, uMs: { value: new THREE.Vector4(-9, .1, 0, 1) } },
    S = Array.from({ length: N + 1 }, () => ({ p: new V(), t: new V(), y: new V(), u: new V(), s: 0, g: 1 })),
    current = { total: 1, gate: 0, wall: 0, berth: -1 };
  const tape = (kind, uRoof, world) => {   // kind 0: surface of the road, 1: glass edges
    const cut = kind ? Array.from({ length: 2 }, (_, k) => Array.from({ length: 19 }, (_, j) => {
      const a = j / 18 * Math.PI * 2;
      return [(k ? 1 : -1) * 4.15 + Math.cos(a) * 1.0, .30 + Math.sin(a) * 1.05, Math.cos(a), Math.sin(a)];
    })) : [[[-4.1, 0, 0, 1], [0, 0, 0, 1], [4.1, 0, 0, 1]], [[4.1, -.7, 0, -1], [0, -.95, 0, -1], [-4.1, -.7, 0, -1]]];
    const g = new THREE.BufferGeometry(), nv = cut.reduce((a, k) => a + k.length, 0),
      M = (n) => new THREE.BufferAttribute(new Float32Array((N + 1) * nv * n), n),
      I = [];
    g.setAttribute('position', M(3));
    g.setAttribute('aSide', M(3));
    g.setAttribute('aUpright', M(3));
    g.setAttribute('aNor', M(3));
    g.setAttribute('aQ', M(4));
    for (let i = 0; i < N; i++) {
      let b = 0;
      for (const k of cut) {
        for (let j = 0; j < k.length - 1; j++) {
          const a = i * nv + b + j, c = a + nv;
          I.push(a, a + 1, c, c, a + 1, c + 1);
        }
        b += k.length;
      }
    }
    g.setIndex(I);
    const u = { ...U, uC: { value: new V() }, uR: { value: 1 }, uRoof: { value: uRoof }, uK2: { value: 1 } };
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: TAPE_V, transparent: true, depthWrite: !kind, side: THREE.DoubleSide, toneMapped: false, fragmentShader: `
      uniform float uS0,uS1,uR,uRoof,uF,uKe; uniform vec3 uC; uniform vec4 uMs; varying vec3 vW,vN,vL; varying float vS,vG; ${NOISE} ${ROOM}
      void main(){ ${CUT} vec3 V=normalize(cameraPosition-vW), Nn=normalize(vN); if(dot(Nn,V)<0.) Nn=-Nn; float s=vS/uKe, x=vL.x/vG; float detail=smoothstep(uS1,uS1-.5*uKe,vS);
        ${kind ? `vec3 q=vec3(x*.6,vL.y/vG*.6,s*7.); float f=uF*62.83, px=length(fwidth(q)), t0=abs(dot(Nn,V)); vec3 M=normalize(Nn+(vec3(n3(q*1.3+vec3(0,0,-f)),n3(q*1.3+vec3(5.,0.,-f)),n3(q*1.3+vec3(9.,3.,-f)))-.5)*.62/(1.+px*3.)+(vec3(n3(q*4.+vec3(0.,0.,-f*2.)),n3(q*4.+3.),n3(q*4.+7.))-.5)*.22/(1.+px*9.));
          float c=max(dot(M,V),0.), F=.05+.95*pow(1.-c,3.); vec3 ak=min(room(reflect(-V,M)),vec3(1.5)), si=min(room(refract(-V,M,.75)),vec3(1.5)); vec3 col=vec3(.012,.055,.060)+si*.32+ak*F*1.15; float wave=vL.y/vG*3.2+n3(q)*5.; col+=vec3(.45,.75,.78)*pow(max(0.,sin(wave)),18.)*.35*smoothstep(.7,.15,fwidth(wave)); float a=clamp(.20+F*.85+dot(ak,vec3(.12)),0.,.94); a=max(a,(1.-detail)*.6); float sq=smoothstep(.04,.38,t0); col=mix(min(col,vec3(.05,.13,.14)),col,sq); a*=mix(.55,1.,sq)*smoothstep(0.,1.,t0/max(fwidth(t0)*2.,1e-4));
          float kr=smoothstep(5.,0.,abs(vS-uMs.x-uMs.y*8.8)/uMs.y)*uMs.z; col+=vec3(1.,.72,.42)*kr*.25; float qz=smoothstep(4.,0.,abs(vS-uMs.x+uMs.y*9.5)/uMs.y)*uMs.z; col+=vec3(1.,.10,.04)*qz*.30;
          gl_FragColor=vec4(col,a);`
        : `float n=n3(vec3(x*7.,s*70.,1.)), b=fb3(vec3(x*.6,s*6.,3.)); vec3 M=normalize(Nn+vec3(n-.5,0.,b-.5)*.04+vec3(n3(vec3(x*.9,s*6.-uF*62.83,5.))-.5,0.,n3(vec3(x*.9,s*6.-uF*62.83,9.))-.5)*.10); vec3 col=vec3(.018,.029,.034)*(.6+.9*b)+.010*n;
          float w=fwidth(x)+.02, bq=1.-smoothstep(.10,.10+w,abs(x)), qd=smoothstep(.0,.03,fract(s*3.2))*smoothstep(.55,.52,fract(s*3.2)); float ch=1.-smoothstep(.09,.09+w,abs(abs(x)-3.15)); col=mix(col,vec3(.55,.62,.62),(bq*qd*.8+ch*.55)*(.55+.6*n));
          float c=max(dot(M,V),0.), F=.05+.95*pow(1.-c,4.); vec3 ak=vec3(0.); vec3 rr=reflect(-V,M); for(int i=0;i<3;i++) ak+=room(normalize(rr+vec3(float(i)-1.,.35,1.-float(i))*.10))*.333; ak=ak/(1.+.9*max(ak.r,max(ak.g,ak.b))); col+=ak*F*.75;
          float d=(vS-uMs.x)/uMs.y; vec2 h=max(vec2(abs(d+.1)-8.,abs(x)-1.9),0.); col*=1.-.82*exp(-dot(h,h)*.7)*uMs.w;
          float o=-d-8.6; if(o>0.) for(float e=-1.;e<2.;e+=2.) col+=vec3(1.,.09,.035)*exp(-o*.20)*exp(-pow((x-e*1.7)/(.55+o*.05),2.))*uMs.z*(.55+.5*n); o=d-8.8; if(o>0.) for(float e=-1.;e<2.;e+=2.) col+=vec3(1.,.78,.5)*exp(-o*.12)*smoothstep(0.,1.5,o)*exp(-pow((x-e*1.6)/(.9+o*.16),2.))*uMs.z*.55*(.6+.5*n);
          float a=.90*smoothstep(uS1,uS1-.25*uKe,vS); if(vL.y<-.01){ col=vec3(.015,.07,.075)+ak*F*.8; a*=.55; } gl_FragColor=vec4(col,a);`} }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = kind ? 12 : 10; o.uK = u; o.cut = cut.flat(); world.add(o); return o;
  };
  const L = { desk: [tape(0, 1, deskS), tape(1, 1, deskS)], port: [tape(0, -1, portS), tape(1, -1, portS)] };
  const C = new V(...CENTER);
  for (const o of L.desk) { o.uK.uC.value.copy(C); o.uK.uR.value = R; } for (const o of L.port) { o.uK.uC.value.set(0, MY, 0); o.uK.uR.value = R * K; }

  const a = new V(), b = new V(), yn = new V(), tk = new V();
  function build(p, i) {   // the road that starts at the chosen berth
    if (current.berth === i) return; current.berth = i; const P = [], add = (v) => P.push(v.clone().sub(b.set(0, MY, 0)).applyAxisAngle(UPPER, YB));
    const m = (x, y, z) => place(p, x, y, z, new V()); [m(SLOT_X, GROUND + .05, TRUCK_Z), m(SLOT_X, GROUND + .05, TRUCK_Z + 10)].forEach(add);
    if (i === 2) [[-17, 7, 63], [-27, 22, 74], [-44, 46, 77], [-58, 68, 68]].forEach((v) => add(new V(...v)));
    else {
      const q = m(SLOT_X, GROUND + 9, TRUCK_Z + 22), h = i === 1 ? [[-34, 30, -34], [-52, 62, 4], [-62, 72, 40]] : i === 3 ? [[-14, 48, -40], [-40, 68, -4], [-60, 74, 40]] : [[-72, 34, -10], [-68, 58, 24], [-64, 70, 48]];
      add(q);
      h.forEach((v) => add(new V(...v)));
    }
    for (const v of DROP) P.push(new V(v[0], v[1] || DESK + .35, v[2])); const g0 = P.length - DROP.length;
    const curve = new THREE.CatmullRomCurve3(P, false, 'centripetal'); curve.arcLengthDivisions = 1600; const uz = curve.getLength(); let s = 0;
    for (let j = 0; j <= N; j++) { const o = S[j]; curve.getPointAt(j / N, o.p); o.p.y = Math.max(o.p.y, DESK + .35); }
    for (let j = 0; j <= N; j++) { const o = S[j]; o.p.multiplyScalar(1 / K).add(C); }
    current.wall = 0; current.gate = 0; const dn = new V(...DROP[GATE_I]); dn.y = DESK + .35; dn.multiplyScalar(1 / K).add(C); let most = 1e9;
    for (let j = 0; j <= N; j++) {
      const o = S[j];
      if (j) s += o.p.distanceTo(S[j - 1].p);
      o.s = s;
      o.t.subVectors(S[Math.min(N, j + 1)].p, S[Math.max(0, j - 1)].p).normalize();
      const ky = ease(-112, -55, (o.p.y - C.y) * K);
      b.set(0, 1, .55 * ease(R * .97, R * 1.15, o.p.distanceTo(C)) * ky).normalize();
      o.y.crossVectors(o.t, b).normalize();
      o.u.crossVectors(o.y, o.t).normalize();
      if (!current.wall && o.p.distanceTo(C) > R) current.wall = s;
      const d = o.p.distanceTo(dn);
      if (d < most) { most = d; current.gate = s; }
    }
    current.total = s; const gb = current.wall - .35, go = current.wall + 2.6; current.magnitude = (x) => lerp(1, GM, ease(gb, go, x)) / K;
    for (const o of S) o.g = current.magnitude(o.s);
    for (const [world, k] of [['desk', 1], ['port', K]]) for (const o of L[world]) {
      const g = o.geometry, n = o.cut.length, A = g.attributes;
      for (let j = 0; j <= N; j++) {
        const q = S[j];
        if (k > 1) {
          a.copy(q.p).sub(C).multiplyScalar(K).applyAxisAngle(UPPER, -YB);
          a.y += MY;
        } else a.copy(q.p);
        yn.copy(q.y);
        tk.copy(q.u);
        if (k > 1) { yn.applyAxisAngle(UPPER, -YB); tk.applyAxisAngle(UPPER, -YB); } for (let e = 0; e < n; e++) {
          const c = o.cut[e], ix = j * n + e;
          A.position.setXYZ(ix, a.x, a.y, a.z);
          A.aSide.setXYZ(ix, yn.x, yn.y, yn.z);
          A.aUpright.setXYZ(ix, tk.x, tk.y, tk.z);
          A.aNor.setXYZ(ix, c[2], c[3], 0);
          A.aQ.setXYZW(ix, q.s, c[0] * q.g * k, c[1] * q.g * k, q.g * k);
        }
      }
      for (const nn in A) A[nn].needsUpdate = true;
    }
    // gate, tracks and droplets
    const d = point(current.gate), bz = new THREE.Matrix4().makeBasis(d.y.clone().negate(), new V(0, 1, 0), d.t.clone().setY(0).normalize());
    gate.position.set(d.p.x, 0, d.p.z);
    gate.quaternion.setFromRotationMatrix(bz);
    const iz1 = current.gate - .05, iz2 = current.total - .4;
    current.trail = Array.from({ length: IZ_N }, (_, j) => {
      const q = point(lerp(iz1, iz2, j / (IZ_N - 1))).p;
      return new THREE.Vector2(q.x, q.z);
    });
    current.iz1 = iz1;
    placeDrop();
  }
  const T0 = { p: new V(), t: new V(), y: new V(), u: new V(), g: 1 };
  function point(s) {
    s = Math.min(current.total, Math.max(0, s));
    let i = 0, j = N;
    while (j - i > 1) { const m = (i + j) >> 1; S[m].s > s ? j = m : i = m; } const A = S[i], B = S[j], f = (s - A.s) / Math.max(1e-6, B.s - A.s);
    T0.p.lerpVectors(A.p, B.p, f);
    T0.t.lerpVectors(A.t, B.t, f).normalize();
    T0.y.lerpVectors(A.y, B.y, f).normalize();
    T0.u.lerpVectors(A.u, B.u, f).normalize();
    T0.g = current.magnitude(s);
    return T0;
  }

  // ---------- gate: an arch of water and its curtain ----------
  const gate = new THREE.Group();
  deskS.add(gate);
  const ell = (t, o) => o.set(Math.cos(t) * .315, Math.max(0, Math.sin(t)) ** .82 * .56, 0),
    ap = [];
  for (let i = 0; i <= 28; i++) ap.push(ell(i / 28 * Math.PI, new V()));
  const UG = { uF: U.uF, uOpen: { value: 0 }, uView: { value: 1 } }, ag = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ap), 72, .066, 18),
    waterM = new THREE.ShaderMaterial({ uniforms: UG, transparent: true, side: THREE.FrontSide, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 vW,vN,vL; varying vec2 vUv; void main(){ vUv=uv; vL=position; float k=1.+.55*exp(-position.y*9.); vec3 p=position+normal*.018*(k-1.)*2.; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vW,vN,vL; varying vec2 vUv; uniform float uF,uView; ${NOISE} ${ROOM}
    void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float f=uF*62.83; vec3 q=vec3(vL.xy*9.,vL.z*9.); q.y+=f*(vL.x>0.?1.:-1.)*.0; vec3 M=normalize(N+(vec3(n3(q*1.7+f*.3),n3(q*1.7+5.-f*.3),n3(q*1.7+9.))-.5)*.75+(vec3(n3(q*5.-f),n3(q*5.+5.),n3(q*5.+9.))-.5)*.25); float c=max(dot(M,V),0.), F=.05+.95*pow(1.-c,2.8); vec3 ak=min(room(reflect(-V,M)),vec3(1.5)), si=min(room(refract(-V,M,.75)),vec3(1.5)); vec3 col=vec3(.012,.06,.065)+si*.35+ak*F*1.2+vec3(.5,.8,.82)*pow(1.-c,4.)*.5; float sq=smoothstep(.04,.38,abs(dot(normalize(vN),V))); col=mix(min(col,vec3(.12,.24,.25)),col,sq); gl_FragColor=vec4(col,clamp(.30+F*.8+dot(ak,vec3(.12)),0.,.95)*uView); }` });
  const ark = new THREE.Mesh(ag, waterM); ark.renderOrder = 14; gate.add(ark);
  const pf = new THREE.Shape(ap.map((v) => new THREE.Vector2(v.x, v.y))),
    curtain = new THREE.Mesh(new THREE.ShapeGeometry(pf, 24), new THREE.ShaderMaterial({ uniforms: UG, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 vW,vL,vN; void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*vec3(0.,0.,1.); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vW,vL,vN; uniform float uF,uOpen,uView; ${NOISE} ${ROOM}
    void main(){ float f=uF*62.83; vec2 p=vL.xy-vec2(0.,.24); float r=length(p*vec2(1.25,.95)), qo=uOpen*.44-.02+.03*uOpen*(n3(vec3(atan(p.y,p.x)*3.,f,1.))-.5); if(r<qo) discard; vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.) N=-N;
      vec3 M=normalize(N+(vec3(n3(vec3(vL.x*14.,vL.y*6.+f*2.,1.)),n3(vec3(vL.x*14.,vL.y*6.+f*2.,5.)),.5)-.5)*.8); float c=max(dot(M,V),0.), F=.06+.94*pow(1.-c,3.); vec3 ak=room(reflect(-V,M)); float ch=smoothstep(.05,.0,r-qo); vec3 col=vec3(.02,.12,.125)+ak*F*1.3+vec3(.4,.7,.72)*(ch*.8+pow(n3(vec3(vL.x*30.,vL.y*5.+f*3.,2.)),5.)*.7); gl_FragColor=vec4(col,(.26+F*.6+ch*.4)*uView); }` }));
  curtain.renderOrder = 13;
  gate.add(curtain);

  // ---------- droplets left on the desk ----------
  const COUNT = 34, tg = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * .5),
    tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uF: U.uF }, vertexShader: 'varying vec3 vW,vN,vL; void main(){ vL=position; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; mat3 m=mat3(modelMatrix*instanceMatrix); vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); vN=normalize(m*(normal/max(s,vec3(1e-9)))); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vW,vN,vL; ${ROOM}
    void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float c=max(dot(N,V),0.), F=.05+.95*pow(1.-c,3.5); vec3 ak=room(reflect(-V,N)); vec3 si=room(refract(-V,N,.75)); float ch=smoothstep(.24,.0,vL.y); vec3 L=normalize(vec3(-.55,.65,.45)); float sheen=pow(max(dot(reflect(-L,N),V),0.),90.)*3.; float inside=pow(max(0.,dot(normalize(vL.xz+1e-4),vec2(.75,-.6))),2.)*smoothstep(.75,.15,vL.y); vec3 col=vec3(.012,.045,.047)+si*.22+ak*F*1.2+vec3(.45,.72,.72)*inside*.42+sheen; col*=1.-.45*ch; gl_FragColor=vec4(col,clamp(.35+F*.6+sheen+inside*.4+ch*.3,0.,.96)); }` });
  const waterDrop = new THREE.InstancedMesh(tg, tm, COUNT);
  waterDrop.frustumCulled = false;
  waterDrop.renderOrder = 9;
  deskS.add(waterDrop);
  const TJ = Array.from({ length: COUNT }, () => ({ p: new V(), r: 0, s: 0 })),
    M4 = new THREE.Matrix4(), Qt = new THREE.Quaternion(), SV = new V();
  function placeDrop() {
    const r = mulberry32(17);
    TJ.forEach((o, i) => {
      const u = i / COUNT, s = current.gate + .02 + 2.5 * u ** 1.35, q = point(s),
        side = (i % 2 ? 1 : -1) * .0955 + (i % 2 ? 1 : -1) * r() * .13 * (1 + (i % 5 === 0 ? 1.6 : 0));
      o.p.copy(q.p).addScaledVector(q.y, side);
      o.p.y = .001;
      o.s = s;
      o.r = lerp(.088, .046, u ** .7) * (i % 3 ? .45 + .5 * r() : 1.15 + .35 * r());   // small ones between the large ones
      o.b = r() * 6.28;
    });
  }

  return { U, L, current, build, point, gate, ark, UG, waterDrop, GM,
    drops(sm1, power) {
      TJ.forEach((o, i) => {
        const k = ease(o.s, o.s + .16, sm1) * power;
        Qt.setFromAxisAngle(UPPER, o.b);
        waterDrop.setMatrixAt(i, M4.compose(o.p, Qt, SV.set(o.r * k * 1.15, o.r * k * .5, o.r * k)));
      });
      waterDrop.instanceMatrix.needsUpdate = true;
      waterDrop.visible = power > .01;
    } };
}
