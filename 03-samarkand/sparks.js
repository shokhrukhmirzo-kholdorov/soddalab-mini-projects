// New Year sparks: golden trails, the burst from the button and the fireworks.
// Everything is computed from time alone, so the loop closes without a jump.
import * as THREE from 'three';
import { mulberry32, keys } from './utils.js';

const PI2 = Math.PI * 2;
const DOT = `varying vec3 vR; void main(){ float l=length(gl_PointCoord-.5)*2.; if(l>1.) discard; gl_FragColor=vec4(vR*(exp(-l*l*6.)+exp(-l*l*40.)*1.5),1.); }`;
// [time, x, y, z, radius, color]
const FIREWORKS = [[14.3, -8.5, 30, -46, 7.5, [1, .58, .18]], [15.0, 9.5, 33, -48, 8, [1, .30, .52]], [15.7, -13, 23, -44, 5.5, [.25, .75, 1]], [16.2, 1, 38, -50, 9, [1, .62, .22]], [17.0, 12.5, 25, -45, 6.5, [1, .50, .15]], [17.6, -6.5, 34, -47, 7.5, [1, .34, .60]], [18.4, 6, 29, -46, 7, [1, .85, .6]], [18.9, -11, 28, -48, 7.5, [1, .56, .16]]];

export function buildSparks(scene, Q) {
  const k = Q.sparks, r = mulberry32(31), U = { uT: { value: 0 }, uF: { value: 0 }, uPx: { value: 1000 }, uK: { value: 1 }, uShield: { value: 0 }, uSince: { value: -1 }, uButton: { value: new THREE.Vector3() } };
  const make = (n, m, vs) => {
    const A = new Float32Array(n * 4), C = new Float32Array(n * 4), P = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const [a, c] = m(i); A.set(a, i * 4); C.set(c, i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.BufferAttribute(A, 4)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4));
    const q = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, fragmentShader: DOT,
      vertexShader: `attribute vec4 aA,aC; uniform float uT,uF,uPx,uK,uSince,uShield; uniform vec3 uButton; varying vec3 vR;
        void emit(vec3 p,float s,vec3 c){ vec4 mv=viewMatrix*vec4(p,1.); float d=-mv.z, px=s*uPx/max(d,.5); gl_Position=projectionMatrix*mv; gl_PointSize=max(px,1.6); vR=c*min(1.,px*px/2.56)*smoothstep(1.4,3.6,d); if(dot(c,c)<1e-5) gl_Position=vec4(9.,9.,9.,1.); }
        void main(){ ${vs} }` })); q.frustumCulled = false; scene.add(q); return q;
  };

  // golden trails
  const TRAILS = 6, DOTS = Math.round(260 * k);
  make(TRAILS * DOTS, (i) => [[Math.floor(i / DOTS), (i % DOTS) / DOTS, r(), r()], [r(), r(), r(), r()]], `
    float id=aA.x, l=aA.y; float f=uF-l*.042; float a=6.28318*(f*(mod(id,2.)<.5?3.:2.)+id*.177), y=2.+id*1.45+1.3*sin(6.28318*(f*2.+id*.37)); float R=3.6+y*.42+.8*sin(6.28318*(f*3.+id*.21));
    vec3 p=vec3(cos(a)*R,y,-6.5+sin(a)*R); vec3 j=normalize(aC.xyz-.5+1e-3)*(.03+l*.75*aC.w); p+=j; p.y-=l*l*.9*aA.z;
    float z=.55+.45*sin(uF*6.28318*floor(40.+aA.w*50.)+aA.z*40.);
    if(p.z<0.&&uShield>0.){ vec3 o=cameraPosition; vec2 e=abs(o.xy+(p.xy-o.xy)*o.z/(o.z-p.z)-vec2(0.,3.))-vec2(1.95,1.6); z*=1.-uShield*(1.-smoothstep(0.,.7,max(e.x,e.y))); }   // dimmer behind the form, so the text stays easy to read
    emit(p,(.05+.10*aA.w*aA.w)*(1.-l*.6),mix(vec3(1.,.72,.36),vec3(1.,.36,.08),l)*pow(1.-l,1.6)*z*6.5*uK);`);

  // sparks from the button
  const burst = make(Math.round(520 * k), () => [[r(), r(), r(), r()], [r(), r(), r(), r()]], `
    float u=uSince/(.7+.9*aA.x); vec3 p0=uButton+vec3((aC.x-.5)*2.5,(aC.y-.5)*.8,.1); vec3 d=normalize(vec3((aC.x-.5)*2.4+(aA.y-.5)*1.2,(aC.y-.3)*2.,.15+aA.z*1.1)); float v=2.+6.*aA.w*aA.w; vec3 p=p0+d*v*(1.-exp(-uSince*2.6))/2.6*1.6; p.y-=1.7*uSince*uSince*.6;
    float o=u<0.||u>1.?0.:pow(1.-u,1.5); emit(p,.035+.06*aC.z,mix(vec3(1.,.38,.08),vec3(1.,.8,.5),1.-u)*o*9.);`);

  // fireworks: every spark has a fading tail
  const PER_SHELL = Math.round(230 * k), TAIL = 7;
  const fireworks = make(FIREWORKS.length * PER_SHELL * TAIL, (() => { let q = null; return (i) => { const m = Math.floor(i / (PER_SHELL * TAIL)), z = i % TAIL; if (!z) q = [r(), r(), r(), r()]; return [[m, z / TAIL, q[0], q[1]], [q[2], q[3], 0, 0]]; }; })(), `
    vec4 M[${FIREWORKS.length}]; vec4 RR[${FIREWORKS.length}]; ${FIREWORKS.map((m, i) => `M[${i}]=vec4(${m.slice(1, 5).map((v) => v.toFixed(2))}); RR[${i}]=vec4(${m[5].map((v) => v.toFixed(2))},${m[0].toFixed(2)});`).join(' ')}
    int n=int(aA.x+.5); vec4 m=M[n], c=RR[n]; float t=uT-c.w, life=1.7+.7*aC.x, q=max(t-aA.y*.30*min(t*1.6,1.),0.); float z=aA.z*2.-1., a=aA.w*6.28318; vec3 d=vec3(sqrt(1.-z*z)*cos(a),z,sqrt(1.-z*z)*sin(a))*(.82+.18*aC.y);
    vec3 p=m.xyz+d*m.w*(1.-exp(-q*2.5)); p.y-=1.15*q*q; float o=t<0.||t>life?0.:pow(1.-t/life,1.3)*(1.-aA.y*.85); float twinkle=t>.9?.45+.55*step(.45,fract(sin(aC.x*91.+floor(uT*24.))*437.)):1.;
    vec3 tint=mix(c.rgb,vec3(1.,.95,.85),exp(-t*5.)); tint=mix(tint,vec3(1.,.55,.2),step(.7,aC.y)*.6); tint=pow(tint,vec3(1.9)); emit(p,(.26+.16*aC.x)*(1.-aA.y*.5),tint*o*twinkle*3.2);`);

  function update({ t, f, px, clickAt, flash, flashDir, button }) {
    U.uT.value = t; U.uF.value = f; U.uPx.value = px; U.uSince.value = t - clickAt; button.getWorldPosition(U.uButton.value);
    U.uK.value = keys(t, [[0, 1], [3, 1], [5.2, .42], [12, .42], [12.7, 1.2], [15, .55], [19, .55], [20.6, 1], [22, 1]]);
    U.uShield.value = keys(t, [[0, 0], [4.6, 0], [6, 1], [12.2, 1], [12.8, 0]]);
    burst.visible = t > clickAt && t < clickAt + 1.7; fireworks.visible = t > 14.2 && t < 21.4;
    flash.setRGB(0, 0, 0); let strongest = 0;
    for (const [t0, x, y, z, , c] of FIREWORKS) { const a = t - t0; if (a < 0 || a > 2) continue; const w = Math.exp(-a * 3.2) * Math.min(a * 18, 1); flash.r += c[0] * w; flash.g += c[1] * w; flash.b += c[2] * w; if (w > strongest) { strongest = w; flashDir.set(x, y - 2, z - 19).normalize(); } }
  }
  return { update };
}
